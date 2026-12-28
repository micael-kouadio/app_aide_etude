import { localDb } from '../db/indexedDb.ts';
import { createInitialTSSTIC1Semester } from '../../../shared/src/seedData.ts';
import type { Semester, SyncAction, User, SemesterStats, DiagnosticAlert } from '../../../shared/src/types.ts';
import { computeSemesterStats, generateDiagnosticAlerts } from '../../../shared/src/academicEngine.ts';

const rawApiUrl = import.meta.env.VITE_API_URL as string | undefined;
const API_BASE = rawApiUrl ? `${rawApiUrl.replace(/\/$/, '')}/api` : '/api';

// En production statique (ex. GitHub Pages) sans VITE_API_URL, aucun backend n'est appelé.
export const IS_STATIC_MODE =
  import.meta.env.VITE_STATIC_MODE === 'true' ||
  (import.meta.env.PROD && !rawApiUrl);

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

export async function createLocalProfile(payload: {
  fullName: string;
  email?: string;
  filiere?: string;
  classe?: string;
}): Promise<{ user: User; initialSemester: Semester }> {
  const now = new Date().toISOString();
  const user: User = {
    id: `local-${Date.now()}`,
    email: (payload.email || 'etudiant@notepilot.local').trim(),
    fullName: payload.fullName.trim() || 'Étudiant TS STIC',
    filiere: (payload.filiere || 'TS STIC').trim(),
    classe: (payload.classe || 'TS STIC 1 A&B').trim(),
    createdAt: now,
  };

  await localDb.user.clear();
  await localDb.user.put({ id: user.id, token: 'local-mode', profile: user });

  const existingSemesters = await localDb.semesters.toArray();
  let initialSemester: Semester;
  if (existingSemesters.length > 0) {
    initialSemester = existingSemesters[0];
  } else {
    initialSemester = createInitialTSSTIC1Semester(user.id);
    await localDb.semesters.put(initialSemester);
  }

  return { user, initialSemester };
}

export async function updateLocalProfile(updates: {
  fullName?: string;
  email?: string;
  filiere?: string;
  classe?: string;
}): Promise<User | null> {
  const localUsers = await localDb.user.toArray();
  const current = localUsers[0];
  const baseProfile: User = current?.profile || {
    id: 'local-offline-user',
    email: 'etudiant@notepilot.local',
    fullName: 'Étudiant TS STIC',
    filiere: 'TS STIC',
    classe: 'TS STIC 1 A&B',
    createdAt: new Date().toISOString(),
  };

  const updated: User = {
    ...baseProfile,
    fullName: updates.fullName !== undefined ? updates.fullName.trim() || baseProfile.fullName : baseProfile.fullName,
    email: updates.email !== undefined ? updates.email.trim() || baseProfile.email : baseProfile.email,
    filiere: updates.filiere !== undefined ? updates.filiere.trim() || baseProfile.filiere : baseProfile.filiere,
    classe: updates.classe !== undefined ? updates.classe.trim() : baseProfile.classe,
  };

  await localDb.user.put({
    id: updated.id,
    token: current?.token || 'local-mode',
    profile: updated,
  });

  return updated;
}

export async function getCurrentUser(): Promise<User | null> {
  if (!IS_STATIC_MODE) {
    try {
      const res = await fetchWithAuth(`${API_BASE}/auth/me`);
      if (res.ok) {
        const user = await res.json();
        return user;
      }
    } catch {
      console.warn('API non joignable, tentative de récupération utilisateur local');
    }
  }

  // Fallback / Mode 100 % local
  const localUsers = await localDb.user.toArray();
  return localUsers.length > 0 ? localUsers[0].profile : null;
}

// -------------------------------------------------------------
// CHARGEMENT DES SEMESTRES (AVEC CACHE OFFLINE)
// -------------------------------------------------------------

export async function loadUserSemesters(): Promise<Semester[]> {
  if (!IS_STATIC_MODE && navigator.onLine) {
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

  // Mode statique, hors-ligne ou erreur : lit depuis IndexedDB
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

  if (IS_STATIC_MODE) {
    return sem;
  }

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

  if (IS_STATIC_MODE) {
    return sem;
  }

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

  if (IS_STATIC_MODE) {
    return sem;
  }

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
  if (IS_STATIC_MODE) {
    await localDb.syncQueue.clear();
    return { synced: 0 };
  }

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

export async function resetSemesterToOfficial(userId: string): Promise<Semester> {
  if (!IS_STATIC_MODE && navigator.onLine && getAuthToken()) {
    try {
      const res = await fetchWithAuth(`${API_BASE}/semesters/reset`, { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        await localDb.semesters.clear();
        await localDb.syncQueue.clear();
        await localDb.semesters.put(data.semester);
        return data.semester;
      }
    } catch {
      // Fallback local si le serveur est injoignable
    }
  }

  const freshSem = createInitialTSSTIC1Semester(userId);
  await localDb.semesters.clear();
  await localDb.syncQueue.clear();
  await localDb.semesters.put(freshSem);
  return freshSem;
}
