/* Server setup */
// import connection pool, path, express
const express = require('express');
const path = require('path');
const pool = require('./db');
const crypto = require('crypto');
const { registerQrRoutes, hash, ownerPattern, sessionPattern } = require('./backend/attendance-qr');

// intialise app
const app = express();

// parse JSON payloads, then static files
app.use(express.json({limit: '1mb' }));  // Limit JSON payload to 1MB in case of large lecture halls for roster uploads
app.use(express.static(path.join(__dirname, 'frontend', 'public')));  // Change __dirname if server.js is moved


// Keep existing page links working while serving HTML from the html directory.
app.get([
    '/', '/index.html',
    '/legacy-professor.html', '/create_sess.html', '/active_sess.html', '/qr-test.html',
    '/html/legacy-professor.html', '/html/create_sess.html', '/html/active_sess.html', '/html/qr-test.html',
], (req, res) => {
    res.redirect('/html/' + req.originalUrl.slice(req.path.length));
});

for (const page of ['attendance-lookup.html', 'stu_index.html']) {
    app.get('/' + page, (req, res) => {
        res.redirect('/html/' + page + req.originalUrl.slice(req.path.length));
    });
}


/* API Routes */
registerQrRoutes(app, pool);
// GET route 
app.get('/students/:id', async(req,res) => {
    // Error handling
    try {
        // pulling id out of URL
        const UK_ID = req.params.id.replace(/\s+/g, '');
        // execution of the request
        const result = await pool.query(
            "SELECT * FROM students WHERE UK_ID = $1",
            [UK_ID]
        );
        if (result.rows.length === 0 ) {
            return res.status(404).json({ error: "UK_ID cannot be found in the table"})
        }
        // return query request
        res.json(result.rows[0]);

    } catch (err) {

        // if an error occurs with the database or query, catch the error
        console.error(err.message);
        res.status(500).json({error: "Database connection failed"});
    }
});
// GET route for attendance_sessions by course_id
app.get('/courses/:course_id/sessions', async(req,res) => {
    // Error handling
    
    try { 
        // pulling id out of URL
        // Make case-insensitive for course_id, remove spacing
        const course_id = req.params.course_id.replace(/\s+/g, '').toUpperCase();
        // execution of the request
        const result = await pool.query(
            "SELECT * FROM attendance_sessions WHERE course_id = $1 ORDER BY created_at DESC",
            [course_id]
        );

        // return query request
        res.json(result.rows);


    } catch (err) {
        // if an error occurs with the database or query, catch the error
        console.error(err.message);
        res.status(500).json({error: "Database connection failed"});
    }
});
// GET route for attendance records by student_id
app.get('/students/:id/records', async(req,res) => {
    // Error handling
    try {
        // pulling id out of URL
        const UK_ID = req.params.id.replace(/\s+/g, '');
        // execution of the request
        const result = await pool.query(
            `SELECT 
                s.course_id,
                s.created_at,
                ar.reference_code,
                ar.timestamp,
                ar.status,
                ar.notes
            FROM attendance_records ar
            JOIN students st ON ar.student_id = st.id
            JOIN attendance_sessions s ON ar.session_serial_id = s.session_serial_id
            WHERE st.UK_ID = $1
            ORDER BY s.created_at DESC`,
            [UK_ID]
        );

        // return query request
        res.json(result.rows);


    } catch (err) {
        // if an error occurs with the database or query, catch the error
        console.error(err.message);
        res.status(500).json({error: "Database connection failed"});
    }
});

// GET route for attendance records reference code for a specific session
app.get('/records/:reference_code', async(req,res) => {

    try {
        // pulling reference code out of URL
        const reference_code = req.params.reference_code.replace(/\s+/g, '').toUpperCase();

        
        // execution of the request
        const result = await pool.query(
            `SELECT
                ar.reference_code,
                ar.timestamp,
                ar.status,
                ar.notes,
                s.course_id,
                s.created_at,
                s.section_number,
                s.expires_at
            FROM attendance_records ar
            JOIN attendance_sessions s ON ar.session_serial_id = s.session_serial_id
            WHERE ar.reference_code = $1`,
            [reference_code]
        );
        // Check if a record was found
        if (result.rows.length === 0) {
            return res.status(404).json({ error: "No attendance record found for this reference code" });
        }
        // return query request
        res.json(result.rows[0]);

    } catch (err) {
        console.error(err.message);
        res.status(500).json({error: "Database connection failed"});
    }
});

