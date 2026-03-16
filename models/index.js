import sql from '../config/db.js';

// Initialize database tables
export const initDatabase = async () => {
  try {
    // Create users table
    await sql`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        username VARCHAR(100) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `;

    // Create videos table
    await sql`
      CREATE TABLE IF NOT EXISTS videos (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        title VARCHAR(255) NOT NULL,
        video_url TEXT NOT NULL,
        thumbnail_url TEXT,
        description TEXT,
        duration INTEGER,
        view_count INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `;

    // Create watch history table
    await sql`
      CREATE TABLE IF NOT EXISTS watch_history (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        video_id INTEGER NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
        watched_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, video_id)
      )
    `;

    console.log('Database initialized successfully');
  } catch (error) {
    console.error('Database initialization error:', error);
    throw error;
  }
};

// User Model
export const User = {
  async create(email, hashedPassword, username) {
    try {
      const result = await sql`
        INSERT INTO users (email, password, username)
        VALUES (${email}, ${hashedPassword}, ${username})
        RETURNING id, email, username, created_at
      `;
      return result[0];
    } catch (error) {
      throw error;
    }
  },

  async findByEmail(email) {
    try {
      const result = await sql`SELECT * FROM users WHERE email = ${email}`;
      return result[0] || null;
    } catch (error) {
      throw error;
    }
  },

  async findById(id) {
    try {
      const result = await sql`SELECT id, email, username, created_at FROM users WHERE id = ${id}`;
      return result[0] || null;
    } catch (error) {
      throw error;
    }
  },
};

// Video Model
export const Video = {
  async create(userId, title, videoUrl, description, thumbnailUrl = null) {
    try {
      const result = await sql`
        INSERT INTO videos (user_id, title, video_url, description, thumbnail_url)
        VALUES (${userId}, ${title}, ${videoUrl}, ${description}, ${thumbnailUrl})
        RETURNING id, user_id, title, video_url, description, thumbnail_url, view_count, created_at
      `;
      return result[0];
    } catch (error) {
      throw error;
    }
  },

  async findById(id) {
    try {
      const result = await sql`
        SELECT v.*, u.username FROM videos v
        JOIN users u ON v.user_id = u.id
        WHERE v.id = ${id}
      `;
      return result[0] || null;
    } catch (error) {
      throw error;
    }
  },

  async findByUser(userId, limit = 10, offset = 0) {
    try {
      const result = await sql`
        SELECT * FROM videos WHERE user_id = ${userId}
        ORDER BY created_at DESC
        LIMIT ${limit} OFFSET ${offset}
      `;
      return result;
    } catch (error) {
      throw error;
    }
  },

  async incrementViewCount(id) {
    try {
      const result = await sql`
        UPDATE videos SET view_count = view_count + 1
        WHERE id = ${id}
        RETURNING view_count
      `;
      return result[0];
    } catch (error) {
      throw error;
    }
  },

  async addWatchHistory(userId, videoId) {
    try {
      await sql`
        INSERT INTO watch_history (user_id, video_id)
        VALUES (${userId}, ${videoId})
        ON CONFLICT (user_id, video_id) DO UPDATE SET watched_at = CURRENT_TIMESTAMP
      `;
      return true;
    } catch (error) {
      throw error;
    }
  },

  async getWatchHistory(userId, limit = 20, offset = 0) {
    try {
      const result = await sql`
        SELECT v.*, u.username FROM watch_history wh
        JOIN videos v ON wh.video_id = v.id
        JOIN users u ON v.user_id = u.id
        WHERE wh.user_id = ${userId}
        ORDER BY wh.watched_at DESC
        LIMIT ${limit} OFFSET ${offset}
      `;
      return result;
    } catch (error) {
      throw error;
    }
  },

  async deleteVideo(id, userId) {
    try {
      const result = await sql`DELETE FROM videos WHERE id = ${id} AND user_id = ${userId}`;
      return result.count > 0;
    } catch (error) {
      throw error;
    }
  },
};
