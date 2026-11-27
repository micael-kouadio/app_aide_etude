import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import fs from 'node:fs';

const DB_DIR = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
}

const DB_PATH = path.join(DB_DIR, 'app_suivi.db');
export const db = new DatabaseSync(DB_PATH);

// Active les clés étrangères
db.exec('PRAGMA foreign_keys = ON;');

export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      filiere TEXT DEFAULT 'TS STIC',
      classe TEXT DEFAULT 'TS STIC 1 A&B',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS semesters (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      academic_year TEXT NOT NULL,
      filiere TEXT NOT NULL,
      classe TEXT NOT NULL,
      is_archived INTEGER DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS ues (
      id TEXT PRIMARY KEY,
      semester_id TEXT NOT NULL,
      name TEXT NOT NULL,
      code TEXT,
      color TEXT NOT NULL,
      badge_bg TEXT,
      order_index INTEGER DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY(semester_id) REFERENCES semesters(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS ecues (
      id TEXT PRIMARY KEY,
      ue_id TEXT NOT NULL,
      name TEXT NOT NULL,
      code TEXT,
      hours REAL DEFAULT 0,
      credits REAL DEFAULT 1,
      unexcused_absence_hours REAL DEFAULT 0,
      target_grade REAL,
      catchup_policy TEXT DEFAULT 'REPLACE_EXAM',
      catchup_grade REAL,
      order_index INTEGER DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY(ue_id) REFERENCES ues(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS evaluations (
      id TEXT PRIMARY KEY,
      ecue_id TEXT NOT NULL,
      title TEXT NOT NULL,
      grade REAL,
      max_grade REAL DEFAULT 20,
      coefficient REAL DEFAULT 1,
      date TEXT,
      is_simulated INTEGER DEFAULT 0,
      is_catchup INTEGER DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY(ecue_id) REFERENCES ecues(id) ON DELETE CASCADE
    );
  `);
}
