import mysql, { Pool } from 'mysql2/promise';
import crypto from 'crypto';

let pool: Pool | null = null;
let isTableInitialized = false;
let isAdminTableInitialized = false;

export function getMysqlPool(): Pool | null {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    console.warn('DATABASE_URL environment variable is not defined.');
    return null;
  }

  if (!pool) {
    try {
      pool = mysql.createPool({
        uri: databaseUrl,
        waitForConnections: true,
        connectionLimit: 10,
        maxIdle: 5,
        idleTimeout: 60000,
        queueLimit: 0,
        enableKeepAlive: true,
        keepAliveInitialDelay: 10000,
      });
    } catch (err) {
      console.error('Failed to initialize MySQL connection pool:', err);
      return null;
    }
  }

  return pool;
}

export async function ensureRankPredictorTable(): Promise<boolean> {
  if (isTableInitialized) return true;

  const currentPool = getMysqlPool();
  if (!currentPool) return false;

  const createTableSql = `
    CREATE TABLE IF NOT EXISTS rank_predictor_official (
      id VARCHAR(64) NOT NULL PRIMARY KEY,
      full_name VARCHAR(255) NOT NULL,
      email VARCHAR(255) NOT NULL,
      phone VARCHAR(32) NOT NULL,
      academic_status VARCHAR(64) NOT NULL,
      target_year VARCHAR(16) NOT NULL,
      city VARCHAR(128) NOT NULL,
      state VARCHAR(128) NOT NULL,
      school_or_coaching VARCHAR(255) NOT NULL,
      exam VARCHAR(64) NOT NULL,
      mode VARCHAR(32) NOT NULL,
      score_or_rank DECIMAL(10, 2) NOT NULL,
      category VARCHAR(32) NOT NULL,
      gender VARCHAR(32) NOT NULL,
      home_state VARCHAR(128) NOT NULL,
      predicted_rank INT NULL,
      source VARCHAR(64) DEFAULT 'rank_predictor_website',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      KEY idx_phone (phone),
      KEY idx_email (email),
      KEY idx_exam (exam),
      KEY idx_created_at (created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `;

  try {
    await currentPool.execute(createTableSql);
    isTableInitialized = true;
    return true;
  } catch (err) {
    console.error('Error creating/verifying rank_predictor_official table:', err);
    return false;
  }
}

/**
 * Creates the admin users table in MySQL if it doesn't exist,
 * and seeds the admin credentials from .env into the database.
 */
export async function ensureAdminTableAndSeed(): Promise<boolean> {
  if (isAdminTableInitialized) return true;

  const currentPool = getMysqlPool();
  if (!currentPool) return false;

  const createAdminTableSql = `
    CREATE TABLE IF NOT EXISTS rank_predictor_admins (
      id VARCHAR(64) NOT NULL PRIMARY KEY,
      username VARCHAR(191) NOT NULL UNIQUE,
      password_hash VARCHAR(255) NOT NULL,
      salt VARCHAR(64) NOT NULL,
      role VARCHAR(32) DEFAULT 'admin',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      KEY idx_admin_username (username)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `;

  try {
    await currentPool.execute(createAdminTableSql);

    const envUser = process.env.ADMIN_USERNAME ? process.env.ADMIN_USERNAME.trim() : '';
    const envPass = process.env.ADMIN_PASSWORD ? process.env.ADMIN_PASSWORD.trim() : '';

    if (envUser && envPass) {
      // Check if admin user already exists in database
      const [rows] = await currentPool.query<any[]>(
        'SELECT id, username, password_hash, salt FROM rank_predictor_admins WHERE username = ? LIMIT 1',
        [envUser]
      );

      if (!rows || rows.length === 0) {
        // Seed initial admin credentials into database with secure PBKDF2 hash & salt
        const salt = crypto.randomBytes(16).toString('hex');
        const hash = crypto.pbkdf2Sync(envPass, salt, 100000, 64, 'sha512').toString('hex');
        const adminId = `admin_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

        await currentPool.execute(
          'INSERT INTO rank_predictor_admins (id, username, password_hash, salt, role) VALUES (?, ?, ?, ?, ?)',
          [adminId, envUser, hash, salt, 'admin']
        );
      }
    }

    isAdminTableInitialized = true;
    return true;
  } catch (err) {
    console.error('Error creating/verifying rank_predictor_admins table:', err);
    return false;
  }
}

/**
 * Verify admin credentials strictly against the MySQL database.
 */
export async function verifyAdminInDatabase(user: string, pass: string): Promise<boolean> {
  const currentPool = getMysqlPool();
  if (!currentPool) {
    console.error('Cannot verify admin: Database connection pool is unavailable.');
    return false;
  }

  try {
    await ensureAdminTableAndSeed();

    const [rows] = await currentPool.query<any[]>(
      'SELECT id, username, password_hash, salt FROM rank_predictor_admins WHERE username = ? LIMIT 1',
      [user.trim()]
    );

    if (!Array.isArray(rows) || rows.length === 0) {
      return false;
    }

    const admin = rows[0];
    const candidateHash = crypto.pbkdf2Sync(pass.trim(), admin.salt, 100000, 64, 'sha512').toString('hex');

    const bufCandidate = Buffer.from(candidateHash);
    const bufStored = Buffer.from(admin.password_hash);

    if (bufCandidate.length !== bufStored.length) {
      return false;
    }

    return crypto.timingSafeEqual(bufCandidate, bufStored);
  } catch (err) {
    console.error('Error verifying admin credentials in database:', err);
    return false;
  }
}
