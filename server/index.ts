import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { serve } from '@hono/node-server';
import { createApp } from './app.js';
import { normalizeAdminPath } from './auth.js';
import { createDatabase } from './db/client.js';
import { seedDatabaseIfEmpty } from './db/seed.js';

function loadEnvFile(): void {
  const envPath = path.resolve(process.cwd(), '.env');
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, 'utf8');
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim();
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

function resolveSessionSecret(dataDir: string): string {
  const fromEnv = process.env.SESSION_SECRET?.trim();
  if (fromEnv && fromEnv.length >= 24 && !fromEnv.includes('change-me')) {
    return fromEnv;
  }

  fs.mkdirSync(dataDir, { recursive: true });
  const secretFile = path.join(dataDir, '.session_secret');
  if (fs.existsSync(secretFile)) {
    const stored = fs.readFileSync(secretFile, 'utf8').trim();
    if (stored.length >= 32) return stored;
  }
  const generated = crypto.randomBytes(32).toString('hex');
  fs.writeFileSync(secretFile, generated, { mode: 0o600 });
  return generated;
}

loadEnvFile();

const port = Number(process.env.PORT ?? 3001);
const dbPath = path.resolve(process.cwd(), process.env.DB_PATH ?? 'data/woopy.db');
const uploadsDir = path.resolve(process.cwd(), process.env.UPLOADS_DIR ?? 'data/uploads');
const distDir = path.resolve(process.cwd(), 'dist');
const adminUsername = process.env.ADMIN_USERNAME?.trim() || 'woopy_admin';
const adminPassword = process.env.ADMIN_PASSWORD ?? 'woopy2026';
const adminPasswordHash = process.env.ADMIN_PASSWORD_HASH?.trim() || undefined;
const totpSecret = process.env.ADMIN_TOTP_SECRET?.trim() || undefined;
const adminPath = normalizeAdminPath(process.env.ADMIN_PATH);
const sessionSecret = resolveSessionSecret(path.dirname(dbPath));

const db = createDatabase(dbPath);
seedDatabaseIfEmpty(db);

const app = createApp({
  db,
  auth: { adminUsername, adminPassword, adminPasswordHash, totpSecret, adminPath, sessionSecret },
  uploadsDir,
  distDir: fs.existsSync(distDir) ? distDir : undefined,
});

serve({ fetch: app.fetch, port }, (info) => {
  console.log(`[Woopy Papi API] Listening on http://127.0.0.1:${info.port}`);
  console.log(`[Woopy Papi API] SQLite DB: ${dbPath}`);
  console.log(
    `[Woopy Papi Security] Secret Admin URL: ${adminPath !== '/admin' ? 'ACTIVE' : 'default'} | Auth: login+password${totpSecret ? '+2FA' : ''} | Session TTL: 60 min`,
  );
});
