/* Server setup */
// import connection pool, path, express
const express = require('express');
const path = require('path');
const pool = require('./db');

// intialise app
const app = express();

// parse JSON payloads, then static files
app.use(express.json());
app.use(express.static(path.join(__dirname, 'frontend', 'public')));  // Change __dirname if server.js is moved


/* API Routes */
// GET route 
app.get('/students/:id', async(req,res) => {
    // Error handling
    try {
        // pulling id out of URL
        const student_ID = req.params.id
        // execution of the request
        const result = await pool.query(
            "SELECT * FROM students WHERE student_id = $1",
            [student_ID]
        );

        // return query request
        res.json(result.rows);


    } catch (err) {
        // if an error occurs with the databse or query, catch the error
        console.error(err.message);
        res.status(500).json({error: "Database connection failed"});
    }
});
// GET route for attendance_sessions by course_id
app.get('/courses/:course_id/sessions', async(req,res) => {
    // Error handling
    try {
        // pulling id out of URL
        const course_ID = req.params.course_id
        // execution of the request
        const result = await pool.query(
            "SELECT * FROM attendance_sessions WHERE course_id = $1",
            [course_ID]
        );

        // return query request
        res.json(result.rows);


    } catch (err) {
        // if an error occurs with the databse or query, catch the error
        console.error(err.message);
        res.status(500).json({error: "Database connection failed"});
    }
});
// GET route for attendance records by student_id
app.get('/students/:id/records', async(req,res) => {
    // Error handling
    try {
        // pulling id out of URL
        const student_ID = req.params.id
        // execution of the request
        const result = await pool.query(
            "SELECT * FROM attendance_records WHERE student_id = (SELECT id FROM students WHERE student_id = $1)",
            [student_ID]
        );

        // return query request
        res.json(result.rows);


    } catch (err) {
        // if an error occurs with the databse or query, catch the error
        console.error(err.message);
        res.status(500).json({error: "Database connection failed"});
    }
});

//POST route for adding a new student to the database
app.post('/students', async(req,res) => {
    try {
        // pulling student data from the request body
        const { student_id, first_name, last_name, uk_id } = req.body;

        // Validate student information before saving
        if (
            typeof student_id !== 'string' ||
            typeof first_name !== 'string' ||
            typeof last_name !== 'string' ||
            typeof uk_id !== 'string' ||
            !student_id.trim() ||
            !first_name.trim() ||
            !last_name.trim() ||
            !uk_id.trim()
        ) {
            return res.status(400).json({
                error: "All student fields are required and must be non-empty strings"
            });
        }
        // execution of the request
        const result = await pool.query(
            "INSERT INTO students (first_name, last_name, student_id, uk_id) VALUES ($1, $2, $3, $4) RETURNING *",
            [first_name, last_name, student_id, uk_id]
        );
        // return query request
        res.json(result.rows[0]);
        // if an error occurs with the databse or query, catch the error
    } catch (err) {
        console.error(err.message);
        res.status(500).json({error: "Database connection failed"});
    }
});

app.post('/attendance_sessions', async(req,res) => {
    try {
        // pulling attendance session data from the request body
        const { course_id } = req.body;

        // Validate course_id before saving
        if (typeof course_id !== 'string' || !course_id.trim()) {
            return res.status(400).json({ 
                error: "course_id is required and must be a non-empty string" 
            });
        }
        // execution of the request
        const result = await pool.query(
            "INSERT INTO attendance_sessions (course_id, expires_at) VALUES ($1, CURRENT_TIMESTAMP + INTERVAL '15 seconds') RETURNING *",
            [course_id]
        );
        // return query request
        res.json(result.rows[0]);
        // if an error occurs with the databse or query, catch the error
    } catch (err) {
        console.error(err.message);
        res.status(500).json({error: "Database connection failed"});
    }
});

app.post('/attendance_records', async(req,res) => {
    try {
        // pulling attendance record data from the request body
        const { session_id, student_id, device_id } = req.body;
        // Validate check-in data before saving
        if (
            typeof session_id !== 'number' || 
            typeof student_id !== 'string' || !student_id.trim() ||
            typeof device_id !== 'string' || !device_id.trim()
        ) {
            return res.status(400).json({ 
                error: "Invalid check-in data provided. session_id must be a number, and student_id/device_id must be strings." 
            });
        }
        // Check that the attendance session exists and has not expired
        const sessionCheck = await pool.query(
          "SELECT session_id FROM attendance_sessions WHERE session_id = $1 AND expires_at > CURRENT_TIMESTAMP",
          [session_id]
        );
        
        if (sessionCheck.rows.length === 0) {
          return res.status(400).json({
            error: "Attendance session does not exist or has expired"
          });
    }
        // execution of the request
        const result = await pool.query(
            "INSERT INTO attendance_records (session_id, student_id, device_id) VALUES ($1, (SELECT id FROM students WHERE student_id = $2), $3) RETURNING *",
            [session_id, student_id, device_id]
        );
        // return query request
        res.json(result.rows[0]);
        // if an error occurs with the databse or query, catch the error
    } catch (err) {
        console.error(err.message);
        res.status(500).json({error: "Database connection failed"});
    }
});






app.listen(9000, () => {
    console.log("Server is running on port 9000");
});

