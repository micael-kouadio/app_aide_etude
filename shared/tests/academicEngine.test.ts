import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialTSSTIC1Semester,
  computeSemesterStats,
  computeECUEStats,
  computeUEStats,
  solveRequiredGrade,
  calculateECUEAverage,
} from '../src/index.ts';
import type { ECUE, Evaluation } from '../src/types.ts';

test('Structure TS STIC 1 - Semestre 1', () => {
  const sem = createInitialTSSTIC1Semester('user-123');
  const stats = computeSemesterStats(sem);

  assert.equal(stats.totalCredits, 30, 'Le semestre doit comporter exactement 30 crédits');
  assert.equal(stats.totalHours, 450, 'Le volume horaire doit être de 450 h');
  assert.equal(stats.ues.length, 6, 'Il doit y avoir 6 UE');

  const ueLSH = stats.ues.find((u) => u.name.includes('LSH 16'));
  assert.ok(ueLSH);
  assert.equal(ueLSH.totalCredits, 6, 'L’UE LSH 16 doit comporter 6 crédits');
  const ecueEPS = ueLSH.ecues.find((e) => e.name.includes('Education physique'));
  assert.ok(ecueEPS);
  assert.equal(ecueEPS.credits, 2, 'L’ECUE EPS (LSH 163) doit comporter 2 crédits');
  assert.equal(ecueEPS.hours, 30, 'L’ECUE EPS (LSH 163) doit comporter 30 heures');
});

test('Calcul Moyenne ECUE pondérée par coefficients', () => {
  const evals: Evaluation[] = [
    { id: '1', ecueId: 'e1', title: 'CC', grade: 10, maxGrade: 20, coefficient: 1, createdAt: '', updatedAt: '' },
    { id: '2', ecueId: 'e1', title: 'DS', grade: 16, maxGrade: 20, coefficient: 2, createdAt: '', updatedAt: '' },
  ];
  const ecue: ECUE = {
    id: 'e1',
    ueId: 'u1',
    name: 'Algo',
    hours: 30,
    credits: 2,
    unexcusedAbsenceHours: 0,
    catchupPolicy: 'REPLACE_EXAM',
    evaluations: evals,
    createdAt: '',
    updatedAt: '',
  };

  // (10*1 + 16*2) / 3 = 42 / 3 = 14
  const avg = calculateECUEAverage(ecue);
  assert.equal(avg, 14);
});

test('Règle INP-HB : Note éliminatoire (< 6/20) invalide l’ECUE et l’UE', () => {
  const evalsElim: Evaluation[] = [
    { id: '1', ecueId: 'e1', title: 'DS', grade: 5.5, maxGrade: 20, coefficient: 1, createdAt: '', updatedAt: '' },
  ];
  const ecueElim: ECUE = {
    id: 'e1',
    ueId: 'u1',
    name: 'Algo',
    hours: 30,
    credits: 2,
    unexcusedAbsenceHours: 0,
    catchupPolicy: 'REPLACE_EXAM',
    evaluations: evalsElim,
    createdAt: '',
    updatedAt: '',
  };

  const ecueOk: ECUE = {
    id: 'e2',
    ueId: 'u1',
    name: 'C',
    hours: 30,
    credits: 2,
    unexcusedAbsenceHours: 0,
    catchupPolicy: 'REPLACE_EXAM',
    evaluations: [{ id: '2', ecueId: 'e2', title: 'DS', grade: 18, maxGrade: 20, coefficient: 1, createdAt: '', updatedAt: '' }],
    createdAt: '',
    updatedAt: '',
  };

  const ue = {
    id: 'u1',
    semesterId: 's1',
    name: 'UE Info',
    color: '#00D2FF',
    badgeBg: '',
    ecues: [ecueElim, ecueOk],
    createdAt: '',
    updatedAt: '',
  };

  const ueStats = computeUEStats(ue);
  // Moyenne UE = (5.5*2 + 18*2) / 4 = 11.75 (> 10)
  assert.equal(ueStats.realAverage, 11.75);
  // MAIS invalidée car Algo < 6/20
  assert.equal(ueStats.isInvalidated, true, 'L’UE doit être invalidée à cause de la note éliminatoire');
  assert.match(ueStats.invalidationReason ?? '', /strictement inférieure à 6\/20/);
});

test('Règle INP-HB : Malus d’absence non justifiée (-0.1 pt / h)', () => {
  const sem = createInitialTSSTIC1Semester('user-1');
  // Ajoutons 10 h d'absence sur un ECUE
  sem.ues[0].ecues[0].unexcusedAbsenceHours = 10;
  // Ajoutons une note de 15 partout pour avoir une moyenne brute de 15
  for (const ue of sem.ues) {
    for (const ecue of ue.ecues) {
      ecue.evaluations[0].grade = 15;
    }
  }

  const stats = computeSemesterStats(sem);
  assert.equal(stats.totalAbsenceHours, 10);
  assert.equal(stats.absenceMalus, 1.0, '10 h d’absence = -1.0 pt de malus');
  assert.equal(stats.rawAverage, 15);
  assert.equal(stats.correctedAverage, 14, 'Moyenne corrigée = 15 - 1.0 = 14');
});

test('Règle INP-HB : Validation du Semestre (Moyenne corrigée >= 12 et toutes UE valides)', () => {
  const sem = createInitialTSSTIC1Semester('user-1');
  for (const ue of sem.ues) {
    for (const ecue of ue.ecues) {
      ecue.evaluations[0].grade = 12.5;
    }
  }

  const stats = computeSemesterStats(sem);
  assert.equal(stats.isValidated, true, 'Le semestre doit être validé avec 12.5/20 partout');
  assert.equal(stats.status, 'VALIDE');
});

test('Simulateur Inversé : Calcul de la note requise', () => {
  const evals: Evaluation[] = [
    { id: '1', ecueId: 'e1', title: 'CC1', grade: 8, maxGrade: 20, coefficient: 1, createdAt: '', updatedAt: '' },
  ];

  // Si on veut 12/20 de moyenne avec une prochaine épreuve de coeff 1:
  // (8*1 + X*1) / 2 = 12 => 8 + X = 24 => X = 16
  const solve1 = solveRequiredGrade(evals, 12, 1, 20);
  assert.equal(solve1.requiredGrade, 16);
  assert.equal(solve1.isAchievable, true);

  // Si l'objectif exige > 20/20 (ex: cible 18 avec un 2/20 coeff 2 et prochaine coeff 1):
  // (2*2 + X*1) / 3 = 18 => 4 + X = 54 => X = 50 => Inatteignable !
  const evalsHard: Evaluation[] = [
    { id: '1', ecueId: 'e1', title: 'CC1', grade: 2, maxGrade: 20, coefficient: 2, createdAt: '', updatedAt: '' },
  ];
  const solveHard = solveRequiredGrade(evalsHard, 18, 1, 20);
  assert.equal(solveHard.isAchievable, false);
});
