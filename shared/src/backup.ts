import type { CatchupPolicy, ECUE, Evaluation, Semester, UE, User } from './types.ts';

export const BACKUP_SCHEMA = 'notepilot-backup' as const;
export const BACKUP_VERSION = 1 as const;
export const MAX_BACKUP_BYTES = 2 * 1024 * 1024; // 2 Mo

export interface NotePilotBackup {
  schema: typeof BACKUP_SCHEMA;
  version: typeof BACKUP_VERSION;
  exportedAt: string;
  user: User | null;
  semesters: Semester[];
}

const VALID_CATCHUP_POLICIES: readonly CatchupPolicy[] = [
  'REPLACE_EXAM',
  'REPLACE_ECUE_AVERAGE',
];

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function assertNonEmptyString(value: unknown, field: string, maxLength = 200): string {
  if (typeof value !== 'string') {
    throw new Error(`Champ invalide (${field}) : chaîne attendue.`);
  }
  const trimmed = value.trim();
  if (!trimmed) {
    throw new Error(`Champ requis manquant (${field}).`);
  }
  if (trimmed.length > maxLength) {
    throw new Error(`Champ trop long (${field}).`);
  }
  return trimmed;
}

function optionalString(value: unknown, field: string, maxLength = 200): string | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value !== 'string') {
    throw new Error(`Champ invalide (${field}) : chaîne attendue.`);
  }
  const trimmed = value.trim();
  if (trimmed.length > maxLength) {
    throw new Error(`Champ trop long (${field}).`);
  }
  return trimmed;
}

function assertFiniteNumber(
  value: unknown,
  field: string,
  min: number,
  max: number
): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error(`Champ invalide (${field}) : nombre attendu.`);
  }
  if (value < min || value > max) {
    throw new Error(`Valeur hors bornes pour ${field} (${min} à ${max}).`);
  }
  return value;
}

function validateUser(raw: unknown): User | null {
  if (raw === null || raw === undefined) return null;
  if (!isPlainObject(raw)) {
    throw new Error('Profil utilisateur invalide dans la sauvegarde.');
  }
  const now = new Date().toISOString();
  return {
    id: assertNonEmptyString(raw.id, 'user.id', 100),
    email: optionalString(raw.email, 'user.email', 160) || 'etudiant@notepilot.local',
    fullName: assertNonEmptyString(raw.fullName, 'user.fullName', 120),
    filiere: optionalString(raw.filiere, 'user.filiere', 80) || 'TS STIC',
    classe: optionalString(raw.classe, 'user.classe', 80) || 'TS STIC 1 A&B',
    createdAt: optionalString(raw.createdAt, 'user.createdAt', 64) || now,
  };
}

function validateEvaluation(raw: unknown, expectedEcueId: string): Evaluation {
  if (!isPlainObject(raw)) {
    throw new Error('Évaluation invalide dans la sauvegarde.');
  }
  const maxGrade =
    raw.maxGrade === undefined
      ? 20
      : assertFiniteNumber(raw.maxGrade, 'evaluation.maxGrade', 0.01, 1000);
  const grade =
    raw.grade === null || raw.grade === undefined
      ? null
      : assertFiniteNumber(raw.grade, 'evaluation.grade', 0, maxGrade);
  const coefficient =
    raw.coefficient === undefined
      ? 1
      : assertFiniteNumber(raw.coefficient, 'evaluation.coefficient', 0.01, 100);
  const now = new Date().toISOString();

  return {
    id: assertNonEmptyString(raw.id, 'evaluation.id', 100),
    ecueId: optionalString(raw.ecueId, 'evaluation.ecueId', 100) || expectedEcueId,
    title: assertNonEmptyString(raw.title, 'evaluation.title', 200),
    grade,
    maxGrade,
    coefficient,
    date: optionalString(raw.date, 'evaluation.date', 64),
    isSimulated: Boolean(raw.isSimulated),
    isCatchup: Boolean(raw.isCatchup),
    createdAt: optionalString(raw.createdAt, 'evaluation.createdAt', 64) || now,
    updatedAt: optionalString(raw.updatedAt, 'evaluation.updatedAt', 64) || now,
  };
}

function validateECUE(raw: unknown, expectedUeId: string): ECUE {
  if (!isPlainObject(raw)) {
    throw new Error('ECUE invalide dans la sauvegarde.');
  }
  const id = assertNonEmptyString(raw.id, 'ecue.id', 100);
  const catchupPolicyRaw = raw.catchupPolicy ?? 'REPLACE_EXAM';
  if (
    typeof catchupPolicyRaw !== 'string' ||
    !VALID_CATCHUP_POLICIES.includes(catchupPolicyRaw as CatchupPolicy)
  ) {
    throw new Error('Politique de rattrapage invalide dans la sauvegarde.');
  }
  if (!Array.isArray(raw.evaluations) || raw.evaluations.length > 200) {
    throw new Error('Liste d’évaluations invalide pour un ECUE.');
  }

  const now = new Date().toISOString();
  const targetGrade =
    raw.targetGrade === null || raw.targetGrade === undefined
      ? null
      : assertFiniteNumber(raw.targetGrade, 'ecue.targetGrade', 0, 20);
  const catchupGrade =
    raw.catchupGrade === null || raw.catchupGrade === undefined
      ? null
      : assertFiniteNumber(raw.catchupGrade, 'ecue.catchupGrade', 0, 20);

  return {
    id,
    ueId: optionalString(raw.ueId, 'ecue.ueId', 100) || expectedUeId,
    name: assertNonEmptyString(raw.name, 'ecue.name', 200),
    code: optionalString(raw.code, 'ecue.code', 40),
    hours:
      raw.hours === undefined
        ? 0
        : assertFiniteNumber(raw.hours, 'ecue.hours', 0, 1000),
    credits:
      raw.credits === undefined
        ? 1
        : assertFiniteNumber(raw.credits, 'ecue.credits', 0.1, 60),
    unexcusedAbsenceHours:
      raw.unexcusedAbsenceHours === undefined
        ? 0
        : assertFiniteNumber(raw.unexcusedAbsenceHours, 'ecue.unexcusedAbsenceHours', 0, 500),
    targetGrade,
    catchupPolicy: catchupPolicyRaw as CatchupPolicy,
    catchupGrade,
    evaluations: raw.evaluations.map((ev) => validateEvaluation(ev, id)),
    createdAt: optionalString(raw.createdAt, 'ecue.createdAt', 64) || now,
    updatedAt: optionalString(raw.updatedAt, 'ecue.updatedAt', 64) || now,
  };
}

