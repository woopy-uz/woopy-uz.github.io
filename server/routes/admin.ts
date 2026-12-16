import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { Hono } from 'hono';
import { z } from 'zod';
import {
  getActiveAdminUsername,
  isAdminAuthenticated,
  issueAdminSession,
  matchesAdminPath,
  requireAdmin,
  revokeAllAdminSessions,
  revokeCurrentSession,
  SESSION_TTL_MS,
  setStoredPasswordHash,
  setStoredUsername,
  verifyPassword,
  verifyUsername,
  type AuthConfig,
} from '../auth.js';
import { NotFoundError, StockConflictError, type StoreRepository } from '../db/repository.js';
import type { SecurityAuditLogger } from '../security/audit.js';
import { ensureCsrfCookie, requireAdminCsrf } from '../security/csrf.js';
import { getClientIp, type SecurityLimiters } from '../security/rateLimit.js';
import { buildTotpUri, TotpVerifier } from '../security/totp.js';
import {
  detectVerifiedImageType,
  isSafeImageUrl,
  stripControlChars,
} from '../security/uploadGuard.js';

const sizeSchema = z.object({
  euSize: z.number().int().min(0).max(42),
  insoleCm: z.number().min(0).max(30),
  stockQty: z.number().int().min(0).max(999),
});

const safeImageUrlSchema = z
  .string()
  .max(500)
  .refine(isSafeImageUrl, 'Invalid or unsafe image URL');

const productInputSchema = z.object({
  sku: z.string().transform(stripControlChars).pipe(z.string().min(2).max(40)),
  slug: z.string().transform(stripControlChars).pipe(z.string().max(120)).optional(),
  titleRu: z.string().transform(stripControlChars).pipe(z.string().min(2).max(160)),
  titleUz: z.string().transform(stripControlChars).pipe(z.string().max(160)).default(''),
  line: z.enum(['Woopy', 'Papi']),
  category: z.enum(['sandals', 'sneakers', 'shoes', 'demi', 'winter', 'tights_socks', 'accessories']),
  gender: z.enum(['boy', 'girl', 'unisex']),
  priceUzs: z.number().int().min(0).max(100_000_000),
  oldPriceUzs: z.number().int().min(0).max(100_000_000).nullable().optional(),
  descriptionRu: z.string().transform(stripControlChars).pipe(z.string().max(1500)).default(''),
  descriptionUz: z.string().transform(stripControlChars).pipe(z.string().max(1500)).default(''),
  upperMaterialRu: z.string().transform(stripControlChars).pipe(z.string().max(200)).default(''),
  upperMaterialUz: z.string().transform(stripControlChars).pipe(z.string().max(200)).default(''),
  liningMaterialRu: z.string().transform(stripControlChars).pipe(z.string().max(200)).default(''),
  liningMaterialUz: z.string().transform(stripControlChars).pipe(z.string().max(200)).default(''),
  orthopedicFeatures: z.array(z.string().max(60)).max(15).default([]),
  images: z.array(safeImageUrlSchema).max(10).default([]),
  badge: z.enum(['hit', 'new', 'ortho']).nullable().optional(),
  isActive: z.boolean().default(true),
  sizes: z.array(sizeSchema).max(30).default([]),
});

const patchSizesSchema = z.object({
  sizes: z.array(sizeSchema).min(1).max(30),
});

const patchDiscountSchema = z
  .object({
    priceUzs: z.number().int().min(0).max(100_000_000),
    oldPriceUzs: z.number().int().min(0).max(100_000_000).nullable(),
  })
  .refine(
    (d) => d.oldPriceUzs === null || d.oldPriceUzs > d.priceUzs,
    'Старая цена должна быть больше цены со скидкой',
  );

const updateOrderStatusSchema = z.object({
  status: z.enum(['new', 'confirmed', 'delivery', 'completed', 'cancelled']),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(256),
  totpCode: z.string().max(12).optional(),
  newUsername: z
    .string()
    .trim()
    .min(3, 'Логин должен быть не короче 3 символов')
    .max(50)
    .regex(/^[a-zA-Z0-9._-]+$/, 'Логин может содержать только латиницу, цифры и . _ -')
    .optional(),
  newPassword: z
    .string()
    .min(8, 'Новый пароль должен быть не короче 8 символов')
    .max(128)
    .refine(
      (v) => /[A-Za-z]/.test(v) && /\d/.test(v),
      'Новый пароль должен содержать и буквы, и цифры',
    ),
});

