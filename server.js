
// import connection pool and express
const express = require('express');
const pool = require('./db');
// intialise app
const app = express();

// parse JSON payloads
app.use(express.json());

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









app.listen(9000, () => {
    console.log("Server is running on port 9000");
});

