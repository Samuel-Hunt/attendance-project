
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

app.get('/attendance_sessions/:id', async(req,res) => {
    // Error handling
    try {
        // pulling id out of URL
        const session_ID = req.params.id
        // execution of the request
        const result = await pool.query(
            "SELECT * FROM attendance_sessions WHERE session_id = $1",
            [session_ID]
        );

        // return query request
        res.json(result.rows);


    } catch (err) {
        // if an error occurs with the databse or query, catch the error
        console.error(err.message);
        res.status(500).json({error: "Database connection failed"});
    }
});

app.get('/attendance_records/:id', async(req,res) => {
    // Error handling
    try {
        // pulling id out of URL
        const record_ID = req.params.id
        // execution of the request
        const result = await pool.query(
            "SELECT * FROM attendance_records WHERE record_id = $1",
            [record_ID]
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

