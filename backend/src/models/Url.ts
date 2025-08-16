import pool from "../database";

export interface Url {
  id: number;
  user_id: number | null;
  original_url: string;
  short_code: string;
  title: string | null;
  custom_code: boolean;
  clicks_count: number;
  is_active: boolean;
  expires_at: Date | null;
  password_hash: string | null;
  created_at: Date;
  updated_at: Date;
}

export class UrlModel {
  // Create a new shortened URL
  static async create(data: {
    user_id?: number;
    original_url: string;
    short_code: string;
    title?: string;
    custom_code?: boolean;
  }): Promise<Url> {
    const query = `
      INSERT INTO urls (user_id, original_url, short_code, title, custom_code)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `;
    const values = [
      data.user_id || null,
      data.original_url,
      data.short_code,
      data.title || null,
      data.custom_code || false,
    ];

    const result = await pool.query(query, values);
    return result.rows[0];
  }

  // Find URL by short code
  static async findByShortCode(shortCode: string): Promise<Url | null> {
    const query =
      "SELECT * FROM urls WHERE short_code = $1 AND is_active = true";
    const result = await pool.query(query, [shortCode]);
    return result.rows[0] || null;
  }

  // Get all URLs for a user
  static async findByUserId(userId: number): Promise<Url[]> {
    const query = `
      SELECT * FROM urls 
      WHERE user_id = $1 
      ORDER BY created_at DESC
    `;
    const result = await pool.query(query, [userId]);
    return result.rows;
  }

  // Increment click count
  static async incrementClicks(id: number): Promise<void> {
    const query =
      "UPDATE urls SET clicks_count = clicks_count + 1 WHERE id = $1";
    await pool.query(query, [id]);
  }

  // Check if short code exists
  static async shortCodeExists(shortCode: string): Promise<boolean> {
    const query = "SELECT 1 FROM urls WHERE short_code = $1";
    const result = await pool.query(query, [shortCode]);
    return result.rows.length > 0;
  }
}
