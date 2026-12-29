// PostgreSQL connection import
const { Pool } = require("pg");

// Database connection create
const pool = new Pool({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_NAME,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT
});

// Export database connection
module.exports = pool;