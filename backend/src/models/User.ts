import pool from "../database";
import bcrypt from "bcryptjs";

export interface User {
  id: number;
  email: string;
  password_hash: string;
  created_at: Date;
  updated_at: Date;
}

export class UserModel {
  // Create new user (sign up)
  static async create(email: string, password: string): Promise<User> {
    const hashedPassword = await bcrypt.hash(password, 12);

    const query = `
      INSERT INTO users (email, password_hash)
      VALUES ($1, $2)
      RETURNING id, email, created_at, updated_at
    `;
    const result = await pool.query(query, [
      email.toLowerCase().trim(),
      hashedPassword,
    ]);
    return result.rows[0];
  }

  // Find user by email
  static async findByEmail(email: string): Promise<User | null> {
    const query = "SELECT * FROM users WHERE email = $1";
    const result = await pool.query(query, [email.toLowerCase().trim()]);
    return result.rows[0] || null;
  }

  // Find user by ID
  static async findById(id: number): Promise<User | null> {
    const query =
      "SELECT id, email, created_at, updated_at FROM users WHERE id = $1";
    const result = await pool.query(query, [id]);
    return result.rows[0] || null;
  }

  // Verify password
  static async verifyPassword(
    plainPassword: string,
    hashedPassword: string
  ): Promise<boolean> {
    return await bcrypt.compare(plainPassword, hashedPassword);
  }

  // Check if email exists
  static async emailExists(email: string): Promise<boolean> {
    const query = "SELECT 1 FROM users WHERE email = $1";
    const result = await pool.query(query, [email.toLowerCase().trim()]);
    return result.rows.length > 0;
  }
}