//GET route for sessions to view all records for a specific session
app.get('/sessions/:session_id/records', async(req,res) => {

    try {
        // pulling id out of URL
        const session_id = req.params.session_id.replace(/\s+/g, '');
        
        // execution of the request
        const result = await pool.query(
            `SELECT 
                st.first_name,
                st.last_name,
                st.UK_ID,
                ar.reference_code,
                ar.status,
                ar.notes,
                ar.timestamp
            FROM attendance_records ar
            JOIN students st ON ar.student_id = st.id
            JOIN attendance_sessions s ON ar.session_serial_id = s.session_serial_id
            WHERE s.session_id = $1
            ORDER BY st.last_name ASC, st.first_name ASC`,
            [session_id]
        );

        //return query request
       res.json(result.rows);


    } catch (err) {
        console.error(err.message);
        res.status(500).json({error: "Database connection failed"});
    }
});

//GET route to grab a single session
app.get('/sessions/:session_id', async(req,res) => {

    try {
        //pull id out of URL
        const session_id = req.params.session_id.replace(/\s+/g, '');
        
        //execution of the request
        const result = await pool.query(
            `SELECT 
                course_id,
                section_number,
                created_at,
                expires_at
            FROM attendance_sessions
            WHERE session_id = $1`,
            [session_id]
        );
        //
        if (result.rows.length === 0) {
            return res.status(404).json({ error: "No session was found for this session id" });
        }

        res.json(result.rows[0]);


    } catch (err) {
        console.error(err.message);
        res.status(500).json({error: "Database connection failed"});
    }
});

//GET route to display rosters for a specific course by course_id
app.get('/courses/:course_id/sections/:section_number/roster', async(req, res) => {

    try {
        //pull course_id from URL
        const cleanCourseID = req.params.course_id.replace(/\s+/g, '').toUpperCase();
        const cleanSectionNumber = req.params.section_number.replace(/\s+/g, '');


        if (!cleanCourseID || cleanCourseID.length > 20) {
            return res.status(400).json({
                error: "course_id must be a non-empty string up to 20 characters"
            });
        }
        if (!/^\d{3}$/.test(cleanSectionNumber)) {
            return res.status(400).json({
                error: "section_number must be a 3-digit number (e.g., 001)"
            });
        }

        //execution of the request
        const result = await pool.query(
            `SELECT 
                st.first_name,
                st.last_name,
                st.UK_ID,
                st.linkblue_id
            FROM students st
            JOIN course_rosters cr ON st.id = cr.student_id
            WHERE cr.course_id = $1 AND cr.section_number = $2
            ORDER BY st.last_name ASC, st.first_name ASC`,
            [cleanCourseID, cleanSectionNumber]
        );
        // return query request
        res.json(result.rows);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({error: "Database connection failed"});
    }
});

//POST route for adding a new student to the database
app.post('/students', async (req, res) => {
    try {
        // pulling student data from the request body
        const { UK_ID, first_name, last_name, linkblue_id } = req.body || {};

        // Validate student information before saving
        if (
            typeof UK_ID !== 'string' ||
            typeof first_name !== 'string' ||
            typeof last_name !== 'string' ||
            typeof linkblue_id !== 'string' ||
            !UK_ID.trim() ||
            !first_name.trim() ||
            !last_name.trim() ||
            !linkblue_id.trim()
        ) {
            return res.status(400).json({
                error: "All student fields are required and must be non-empty strings"
            });
        }

        // Sanitizes the values after verification
        const cleanUKID = UK_ID.replace(/\s+/g, '');
        const cleanLinkblueid = linkblue_id.replace(/\s+/g, '').toUpperCase();
        const cleanFirstName = first_name.trim();
        const cleanLastName = last_name.trim();

        // execution of the request
        const result = await pool.query(
            "INSERT INTO students (first_name, last_name, UK_ID, linkblue_id) VALUES ($1, $2, $3, $4) RETURNING *",
            [cleanFirstName, cleanLastName, cleanUKID, cleanLinkblueid]
        );
        // return query request
        res.status(201).json(result.rows[0]);
        // if an error occurs with the database or query, catch the error
    } catch (err) {
        if (err.code === '23505') {
            return res.status(409).json({
                error: "A student with this UK_ID or linkblue_id already exists"
            });
        }
        if (err.code === '22001') {
            return res.status(400).json({
                error: "One or more fields exceed the maximum allowed length"
            });
        }
        console.error(err.message);
        res.status(500).json({ error: "Internal server error" });
    }
});

