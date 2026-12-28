import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BACKUP_SCHEMA,
  BACKUP_VERSION,
  MAX_BACKUP_BYTES,
  createInitialTSSTIC1Semester,
  exportBackupData,
  parseAndValidateBackup,
} from '../src/index.ts';
import type { User } from '../src/types.ts';

test('Export puis réimport d’une sauvegarde NotePilot valide', () => {
  const user: User = {
    id: 'local-1',
    email: 'etudiant@notepilot.local',
    fullName: 'Kouassi Jean-Marc',
    filiere: 'TS STIC',
    classe: 'TS STIC 1 A&B',
    createdAt: '2026-12-01T10:00:00.000Z',
  };
  const semester = createInitialTSSTIC1Semester(user.id);
  semester.ues[0].ecues[0].evaluations.push({
    id: 'eval-1',
    ecueId: semester.ues[0].ecues[0].id,
    title: 'Devoir 1',
    grade: 15.5,
    maxGrade: 20,
    coefficient: 2,
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
  });

  const json = exportBackupData(user, [semester]);
  const parsed = parseAndValidateBackup(json);

  assert.equal(parsed.schema, BACKUP_SCHEMA);
  assert.equal(parsed.version, BACKUP_VERSION);
  assert.equal(parsed.user?.fullName, 'Kouassi Jean-Marc');
  assert.equal(parsed.semesters.length, 1);
  const importedEval = parsed.semesters[0].ues[0].ecues[0].evaluations.find(
    (e) => e.id === 'eval-1'
  );
  assert.equal(importedEval?.grade, 15.5);
});

test('Rejet d’une sauvegarde avec schéma invalide ou note hors bornes', () => {
  assert.throws(
    () => parseAndValidateBackup('{"schema":"autre","version":1,"semesters":[]}'),
    /sauvegarde NotePilot valide/
  );

  const semester = createInitialTSSTIC1Semester('local-1');
  semester.ues[0].ecues[0].evaluations.push({
    id: 'eval-bad',
    ecueId: semester.ues[0].ecues[0].id,
    title: 'Note impossible',
    grade: 25,
    maxGrade: 20,
    coefficient: 1,
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
  });
  const badJson = exportBackupData(null, [semester]);
  assert.throws(() => parseAndValidateBackup(badJson), /Valeur hors bornes/);
});

test('Protection contre fichier trop volumineux et pollution de prototype', () => {
  const oversized = 'x'.repeat(MAX_BACKUP_BYTES + 1);
  assert.throws(() => parseAndValidateBackup(oversized), /taille maximale/);

  const semester = createInitialTSSTIC1Semester('local-1');
  const raw = JSON.stringify({
    schema: BACKUP_SCHEMA,
    version: BACKUP_VERSION,
    user: null,
    semesters: [semester],
    __proto__: { polluted: true },
  });
  const parsed = parseAndValidateBackup(raw);
  assert.equal((parsed as any).polluted, undefined);
});
