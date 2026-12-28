import express from 'express';
import cors from 'cors';
import { initDatabase, db } from './db.ts';
import { hashPassword, verifyPassword, generateToken, verifyToken } from './services/authService.ts';
import {
  getUserSemesters,
  getSemesterTree,
  seedTSSTIC1ForUser,
  updateECUESettings,
  saveEvaluation,
  deleteEvaluation,
} from './services/semesterService.ts';
import { processSyncQueue } from './services/syncService.ts';
import { computeSemesterStats, generateDiagnosticAlerts, solveRequiredGrade } from '../../shared/src/academicEngine.ts';
import crypto from 'node:crypto';

// Initialise les tables SQLite
initDatabase();

const app = express();
const PORT = process.env.PORT || 4000;

const ALLOWED_ORIGINS = (process.env.CORS_ORIGIN || 'http://localhost:3000,http://127.0.0.1:3000')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || ALLOWED_ORIGINS.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Origine CORS non autorisée'));
      }
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '512kb' }));

app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Rate limiter mémoire simple pour les routes d'authentification
const authAttempts = new Map<string, { count: number; resetAt: number }>();
const AUTH_WINDOW_MS = 15 * 60 * 1000;
const AUTH_MAX_ATTEMPTS = 20;

function authRateLimit(req: express.Request, res: express.Response, next: express.NextFunction): void {
  const key = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const entry = authAttempts.get(key);
  if (!entry || entry.resetAt <= now) {
    authAttempts.set(key, { count: 1, resetAt: now + AUTH_WINDOW_MS });
    next();
    return;
  }
  if (entry.count >= AUTH_MAX_ATTEMPTS) {
    res.status(429).json({ error: 'Trop de tentatives. Réessaie dans quelques minutes.' });
    return;
  }
  entry.count += 1;
  next();
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VALID_CATCHUP_POLICIES = new Set(['REPLACE_EXAM', 'REPLACE_ECUE_AVERAGE']);

function isFiniteInRange(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
}

// Middleware d'authentification
function authMiddleware(req: express.Request, res: express.Response, next: express.NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Non authentifié. Token manquant.' });
    return;
  }
  const token = authHeader.split(' ')[1];
  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Session invalide ou expirée.' });
    return;
  }
  (req as any).user = payload;
  next();
}

// -------------------------------------------------------------
// ROUTES D'AUTHENTIFICATION
// -------------------------------------------------------------

