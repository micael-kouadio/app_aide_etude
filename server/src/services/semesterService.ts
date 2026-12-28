import { db } from '../db.ts';
import { createInitialTSSTIC1Semester } from '../../../shared/src/seedData.ts';
import type { Semester, UE, ECUE, Evaluation } from '../../../shared/src/types.ts';

export function seedTSSTIC1ForUser(userId: string): Semester {
  const semData = createInitialTSSTIC1Semester(userId);

  // Insère le semestre
  db.prepare(`
    INSERT INTO semesters (id, user_id, name, academic_year, filiere, classe, is_archived, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    semData.id,
    userId,
    semData.name,
    semData.academicYear,
    semData.filiere,
    semData.classe,
    semData.isArchived ? 1 : 0,
    semData.createdAt,
    semData.updatedAt
  );

  // Insère les UEs
  const insertUE = db.prepare(`
    INSERT INTO ues (id, semester_id, name, code, color, badge_bg, order_index, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertECUE = db.prepare(`
    INSERT INTO ecues (id, ue_id, name, code, hours, credits, unexcused_absence_hours, target_grade, catchup_policy, catchup_grade, order_index, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertEval = db.prepare(`
    INSERT INTO evaluations (id, ecue_id, title, grade, max_grade, coefficient, date, is_simulated, is_catchup, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (let uIdx = 0; uIdx < semData.ues.length; uIdx++) {
    const ue = semData.ues[uIdx];
    insertUE.run(
      ue.id,
      semData.id,
      ue.name,
      ue.code || null,
      ue.color,
      ue.badgeBg,
      uIdx,
      ue.createdAt,
      ue.updatedAt
    );

    for (let eIdx = 0; eIdx < ue.ecues.length; eIdx++) {
      const ecue = ue.ecues[eIdx];
      insertECUE.run(
        ecue.id,
        ue.id,
        ecue.name,
        ecue.code || null,
        ecue.hours,
        ecue.credits,
        ecue.unexcusedAbsenceHours,
        ecue.targetGrade || null,
        ecue.catchupPolicy,
        ecue.catchupGrade || null,
        eIdx,
        ecue.createdAt,
        ecue.updatedAt
      );

      for (const ev of ecue.evaluations) {
        insertEval.run(
          ev.id,
          ecue.id,
          ev.title,
          ev.grade !== null ? ev.grade : null,
          ev.maxGrade || 20,
          ev.coefficient || 1,
          ev.date || null,
          ev.isSimulated ? 1 : 0,
          ev.isCatchup ? 1 : 0,
          ev.createdAt,
          ev.updatedAt
        );
      }
    }
  }

  return semData;
}

export function getUserSemesters(userId: string): Semester[] {
  const semRows = db.prepare(`
    SELECT * FROM semesters WHERE user_id = ? ORDER BY created_at DESC
  `).all(userId) as any[];

  return semRows.map((s) => getSemesterTree(s.id, userId)!);
}

export function getSemesterTree(semesterId: string, userId: string): Semester | null {
  const sem = db.prepare(`
    SELECT * FROM semesters WHERE id = ? AND user_id = ?
  `).get(semesterId, userId) as any;

  if (!sem) return null;

  const ueRows = db.prepare(`
    SELECT * FROM ues WHERE semester_id = ? ORDER BY order_index ASC
  `).all(semesterId) as any[];

  const ues: UE[] = ueRows.map((ue) => {
    const ecueRows = db.prepare(`
      SELECT * FROM ecues WHERE ue_id = ? ORDER BY order_index ASC
    `).all(ue.id) as any[];

    const ecues: ECUE[] = ecueRows.map((ecue) => {
      const evalRows = db.prepare(`
        SELECT * FROM evaluations WHERE ecue_id = ? ORDER BY created_at ASC
      `).all(ecue.id) as any[];

      const evaluations: Evaluation[] = evalRows.map((ev) => ({
        id: ev.id,
        ecueId: ev.ecue_id,
        title: ev.title,
        grade: ev.grade !== null ? Number(ev.grade) : null,
        maxGrade: Number(ev.max_grade),
        coefficient: Number(ev.coefficient),
        date: ev.date || undefined,
        isSimulated: Boolean(ev.is_simulated),
        isCatchup: Boolean(ev.is_catchup),
        createdAt: ev.created_at,
        updatedAt: ev.updated_at,
      }));

      return {
        id: ecue.id,
        ueId: ecue.ue_id,
        name: ecue.name,
        code: ecue.code || undefined,
        hours: Number(ecue.hours),
        credits: Number(ecue.credits),
        unexcusedAbsenceHours: Number(ecue.unexcused_absence_hours || 0),
        targetGrade: ecue.target_grade !== null ? Number(ecue.target_grade) : null,
        catchupPolicy: ecue.catchup_policy || 'REPLACE_EXAM',
        catchupGrade: ecue.catchup_grade !== null ? Number(ecue.catchup_grade) : null,
        evaluations,
        createdAt: ecue.created_at,
        updatedAt: ecue.updated_at,
      };
    });

    return {
      id: ue.id,
      semesterId: ue.semester_id,
      name: ue.name,
      code: ue.code || undefined,
      color: ue.color,
      badgeBg: ue.badge_bg || '',
      ecues,
      createdAt: ue.created_at,
      updatedAt: ue.updated_at,
    };
  });

  return {
    id: sem.id,
    userId: sem.user_id,
    name: sem.name,
    academicYear: sem.academic_year,
    filiere: sem.filiere,
    classe: sem.classe,
    isArchived: Boolean(sem.is_archived),
    ues,
    createdAt: sem.created_at,
    updatedAt: sem.updated_at,
  };
}

export function updateECUESettings(
  ecueId: string,
  userId: string,
  data: {
    unexcusedAbsenceHours?: number;
    targetGrade?: number | null;
    catchupPolicy?: 'REPLACE_EXAM' | 'REPLACE_ECUE_AVERAGE';
    catchupGrade?: number | null;
    credits?: number;
    hours?: number;
  }
) {
  // Vérification de propriété
  const check = db.prepare(`
    SELECT e.id FROM ecues e
    JOIN ues u ON e.ue_id = u.id
    JOIN semesters s ON u.semester_id = s.id
    WHERE e.id = ? AND s.user_id = ?
  `).get(ecueId, userId);

  if (!check) return false;

  const updates: string[] = [];
  const params: any[] = [];

  if (data.unexcusedAbsenceHours !== undefined) {
    updates.push('unexcused_absence_hours = ?');
    params.push(data.unexcusedAbsenceHours);
  }
  if (data.targetGrade !== undefined) {
    updates.push('target_grade = ?');
    params.push(data.targetGrade);
  }
  if (data.catchupPolicy !== undefined) {
    updates.push('catchup_policy = ?');
    params.push(data.catchupPolicy);
  }
  if (data.catchupGrade !== undefined) {
    updates.push('catchup_grade = ?');
    params.push(data.catchupGrade);
  }
  if (data.credits !== undefined) {
    updates.push('credits = ?');
    params.push(data.credits);
  }
  if (data.hours !== undefined) {
    updates.push('hours = ?');
    params.push(data.hours);
  }

  if (updates.length === 0) return true;

  updates.push('updated_at = ?');
  params.push(new Date().toISOString());
  params.push(ecueId);

  db.prepare(`UPDATE ecues SET ${updates.join(', ')} WHERE id = ?`).run(...params);
  return true;
}

export function saveEvaluation(
  evaluation: {
    id?: string;
    ecueId: string;
    title: string;
    grade: number | null;
    maxGrade?: number;
    coefficient: number;
    date?: string;
    isSimulated?: boolean;
    isCatchup?: boolean;
  },
  userId: string
): string | null {
  // Vérification de propriété de l'ECUE cible
  const check = db.prepare(`
    SELECT e.id FROM ecues e
    JOIN ues u ON e.ue_id = u.id
    JOIN semesters s ON u.semester_id = s.id
    WHERE e.id = ? AND s.user_id = ?
  `).get(evaluation.ecueId, userId);

  if (!check) return null;

  const now = new Date().toISOString();
  const id = evaluation.id || `eval-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  // Protection IDOR : si l'évaluation existe déjà, vérifier qu'elle appartient à userId
  if (evaluation.id) {
    const existing = db.prepare(`
      SELECT s.user_id AS owner_id FROM evaluations ev
      JOIN ecues e ON ev.ecue_id = e.id
      JOIN ues u ON e.ue_id = u.id
      JOIN semesters s ON u.semester_id = s.id
      WHERE ev.id = ?
    `).get(evaluation.id) as { owner_id: string } | undefined;

    if (existing && existing.owner_id !== userId) {
      return null;
    }
  }

  db.prepare(`
    INSERT INTO evaluations (id, ecue_id, title, grade, max_grade, coefficient, date, is_simulated, is_catchup, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      title = excluded.title,
      grade = excluded.grade,
      max_grade = excluded.max_grade,
      coefficient = excluded.coefficient,
      date = excluded.date,
      is_simulated = excluded.is_simulated,
      is_catchup = excluded.is_catchup,
      updated_at = excluded.updated_at
  `).run(
    id,
    evaluation.ecueId,
    evaluation.title,
    evaluation.grade !== null && evaluation.grade !== undefined ? evaluation.grade : null,
    evaluation.maxGrade || 20,
    evaluation.coefficient || 1,
    evaluation.date || null,
    evaluation.isSimulated ? 1 : 0,
    evaluation.isCatchup ? 1 : 0,
    now,
    now
  );

  return id;
}

export function deleteEvaluation(evaluationId: string, userId: string): boolean {
  const check = db.prepare(`
    SELECT ev.id FROM evaluations ev
    JOIN ecues e ON ev.ecue_id = e.id
    JOIN ues u ON e.ue_id = u.id
    JOIN semesters s ON u.semester_id = s.id
    WHERE ev.id = ? AND s.user_id = ?
  `).get(evaluationId, userId);

  if (!check) return false;

  db.prepare('DELETE FROM evaluations WHERE id = ?').run(evaluationId);
  return true;
}