// POST route for adding a student to a course roster
app.post('/courses/:course_id/sections/:section_number/roster', async (req, res) => {

    try {
        // take in clean course_id and section_number, then take in UK_ID
        const cleanCourseID = req.params.course_id.replace(/\s+/g, '').toUpperCase();
        const cleanSectionNumber = req.params.section_number.replace(/\s+/g, '');
        const { UK_ID } =  req.body || {};
        // sanitises course_id and UK_ID
        if (!cleanCourseID || cleanCourseID.length > 20) {
            return res.status(400).json({
                error: "course_id must be a non-empty string up to 20 characters"
            });
        }
        if (!/^\d{3}$/.test(cleanSectionNumber)) {
            return res.status(400).json({
                error: "section_number must be a 3-digit number (e.g., 001)"
            });
        }

        if (typeof UK_ID !== 'string' || !UK_ID.trim()) {
            return res.status(400).json({
                error: "UK_ID is required and must be a non-empty string"
            });    
        }
        //cleans UK_ID
        const cleanUKID = UK_ID.replace(/\s+/g, '');

        // find student primary key
        const studentCheck = await pool.query(
            "SELECT id FROM students WHERE UK_ID = $1",
            [cleanUKID]
        );
        // if student isnt found return error
        if (studentCheck.rows.length === 0) {
            return res.status(404).json({
                error: "Student not found with the provided UK_ID"
            });
        }

        const studentID = studentCheck.rows[0].id;


        // insert student into course_rosters
        const result = await pool.query(
            `INSERT INTO course_rosters (course_id, section_number, student_id) 
             VALUES ($1, $2, $3) 
             RETURNING *`,
            [cleanCourseID, cleanSectionNumber, studentID]
        );

        return res.status(201).json(result.rows[0]);
    }catch (err) {
        if (err.code === '23505') {
            return res.status(409).json({
                error: "Student is already enrolled in this course roster"
            });
        }
        if (err.code === '22001') {
            return res.status(400).json({
                error: "Input exceeds maximum allowed length"
            });
        }
        console.error(err.message);
        return res.status(500).json({ error: "Database connection failed" });
    }
});

// POST route for bulk adding a roster to a course via parsed CSV JSON
app.post('/courses/:course_id/sections/:section_number/roster/bulk', async (req, res) => {
    try {
        const cleanCourseID = req.params.course_id.replace(/\s+/g, '').toUpperCase();
        const cleanSectionNumber = req.params.section_number.replace(/\s+/g, '');
        
        const { students } = req.body || {};

        if (!cleanCourseID || cleanCourseID.length > 20) {
            return res.status(400).json({
                error: "course_id must be a non-empty string up to 20 characters"
            });
        }
        if (!/^\d{3}$/.test(cleanSectionNumber)) {
            return res.status(400).json({
                error: "section_number must be a 3-digit number (e.g., 001)"
         });
        }

        if (!Array.isArray(students) || students.length === 0) {
            return res.status(400).json({
                error: "students must be a non-empty array"
            });
        }

        // Validate each student object in the array and remove duplicates
        const uniqueStudents = new Map();

        for (let i = 0; i < students.length; i++) {
            const entry = students[i];

            if (
                !entry ||
                typeof entry.UK_ID !== 'string' || !entry.UK_ID.trim() ||
                typeof entry.first_name !== 'string' || !entry.first_name.trim() ||
                typeof entry.last_name !== 'string' || !entry.last_name.trim() ||
                typeof entry.linkblue_id !== 'string' || !entry.linkblue_id.trim()
            ) {
                return res.status(400).json({
                    error: `Invalid student entry at index ${i}. All fields are required and must be non-empty strings.`
                });
            }

            const cleanUKID = entry.UK_ID.replace(/\s+/g, '');
            const cleanFirstName = entry.first_name.trim();
            const cleanLastName = entry.last_name.trim();
            const cleanLinkblueID = entry.linkblue_id.replace(/\s+/g, '').toUpperCase();

            uniqueStudents.set(cleanUKID, {
                UK_ID: cleanUKID,
                first_name: cleanFirstName,
                last_name: cleanLastName,
                linkblue_id: cleanLinkblueID
            });
        }

        //split uniqueStudents into parallel arrays and run the BEGIN/COMMIT transaction
        const firstNames = [];
        const lastNames = [];
        const UK_IDs = [];
        const linkblue_IDs = [];

        for (const student of uniqueStudents.values()) {
            firstNames.push(student.first_name);
            lastNames.push(student.last_name);
            UK_IDs.push(student.UK_ID);
            linkblue_IDs.push(student.linkblue_id);
        }

        const client = await pool.connect();

        try {
            await client.query('BEGIN');

            // insert students into the students table and retrieve primary keys
            const studentUpsertResult = await client.query(
                `INSERT INTO students (first_name, last_name, UK_ID, linkblue_id)
                 SELECT * FROM UNNEST($1::varchar[], $2::varchar[], $3::varchar[], $4::varchar[])
                 ON CONFLICT (UK_ID) DO UPDATE SET
                    first_name = EXCLUDED.first_name,
                    last_name = EXCLUDED.last_name,
                    linkblue_id = EXCLUDED.linkblue_id
                 RETURNING id`,
                 [firstNames, lastNames, UK_IDs, linkblue_IDs]
            );
            const studentIDs = studentUpsertResult.rows.map(row => row.id);
            // bulk insert into course_rosters
            const rosterInsertResult = await client.query(
                `INSERT INTO course_rosters (course_id, section_number, student_id)
                 SELECT $1, $2, unnest($3::int[])
                 ON CONFLICT (course_id, section_number, student_id) DO NOTHING
                 RETURNING *`,
                 [cleanCourseID, cleanSectionNumber, studentIDs]
            );

            await client.query('COMMIT');

            return res.status(201).json({
                message: "Bulk roster added successfully",
                course_id: cleanCourseID,
                section_number: cleanSectionNumber,
                added_students: rosterInsertResult.rows.length,
                total_students_processed: uniqueStudents.size
            });
        }catch (txErr) {
            await client.query('ROLLBACK');

            if (txErr.code === '23505') {
                return res.status(409).json({
                    error: "Duplicate linkblue_id conflict detected between different UK_IDs"
                });
            }
            if (txErr.code === '22001') {
                return res.status(400).json({
                    error: "One or more fields exceed the maximum allowed column length"
                });
            }
            throw txErr; // Pass unexpected DB errors to the outer catch block
        } finally {
            client.release();
        }
    } catch (err) {
        console.error(err.message);
        return res.status(500).json({ error: "Database connection failed" });
    }
});

