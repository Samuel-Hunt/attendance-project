CREATE TABLE IF NOT EXISTS students (
    id SERIAL PRIMARY KEY,
    first_name VARCHAR(50) NOT NULL,
    last_name VARCHAR(50) NOT NULL,
    UK_ID VARCHAR(20) UNIQUE NOT NULL,
    linkblue_id VARCHAR(20) UNIQUE NOT NULL
);

CREATE TABLE IF NOT EXISTS attendance_sessions (
   session_serial_id SERIAL PRIMARY KEY,
   course_id VARCHAR(20) NOT NULL,
   expires_at TIMESTAMP NOT NULL,
   created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
   session_id VARCHAR(36) UNIQUE NOT NULL
);

CREATE TABLE IF NOT EXISTS attendance_records (
    record_id SERIAL PRIMARY KEY,
    session_serial_id INT NOT NULL REFERENCES attendance_sessions(session_serial_id) ON DELETE CASCADE,
    student_id INT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    reference_code VARCHAR(20) UNIQUE NOT NULL,
    device_id VARCHAR(30) NOT NULL,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_student_session UNIQUE (session_serial_id, student_id)
);  


/*
    new table for rosters
    reference to the students table for student information,
    when new session is generated, it will create a reference code for each studnet in the roster. 
    with each student, there will be an attendance status: Present,Absent, Pending
/*