const updateSettingsSchema = z.object({
  storeName: z.string().transform(stripControlChars).pipe(z.string().min(1).max(100)).optional(),
  instagramHandle: z.string().transform(stripControlChars).pipe(z.string().max(100)).optional(),
  telegramManager: z.string().transform(stripControlChars).pipe(z.string().max(100)).optional(),
  phone: z.string().transform(stripControlChars).pipe(z.string().max(40)).optional(),
  addressRu: z.string().transform(stripControlChars).pipe(z.string().max(250)).optional(),
  addressUz: z.string().transform(stripControlChars).pipe(z.string().max(250)).optional(),
  workingHoursRu: z.string().transform(stripControlChars).pipe(z.string().max(120)).optional(),
  workingHoursUz: z.string().transform(stripControlChars).pipe(z.string().max(120)).optional(),
  tashkentDeliveryUzs: z.number().int().min(0).max(10_000_000).optional(),
  freeDeliveryFromUzs: z.number().int().min(0).max(50_000_000).optional(),
  tryOnNoteRu: z.string().transform(stripControlChars).pipe(z.string().max(300)).optional(),
  tryOnNoteUz: z.string().transform(stripControlChars).pipe(z.string().max(300)).optional(),
});

const MAX_UPLOAD_BYTES = 14 * 1024 * 1024;