// POST route for creating a new attendance session and pre-populating Absent records for the section roster
app.post('/attendance_sessions', async (req, res) => {
    try {
        // Pull attendance session data from the request body (default duration: 15 seconds)
        const { course_id, section_number, duration = 15, qr_owner_key, qr_session_id } = req.body || {};
        const verified = qr_owner_key !== undefined || qr_session_id !== undefined;
        if (verified && (typeof qr_owner_key !== 'string' || !ownerPattern.test(qr_owner_key) ||
            typeof qr_session_id !== 'string' || !sessionPattern.test(qr_session_id))) {
            return res.status(400).json({ error: "Verified sessions require a valid display ID and key." });
        }

        // Validate course_id and section_number types before sanitizing
        if (typeof course_id !== 'string' || !course_id.trim()) {
            return res.status(400).json({
                error: "course_id is required and must be a non-empty string"
            });
        }

        if (typeof section_number !== 'string' || !section_number.trim()) {
            return res.status(400).json({
                error: "section_number is required and must be a 3-digit string (e.g., 001)"
            });
        }

        const cleanCourseId = course_id.replace(/\s+/g, '').toUpperCase();
        const cleanSectionNumber = section_number.replace(/\s+/g, '');

        if (cleanCourseId.length > 20) {
            return res.status(400).json({
                error: "course_id must be up to 20 characters"
            });
        }

        if (!/^\d{3}$/.test(cleanSectionNumber)) {
            return res.status(400).json({
                error: "section_number must be a 3-digit number (e.g., 001)"
            });
        }

        // Validate duration is a finite positive number
        if (typeof duration !== 'number' || !Number.isFinite(duration) || duration <= 0) {
            return res.status(400).json({
                error: "duration must be a positive number"
            });
        }

        const session_id = verified ? qr_session_id : crypto.randomUUID();
        const client = await pool.connect();

        try {
            await client.query('BEGIN');

            // Serialize retries for the same verified display ID.
            if (verified) {
                await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [session_id]);
                const { rows: [existing] } = await client.query(
                    `SELECT s.*, q.owner_hash = $2 AS same_owner
                     FROM attendance_sessions s JOIN attendance_qr q USING (session_serial_id)
                     WHERE s.session_id = $1`,
                    [session_id, hash(qr_owner_key)]
                );
                if (existing) {
                    await client.query('COMMIT');
                    if (!existing.same_owner) return res.status(409).json({ error: "This display ID is already in use." });
                    const { same_owner, ...session } = existing;
                    return res.json(session);
                }
            }

            // 1. Fetch all students enrolled in this course and section
            const rosterResult = await client.query(
                `SELECT student_id
                 FROM course_rosters
                 WHERE course_id = $1 AND section_number = $2`,
                [cleanCourseId, cleanSectionNumber]
            );

            if (rosterResult.rows.length === 0) {
                await client.query('ROLLBACK');
                return res.status(404).json({
                    error: "No students enrolled in the roster for this course and section"
                });
            }

            // 2. Create the attendance session
            const sessionResult = await client.query(
                `INSERT INTO attendance_sessions (course_id, section_number, session_id, expires_at)
                 VALUES ($1, $2, $3, CURRENT_TIMESTAMP + make_interval(secs => $4))
                 RETURNING *`,
                [cleanCourseId, cleanSectionNumber, session_id, duration]
            );

            const session = sessionResult.rows[0];
            if (verified) {
                await client.query(
                    'INSERT INTO attendance_qr (session_serial_id, owner_hash) VALUES ($1, $2)',
                    [session.session_serial_id, hash(qr_owner_key)]
                );
            }
            const studentIDs = rosterResult.rows.map(row => row.student_id);

            // 3. Generate a guaranteed-unique 8-character uppercase hex reference_code per student
            const codeSet = new Set();
            while (codeSet.size < studentIDs.length) {
                codeSet.add(crypto.randomBytes(4).toString('hex').toUpperCase());
            }
            const referenceCodes = Array.from(codeSet);

            // 4. Bulk pre-populate attendance_records (status defaults to 'Absent', timestamp to NULL)
            await client.query(
                `INSERT INTO attendance_records (session_serial_id, student_id, reference_code)
                 SELECT $1, UNNEST($2::int[]), UNNEST($3::varchar[])`,
                [session.session_serial_id, studentIDs, referenceCodes]
            );

            await client.query('COMMIT');

            return res.status(201).json({
                ...session,
                enrolled_count: studentIDs.length
            });
        } catch (txErr) {
            await client.query('ROLLBACK');

            if (txErr.code === '23505') {
                return res.status(409).json({
                    error: "A unique constraint conflict occurred while creating the session or attendance records"
                });
            }
            if (txErr.code === '22001') {
                return res.status(400).json({
                    error: "Input exceeds maximum allowed length"
                });
            }
            throw txErr;
        } finally {
            client.release();
        }
    } catch (err) {
        console.error(err.message);
        return res.status(500).json({ error: "Database connection failed" });
    }
});
// POST route for updating a student's pre-populated attendance record on check-in
app.post('/attendance_records', async (req, res) => {
    try {
        // Pull check-in data from the request body
        const { session_id, UK_ID, override = false, notes = null } = req.body || {};

        if (
            typeof UK_ID !== 'string' || !UK_ID.trim() ||
            typeof session_id !== 'string' || !session_id.trim()
        ) {
            return res.status(400).json({
                error: "session_id and UK_ID are required and must be non-empty strings"
            });
        }

        if (notes !== null && (typeof notes !== 'string' || notes.length > 255)) {
            return res.status(400).json({
                error: "notes must be a string up to 255 characters"
            });
        }

        if (typeof override !== 'boolean') {
            return res.status(400).json({
                error: "override must be a boolean"
            });
        }

        // Sanitize inputs to match lookup standards
        const cleanSessionId = session_id.replace(/\s+/g, '');
        const cleanUKID = UK_ID.replace(/\s+/g, '');
        const cleanNotes = notes ? notes.trim() || null : null;

        // Look up the session's internal session_serial_id; bypass expiration only for override requests
        const sessionQuery = override
            ? "SELECT session_serial_id FROM attendance_sessions WHERE session_id = $1"
            : `SELECT s.session_serial_id FROM attendance_sessions s
               WHERE s.session_id = $1 AND s.expires_at > CURRENT_TIMESTAMP AND s.closed_at IS NULL
                 AND NOT EXISTS (SELECT 1 FROM attendance_qr q WHERE q.session_serial_id = s.session_serial_id)`;

        const sessionCheck = await pool.query(sessionQuery, [cleanSessionId]);

        if (sessionCheck.rows.length === 0) {
            return res.status(400).json({
                error: override
                    ? "Attendance session does not exist."
                    : "Attendance session does not exist or has expired."
            });
        }

        const sessionSerialId = sessionCheck.rows[0].session_serial_id;

        // Look up the student's internal id using their UK_ID
        const studentCheck = await pool.query(
            "SELECT id FROM students WHERE UK_ID = $1",
            [cleanUKID]
        );

        if (studentCheck.rows.length === 0) {
            return res.status(404).json({
                error: "Student not found with the provided UK_ID."
            });
        }

        const studentId = studentCheck.rows[0].id;

        // Verify the student has a pre-populated record for this session and hasn't already checked in
        const existingRecordCheck = await pool.query(
            "SELECT status FROM attendance_records WHERE session_serial_id = $1 AND student_id = $2",
            [sessionSerialId, studentId]
        );

        if (existingRecordCheck.rows.length === 0) {
            return res.status(404).json({
                error: "Student is not enrolled in the roster for this attendance session."
            });
        }

        if (existingRecordCheck.rows[0].status !== 'Absent') {
            return res.status(409).json({
                error: "Student has already checked in or has a pending override request for this session."
            });
        }


        const newStatus = override ? 'Pending' : 'Present';

        // Update the pre-populated attendance record (AND status = 'Absent' guards against simultaneous requests)
        const result = await pool.query(
            `UPDATE attendance_records
             SET status = $1, timestamp = CURRENT_TIMESTAMP, notes = $2
             WHERE session_serial_id = $3 AND student_id = $4 AND status = 'Absent'
             RETURNING *`,
            [newStatus, cleanNotes, sessionSerialId, studentId]
        );

        if (result.rows.length === 0) {
            return res.status(409).json({
                error: "Student has already checked in or has a pending override request for this session."
            });
        }

        // Return 200 OK with the updated attendance record (including pre-assigned reference_code)
        return res.status(200).json(result.rows[0]);
    } catch (err) {
        if (err.code === '23505') {
            return res.status(409).json({
                error: "A conflict occurred while updating this attendance record."
            });
        }
        if (err.code === '22001') {
            return res.status(400).json({
                error: "Input exceeds maximum allowed length."
            });
        }
        console.error(err.message);
        return res.status(500).json({ error: "Database connection failed" });
    }
});

