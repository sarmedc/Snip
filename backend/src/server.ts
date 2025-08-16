import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import dotenv from "dotenv";
import pool from "./database"; // Import database connection
import { UrlModel } from "./models/Url";
import { ClickModel } from "./models/Click";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 8000;

// Middleware
app.use(helmet());
app.use(cors());
app.use(morgan("combined"));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Test database connection on startup
async function testDatabaseConnection() {
  try {
    const result = await pool.query("SELECT NOW()");
    console.log("🐘 Database connected successfully:", result.rows[0].now);
  } catch (error) {
    console.error("💥 Database connection failed:", error);
    process.exit(1); // Exit if database connection fails
  }
}

// Utility function to generate random short codes
function generateShortCode(length: number = 6): string {
  const chars =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let result = "";
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

// Routes
app.get("/api/health", async (req, res) => {
  try {
    const dbResult = await pool.query("SELECT NOW()");
    res.json({
      status: "OK",
      message: "Server is running!",
      database: "Connected",
      timestamp: dbResult.rows[0].now,
    });
  } catch (error) {
    res.status(500).json({
      status: "ERROR",
      message: "Database connection failed",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
});

// Add this route for debugging
app.get("/api/debug", async (req, res) => {
  try {
    // Check what database we're actually connected to
    const dbResult = await pool.query("SELECT current_database()");

    // List all tables in this database
    const tablesResult = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
    `);

    res.json({
      currentDatabase: dbResult.rows[0].current_database,
      tables: tablesResult.rows.map((row) => row.table_name),
      connectionString: process.env.DATABASE_URL?.replace(/:[^:@]+@/, ":***@"), // Hide password
    });
  } catch (error) {
    res
      .status(500)
      .json({
        error: error instanceof Error ? error.message : "Unknown error",
      });
  }
});

// Shorten URL endpoint
app.post("/api/shorten", async (req, res) => {
  try {
    const { url, customCode } = req.body;

    // Validate URL
    if (!url || typeof url !== "string") {
      return res.status(400).json({ error: "Valid URL is required" });
    }

    // Basic URL validation
    try {
      new URL(url);
    } catch {
      return res.status(400).json({ error: "Invalid URL format" });
    }

    let shortCode = customCode;

    // Generate short code if not provided
    if (!shortCode) {
      do {
        shortCode = generateShortCode();
      } while (await UrlModel.shortCodeExists(shortCode));
    } else {
      // Check if custom code already exists
      if (await UrlModel.shortCodeExists(shortCode)) {
        return res.status(400).json({ error: "Custom code already exists" });
      }
    }

    // Create URL record
    const urlRecord = await UrlModel.create({
      original_url: url,
      short_code: shortCode,
      custom_code: !!customCode,
    });

    res.json({
      success: true,
      data: {
        id: urlRecord.id,
        originalUrl: urlRecord.original_url,
        shortCode: urlRecord.short_code,
        shortUrl: `${req.protocol}://${req.get("host")}/${
          urlRecord.short_code
        }`,
        createdAt: urlRecord.created_at,
      },
    });
  } catch (error) {
    console.error("Error shortening URL:", error);
    res.status(500).json({
      error: "Internal server error",
      message: error instanceof Error ? error.message : "Unknown error",
    });
  }
});

// Get all URLs (for dashboard later)
app.get("/api/urls", async (req, res) => {
  try {
    console.log("🔍 Fetching URLs from database..."); // Add this

    const query = `
      SELECT id, original_url, short_code, clicks_count, created_at 
      FROM urls 
      WHERE is_active = true 
      ORDER BY created_at DESC 
      LIMIT 50
    `;

    console.log("🔍 Running query:", query); // Add this
    const result = await pool.query(query);
    console.log("🔍 Query result:", result.rows); // Add this

    const urls = result.rows.map((row) => ({
      id: row.id,
      originalUrl: row.original_url,
      shortCode: row.short_code,
      shortUrl: `${req.protocol}://${req.get("host")}/${row.short_code}`,
      clicksCount: row.clicks_count,
      createdAt: row.created_at,
    }));

    res.json({ success: true, data: urls });
  } catch (error) {
    console.error("💥 Error fetching URLs:", error); // This should show the real error
    res.status(500).json({ error: "Internal server error" });
  }
});

// Redirect endpoint (the main functionality!)
app.get("/:shortCode", async (req, res) => {
  try {
    const { shortCode } = req.params;

    // Find URL by short code
    const urlRecord = await UrlModel.findByShortCode(shortCode);

    if (!urlRecord) {
      return res.status(404).json({ error: "Short URL not found" });
    }

    // Record the click for analytics
    await ClickModel.create({
      url_id: urlRecord.id,
      ip_address: req.ip,
      user_agent: req.get("User-Agent"),
      referrer: req.get("Referer"),
    });

    // Increment click count
    await UrlModel.incrementClicks(urlRecord.id);

    // Redirect to original URL
    res.redirect(urlRecord.original_url);
  } catch (error) {
    console.error("Error redirecting:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Analytics endpoint
app.get("/api/analytics/:shortCode", async (req, res) => {
  try {
    const { shortCode } = req.params;

    const urlRecord = await UrlModel.findByShortCode(shortCode);
    if (!urlRecord) {
      return res.status(404).json({ error: "Short URL not found" });
    }

    // Get analytics data
    const [dailyClicks, countryStats] = await Promise.all([
      ClickModel.getAnalytics(urlRecord.id, 30),
      ClickModel.getCountryStats(urlRecord.id),
    ]);

    res.json({
      success: true,
      data: {
        url: {
          shortCode: urlRecord.short_code,
          originalUrl: urlRecord.original_url,
          totalClicks: urlRecord.clicks_count,
          createdAt: urlRecord.created_at,
        },
        analytics: {
          dailyClicks,
          countryStats,
        },
      },
    });
  } catch (error) {
    console.error("Error fetching analytics:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Start server
async function startServer() {
  await testDatabaseConnection();

  app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
    console.log(`📊 Health check: http://localhost:${PORT}/api/health`);
  });
}

startServer().catch((error) => {
  console.error("Failed to start server:", error);
  process.exit(1);
});