app.post('/api/auth/register', authRateLimit, (req, res) => {
  try {
    const { email, password, fullName, filiere, classe } = req.body ?? {};
    if (typeof email !== 'string' || typeof password !== 'string' || typeof fullName !== 'string') {
      res.status(400).json({ error: 'Email, mot de passe et nom complet sont requis.' });
      return;
    }

    const normalizedEmail = email.toLowerCase().trim();
    const trimmedName = fullName.trim();
    if (!EMAIL_RE.test(normalizedEmail) || normalizedEmail.length > 160) {
      res.status(400).json({ error: 'Adresse email invalide.' });
      return;
    }
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Le mot de passe doit contenir entre 8 et 128 caractères.' });
      return;
    }
    if (!trimmedName || trimmedName.length > 120) {
      res.status(400).json({ error: 'Le nom complet est invalide (1 à 120 caractères).' });
      return;
    }

    const safeFiliere = typeof filiere === 'string' && filiere.trim() ? filiere.trim().slice(0, 80) : 'TS STIC';
    const safeClasse = typeof classe === 'string' && classe.trim() ? classe.trim().slice(0, 80) : 'TS STIC 1 A&B';

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail);
    if (existing) {
      res.status(409).json({ error: 'Un compte existe déjà avec cette adresse email.' });
      return;
    }

    const userId = `usr-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
    const passwordHash = hashPassword(password);
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO users (id, email, password_hash, full_name, filiere, classe, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(userId, normalizedEmail, passwordHash, trimmedName, safeFiliere, safeClasse, now, now);

    // Initialise automatiquement le Semestre 1 TS STIC 1 pour l'étudiant
    const initialSemester = seedTSSTIC1ForUser(userId);

    const token = generateToken({ userId, email: normalizedEmail });
    res.status(201).json({
      token,
      user: {
        id: userId,
        email: normalizedEmail,
        fullName: trimmedName,
        filiere: safeFiliere,
        classe: safeClasse,
      },
      initialSemester,
    });
  } catch (err) {
    console.error('[API] Erreur register:', err);
    res.status(500).json({ error: 'Erreur lors de l’inscription.' });
  }
});

app.post('/api/auth/login', authRateLimit, (req, res) => {
  try {
    const { email, password } = req.body ?? {};
    if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
      res.status(400).json({ error: 'Email et mot de passe requis.' });
      return;
    }

    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email.toLowerCase().trim()) as any;
    if (!user || !verifyPassword(password, user.password_hash)) {
      res.status(401).json({ error: 'Identifiants invalides.' });
      return;
    }

    const token = generateToken({ userId: user.id, email: user.email });
    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.full_name,
        filiere: user.filiere,
        classe: user.classe,
      },
    });
  } catch (err) {
    console.error('[API] Erreur login:', err);
    res.status(500).json({ error: 'Erreur lors de la connexion.' });
  }
});

app.get('/api/auth/me', authMiddleware, (req, res) => {
  const userId = (req as any).user.userId;
  const user = db.prepare('SELECT id, email, full_name, filiere, classe, created_at FROM users WHERE id = ?').get(userId) as any;
  if (!user) {
    res.status(404).json({ error: 'Utilisateur introuvable.' });
    return;
  }
  res.json({
    id: user.id,
    email: user.email,
    fullName: user.full_name,
    filiere: user.filiere,
    classe: user.classe,
    createdAt: user.created_at,
  });
});

// -------------------------------------------------------------
// ROUTES SEMESTRES & DONNÉES ACADÉMIQUES
// -------------------------------------------------------------

app.get('/api/semesters', authMiddleware, (req, res) => {
  const userId = (req as any).user.userId;
  const semesters = getUserSemesters(userId);
  res.json(semesters);
});

app.get('/api/semesters/:id', authMiddleware, (req, res) => {
  const userId = (req as any).user.userId;
  const semester = getSemesterTree(req.params.id, userId);
  if (!semester) {
    res.status(404).json({ error: 'Semestre introuvable.' });
    return;
  }
  res.json(semester);
});

app.get('/api/semesters/:id/stats', authMiddleware, (req, res) => {
  const userId = (req as any).user.userId;
  const semester = getSemesterTree(req.params.id, userId);
  if (!semester) {
    res.status(404).json({ error: 'Semestre introuvable.' });
    return;
  }
  const stats = computeSemesterStats(semester);
  const alerts = generateDiagnosticAlerts(stats);
  res.json({ stats, alerts });
});

// Réinitialisation du semestre sur la maquette officielle S1
app.post('/api/semesters/reset', authMiddleware, (req, res) => {
  try {
    const userId = (req as any).user.userId;
    db.prepare('DELETE FROM semesters WHERE user_id = ?').run(userId);
    const semester = seedTSSTIC1ForUser(userId);
    res.json({ semester });
  } catch (err) {
    console.error('[API] Erreur reset semestre:', err);
    res.status(500).json({ error: 'Erreur lors de la réinitialisation du semestre.' });
  }
});

// Mise à jour des paramètres d'un ECUE (absences, objectif, rattrapage)
app.put('/api/ecues/:id', authMiddleware, (req, res) => {
  const userId = (req as any).user.userId;
  const ecueId = req.params.id;
  const body = req.body ?? {};
  const payload: {
    unexcusedAbsenceHours?: number;
    targetGrade?: number | null;
    catchupPolicy?: 'REPLACE_EXAM' | 'REPLACE_ECUE_AVERAGE';
    catchupGrade?: number | null;
    credits?: number;
    hours?: number;
  } = {};

  if (body.unexcusedAbsenceHours !== undefined) {
    if (!isFiniteInRange(body.unexcusedAbsenceHours, 0, 500)) {
      res.status(400).json({ error: 'Heures d’absence invalides (0 à 500).' });
      return;
    }
    payload.unexcusedAbsenceHours = body.unexcusedAbsenceHours;
  }
  if (body.targetGrade !== undefined) {
    if (body.targetGrade !== null && !isFiniteInRange(body.targetGrade, 0, 20)) {
      res.status(400).json({ error: 'Objectif invalide (0 à 20).' });
      return;
    }
    payload.targetGrade = body.targetGrade;
  }
  if (body.catchupPolicy !== undefined) {
    if (typeof body.catchupPolicy !== 'string' || !VALID_CATCHUP_POLICIES.has(body.catchupPolicy)) {
      res.status(400).json({ error: 'Politique de rattrapage invalide.' });
      return;
    }
    payload.catchupPolicy = body.catchupPolicy as 'REPLACE_EXAM' | 'REPLACE_ECUE_AVERAGE';
  }
  if (body.catchupGrade !== undefined) {
    if (body.catchupGrade !== null && !isFiniteInRange(body.catchupGrade, 0, 20)) {
      res.status(400).json({ error: 'Note de rattrapage invalide (0 à 20).' });
      return;
    }
    payload.catchupGrade = body.catchupGrade;
  }
  if (body.credits !== undefined) {
    if (!isFiniteInRange(body.credits, 0.1, 60)) {
      res.status(400).json({ error: 'Crédits invalides (0.1 à 60).' });
      return;
    }
    payload.credits = body.credits;
  }
  if (body.hours !== undefined) {
    if (!isFiniteInRange(body.hours, 0, 1000)) {
      res.status(400).json({ error: 'Volume horaire invalide (0 à 1000).' });
      return;
    }
    payload.hours = body.hours;
  }

  const success = updateECUESettings(ecueId, userId, payload);
  if (!success) {
    res.status(403).json({ error: 'Action non autorisée ou ECUE introuvable.' });
    return;
  }
  res.json({ success: true });
});

// Saisie ou modification d'une évaluation
app.post('/api/evaluations', authMiddleware, (req, res) => {
  const userId = (req as any).user.userId;
  const body = req.body ?? {};
  if (typeof body.ecueId !== 'string' || !body.ecueId.trim()) {
    res.status(400).json({ error: 'ECUE invalide.' });
    return;
  }
  if (typeof body.title !== 'string' || !body.title.trim() || body.title.trim().length > 200) {
    res.status(400).json({ error: 'Intitulé d’évaluation invalide (1 à 200 caractères).' });
    return;
  }
  const maxGrade = body.maxGrade === undefined ? 20 : body.maxGrade;
  if (!isFiniteInRange(maxGrade, 0.01, 1000)) {
    res.status(400).json({ error: 'Barème invalide.' });
    return;
  }
  if (body.grade !== null && body.grade !== undefined && !isFiniteInRange(body.grade, 0, maxGrade)) {
    res.status(400).json({ error: `Note invalide (0 à ${maxGrade}).` });
    return;
  }
  const coefficient = body.coefficient === undefined ? 1 : body.coefficient;
  if (!isFiniteInRange(coefficient, 0.01, 100)) {
    res.status(400).json({ error: 'Coefficient invalide (0.01 à 100).' });
    return;
  }

  const evalId = saveEvaluation(
    {
      id: typeof body.id === 'string' && body.id.trim() ? body.id.trim().slice(0, 100) : undefined,
      ecueId: body.ecueId.trim(),
      title: body.title.trim(),
      grade: body.grade === undefined ? null : body.grade,
      maxGrade,
      coefficient,
      date: typeof body.date === 'string' ? body.date.slice(0, 64) : undefined,
      isSimulated: Boolean(body.isSimulated),
      isCatchup: Boolean(body.isCatchup),
    },
    userId
  );
  if (!evalId) {
    res.status(403).json({ error: 'Action non autorisée ou ECUE introuvable.' });
    return;
  }
  res.json({ success: true, evaluationId: evalId });
});

app.delete('/api/evaluations/:id', authMiddleware, (req, res) => {
  const userId = (req as any).user.userId;
  const success = deleteEvaluation(req.params.id, userId);
  if (!success) {
    res.status(403).json({ error: 'Action non autorisée ou évaluation introuvable.' });
    return;
  }
  res.json({ success: true });
});

// -------------------------------------------------------------
// ROUTE SYNCHRONISATION HORS-LIGNE (OFFLINE SYNC)
// -------------------------------------------------------------

app.post('/api/sync', authMiddleware, (req, res) => {
  const userId = (req as any).user.userId;
  const { actions, activeSemesterId } = req.body;
  if (!Array.isArray(actions)) {
    res.status(400).json({ error: 'Le champ actions doit être un tableau.' });
    return;
  }

  const result = processSyncQueue(userId, actions, activeSemesterId);
  res.json(result);
});

// -------------------------------------------------------------
// ROUTE SIMULATEUR INVERSÉ
// -------------------------------------------------------------

app.post('/api/simulator/solve', (req, res) => {
  const { evaluations, targetGrade, upcomingCoefficient, maxGrade } = req.body ?? {};
  const safeMax = maxGrade === undefined ? 20 : maxGrade;
  const safeCoeff = upcomingCoefficient === undefined ? 1 : upcomingCoefficient;
  if (
    !Array.isArray(evaluations) ||
    !isFiniteInRange(safeMax, 0.01, 1000) ||
    !isFiniteInRange(targetGrade, 0, safeMax) ||
    !isFiniteInRange(safeCoeff, 0.01, 100)
  ) {
    res.status(400).json({ error: 'Paramètres invalides pour la simulation.' });
    return;
  }
  const result = solveRequiredGrade(evaluations, targetGrade, safeCoeff, safeMax);
  res.json(result);
});

// Démarrage du serveur
app.listen(PORT, () => {
  console.log(`[API Node.js] Serveur démarré sur http://localhost:${PORT}`);
});
