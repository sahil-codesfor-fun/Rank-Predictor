import mysql, { Pool } from 'mysql2/promise';

let pool: Pool | null = null;
let isTableInitialized = false;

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

