import pool from "../database";

export interface Click {
  id: number;
  url_id: number;
  ip_address: string | null;
  user_agent: string | null;
  referrer: string | null;
  country: string | null;
  city: string | null;
  device_type: string | null;
  browser: string | null;
  os: string | null;
  clicked_at: Date;
}

export class ClickModel {
  // Record a new click
  static async create(data: {
    url_id: number;
    ip_address?: string;
    user_agent?: string;
    referrer?: string;
    country?: string;
    city?: string;
    device_type?: string;
    browser?: string;
    os?: string;
  }): Promise<Click> {
    const query = `
      INSERT INTO clicks (url_id, ip_address, user_agent, referrer, country, city, device_type, browser, os)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING *
    `;
    const values = [
      data.url_id,
      data.ip_address || null,
      data.user_agent || null,
      data.referrer || null,
      data.country || null,
      data.city || null,
      data.device_type || null,
      data.browser || null,
      data.os || null,
    ];

    const result = await pool.query(query, values);
    return result.rows[0];
  }

  // Get clicks for a URL with date range
  static async getAnalytics(urlId: number, days: number = 30): Promise<any> {
    const query = `
      SELECT 
        DATE(clicked_at) as date,
        COUNT(*) as clicks,
        COUNT(DISTINCT ip_address) as unique_clicks
      FROM clicks 
      WHERE url_id = $1 
        AND clicked_at >= NOW() - INTERVAL '${days} days'
      GROUP BY DATE(clicked_at)
      ORDER BY date DESC
    `;
    const result = await pool.query(query, [urlId]);
    return result.rows;
  }

  // Get geographic distribution
  static async getCountryStats(urlId: number): Promise<any> {
    const query = `
      SELECT country, COUNT(*) as clicks
      FROM clicks 
      WHERE url_id = $1 AND country IS NOT NULL
      GROUP BY country
      ORDER BY clicks DESC
    `;
    const result = await pool.query(query, [urlId]);
    return result.rows;
  }
}
