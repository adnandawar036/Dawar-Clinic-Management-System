// PostgreSQL connection import
const { Pool } = require("pg");

let poolConfig;

// Neon database connection
if (process.env.DATABASE_URL) {

    poolConfig = {
        connectionString: process.env.DATABASE_URL
    };

    console.log("Using Neon PostgreSQL Database");

} else {

    // Local PostgreSQL connection
    const requiredVariables = [
        "DB_USER",
        "DB_HOST",
        "DB_NAME",
        "DB_PASSWORD"
    ];

    const missingVariables = requiredVariables.filter(
        variable => !process.env[variable]
    );

    if (missingVariables.length > 0) {
        throw new Error(
            `Missing database variables: ${missingVariables.join(", ")}`
        );
    }

    poolConfig = {
        user: process.env.DB_USER,
        host: process.env.DB_HOST,
        database: process.env.DB_NAME,
        password: process.env.DB_PASSWORD,
        port: Number(process.env.DB_PORT || 5432)
    };

    console.log("Using Local PostgreSQL Database");
}

// Create database connection pool
const pool = new Pool(poolConfig);

// Handle database errors
pool.on("error", (error) => {
    console.error("Unexpected Database Error:", error.message);
});

// Export database connection
module.exports = pool;