function validateUE(raw: unknown, expectedSemesterId: string): UE {
  if (!isPlainObject(raw)) {
    throw new Error('UE invalide dans la sauvegarde.');
  }
  const id = assertNonEmptyString(raw.id, 'ue.id', 100);
  if (!Array.isArray(raw.ecues) || raw.ecues.length > 50) {
    throw new Error('Liste d’ECUE invalide pour une UE.');
  }
  const now = new Date().toISOString();

  return {
    id,
    semesterId: optionalString(raw.semesterId, 'ue.semesterId', 100) || expectedSemesterId,
    name: assertNonEmptyString(raw.name, 'ue.name', 200),
    code: optionalString(raw.code, 'ue.code', 40),
    color: optionalString(raw.color, 'ue.color', 40) || '#FFE600',
    badgeBg: typeof raw.badgeBg === 'string' ? raw.badgeBg.slice(0, 80) : '',
    ecues: raw.ecues.map((ec) => validateECUE(ec, id)),
    createdAt: optionalString(raw.createdAt, 'ue.createdAt', 64) || now,
    updatedAt: optionalString(raw.updatedAt, 'ue.updatedAt', 64) || now,
  };
}

function validateSemester(raw: unknown): Semester {
  if (!isPlainObject(raw)) {
    throw new Error('Semestre invalide dans la sauvegarde.');
  }
  const id = assertNonEmptyString(raw.id, 'semester.id', 100);
  if (!Array.isArray(raw.ues) || raw.ues.length === 0 || raw.ues.length > 30) {
    throw new Error('Liste d’UE invalide pour un semestre.');
  }
  const now = new Date().toISOString();

  return {
    id,
    userId: optionalString(raw.userId, 'semester.userId', 100) || 'local-offline-user',
    name: assertNonEmptyString(raw.name, 'semester.name', 120),
    academicYear: optionalString(raw.academicYear, 'semester.academicYear', 40) || '2026-2027',
    filiere: optionalString(raw.filiere, 'semester.filiere', 80) || 'TS STIC',
    classe: optionalString(raw.classe, 'semester.classe', 80) || 'TS STIC 1 A&B',
    isArchived: Boolean(raw.isArchived),
    ues: raw.ues.map((ue) => validateUE(ue, id)),
    createdAt: optionalString(raw.createdAt, 'semester.createdAt', 64) || now,
    updatedAt: optionalString(raw.updatedAt, 'semester.updatedAt', 64) || now,
  };
}

export function exportBackupData(user: User | null, semesters: Semester[]): string {
  const payload: NotePilotBackup = {
    schema: BACKUP_SCHEMA,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    user,
    semesters,
  };
  return JSON.stringify(payload, null, 2);
}

export function parseAndValidateBackup(rawText: string): NotePilotBackup {
  if (typeof rawText !== 'string' || !rawText.trim()) {
    throw new Error('Le fichier de sauvegarde est vide.');
  }
  if (rawText.length > MAX_BACKUP_BYTES) {
    throw new Error('Le fichier dépasse la taille maximale autorisée (2 Mo).');
  }

  let parsed: unknown;
  try {
    // Protège contre la pollution de prototype lors du parsing JSON
    parsed = JSON.parse(rawText, (key, value) => {
      if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
        return undefined;
      }
      return value;
    });
  } catch {
    throw new Error('Fichier JSON invalide ou corrompu.');
  }

  if (!isPlainObject(parsed)) {
    throw new Error('Format de sauvegarde non reconnu.');
  }
  if (parsed.schema !== BACKUP_SCHEMA) {
    throw new Error('Ce fichier n’est pas une sauvegarde NotePilot valide.');
  }
  if (parsed.version !== BACKUP_VERSION) {
    throw new Error(`Version de sauvegarde non supportée (${String(parsed.version)}).`);
  }
  if (!Array.isArray(parsed.semesters) || parsed.semesters.length === 0 || parsed.semesters.length > 20) {
    throw new Error('La sauvegarde doit contenir au moins un semestre valide (max 20).');
  }

  const user = validateUser(parsed.user);
  const semesters = parsed.semesters.map(validateSemester);

  return {
    schema: BACKUP_SCHEMA,
    version: BACKUP_VERSION,
    exportedAt:
      optionalString(parsed.exportedAt, 'exportedAt', 64) || new Date().toISOString(),
    user,
    semesters,
  };
}
