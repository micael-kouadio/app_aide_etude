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

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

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

app.post('/api/auth/register', (req, res) => {
  try {
    const { email, password, fullName, filiere, classe } = req.body;
    if (!email || !password || !fullName) {
      res.status(400).json({ error: 'Email, mot de passe et nom complet sont requis.' });
      return;
    }

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email.toLowerCase().trim());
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
    `).run(
      userId,
      email.toLowerCase().trim(),
      passwordHash,
      fullName.trim(),
      filiere || 'TS STIC',
      classe || 'TS STIC 1 A&B',
      now,
      now
    );

    // Initialise automatiquement le Semestre 1 TS STIC 1 (30 crédits) pour l'étudiant
    const initialSemester = seedTSSTIC1ForUser(userId);

    const token = generateToken({ userId, email: email.toLowerCase().trim() });
    res.status(201).json({
      token,
      user: {
        id: userId,
        email: email.toLowerCase().trim(),
        fullName: fullName.trim(),
        filiere: filiere || 'TS STIC',
        classe: classe || 'TS STIC 1 A&B',
      },
      initialSemester,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Erreur lors de l’inscription.' });
  }
});

app.post('/api/auth/login', (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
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
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Erreur lors de la connexion.' });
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

// Mise à jour des paramètres d'un ECUE (absences, objectif, rattrapage)
app.put('/api/ecues/:id', authMiddleware, (req, res) => {
  const userId = (req as any).user.userId;
  const ecueId = req.params.id;
  const success = updateECUESettings(ecueId, userId, req.body);
  if (!success) {
    res.status(403).json({ error: 'Action non autorisée ou ECUE introuvable.' });
    return;
  }
  res.json({ success: true });
});

// Saisie ou modification d'une évaluation
app.post('/api/evaluations', authMiddleware, (req, res) => {
  const userId = (req as any).user.userId;
  const evalId = saveEvaluation(req.body, userId);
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
  const { evaluations, targetGrade, upcomingCoefficient, maxGrade } = req.body;
  if (!Array.isArray(evaluations) || targetGrade === undefined) {
    res.status(400).json({ error: 'Paramètres invalides pour la simulation.' });
    return;
  }
  const result = solveRequiredGrade(evaluations, targetGrade, upcomingCoefficient || 1, maxGrade || 20);
  res.json(result);
});

// Démarrage du serveur
app.listen(PORT, () => {
  console.log(`[API Node.js] Serveur démarré sur http://localhost:${PORT}`);
});
