import { Pool } from "pg";

const pool = new Pool({
  user: "sabrmed",
  host: "localhost",
  database: "snip", // Explicitly specify the database
  port: 5432,
  ssl:
    process.env.NODE_ENV === "production"
      ? { rejectUnauthorized: false }
      : false,
});

// Test the connection
pool.on("connect", () => {
  console.log("🐘 Connected to PostgreSQL database");
});

pool.on("error", (err) => {
  console.error("💥 PostgreSQL connection error:", err);
});

export default pool;
