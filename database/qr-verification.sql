CREATE TABLE IF NOT EXISTS attendance_qr (
    session_serial_id INTEGER PRIMARY KEY REFERENCES attendance_sessions(session_serial_id) ON DELETE CASCADE,
    owner_hash TEXT NOT NULL,
    slot BIGINT,
    current_hash TEXT,
    previous_hash TEXT
);