// patch route for override requests

app.patch('/attendance_records/:reference_code', async (req, res) => {

    try {

        const cleanReferenceCode = req.params.reference_code.replace(/\s+/g, '').toUpperCase()
        const { action, notes = null } = req.body || {};
        
        if (!cleanReferenceCode || cleanReferenceCode.length > 50) {
            return res.status(400).json({
                error: "reference_code must be a non-empty string up to 50 characters"
            });
        }

        if (typeof action !== 'string') {
            return res.status(400).json({
                error: "action is required and must be 'approve' or 'reject'"
            });
        }

        const cleanAction = action.trim().toLowerCase();
        if (cleanAction !== 'approve' && cleanAction !== 'reject') {
            return res.status(400).json({
                error: "action must be either 'approve' or 'reject'"
            });
        }

        if (notes !== null && (typeof notes !== 'string' || notes.length > 255)) {
            return res.status(400).json({
                error: "notes must be a string up to 255 characters"
            });
        }

        const cleanNotes = typeof notes === 'string' ?  (notes.trim() || null) : null;

        // verify record exists and is in pending review

        const existingCheck = await pool.query(
            "SELECT status FROM attendance_records WHERE reference_code = $1",
            [cleanReferenceCode]
        );

        if (existingCheck.rows.length === 0) {
            return res.status(404).json({
                error: "No attendance record found for this reference code"
            });
        }

        if (existingCheck.rows[0].status !== 'Pending') {
            return res.status(409).json({
                error: `Only 'Pending' records can be reviewed (current status: '${existingCheck.rows[0].status}')`
            });
        }
        // Approve keeps timestamp and sets status to Present, Reject clears timestamp and sets status to Absent
        const updateQuery = cleanAction === 'approve'
            ? `UPDATE attendance_records
               SET status = 'Present',
                   notes = COALESCE($1, notes)
               WHERE reference_code = $2 AND status = 'Pending'
               RETURNING *`
            : `UPDATE attendance_records
               SET status = 'Absent',
                   timestamp = NULL,
                   notes = COALESCE($1, notes)
               WHERE reference_code = $2 AND status = 'Pending'
               RETURNING *`;
        
        const result = await pool.query(updateQuery, [cleanNotes, cleanReferenceCode]);

        if (result.rows.length === 0) {
            return res.status(409).json({
                error: "This attendance request has already been reviewed"
            })
        }
        return res.status(200).json(result.rows[0]);
    } catch (err) {
        if (err.code === '22001') {
            return res.status(400).json({
                error: "Input exceeds max length"
            })
        }
        console.error(err.message);
        return res.status(500).json({
            error: "Database connection failed"
        });
    }
})
// PATCH route for renaming a course_id and/or section_number across rosters and sessions
app.patch('/courses/:course_id/sections/:section_number', async (req, res) => {
    try {
        const cleanCourseID = req.params.course_id.replace(/\s+/g, '').toUpperCase();
        const cleanSectionNumber = req.params.section_number.replace(/\s+/g, '');

        if (!cleanCourseID || cleanCourseID.length > 20) {
            return res.status(400).json({
                error: "course_id must be a non-empty string up to 20 characters"
            });
        }
        if (!/^\d{3}$/.test(cleanSectionNumber)) {
            return res.status(400).json({
                error: "section_number must be a 3-digit number (e.g., 001)"
            });
        }

        const { new_course_id, new_section_number } = req.body || {};

        if (new_course_id === undefined && new_section_number === undefined) {
            return res.status(400).json({
                error: "Provide at least one of new_course_id or new_section_number"
            });
        }

        // Default to existing values when only one field is supplied
        let targetCourseID = cleanCourseID;
        let targetSectionNumber = cleanSectionNumber;

        if (new_course_id !== undefined) {
            if (typeof new_course_id !== 'string' || !new_course_id.trim()) {
                return res.status(400).json({
                    error: "new_course_id must be a non-empty string"
                });
            }
            targetCourseID = new_course_id.replace(/\s+/g, '').toUpperCase();
            if (targetCourseID.length > 20) {
                return res.status(400).json({
                    error: "new_course_id must be up to 20 characters"
                });
            }
        }

        if (new_section_number !== undefined) {
            if (typeof new_section_number !== 'string' || !new_section_number.trim()) {
                return res.status(400).json({
                    error: "new_section_number must be a 3-digit string (e.g., 001)"
                });
            }
            targetSectionNumber = new_section_number.replace(/\s+/g, '');
            if (!/^\d{3}$/.test(targetSectionNumber)) {
                return res.status(400).json({
                    error: "new_section_number must be a 3-digit number (e.g., 001)"
                });
            }
        }

        if (targetCourseID === cleanCourseID && targetSectionNumber === cleanSectionNumber) {
            return res.status(400).json({
                error: "New course_id and section_number are identical to the current values"
            });
        }

        const client = await pool.connect();

        try {
            await client.query('BEGIN');

            // Block rename if the target course/section already exists in either table
            const conflictCheck = await client.query(
                `SELECT 1 FROM course_rosters WHERE course_id = $1 AND section_number = $2
                 UNION ALL
                 SELECT 1 FROM attendance_sessions WHERE course_id = $1 AND section_number = $2
                 LIMIT 1`,
                [targetCourseID, targetSectionNumber]
            );

            if (conflictCheck.rows.length > 0) {
                await client.query('ROLLBACK');
                return res.status(409).json({
                    error: `Target course ${targetCourseID} section ${targetSectionNumber} already exists`
                });
            }

            // Update course_rosters and attendance_sessions atomically
            const rosterUpdate = await client.query(
                `UPDATE course_rosters
                 SET course_id = $1, section_number = $2
                 WHERE course_id = $3 AND section_number = $4`,
                [targetCourseID, targetSectionNumber, cleanCourseID, cleanSectionNumber]
            );

            const sessionUpdate = await client.query(
                `UPDATE attendance_sessions
                 SET course_id = $1, section_number = $2
                 WHERE course_id = $3 AND section_number = $4`,
                [targetCourseID, targetSectionNumber, cleanCourseID, cleanSectionNumber]
            );

            // 3. If neither table had matching rows, the source course/section doesn't exist
            if (rosterUpdate.rowCount === 0 && sessionUpdate.rowCount === 0) {
                await client.query('ROLLBACK');
                return res.status(404).json({
                    error: `No roster or sessions found for ${cleanCourseID} section ${cleanSectionNumber}`
                });
            }

            await client.query('COMMIT');

            return res.status(200).json({
                message: "Course section updated successfully",
                previous: {
                    course_id: cleanCourseID,
                    section_number: cleanSectionNumber
                },
                current: {
                    course_id: targetCourseID,
                    section_number: targetSectionNumber
                },
                updated_roster_rows: rosterUpdate.rowCount,
                updated_session_rows: sessionUpdate.rowCount
            });
        } catch (txErr) {
            await client.query('ROLLBACK');

            if (txErr.code === '23505') {
                return res.status(409).json({
                    error: `Target course ${targetCourseID} section ${targetSectionNumber} already exists`
                });
            }
            if (txErr.code === '22001') {
                return res.status(400).json({
                    error: "Input exceeds maximum allowed length"
                });
            }
            throw txErr;
        } finally {
            client.release();
        }
    } catch (err) {
        console.error(err.message);
        return res.status(500).json({ error: "Internal server error" });
    }
});
// DELETE routes

