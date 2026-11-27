import { localDb } from '../db/indexedDb.ts';
import type { Semester, SyncAction, User, SemesterStats, DiagnosticAlert } from '../../../shared/src/types.ts';
import { computeSemesterStats, generateDiagnosticAlerts } from '../../../shared/src/academicEngine.ts';

const API_BASE = '/api';

export function getAuthToken(): string | null {
  return localStorage.getItem('notepilot_token');
}

export function setAuthToken(token: string) {
  localStorage.setItem('notepilot_token', token);
}

export function removeAuthToken() {
  localStorage.removeItem('notepilot_token');
}

export async function fetchWithAuth(url: string, options: RequestInit = {}) {
  const token = getAuthToken();
  const headers = new Headers(options.headers || {});
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  headers.set('Content-Type', 'application/json');

  return fetch(url, { ...options, headers });
}

// -------------------------------------------------------------
// AUTHENTIFICATION
// -------------------------------------------------------------

export async function loginUser(email: string, password: string): Promise<{ token: string; user: User }> {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Échec de connexion');
  }

  const data = await res.json();
  setAuthToken(data.token);
  await localDb.user.put({ id: data.user.id, token: data.token, profile: data.user });
  return data;
}

export async function registerUser(payload: {
  email: string;
  password: string;
  fullName: string;
  filiere?: string;
  classe?: string;
}): Promise<{ token: string; user: User; initialSemester: Semester }> {
  const res = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Échec de l’inscription');
  }

  const data = await res.json();
  setAuthToken(data.token);
  await localDb.user.put({ id: data.user.id, token: data.token, profile: data.user });
  if (data.initialSemester) {
    await localDb.semesters.put(data.initialSemester);
  }
  return data;
}

export async function getCurrentUser(): Promise<User | null> {
  try {
    const res = await fetchWithAuth(`${API_BASE}/auth/me`);
    if (res.ok) {
      const user = await res.json();
      return user;
    }
  } catch (e) {
    console.warn('API non joignable, tentative de récupération utilisateur local');
  }

  // Fallback local
  const localUsers = await localDb.user.toArray();
  return localUsers.length > 0 ? localUsers[0].profile : null;
}

// -------------------------------------------------------------
// CHARGEMENT DES SEMESTRES (AVEC CACHE OFFLINE)
// -------------------------------------------------------------

export async function loadUserSemesters(): Promise<Semester[]> {
  // Tente d'abord le réseau
  if (navigator.onLine) {
    try {
      const res = await fetchWithAuth(`${API_BASE}/semesters`);
      if (res.ok) {
        const remoteSemesters: Semester[] = await res.json();
        // Met en cache local
        for (const s of remoteSemesters) {
          await localDb.semesters.put(s);
        }
        return remoteSemesters;
      }
    } catch (err) {
      console.warn('Erreur réseau lors de la récupération des semestres, bascule sur IndexedDB:', err);
    }
  }

  // Si hors-ligne ou erreur, lit depuis IndexedDB
  const cached = await localDb.semesters.toArray();
  return cached;
}

// -------------------------------------------------------------
// MUTATIONS OFFLINE-FIRST (AVEC FILE DE SYNCHRONISATION)
// -------------------------------------------------------------

export async function saveEvaluationOfflineFirst(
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
  semesterId: string
): Promise<Semester> {
  const evalId = evaluation.id || `eval-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const now = new Date().toISOString();

  // 1. Mise à jour optimiste dans IndexedDB
  const sem = await localDb.semesters.get(semesterId);
  if (!sem) throw new Error('Semestre introuvable localement');

  for (const ue of sem.ues) {
    for (const ecue of ue.ecues) {
      if (ecue.id === evaluation.ecueId) {
        const existingIdx = ecue.evaluations.findIndex((e) => e.id === evalId);
        const evalObj = {
          id: evalId,
          ecueId: evaluation.ecueId,
          title: evaluation.title,
          grade: evaluation.grade,
          maxGrade: evaluation.maxGrade || 20,
          coefficient: evaluation.coefficient,
          date: evaluation.date,
          isSimulated: Boolean(evaluation.isSimulated),
          isCatchup: Boolean(evaluation.isCatchup),
          createdAt: existingIdx >= 0 ? ecue.evaluations[existingIdx].createdAt : now,
          updatedAt: now,
        };

        if (existingIdx >= 0) {
          ecue.evaluations[existingIdx] = evalObj;
        } else {
          ecue.evaluations.push(evalObj);
        }
      }
    }
  }

  sem.updatedAt = now;
  await localDb.semesters.put(sem);

  // 2. Tente l'envoi au serveur ou met en file d'attente
  if (navigator.onLine) {
    try {
      const res = await fetchWithAuth(`${API_BASE}/evaluations`, {
        method: 'POST',
        body: JSON.stringify({ ...evaluation, id: evalId }),
      });
      if (res.ok) {
        return sem;
      }
    } catch {
      // Échec réseau, on bascule en file d'attente
    }
  }

  // Ajout à la file de synchronisation hors-ligne
  const syncAction: SyncAction = {
    id: `sync-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    type: evaluation.id ? 'UPDATE' : 'CREATE',
    entity: 'evaluation',
    entityId: evalId,
    payload: { ...evaluation, id: evalId },
    timestamp: Date.now(),
  };
  await localDb.syncQueue.put(syncAction);

  return sem;
}

