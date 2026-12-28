import type { Semester, UE, ECUE, Evaluation } from './types.ts';

function makeEval(
  id: string,
  ecueId: string,
  title: string,
  coefficient: number,
  now: string
): Evaluation {
  return {
    id,
    ecueId,
    title,
    grade: null,
    maxGrade: 20,
    coefficient,
    createdAt: now,
    updatedAt: now,
  };
}

function makeECUE(
  id: string,
  ueId: string,
  code: string,
  name: string,
  hours: number,
  credits: number,
  targetGrade: number,
  evalSpecs: Array<{ suffix: string; title: string; coefficient: number }>,
  now: string
): ECUE {
  return {
    id,
    ueId,
    name,
    code,
    hours,
    credits,
    unexcusedAbsenceHours: 0,
    targetGrade,
    catchupPolicy: 'REPLACE_EXAM',
    evaluations: evalSpecs.map((spec) =>
      makeEval(`eval-${id}-${spec.suffix}`, id, spec.title, spec.coefficient, now)
    ),
    createdAt: now,
    updatedAt: now,
  };
}

export function createInitialTSSTIC1Semester(userId: string): Semester {
  const semesterId = `sem-ts-stic-1-s1-${Date.now()}`;
  const now = new Date().toISOString();

  const ues: UE[] = [
    {
      id: `ue-mag11-${semesterId}`,
      semesterId,
      name: 'MAG 11 — Mathématiques Générales',
      code: 'MAG 11',
      color: '#F59E0B',
      badgeBg: 'bg-amber-400',
      createdAt: now,
      updatedAt: now,
      ecues: [
        makeECUE(
          `ecue-mag111-${semesterId}`,
          `ue-mag11-${semesterId}`,
          'MAG 111',
          'Analyse Fondamentale',
          45,
          3,
          12,
          [
            { suffix: 'cc', title: 'Interrogation continue', coefficient: 1 },
            { suffix: 'ds', title: 'Devoir Surveillé Analyse', coefficient: 2 },
          ],
          now
        ),
        makeECUE(
          `ecue-mag112-${semesterId}`,
          `ue-mag11-${semesterId}`,
          'MAG 112',
          'Algèbre Fondamentale',
          45,
          3,
          12,
          [
            { suffix: 'cc', title: 'Interrogation Algèbre', coefficient: 1 },
            { suffix: 'ds', title: 'Devoir Surveillé Algèbre', coefficient: 2 },
          ],
          now
        ),
      ],
    },
    {
      id: `ue-tbo12-${semesterId}`,
      semesterId,
      name: 'TBO 12 — Technologies de Base des Ordinateurs',
      code: 'TBO 12',
      color: '#0EA5E9',
      badgeBg: 'bg-sky-500',
      createdAt: now,
      updatedAt: now,
      ecues: [
        makeECUE(
          `ecue-tbo122-${semesterId}`,
          `ue-tbo12-${semesterId}`,
          'TBO 122',
          'Architecture des Ordinateurs',
          15,
          1,
          13,
          [{ suffix: 'ds', title: 'DS Architecture des Ordinateurs', coefficient: 1 }],
          now
        ),
        makeECUE(
          `ecue-tbo124-${semesterId}`,
          `ue-tbo12-${semesterId}`,
          'TBO 124',
          'Systèmes d’Exploitation',
          15,
          1,
          13,
          [{ suffix: 'cc', title: 'Contrôle continu SE', coefficient: 1 }],
          now
        ),
        makeECUE(
          `ecue-tbo125-${semesterId}`,
          `ue-tbo12-${semesterId}`,
          'TBO 125',
          'Bureautique, Internet et outils IA',
          15,
          1,
          14,
          [{ suffix: 'tp', title: 'Évaluation pratique', coefficient: 1 }],
          now
        ),
      ],
    },
    {
      id: `ue-cin13-${semesterId}`,
      semesterId,
      name: 'CIN 13 — Codage Informatique',
      code: 'CIN 13',
      color: '#6366F1',
      badgeBg: 'bg-indigo-500',
      createdAt: now,
      updatedAt: now,
      ecues: [
        makeECUE(
          `ecue-cin131-${semesterId}`,
          `ue-cin13-${semesterId}`,
          'CIN 131',
          'Algorithmique et Structures de données',
          30,
          2,
          14,
          [
            { suffix: 'cc', title: 'Interrogation écrite 1', coefficient: 1 },
            { suffix: 'ds', title: 'Examen partiel / DS', coefficient: 2 },
          ],
          now
        ),
        makeECUE(
          `ecue-cin132-${semesterId}`,
          `ue-cin13-${semesterId}`,
          'CIN 132',
          'Programmation Langage C',
          30,
          2,
          13,
          [
            { suffix: 'tp', title: 'TP Noté C', coefficient: 1 },
            { suffix: 'ds', title: 'DS Programmation C', coefficient: 2 },
          ],
          now
        ),
        makeECUE(
          `ecue-cin133-${semesterId}`,
          `ue-cin13-${semesterId}`,
          'CIN 133',
          'Programmation Langage Python',
          30,
          2,
          15,
          [
            { suffix: 'tp', title: 'Mini-Projet Python', coefficient: 1 },
            { suffix: 'ds', title: 'Examen Python', coefficient: 2 },
          ],
          now
        ),
      ],
    },
    {
      id: `ue-bae14-${semesterId}`,
      semesterId,
      name: 'BAE 14 — Base de l’Electronique',
      code: 'BAE 14',
      color: '#8B5CF6',
      badgeBg: 'bg-violet-500',
      createdAt: now,
      updatedAt: now,
      ecues: [
        makeECUE(
          `ecue-bae141-${semesterId}`,
          `ue-bae14-${semesterId}`,
          'BAE 141',
          'Circuits électriques',
          30,
          2,
          13,
          [{ suffix: 'ds', title: 'DS Circuits électriques', coefficient: 2 }],
          now
        ),
        makeECUE(
          `ecue-bae142-${semesterId}`,
          `ue-bae14-${semesterId}`,
          'BAE 142',
          'Electronique Analogique 1',
          30,
          2,
          13,
          [
            { suffix: 'tp', title: 'TP Électronique analogique', coefficient: 1 },
            { suffix: 'ds', title: 'DS Électronique analogique', coefficient: 2 },
          ],
          now
        ),
        makeECUE(
          `ecue-bae143-${semesterId}`,
          `ue-bae14-${semesterId}`,
          'BAE 143',
          'Électronique Numérique (CM/TD)',
          30,
          2,
          13,
          [
            { suffix: 'tp', title: 'TP Électronique numérique', coefficient: 1 },
            { suffix: 'ds', title: 'DS Électronique numérique', coefficient: 2 },
          ],
          now
        ),
      ],
    },
    {
      id: `ue-pro15-${semesterId}`,
      semesterId,
      name: 'PRO 15 — Professionnelle',
      code: 'PRO 15',
      color: '#14B8A6',
      badgeBg: 'bg-teal-500',
      createdAt: now,
      updatedAt: now,
      ecues: [
        makeECUE(
          `ecue-pro151-${semesterId}`,
          `ue-pro15-${semesterId}`,
          'PRO 151',
          'Projet Découverte (Technique de communication)',
          30,
          2,
          14,
          [
            { suffix: 'oral', title: 'Exposé oral & Synthèse', coefficient: 1 },
            { suffix: 'ecrit', title: 'Épreuve écrite finale', coefficient: 2 },
          ],
          now
        ),
        makeECUE(
          `ecue-pro152-${semesterId}`,
          `ue-pro15-${semesterId}`,
          'PRO 152',
          'Droit de la Propriété industrielle',
          15,
          1,
          13,
          [{ suffix: 'cc', title: 'Contrôle continu Droit', coefficient: 1 }],
          now
        ),
      ],
    },
    {
      id: `ue-lsh16-${semesterId}`,
      semesterId,
      name: 'LSH 16 — Langues, Sciences Humaines',
      code: 'LSH 16',
      color: '#10B981',
      badgeBg: 'bg-emerald-500',
      createdAt: now,
      updatedAt: now,
      ecues: [
        makeECUE(
          `ecue-lsh161-${semesterId}`,
          `ue-lsh16-${semesterId}`,
          'LSH 161',
          'Anglais',
          30,
          2,
          14,
          [{ suffix: 'ds', title: 'Test écrit & Oral', coefficient: 2 }],
          now
        ),
        makeECUE(
          `ecue-lsh162-${semesterId}`,
          `ue-lsh16-${semesterId}`,
          'LSH 162',
          'Organisation et gestion des Entreprises',
          30,
          2,
          13,
          [{ suffix: 'ds', title: 'Examen OGE', coefficient: 2 }],
          now
        ),
        makeECUE(
          `ecue-lsh163-${semesterId}`,
          `ue-lsh16-${semesterId}`,
          'LSH 163',
          'Education physique et sportive + secourisme',
          30,
          2,
          15,
          [{ suffix: 'pratique', title: 'Pratique EPS & Secourisme', coefficient: 1 }],
          now
        ),
      ],
    },
  ];

  return {
    id: semesterId,
    userId,
    name: 'Semestre 1',
    academicYear: '2026-2027',
    filiere: 'TS STIC',
    classe: 'TS STIC 1 A&B',
    isArchived: false,
    ues,
    createdAt: now,
    updatedAt: now,
  };
}
