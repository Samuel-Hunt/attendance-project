const crypto = require('crypto');

const rotationSeconds = 5;
const tokenPattern = /^[a-f0-9]{48}$/;
const ownerPattern = /^[a-f0-9]{64}$/;
const sessionPattern = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
const hash = value => crypto.createHash('sha256').update(value).digest('hex');
const slotAt = (clock, start) => `FLOOR(EXTRACT(EPOCH FROM (${clock} - ${start})) / ${rotationSeconds})::bigint`;

function ownerHash(req) {
    const key = req.get('X-AttendMe-QR-Key') || '';
    return ownerPattern.test(key) ? hash(key) : null;
}

function registerQrRoutes(app, pool) {
    app.post('/attendance_sessions/:session_id/qr', async (req, res, next) => {
        const owner = ownerHash(req);
        if (!owner) return res.status(403).json({ error: 'The classroom display key is required.' });

        const client = await pool.connect();
        try {
            await client.query('BEGIN');
            const { rows: [session] } = await client.query(
                `SELECT s.session_serial_id, s.created_at, s.expires_at,
                        s.closed_at, q.slot, q.current_hash
                 FROM attendance_sessions s
                 JOIN attendance_qr q USING (session_serial_id)
                 WHERE s.session_id = $1 AND q.owner_hash = $2
                 FOR UPDATE OF s, q`,
                [req.params.session_id, owner]
            );
            if (!session) {
                await client.query('ROLLBACK');
                return res.status(404).json({ error: 'Verified session not found for this display.' });
            }

            const { rows: [{ now_ms }] } = await client.query(
                'SELECT (EXTRACT(EPOCH FROM clock_timestamp()) * 1000)::double precision AS now_ms'
            );
            const starts = session.created_at.getTime();
            const expires = session.expires_at.getTime();
            if (session.closed_at || now_ms >= expires) {
                await client.query('ROLLBACK');
                return res.status(410).json({ error: 'Attendance is closed.' });
            }
            const interval = rotationSeconds * 1000;
            const slot = Math.floor((now_ms - starts) / interval);
            const token = crypto.createHmac('sha256', req.get('X-AttendMe-QR-Key'))
                .update(`${req.params.session_id}:${slot}`).digest('hex').slice(0, 48);
            if (Number(session.slot ?? -1) !== slot) {
                await client.query(
                    `UPDATE attendance_qr SET slot = $2, current_hash = $3, previous_hash = $4
                     WHERE session_serial_id = $1`,
                    [session.session_serial_id, slot, hash(token),
                        Number(session.slot ?? -2) === slot - 1 ? session.current_hash : null]
                );
            }
            await client.query('COMMIT');

            res.set('Cache-Control', 'no-store').json({
                token,
                qrStartedAt: starts + slot * interval,
                qrRefreshAt: Math.min(expires, starts + (slot + 1) * interval),
                expiresAt: expires,
                now: now_ms
            });
        } catch (error) {
            await client.query('ROLLBACK');
            next(error);
        } finally {
            client.release();
        }
    });

    app.post('/attendance_sessions/:session_id/checkins', async (req, res) => {
        const { token, student_id } = req.body || {};
        if (typeof token !== 'string' || !tokenPattern.test(token) ||
            typeof student_id !== 'string' || !student_id.trim() || student_id.trim().length > 20) {
            return res.status(400).json({ error: 'A classroom QR code and Linkblue ID are required.' });
        }
        // Keep the session open and token checks in the same statement that records attendance.
        const { rows: [receipt] } = await pool.query(
            `UPDATE attendance_records ar
             SET status = 'Present', timestamp = statement_timestamp()
             FROM attendance_sessions s
             JOIN attendance_qr q USING (session_serial_id)
             JOIN students st ON st.linkblue_id = $3
             WHERE s.session_id = $1 AND s.closed_at IS NULL AND s.expires_at > statement_timestamp()
               AND ar.session_serial_id = s.session_serial_id AND ar.student_id = st.id AND ar.status = 'Absent'
               AND (
                   (q.slot BETWEEN ${slotAt('statement_timestamp()', 's.created_at')} - 1
                                   AND ${slotAt('statement_timestamp()', 's.created_at')} AND q.current_hash = $2)
                   OR (q.slot = ${slotAt('statement_timestamp()', 's.created_at')} AND q.previous_hash = $2)
               )
             RETURNING ar.reference_code, s.course_id, s.section_number, s.session_date, s.session_id`,
            [req.params.session_id, hash(token), student_id.replace(/\s+/g, '').toUpperCase()]
        );
        if (!receipt) {
            return res.status(403).json({ error: 'Attendance could not be recorded. Scan the latest classroom QR and confirm your Linkblue ID and enrollment. Previously recorded attendance needs no second check-in.' });
        }
        res.set('Cache-Control', 'no-store').json(receipt);
    });

    app.post('/attendance_sessions/:session_id/close', async (req, res) => {
        const owner = ownerHash(req);
        if (!owner) return res.status(403).json({ error: 'The classroom display key is required.' });
        const result = await pool.query(
            `WITH closed AS (
                UPDATE attendance_sessions s SET closed_at = COALESCE(closed_at, statement_timestamp())
                FROM attendance_qr q
                WHERE s.session_id = $1 AND q.session_serial_id = s.session_serial_id AND q.owner_hash = $2
                RETURNING s.session_serial_id
             )
             UPDATE attendance_qr q SET current_hash = NULL, previous_hash = NULL
             FROM closed WHERE q.session_serial_id = closed.session_serial_id`,
            [req.params.session_id, owner]
        );
        if (!result.rowCount) return res.status(404).json({ error: 'Verified session not found for this display.' });
        res.sendStatus(204);
    });
}

module.exports = { registerQrRoutes, hash, ownerPattern, sessionPattern };
