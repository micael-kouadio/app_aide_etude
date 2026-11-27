export type CatchupPolicy = 'REPLACE_EXAM' | 'REPLACE_ECUE_AVERAGE';

export interface User {
  id: string;
  email: string;
  fullName: string;
  filiere: string;
  classe: string;
  createdAt: string;
}

export interface Evaluation {
  id: string;
  ecueId: string;
  title: string;
  grade: number | null; // Note sur 20 (ou null si note à venir / non renseignée)
  maxGrade: number;     // Par défaut 20
  coefficient: number;  // Coefficient de l'évaluation
  date?: string;
  isSimulated?: boolean; // Pour le simulateur direct
  isCatchup?: boolean;   // Évaluation de rattrapage
  createdAt: string;
  updatedAt: string;
}

export interface ECUE {
  id: string;
  ueId: string;
  name: string;
  code?: string;
  hours: number;
  credits: number;
  unexcusedAbsenceHours: number; // Saisie par ECUE
  targetGrade?: number | null;   // Objectif personnel de moyenne (ex: 14/20)
  catchupPolicy: CatchupPolicy;  // Choix utilisateur: REPLACE_EXAM ou REPLACE_ECUE_AVERAGE
  catchupGrade?: number | null;  // Note obtenue au rattrapage
  evaluations: Evaluation[];
  createdAt: string;
  updatedAt: string;
}

export interface UE {
  id: string;
  semesterId: string;
  name: string;
  code?: string;
  color: string;       // Couleur pour le style néobrutaliste (ex: #FFE600, #FF6B6B, etc.)
  badgeBg: string;     // Classes tailwind ou codes hex
  ecues: ECUE[];
  createdAt: string;
  updatedAt: string;
}

export interface Semester {
  id: string;
  userId: string;
  name: string;          // Ex: "Semestre 1"
  academicYear: string;  // Ex: "2026-2027"
  filiere: string;       // Ex: "TS STIC"
  classe: string;        // Ex: "TS STIC 1 A&B"
  isArchived: boolean;
  ues: UE[];
  createdAt: string;
  updatedAt: string;
}

// Résultats de calcul
export interface ECUEStats {
  ecueId: string;
  name: string;
  credits: number;
  hours: number;
  absenceHours: number;
  absenceMalus: number; // 0.1 * absenceHours
  realAverage: number | null;      // Moyenne réelle basée sur notes saisies
  simulatedAverage: number | null; // Moyenne incluant les notes simulées
  isInvalidated: boolean;          // true si moyenne réelle < 6
  rattrapageStatus: 'NONE' | 'MANDATORY' | 'OPTIONAL' | 'VALIDATED'; // <6: MANDATORY, >=12: VALIDATED, 6-12: OPTIONAL si UE non validée
  targetGrade?: number | null;
  targetGap?: number | null;       // realAverage - targetGrade
}

export interface UEStats {
  ueId: string;
  name: string;
  color: string;
  totalCredits: number;
  totalHours: number;
  realAverage: number | null;
  simulatedAverage: number | null;
  isInvalidated: boolean;          // Moyenne < 10 OU au moins un ECUE < 6
  invalidationReason?: string;
  ecues: ECUEStats[];
}

export interface SemesterStats {
  semesterId: string;
  totalCredits: number;
  totalHours: number;
  totalAbsenceHours: number;
  absenceMalus: number; // 0.1 * totalAbsenceHours
  rawAverage: number | null;       // Moyenne brute pondérée par crédits UE
  correctedAverage: number | null; // rawAverage - absenceMalus
  simulatedRawAverage: number | null;
  simulatedCorrectedAverage: number | null;
  isValidated: boolean;            // Toutes UE validées ET correctedAverage >= 12
  status: 'VALIDE' | 'A_RISQUE' | 'INVALIDE';
  rattrapageECUEs: {
    ecueId: string;
    ecueName: string;
    ueName: string;
    average: number;
    type: 'MANDATORY' | 'OPTIONAL';
  }[];
  ues: UEStats[];
}

export interface DiagnosticAlert {
  type: 'danger' | 'warning' | 'success' | 'info';
  title: string;
  message: string;
  ecueId?: string;
  ueId?: string;
}

// Synchronisation hors-ligne
export interface SyncAction {
  id: string;
  type: 'CREATE' | 'UPDATE' | 'DELETE';
  entity: 'evaluation' | 'ecue' | 'ue' | 'semester' | 'user';
  entityId: string;
  payload: any;
  timestamp: number;
}
