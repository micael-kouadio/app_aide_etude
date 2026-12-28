import { saveEvaluation, deleteEvaluation, updateECUESettings, getSemesterTree } from './semesterService.ts';
import type { SyncAction, Semester } from '../../../shared/src/types.ts';

export interface SyncResult {
  processedCount: number;
  errors: { actionId: string; error: string }[];
  updatedSemesters: Semester[];
}

export function processSyncQueue(
  userId: string,
  actions: SyncAction[],
  activeSemesterId?: string
): SyncResult {
  let processedCount = 0;
  const errors: { actionId: string; error: string }[] = [];

  // Trie par timestamp pour appliquer les modifications dans l'ordre chronologique
  const sortedActions = [...actions].sort((a, b) => a.timestamp - b.timestamp);

  for (const action of sortedActions) {
    try {
      if (action.entity === 'evaluation') {
        if (action.type === 'CREATE' || action.type === 'UPDATE') {
          const evalId = saveEvaluation(
            {
              id: action.entityId,
              ecueId: action.payload.ecueId,
              title: action.payload.title,
              grade: action.payload.grade,
              maxGrade: action.payload.maxGrade,
              coefficient: action.payload.coefficient,
              date: action.payload.date,
              isSimulated: action.payload.isSimulated,
              isCatchup: action.payload.isCatchup,
            },
            userId
          );
          if (evalId) {
            processedCount++;
          } else {
            errors.push({ actionId: action.id, error: 'Action non autorisée ou ECUE introuvable.' });
          }
        } else if (action.type === 'DELETE') {
          const ok = deleteEvaluation(action.entityId, userId);
          if (ok) {
            processedCount++;
          } else {
            errors.push({ actionId: action.id, error: 'Action non autorisée ou évaluation introuvable.' });
          }
        }
      } else if (action.entity === 'ecue') {
        if (action.type === 'UPDATE') {
          const ok = updateECUESettings(action.entityId, userId, action.payload);
          if (ok) {
            processedCount++;
          } else {
            errors.push({ actionId: action.id, error: 'Action non autorisée ou ECUE introuvable.' });
          }
        }
      }
    } catch (err: any) {
      errors.push({ actionId: action.id, error: err.message || 'Erreur inconnue' });
    }
  }

  const updatedSemesters: Semester[] = [];
  if (activeSemesterId) {
    const sem = getSemesterTree(activeSemesterId, userId);
    if (sem) updatedSemesters.push(sem);
  }

  return {
    processedCount,
    errors,
    updatedSemesters,
  };
}