// DELETE route for removing a student by UK_ID
app.delete('/students/:UK_ID', async(req,res) => {
    try {
        const UK_ID = req.params.UK_ID.replace(/\s+/g, '');
        // execution of the request
        const result = await pool.query(
            "DELETE FROM students WHERE UK_ID = $1 RETURNING *",
            [UK_ID]
        );
        // Check if student can be found
        if (result.rows.length === 0) {
            return res.status(404).json({ error: "Student not found" });
        }
        // return query request
        res.json({ message: "Student deleted successfully", student: result.rows[0] });
    } catch (err) {
        console.error(err.message);
        res.status(500).json({error: "Database connection failed"});
    }
});

// DELETE route for removing an attendance session
app.delete('/attendance_sessions/:session_id', async(req, res) => {
    try {
        const session_id = req.params.session_id.replace(/\s+/g, '');
        // execution of the request
        const result = await pool.query(
            "DELETE FROM attendance_sessions WHERE session_id = $1 RETURNING *",
            [session_id]
        );
        // Check if session can be found
        if (result.rows.length === 0) {
            return res.status(404).json({ error: "Session not found" });
        }
        // return query request
        res.json({ message: "Session deleted successfully", session: result.rows[0] });
    } catch (err) {
        console.error(err.message);
        res.status(500).json({error: "Database connection failed"});
    }
});