export function createAdminRoutes(
  db: DatabaseSync,
  repo: StoreRepository,
  auth: AuthConfig,
  uploadsDir: string,
  limiters: SecurityLimiters,
  audit: SecurityAuditLogger,
): Hono {
  const app = new Hono();
  const totpVerifier = new TotpVerifier();
  const totpRequired = Boolean(auth.totpSecret?.trim());

  const hasValidEntryGate = (entryHeader: string | undefined) =>
    matchesAdminPath(entryHeader, auth.adminPath);

  app.get('/me', (c) => {
    const entry = c.req.header('x-admin-entry');
    if (!hasValidEntryGate(entry)) {
      return c.json({ error: 'Not found' }, 404);
    }
    const authenticated = isAdminAuthenticated(c, db, auth.sessionSecret);
    const csrfToken = ensureCsrfCookie(c);
    const usernameRequired = Boolean(getActiveAdminUsername(auth, db));
    return c.json({ authenticated, csrfToken, totpRequired, usernameRequired });
  });

  app.post('/login', async (c) => {
    const ip = getClientIp(c);
    const entry = c.req.header('x-admin-entry');
    if (!hasValidEntryGate(entry)) {
      audit.log('admin_probe', 'warn', ip, `Blocked login probe with invalid entry gate: ${entry || '(none)'}`);
      return c.json({ error: 'Not found' }, 404);
    }

    const lockState = limiters.adminLoginFailures.check(ip, false);
    if (!lockState.allowed) {
      audit.log('login_locked', 'critical', ip, 'Blocked admin login during brute-force lockout');
      c.header('Retry-After', String(lockState.retryAfterSec));
      return c.json(
        {
          error: `Too many failed attempts. Try again in ${Math.ceil(lockState.retryAfterSec / 60)} min.`,
        },
        429,
      );
    }

    let body: { username?: string; password?: string; totpCode?: string };
    try {
      body = (await c.req.json()) as { username?: string; password?: string; totpCode?: string };
    } catch {
      return c.json({ error: 'Invalid JSON' }, 400);
    }

    const usernameRequired = Boolean(getActiveAdminUsername(auth, db));
    const usernameOk = !usernameRequired
      ? true
      : typeof body.username === 'string' && verifyUsername(body.username, auth, db);
    const passwordOk =
      typeof body.password === 'string' && verifyPassword(body.password, auth, db);
    const totpOk = !totpRequired
      ? true
      : typeof body.totpCode === 'string' &&
        totpVerifier.verify(auth.totpSecret!, body.totpCode);

    if (!usernameOk || !passwordOk || !totpOk) {
      const failDecision = limiters.adminLoginFailures.record(ip);
      const lockedNow = !failDecision.allowed || failDecision.remaining === 0;
      const retrySec = lockedNow
        ? Math.max(1, limiters.adminLoginFailures.check(ip, false).retryAfterSec)
        : 0;

      audit.log(
        lockedNow ? 'login_locked' : !usernameOk || !passwordOk ? 'login_failed' : 'totp_failed',
        lockedNow ? 'critical' : 'warn',
        ip,
        !usernameOk || !passwordOk
          ? `Invalid admin login/password attempt (remaining: ${failDecision.remaining})`
          : `Invalid or replayed 2FA code (remaining: ${failDecision.remaining})`,
      );

      if (lockedNow) {
        c.header('Retry-After', String(retrySec));
        return c.json({ error: 'Too many failed attempts. Account temporarily locked.' }, 429);
      }
      return c.json(
        {
          error: totpRequired
            ? 'Неверный логин, пароль или код 2FA'
            : usernameRequired
              ? 'Неверный логин или пароль'
              : 'Invalid password',
        },
        401,
      );
    }

    limiters.adminLoginFailures.reset(ip);
    issueAdminSession(c, db, auth.sessionSecret);
    const csrfToken = ensureCsrfCookie(c);
    audit.log(
      'login_success',
      'info',
      ip,
      totpRequired ? 'Admin authenticated with login + password + 2FA' : 'Admin authenticated with login + password',
    );
    return c.json({ authenticated: true, csrfToken, totpRequired, usernameRequired });
  });

  app.post('/logout', requireAdminCsrf(audit), (c) => {
    const ip = getClientIp(c);
    revokeCurrentSession(c, db);
    audit.log('logout', 'info', ip, 'Admin logged out and session revoked');
    return c.json({ ok: true });
  });

  // Protected admin routes require valid SQLite session + Double-Submit CSRF token on mutations
  app.use('*', requireAdmin(db, auth.sessionSecret));
  app.use('*', requireAdminCsrf(audit));

  app.get('/security', (c) => {
    return c.json({
      summary: audit.getSummary(),
      events: audit.listRecent(40),
      totpEnabled: totpRequired,
      hiddenAdminUrl: auth.adminPath !== '/admin',
      sessionTtlMinutes: Math.round(SESSION_TTL_MS / 60_000),
      totpSetup: totpRequired
        ? {
            secret: auth.totpSecret!,
            uri: buildTotpUri(auth.totpSecret!),
          }
        : null,
      protections: [
        'hidden_admin_url',
        'login_password_auth',
        ...(totpRequired ? ['totp_2fa'] : []),
        'csp_headers',
        'csrf_double_submit',
        'same_origin_guard',
        'brute_force_lockout',
        'order_rate_limit_honeypot',
        'revocable_sessions',
        'magic_byte_upload_guard',
        'path_traversal_guard',
      ],
    });
  });

  app.post('/sessions/revoke-all', (c) => {
    const ip = getClientIp(c);
    const revoked = revokeAllAdminSessions(db);
    issueAdminSession(c, db, auth.sessionSecret);
    const csrfToken = ensureCsrfCookie(c);
    audit.log('sessions_revoked', 'info', ip, `Revoked ${revoked} admin session(s)`);
    return c.json({ ok: true, revoked, csrfToken });
  });

  app.post('/password', async (c) => {
    const ip = getClientIp(c);
    const parsed = changePasswordSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) {
      return c.json(
        { error: parsed.error.issues[0]?.message || 'Validation failed', issues: parsed.error.issues },
        400,
      );
    }

    if (!verifyPassword(parsed.data.currentPassword, auth, db)) {
      audit.log('login_failed', 'warn', ip, 'Failed current password check during password change');
      return c.json({ error: 'Текущий пароль указан неверно' }, 401);
    }

    if (totpRequired) {
      const codeOk =
        typeof parsed.data.totpCode === 'string' &&
        totpVerifier.verify(auth.totpSecret!, parsed.data.totpCode);
      if (!codeOk) {
        audit.log('totp_failed', 'warn', ip, 'Failed 2FA check during password change');
        return c.json({ error: 'Неверный 6-значный код 2FA' }, 401);
      }
    }

    if (parsed.data.newUsername) {
      setStoredUsername(db, parsed.data.newUsername);
    }
    setStoredPasswordHash(db, parsed.data.newPassword);
    revokeAllAdminSessions(db);
    issueAdminSession(c, db, auth.sessionSecret);
    const csrfToken = ensureCsrfCookie(c);
    audit.log(
      'password_changed',
      'info',
      ip,
      parsed.data.newUsername
        ? 'Admin login & password rotated and other sessions revoked'
        : 'Admin password rotated and other sessions revoked',
    );
    return c.json({ ok: true, csrfToken });
  });

  app.get('/products', (c) => {
    const q = c.req.query('q')?.slice(0, 100);
    return c.json({ products: repo.listProducts({ q: q || undefined, includeInactive: true }) });
  });

  app.post('/products', async (c) => {
    const parsed = productInputSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) {
      return c.json({ error: 'Validation failed', issues: parsed.error.issues }, 400);
    }
    try {
      const product = repo.createProduct(parsed.data);
      return c.json({ product }, 201);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Database error';
      if (message.includes('UNIQUE')) {
        return c.json({ error: 'SKU or slug already exists' }, 409);
      }
      throw err;
    }
  });

  app.put('/products/:id', async (c) => {
    const id = Number(c.req.param('id'));
    if (!Number.isInteger(id) || id <= 0) return c.json({ error: 'Invalid id' }, 400);

    const parsed = productInputSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) {
      return c.json({ error: 'Validation failed', issues: parsed.error.issues }, 400);
    }

    try {
      const product = repo.updateProduct(id, parsed.data);
      return c.json({ product });
    } catch (err) {
      if (err instanceof NotFoundError) return c.json({ error: err.message }, 404);
      const message = err instanceof Error ? err.message : 'Database error';
      if (message.includes('UNIQUE')) return c.json({ error: 'SKU or slug already exists' }, 409);
      throw err;
    }
  });

  app.patch('/products/:id/sizes', async (c) => {
    const id = Number(c.req.param('id'));
    if (!Number.isInteger(id) || id <= 0) return c.json({ error: 'Invalid id' }, 400);

    const parsed = patchSizesSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) {
      return c.json({ error: 'Validation failed', issues: parsed.error.issues }, 400);
    }

    try {
      const product = repo.updateProductSizes(id, parsed.data.sizes);
      return c.json({ product });
    } catch (err) {
      if (err instanceof NotFoundError) return c.json({ error: err.message }, 404);
      throw err;
    }
  });

  app.patch('/products/:id/discount', async (c) => {
    const id = Number(c.req.param('id'));
    if (!Number.isInteger(id) || id <= 0) return c.json({ error: 'Invalid id' }, 400);

    const parsed = patchDiscountSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) {
      return c.json(
        { error: parsed.error.issues[0]?.message || 'Validation failed', issues: parsed.error.issues },
        400,
      );
    }

    try {
      const product = repo.updateProductDiscount(
        id,
        parsed.data.priceUzs,
        parsed.data.oldPriceUzs,
      );
      return c.json({ product });
    } catch (err) {
      if (err instanceof NotFoundError) return c.json({ error: err.message }, 404);
      throw err;
    }
  });

  app.delete('/products/:id', (c) => {
    const id = Number(c.req.param('id'));
    if (!Number.isInteger(id) || id <= 0) return c.json({ error: 'Invalid id' }, 400);
    try {
      repo.deleteProduct(id);
      return c.json({ ok: true });
    } catch (err) {
      if (err instanceof NotFoundError) return c.json({ error: err.message }, 404);
      throw err;
    }
  });

  app.post('/upload', async (c) => {
    const ip = getClientIp(c);
    const rate = limiters.adminUpload.check(ip);
    if (!rate.allowed) {
      audit.log('rate_limited', 'warn', ip, 'Admin upload rate limit exceeded');
      c.header('Retry-After', String(rate.retryAfterSec));
      return c.json({ error: 'Upload rate limit exceeded' }, 429);
    }

    const form = await c.req.parseBody();
    const file = form.file;
    if (!(file instanceof File)) {
      return c.json({ error: 'Expected multipart field "file"' }, 400);
    }

    if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
      audit.log('upload_rejected', 'warn', ip, `Rejected upload size: ${file.size}`);
      return c.json({ error: 'Размер фото должен быть от 1 байта до 14 МБ' }, 400);
    }

    const buf = Buffer.from(await file.arrayBuffer());
    const verified = detectVerifiedImageType(buf);
    if (!verified) {
      audit.log(
        'upload_rejected',
        'critical',
        ip,
        `Rejected spoofed or non-image upload (claimed MIME: ${file.type || 'unknown'})`,
      );
      return c.json({ error: 'Неподдерживаемый формат файла — загрузите JPG, PNG, WebP, GIF или AVIF' }, 400);
    }

    await fs.mkdir(uploadsDir, { recursive: true });
    const filename = `shoe-${Date.now()}-${crypto.randomBytes(6).toString('hex')}${verified.ext}`;
    const fullPath = path.join(uploadsDir, filename);
    await fs.writeFile(fullPath, buf);

    return c.json({ url: `/uploads/${filename}` }, 201);
  });

  app.get('/orders', (c) => {
    const status = c.req.query('status');
    return c.json({ orders: repo.listOrders(status || undefined) });
  });

  app.patch('/orders/:id/status', async (c) => {
    const id = Number(c.req.param('id'));
    if (!Number.isInteger(id) || id <= 0) return c.json({ error: 'Invalid id' }, 400);

    const parsed = updateOrderStatusSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) {
      return c.json({ error: 'Validation failed', issues: parsed.error.issues }, 400);
    }

    try {
      const order = repo.updateOrderStatus(id, parsed.data.status);
      return c.json({ order });
    } catch (err) {
      if (err instanceof NotFoundError) return c.json({ error: err.message }, 404);
      if (err instanceof StockConflictError) {
        return c.json({ error: err.message, details: err.details }, 409);
      }
      throw err;
    }
  });

  app.put('/settings', async (c) => {
    const parsed = updateSettingsSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) {
      return c.json({ error: 'Validation failed', issues: parsed.error.issues }, 400);
    }
    const settings = repo.updateSettings(parsed.data);
    return c.json({ settings });
  });

  return app;
}
