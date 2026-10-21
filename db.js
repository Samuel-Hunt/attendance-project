const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
     "host": "localhost",
     "port": 5432,
     "user": "postgres",
     "password": process.env.POSTGRES_PASSWORD,
     "database": "CS498",
     "max": 20,
     "idleTimeoutMillis": 30000,
})

module.exports = pool;