// DELETE route for removing a specific attendance record by reference_code
app.delete('/attendance_records/:reference_code', async(req, res) => {
    try {
        const reference_code = req.params.reference_code.replace(/\s+/g, '').toUpperCase();
        // execution of the request
        const result = await pool.query(
            `DELETE FROM attendance_records WHERE reference_code = $1 RETURNING *`,
            [reference_code]
        );
        // Check if the record can be found
        if (result.rows.length === 0) {
            return res.status(404).json({ error: "Check-in record not found for this reference code" });
        }
        // return query request
        res.json({ message: "Student check-in removed", deletedRecord: result.rows[0] });
    } catch (err) {
        console.error(err.message);
        res.status(500).json({error: "Database connection failed"});
    }
});

//DELETE route for removing a student from a course roster
app.delete('/courses/:course_id/sections/:section_number/roster/:UK_ID', async(req, res) => {
    try {
        const cleanCourseID = req.params.course_id.replace(/\s+/g, '').toUpperCase();
        const cleanSectionNumber = req.params.section_number.replace(/\s+/g, '');
        const cleanUKID = req.params.UK_ID.replace(/\s+/g, '');
        // execution of the request
        const result = await pool.query(
            `DELETE FROM course_rosters 
             WHERE course_id = $1 AND section_number = $2 AND student_id = (SELECT id FROM students WHERE UK_ID = $3)
             RETURNING *`,
            [cleanCourseID, cleanSectionNumber, cleanUKID]
        );
        // Check if the student was found in the course roster
        if (result.rows.length === 0) {
            return res.status(404).json({ error: "Student not found in the specified course roster" });
        }
        // return query request
        res.json({ message: "Student removed from course roster", removedEntry: result.rows[0] });
    } catch (err) {
        console.error(err.message);
        res.status(500).json({error: "Database connection failed"});
    }
});

// catch-all for unmatched routes, returns a JSON instead of the default HTML 404 page
app.use((req, res) => {
    res.status(404).json({ 
        error: `Route ${req.method} ${req.originalUrl} not found` 
    });
});

// Global error handler for unexpected errors (oversized payloads, unhandled errors, etc.)
app.use((err, req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
        return res.status(400).json({ error: "Invalid JSON payload" });
    }
    if (err.type === 'entity.too.large') {
        return res.status(413).json({ error: "Payload exceeds the 1MB limit" });
    }
    console.error(err.message);
    return res.status(500).json({ error: "Internal server error" });
});

// Start the server and listen on port 9000
app.listen(9000, () => {
    console.log("=== SERVER RUNNING ON PORT 9000 ===");
});