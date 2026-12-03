CREATE TABLE IF NOT EXISTS students (
    id SERIAL PRIMARY KEY,
    first_name VARCHAR(50) NOT NULL,
    last_name VARCHAR(50) NOT NULL,
    UK_ID VARCHAR(20) UNIQUE NOT NULL,
    linkblue_id VARCHAR(20) UNIQUE NOT NULL
);

CREATE TABLE IF NOT EXISTS course_rosters (
    roster_id SERIAL PRIMARY KEY,
    course_id VARCHAR(20) NOT NULL,
    section_number VARCHAR(3) NOT NULL,
    student_id INT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    CONSTRAINT unique_course_section_student UNIQUE (course_id, section_number, student_id)
);

CREATE TABLE IF NOT EXISTS attendance_sessions (
    session_serial_id SERIAL PRIMARY KEY,
    course_id VARCHAR(20) NOT NULL,
    section_number VARCHAR(3) NOT NULL,
    session_date DATE DEFAULT CURRENT_DATE,
    duration_minutes INT DEFAULT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    closed_at TIMESTAMPTZ DEFAULT NULL,
    session_id VARCHAR(50) UNIQUE NOT NULL,
    owner_token_hash TEXT DEFAULT NULL,
    qr_token_hash TEXT DEFAULT NULL,
    qr_expires_at TIMESTAMPTZ DEFAULT NULL
);

CREATE TABLE IF NOT EXISTS attendance_records (
    record_id SERIAL PRIMARY KEY,
    session_serial_id INT NOT NULL REFERENCES attendance_sessions(session_serial_id) ON DELETE CASCADE,
    student_id INT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    reference_code VARCHAR(50) UNIQUE NOT NULL,
    status VARCHAR(10) NOT NULL DEFAULT 'Absent' CHECK (status IN ('Absent', 'Pending', 'Present')),
    device_id VARCHAR(30) DEFAULT NULL,
    timestamp TIMESTAMPTZ DEFAULT NULL,
    notes TEXT DEFAULT NULL,
    CONSTRAINT unique_student_session UNIQUE (session_serial_id, student_id),
    CONSTRAINT unique_device_session UNIQUE (session_serial_id, device_id)
);