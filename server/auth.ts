import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import type { Context, Next } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { isHttpsRequest } from './security/csrf.js';
import { getClientIp } from './security/rateLimit.js';

export const SESSION_COOKIE_NAME = 'woopy_admin_session';
export const SESSION_TTL_MS = 1000 * 60 * 60; // 1 hour strict session lifetime

export interface AuthConfig {
  adminUsername?: string;
  adminPassword: string;
  adminPasswordHash?: string;
  totpSecret?: string;
  adminPath: string;
  sessionSecret: string;
}

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

export function hashPasswordScrypt(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

export function normalizeAdminPath(raw?: string): string {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return '/admin';
  const withLeading = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  const cleaned = withLeading.replace(/\/+$/, '');
  return cleaned || '/admin';
}

export function matchesAdminPath(candidate: string | undefined, expectedPath: string): boolean {
  if (!candidate) return false;
  const normCandidate = normalizeAdminPath(candidate);
  const normExpected = normalizeAdminPath(expectedPath);
  const a = crypto.createHash('sha256').update(normCandidate).digest();
  const b = crypto.createHash('sha256').update(normExpected).digest();
  return crypto.timingSafeEqual(a, b);
}

function getStoredUsername(db: DatabaseSync): string | null {
  const row = db
    .prepare("SELECT value FROM admin_credentials WHERE key = 'username'")
    .get() as { value?: string } | undefined;
  return row?.value ?? null;
}

export function setStoredUsername(db: DatabaseSync, username: string): void {
  const normalized = username.trim().toLowerCase();
  db.prepare(
    `INSERT OR REPLACE INTO admin_credentials (key, value, updated_at)
     VALUES ('username', ?, datetime('now'))`,
  ).run(normalized);
}

export function getActiveAdminUsername(auth: AuthConfig, db?: DatabaseSync): string | null {
  const stored = db ? getStoredUsername(db) : null;
  const raw = (stored || auth.adminUsername || '').trim().toLowerCase();
  return raw || null;
}

/**
 * Constant-time username verification (case-insensitive, trimmed).
 */
export function verifyUsername(input: string, auth: AuthConfig, db?: DatabaseSync): boolean {
  const expected = getActiveAdminUsername(auth, db);
  if (!expected) return true;
  const candidate = input.trim().toLowerCase();
  if (!candidate || candidate.length > 100) return false;
  const a = crypto.createHash('sha256').update(candidate).digest();
  const b = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

function getStoredPasswordHash(db: DatabaseSync): string | null {
  const row = db
    .prepare("SELECT value FROM admin_credentials WHERE key = 'password_hash'")
    .get() as { value?: string } | undefined;
  return row?.value ?? null;
}

export function setStoredPasswordHash(db: DatabaseSync, password: string): void {
  const hash = hashPasswordScrypt(password);
  db.prepare(
    `INSERT OR REPLACE INTO admin_credentials (key, value, updated_at)
     VALUES ('password_hash', ?, datetime('now'))`,
  ).run(hash);
}

/**
 * Constant-time password verification without leaking password length.
 * Priority: 1) DB-stored scrypt hash (after admin password change), 2) env scrypt hash, 3) env password.
 */
export function verifyPassword(input: string, auth: AuthConfig, db?: DatabaseSync): boolean {
  if (!input || input.length > 256) return false;

  const activeHash = (db ? getStoredPasswordHash(db) : null) || auth.adminPasswordHash;
  if (activeHash && activeHash.startsWith('scrypt:')) {
    const [, salt, storedHex] = activeHash.split(':');
    if (!salt || !storedHex) return false;
    const derived = crypto.scryptSync(input, salt, 64);
    const stored = Buffer.from(storedHex, 'hex');
    if (derived.length !== stored.length) return false;
    return crypto.timingSafeEqual(derived, stored);
  }

  const inputDigest = crypto.createHash('sha256').update(input).digest();
  const expectedDigest = crypto.createHash('sha256').update(auth.adminPassword).digest();
  return crypto.timingSafeEqual(inputDigest, expectedDigest);
}

export function createSessionToken(secret: string): string {
  const jti = crypto.randomBytes(18).toString('base64url');
  const payload = Buffer.from(
    JSON.stringify({ role: 'admin', jti, exp: Date.now() + SESSION_TTL_MS }),
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifySessionSignature(token: string | undefined, secret: string): boolean {
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expected = crypto.createHmac('sha256', secret).update(payload).digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return false;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      role?: string;
      exp?: number;
    };
    return parsed.role === 'admin' && typeof parsed.exp === 'number' && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

export function issueAdminSession(c: Context, db: DatabaseSync, secret: string): string {
  const token = createSessionToken(secret);
  const tokenHash = sha256Hex(token);
  const expiresIso = new Date(Date.now() + SESSION_TTL_MS)
    .toISOString()
    .replace('T', ' ')
    .slice(0, 19);
  const ip = getClientIp(c);
  const ua = (c.req.header('user-agent') ?? '').slice(0, 200);

  db.prepare("DELETE FROM admin_sessions WHERE expires_at <= datetime('now')").run();
  db.prepare(
    'INSERT INTO admin_sessions (token_hash, ip, user_agent, expires_at) VALUES (?, ?, ?, ?)',
  ).run(tokenHash, ip, ua, expiresIso);

  setCookie(c, SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'Strict',
    secure: isHttpsRequest(c),
    path: '/',
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  });

  return token;
}

export function revokeCurrentSession(c: Context, db: DatabaseSync): void {
  const token = getCookie(c, SESSION_COOKIE_NAME);
  if (token) {
    db.prepare(
      "UPDATE admin_sessions SET revoked_at = datetime('now') WHERE token_hash = ? AND revoked_at IS NULL",
    ).run(sha256Hex(token));
  }
  deleteCookie(c, SESSION_COOKIE_NAME, { path: '/' });
}

export function revokeAllAdminSessions(db: DatabaseSync): number {
  const res = db
    .prepare("UPDATE admin_sessions SET revoked_at = datetime('now') WHERE revoked_at IS NULL")
    .run();
  return Number(res.changes ?? 0);
}

export function isAdminAuthenticated(c: Context, db: DatabaseSync, secret: string): boolean {
  const token = getCookie(c, SESSION_COOKIE_NAME);
  if (!token || !verifySessionSignature(token, secret)) {
    return false;
  }
  const row = db
    .prepare(
      `SELECT token_hash FROM admin_sessions
       WHERE token_hash = ? AND revoked_at IS NULL AND expires_at > datetime('now')`,
    )
    .get(sha256Hex(token)) as { token_hash?: string } | undefined;
  return Boolean(row?.token_hash);
}

export function requireAdmin(db: DatabaseSync, secret: string) {
  return async (c: Context, next: Next) => {
    if (!isAdminAuthenticated(c, db, secret)) {
      return c.json({ error: 'Unauthorized' }, 401);
    }
    await next();
  };
}
