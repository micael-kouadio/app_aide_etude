import crypto from 'node:crypto';

const EPHEMERAL_DEV_SECRET = crypto.randomBytes(32).toString('hex');

function getJwtSecret(): string {
  const envSecret = process.env.JWT_SECRET?.trim();
  if (envSecret) return envSecret;

  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET est requis en environnement de production.');
  }
  return EPHEMERAL_DEV_SECRET;
}

// Hachage sécurisé avec PBKDF2-SHA512
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.pbkdf2Sync(password, salt, 100000, 64, 'sha512').toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, originalHash] = parts;
  if (!salt || !originalHash) return false;

  const computedBuf = crypto.pbkdf2Sync(password, salt, 100000, 64, 'sha512');
  const originalBuf = Buffer.from(originalHash, 'hex');
  if (computedBuf.length !== originalBuf.length) return false;
  return crypto.timingSafeEqual(computedBuf, originalBuf);
}

// Token JWT HS256 signé sans dépendance externe
export function generateToken(payload: { userId: string; email: string }): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const exp = Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 30; // 30 jours
  const body = Buffer.from(JSON.stringify({ ...payload, exp })).toString('base64url');
  const signature = crypto
    .createHmac('sha256', getJwtSecret())
    .update(`${header}.${body}`)
    .digest('base64url');
  return `${header}.${body}.${signature}`;
}

export function verifyToken(token: string): { userId: string; email: string } | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [header, body, signature] = parts;
    if (!header || !body || !signature) return null;

    const headerDecoded = JSON.parse(Buffer.from(header, 'base64url').toString('utf8'));
    if (headerDecoded?.alg !== 'HS256' || headerDecoded?.typ !== 'JWT') return null;

    const expectedSig = crypto
      .createHmac('sha256', getJwtSecret())
      .update(`${header}.${body}`)
      .digest('base64url');

    const sigBuf = Buffer.from(signature, 'utf8');
    const expectedBuf = Buffer.from(expectedSig, 'utf8');
    if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
      return null;
    }

    const decoded = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!decoded?.userId || !decoded?.email) return null;
    if (decoded.exp && decoded.exp < Math.floor(Date.now() / 1000)) {
      return null; // Expiré
    }
    return { userId: String(decoded.userId), email: String(decoded.email) };
  } catch {
    return null;
  }
}
