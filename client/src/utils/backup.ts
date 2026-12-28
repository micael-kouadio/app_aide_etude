import { localDb } from '../db/indexedDb.ts';
import {
  exportBackupData,
  parseAndValidateBackup,
  MAX_BACKUP_BYTES,
} from '../../../shared/src/backup.ts';
import type { Semester, User } from '../../../shared/src/types.ts';

export function downloadBackupFile(user: User | null, semesters: Semester[]): void {
  const json = exportBackupData(user, semesters);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  const datePart = new Date().toISOString().slice(0, 10);
  const a = document.createElement('a');
  a.href = url;
  a.download = `notepilot-sauvegarde-${datePart}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function importBackupFile(
  file: File
): Promise<{ user: User | null; semesters: Semester[] }> {
  if (file.size > MAX_BACKUP_BYTES) {
    throw new Error('Le fichier dépasse la taille maximale autorisée (2 Mo).');
  }

  const rawText = await file.text();
  const backup = parseAndValidateBackup(rawText);

  await localDb.transaction(
    'rw',
    localDb.semesters,
    localDb.user,
    localDb.syncQueue,
    async () => {
      await localDb.semesters.clear();
      await localDb.syncQueue.clear();
      await localDb.semesters.bulkPut(backup.semesters);

      if (backup.user) {
        await localDb.user.clear();
        await localDb.user.put({
          id: backup.user.id,
          token: 'local-mode',
          profile: backup.user,
        });
      }
    }
  );

  return {
    user: backup.user,
    semesters: backup.semesters,
  };
}
