import { getMysqlPool, ensureRankPredictorTable } from './mysql';
import { StudentLead } from '@/lib/predictor/types';

export type { StudentLead };

/**
 * Fetch all registered student leads strictly from the dedicated MySQL table `rank_predictor_official`.
 * No data is read from local files or filesystem.
 */
export async function getAllStudents(): Promise<StudentLead[]> {
  const pool = getMysqlPool();
  if (!pool) {
    console.error('Database connection unavailable for fetching student leads.');
    return [];
  }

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

  return [];
}

/**
 * Save a student lead directly and exclusively to MySQL table `rank_predictor_official`.
 * No data is saved to local filesystem or disk.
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

  const pool = getMysqlPool();
  if (!pool) {
    throw new Error('Database connection unavailable. Cannot save student record.');
  }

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

  return newLead;
}
