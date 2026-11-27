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
          saveEvaluation(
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
          processedCount++;
        } else if (action.type === 'DELETE') {
          deleteEvaluation(action.entityId, userId);
          processedCount++;
        }
      } else if (action.entity === 'ecue') {
        if (action.type === 'UPDATE') {
          updateECUESettings(action.entityId, userId, action.payload);
          processedCount++;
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
