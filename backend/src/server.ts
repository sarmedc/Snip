import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import dotenv from "dotenv";
import pool from "./database";
import { UrlModel } from "./models/Url";
import { ClickModel } from "./models/Click";
import authRoutes from "./routes/auth"; // Add this
import { authenticateToken, optionalAuth } from "./middleware/auth"; // Add this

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

// Auth routes
app.use("/api/auth", authRoutes);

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

// Shorten URL - now works with optional authentication
app.post("/api/shorten", optionalAuth, async (req, res) => {
  try {
    const { url, customCode } = req.body;
    const userId = req.user?.id || null; // Get user ID if logged in

    // Validation
    if (!url || typeof url !== "string") {
      return res.status(400).json({ error: "Valid URL is required" });
    }

    try {
      new URL(url);
    } catch {
      return res.status(400).json({ error: "Invalid URL format" });
    }

    let shortCode = customCode;

    // Generate or validate short code
    if (!shortCode) {
      do {
        shortCode = generateShortCode();
      } while (await UrlModel.shortCodeExists(shortCode));
    } else {
      if (await UrlModel.shortCodeExists(shortCode)) {
        return res.status(400).json({ error: "Custom code already exists" });
      }
    }

    // Create URL record
    const urlRecord = await UrlModel.create({
      user_id: userId,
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
        isAuthenticated: !!req.user,
      },
    });
  } catch (error) {
    console.error("Error shortening URL:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Get user's URLs - protected route
app.get("/api/urls", authenticateToken, async (req, res) => {
  try {
    const urls = await UrlModel.findByUserId(req.user.id);

    const formattedUrls = urls.map((url) => ({
      id: url.id,
      originalUrl: url.original_url,
      shortCode: url.short_code,
      shortUrl: `${req.protocol}://${req.get("host")}/${url.short_code}`,
      clicksCount: url.clicks_count,
      createdAt: url.created_at,
    }));

    res.json({ success: true, data: formattedUrls });
  } catch (error) {
    console.error("Error fetching URLs:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Redirect endpoint
app.get("/:shortCode", async (req, res) => {
  try {
    const { shortCode } = req.params;

    const urlRecord = await UrlModel.findByShortCode(shortCode);
    if (!urlRecord) {
      return res.status(404).json({ error: "Short URL not found" });
    }

    // Record click
    await ClickModel.create({
      url_id: urlRecord.id,
      ip_address: req.ip,
      user_agent: req.get("User-Agent"),
      referrer: req.get("Referer"),
    });

    await UrlModel.incrementClicks(urlRecord.id);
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
