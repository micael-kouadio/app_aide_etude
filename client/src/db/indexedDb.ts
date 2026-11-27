import Dexie, { type Table } from 'dexie';
import type { Semester, SyncAction, User } from '../../../shared/src/types.ts';

export interface LocalUser {
  id: string;
  token: string;
  profile: User;
}

export class NotePilotDB extends Dexie {
  semesters!: Table<Semester, string>;
  syncQueue!: Table<SyncAction, string>;
  user!: Table<LocalUser, string>;

  constructor() {
    super('NotePilotDB');
    this.version(1).stores({
      semesters: 'id, userId, academicYear',
      syncQueue: 'id, timestamp, entity',
      user: 'id'
    });
  }
}

export const localDb = new NotePilotDB();
