import fs from 'fs';
import path from 'path';
import { getMysqlPool, ensureRankPredictorTable } from './mysql';
import { StudentLead } from '@/lib/predictor/types';

export type { StudentLead };

const DB_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DB_DIR, 'students.json');

function ensureLocalCacheFile(): void {
  try {
    if (!fs.existsSync(DB_DIR)) {
      fs.mkdirSync(DB_DIR, { recursive: true });
    }
    if (!fs.existsSync(DB_FILE)) {
      fs.writeFileSync(DB_FILE, JSON.stringify([], null, 2), 'utf-8');
    }
  } catch (err) {
    console.error('Error ensuring local cache file exists:', err);
  }
}

function readLocalCache(): StudentLead[] {
  ensureLocalCacheFile();
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    if (!raw.trim()) return [];
    return JSON.parse(raw);
  } catch (err) {
    console.error('Error reading local students cache:', err);
    return [];
  }
}

function writeLocalCache(leads: StudentLead[]): void {
  ensureLocalCacheFile();
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(leads, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error writing to local students cache:', err);
  }
}

/**
 * Fetch all registered student leads.
 * Queries the dedicated MySQL table `rank_predictor_official`.
 * Falls back to local JSON cache if MySQL is unreachable.
 */
export async function getAllStudents(): Promise<StudentLead[]> {
  try {
    const pool = getMysqlPool();
    if (pool) {
      await ensureRankPredictorTable();
      const [rows] = await pool.query<any[]>(
        `SELECT 
          id,
          full_name AS fullName,
          email,
          phone,
          academic_status AS academicStatus,
          target_year AS targetYear,
          city,
          state,
          school_or_coaching AS schoolOrCoaching,
          exam,
          mode,
          CAST(score_or_rank AS DOUBLE) AS scoreOrRank,
          category,
          gender,
          home_state AS homeState,
          predicted_rank AS predictedRank,
          source,
          DATE_FORMAT(created_at, '%Y-%m-%d %H:%i:%s') AS createdAt
        FROM rank_predictor_official
        ORDER BY created_at DESC`
      );

      if (Array.isArray(rows)) {
        return rows as StudentLead[];
      }
    }
  } catch (err) {
    console.error('Error fetching students from MySQL rank_predictor_official:', err);
  }

  // Graceful fallback to local cache
  return readLocalCache();
}

/**
 * Save a student lead directly to MySQL table `rank_predictor_official`.
 * Also updates local cache as a resilient fallback.
 */
export async function saveStudentLead(
  studentData: Omit<StudentLead, 'id' | 'createdAt'>
): Promise<StudentLead> {
  const generatedId = `lead_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const nowIso = new Date().toISOString();

  const newLead: StudentLead = {
    ...studentData,
    id: generatedId,
    source: 'rank_predictor_website',
    createdAt: nowIso,
  };

  try {
    const pool = getMysqlPool();
    if (pool) {
      await ensureRankPredictorTable();

      const insertSql = `
        INSERT INTO rank_predictor_official (
          id,
          full_name,
          email,
          phone,
          academic_status,
          target_year,
          city,
          state,
          school_or_coaching,
          exam,
          mode,
          score_or_rank,
          category,
          gender,
          home_state,
          predicted_rank,
          source
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'rank_predictor_website')
      `;

      await pool.execute(insertSql, [
        newLead.id,
        newLead.fullName,
        newLead.email,
        newLead.phone,
        newLead.academicStatus,
        newLead.targetYear,
        newLead.city,
        newLead.state,
        newLead.schoolOrCoaching,
        newLead.exam,
        newLead.mode,
        newLead.scoreOrRank,
        newLead.category,
        newLead.gender,
        newLead.homeState,
        newLead.predictedRank ?? null,
      ]);
    }
  } catch (mysqlErr) {
    console.error('Error writing student to MySQL rank_predictor_official:', mysqlErr);
  }

  // Resilient backup: synchronize with local data cache
  try {
    const localList = readLocalCache();
    const existingIdx = localList.findIndex(
      (s) => s.phone === newLead.phone || s.email.toLowerCase() === newLead.email.toLowerCase()
    );
    if (existingIdx !== -1) {
      localList[existingIdx] = { ...localList[existingIdx], ...newLead, id: localList[existingIdx].id };
    } else {
      localList.unshift(newLead);
    }
    writeLocalCache(localList);
  } catch (cacheErr) {
    console.error('Error synchronizing local cache:', cacheErr);
  }

  return newLead;
}
