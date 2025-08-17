import express from "express";
import jwt from "jsonwebtoken";
import { UserModel } from "../models/User";
import { authenticateToken } from "../middleware/auth";

const router = express.Router();

// Sign up
router.post("/signup", async (req, res) => {
  try {
    const { email, password } = req.body;

    // Basic validation
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    if (password.length < 6) {
      return res
        .status(400)
        .json({ error: "Password must be at least 6 characters" });
    }

    // Email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: "Invalid email format" });
    }

    // Check if user exists
    if (await UserModel.emailExists(email)) {
      return res.status(400).json({ error: "Email already registered" });
    }

    // Create user
    const user = await UserModel.create(email, password);

    // Generate JWT
    const token = jwt.sign(
      { userId: user.id, email: user.email },
      process.env.JWT_SECRET!,
      { expiresIn: "7d" }
    );

    res.json({
      success: true,
      data: {
        user: {
          id: user.id,
          email: user.email,
          createdAt: user.created_at,
        },
        token,
      },
    });
  } catch (error) {
    console.error("Signup error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Log in
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    // Basic validation
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    // Find user
    const user = await UserModel.findByEmail(email);
    if (!user) {
      return res.status(400).json({ error: "Invalid email or password" });
    }

    // Verify password
    const isValidPassword = await UserModel.verifyPassword(
      password,
      user.password_hash
    );
    if (!isValidPassword) {
      return res.status(400).json({ error: "Invalid email or password" });
    }

    // Generate JWT
    const token = jwt.sign(
      { userId: user.id, email: user.email },
      process.env.JWT_SECRET!,
      { expiresIn: "7d" }
    );

    res.json({
      success: true,
      data: {
        user: {
          id: user.id,
          email: user.email,
          createdAt: user.created_at,
        },
        token,
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Get current user (protected route)
router.get("/me", authenticateToken, async (req, res) => {
  try {
    console.log("ME endpoint - req.user:", req.user); // Debug log

    res.json({
      success: true,
      data: {
        user: {
          id: req.user.id,
          email: req.user.email,
          createdAt: req.user.created_at,
        },
      },
    });
  } catch (error) {
    console.error("Error in /me endpoint:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