export async function deleteEvaluationOfflineFirst(
  evalId: string,
  ecueId: string,
  semesterId: string
): Promise<Semester> {
  const sem = await localDb.semesters.get(semesterId);
  if (!sem) throw new Error('Semestre introuvable');

  for (const ue of sem.ues) {
    for (const ecue of ue.ecues) {
      if (ecue.id === ecueId) {
        ecue.evaluations = ecue.evaluations.filter((e) => e.id !== evalId);
      }
    }
  }

  await localDb.semesters.put(sem);

  if (navigator.onLine) {
    try {
      const res = await fetchWithAuth(`${API_BASE}/evaluations/${evalId}`, {
        method: 'DELETE',
      });
      if (res.ok) return sem;
    } catch {}
  }

  // Queue offline action
  await localDb.syncQueue.put({
    id: `sync-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    type: 'DELETE',
    entity: 'evaluation',
    entityId: evalId,
    payload: {},
    timestamp: Date.now(),
  });

  return sem;
}

export async function updateECUESettingsOfflineFirst(
  ecueId: string,
  semesterId: string,
  data: {
    unexcusedAbsenceHours?: number;
    targetGrade?: number | null;
    catchupPolicy?: 'REPLACE_EXAM' | 'REPLACE_ECUE_AVERAGE';
    catchupGrade?: number | null;
  }
): Promise<Semester> {
  const sem = await localDb.semesters.get(semesterId);
  if (!sem) throw new Error('Semestre introuvable');

  for (const ue of sem.ues) {
    for (const ecue of ue.ecues) {
      if (ecue.id === ecueId) {
        if (data.unexcusedAbsenceHours !== undefined) ecue.unexcusedAbsenceHours = data.unexcusedAbsenceHours;
        if (data.targetGrade !== undefined) ecue.targetGrade = data.targetGrade;
        if (data.catchupPolicy !== undefined) ecue.catchupPolicy = data.catchupPolicy;
        if (data.catchupGrade !== undefined) ecue.catchupGrade = data.catchupGrade;
      }
    }
  }

  await localDb.semesters.put(sem);

  if (navigator.onLine) {
    try {
      const res = await fetchWithAuth(`${API_BASE}/ecues/${ecueId}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      });
      if (res.ok) return sem;
    } catch {}
  }

  await localDb.syncQueue.put({
    id: `sync-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    type: 'UPDATE',
    entity: 'ecue',
    entityId: ecueId,
    payload: data,
    timestamp: Date.now(),
  });

  return sem;
}

// -------------------------------------------------------------
// VIDAGE DE LA FILE DE SYNCHRONISATION (QUAND ON REPASSE EN LIGNE)
// -------------------------------------------------------------

export async function flushSyncQueue(activeSemesterId?: string): Promise<{ synced: number }> {
  if (!navigator.onLine) return { synced: 0 };

  const pending = await localDb.syncQueue.toArray();
  if (pending.length === 0) return { synced: 0 };

  try {
    const res = await fetchWithAuth(`${API_BASE}/sync`, {
      method: 'POST',
      body: JSON.stringify({ actions: pending, activeSemesterId }),
    });

    if (res.ok) {
      const result = await res.json();
      // Supprime les actions traitées
      await localDb.syncQueue.clear();

      // Met à jour le cache avec les semestres renvoyés par le serveur
      if (result.updatedSemesters && result.updatedSemesters.length > 0) {
        for (const s of result.updatedSemesters) {
          await localDb.semesters.put(s);
        }
      }
      return { synced: result.processedCount };
    }
  } catch (err) {
    console.error('Erreur lors du flush de synchronisation:', err);
  }

  return { synced: 0 };
}
