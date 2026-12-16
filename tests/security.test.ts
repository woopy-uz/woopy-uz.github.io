import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { DatabaseSync } from 'node:sqlite';
import { createApp } from '../server/app.js';
import { hashPasswordScrypt, verifyPassword } from '../server/auth.js';
import { createDatabase } from '../server/db/client.js';
import { seedDatabaseIfEmpty } from '../server/db/seed.js';
import { generateTotpCode, generateTotpSecret } from '../server/security/totp.js';

describe('Woopy Papi Full Security Hardening', () => {
  let db: DatabaseSync;
  let uploadsDir: string;
  let distDir: string;
  let totpSecret: string;
  const secretAdminPath = '/wp-vault-test8821';
  let app: ReturnType<typeof createApp>;

  beforeEach(() => {
    db = createDatabase(':memory:');
    seedDatabaseIfEmpty(db);
    uploadsDir = fs.mkdtempSync(path.join(os.tmpdir(), 'woopy-sec-uploads-'));
    distDir = fs.mkdtempSync(path.join(os.tmpdir(), 'woopy-sec-dist-'));
    fs.writeFileSync(path.join(distDir, 'index.html'), '<html><head><title>Store</title></head><body></body></html>');
    totpSecret = generateTotpSecret();
    app = createApp({
      db,
      auth: {
        adminPassword: '',
        adminPasswordHash: hashPasswordScrypt('StrongPass#2026'),
        totpSecret,
        adminPath: secretAdminPath,
        sessionSecret: 'a-very-long-random-test-secret-key-2026',
      },
      uploadsDir,
      distDir,
    });
  });

  afterEach(() => {
    db.close();
    fs.rmSync(uploadsDir, { recursive: true, force: true });
    fs.rmSync(distDir, { recursive: true, force: true });
  });

  async function loginAdmin(password = 'StrongPass#2026', timestampMs = Date.now()) {
    const code = generateTotpCode(totpSecret, timestampMs);
    const res = await app.request('/api/admin/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Admin-Entry': secretAdminPath,
      },
      body: JSON.stringify({ password, totpCode: code }),
    });
    expect(res.status).toBe(200);
    const cookieHeader = res.headers
      .getSetCookie()
      .map((c) => c.split(';')[0])
      .join('; ');
    const { csrfToken } = (await res.json()) as { csrfToken: string };
    return { cookieHeader, csrfToken, usedCode: code };
  }

  it('sets strict OWASP security headers and CSP on responses', async () => {
    const res = await app.request('/api/health');
    expect(res.status).toBe(200);
    expect(res.headers.get('content-security-policy')).toContain("default-src 'self'");
    expect(res.headers.get('content-security-policy')).toContain("object-src 'none'");
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
    expect(res.headers.get('referrer-policy')).toBe('strict-origin-when-cross-origin');
    expect(res.headers.get('permissions-policy')).toContain('camera=()');
    expect(res.headers.get('cache-control')).toContain('no-store');
  });

  it('hides admin portal on secret URL, returns 404 on /admin, and blocks login without entry gate', async () => {
    const publicRoot = await app.request('/');
    expect(publicRoot.status).toBe(200);
    expect(await publicRoot.text()).not.toContain('woopy-portal');

    const probeAdmin = await app.request('/admin');
    expect(probeAdmin.status).toBe(404);

    const secretPortal = await app.request(secretAdminPath);
    expect(secretPortal.status).toBe(200);
    expect(await secretPortal.text()).toContain('name="woopy-portal" content="enabled"');
    expect(secretPortal.headers.get('x-robots-tag')).toContain('noindex');

    // Direct API login without secret X-Admin-Entry -> 404
    const blindLogin = await app.request('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: 'StrongPass#2026', totpCode: generateTotpCode(totpSecret) }),
    });
    expect(blindLogin.status).toBe(404);
  });

  it('requires valid TOTP 2FA code, blocks code replay, and allows password rotation', async () => {
    // Missing or wrong 2FA code fails even with right password
    const noTotp = await app.request('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Admin-Entry': secretAdminPath },
      body: JSON.stringify({ password: 'StrongPass#2026', totpCode: '000000' }),
    });
    expect(noTotp.status).toBe(401);

    // Valid password + valid 2FA code succeeds
    const { cookieHeader, csrfToken, usedCode } = await loginAdmin();

    // Replaying the exact same 6-digit TOTP code is blocked!
    const replay = await app.request('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Admin-Entry': secretAdminPath },
      body: JSON.stringify({ password: 'StrongPass#2026', totpCode: usedCode }),
    });
    expect(replay.status).toBe(401);

    // Rotate password using next TOTP window (+30s)
    const nextCode = generateTotpCode(totpSecret, Date.now() + 30_000);
    const pwRes = await app.request('/api/admin/password', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookieHeader,
        'X-CSRF-Token': csrfToken,
      },
      body: JSON.stringify({
        currentPassword: 'StrongPass#2026',
        totpCode: nextCode,
        newPassword: 'BrandNewPass2027!',
      }),
    });
    expect(pwRes.status).toBe(200);

    // Old session cookie is now revoked
    const oldSession = await app.request('/api/admin/orders', {
      headers: { Cookie: cookieHeader },
    });
    expect(oldSession.status).toBe(401);

    // Old password no longer works
    expect(
      verifyPassword(
        'StrongPass#2026',
        { adminPassword: '', adminPath: secretAdminPath, sessionSecret: 'x' },
        db,
      ),
    ).toBe(false);
    expect(
      verifyPassword(
        'BrandNewPass2027!',
        { adminPassword: '', adminPath: secretAdminPath, sessionSecret: 'x' },
        db,
      ),
    ).toBe(true);
  });

  it('locks out brute-force admin login attempts after 5 failures', async () => {
    for (let i = 0; i < 4; i++) {
      const fail = await app.request('/api/admin/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Admin-Entry': secretAdminPath,
          'x-forwarded-for': '203.0.113.55',
        },
        body: JSON.stringify({ password: `wrong-${i}`, totpCode: '123456' }),
      });
      expect(fail.status).toBe(401);
    }

    const fifth = await app.request('/api/admin/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Admin-Entry': secretAdminPath,
        'x-forwarded-for': '203.0.113.55',
      },
      body: JSON.stringify({ password: 'wrong-5', totpCode: '123456' }),
    });
    expect(fifth.status).toBe(429);
    expect(fifth.headers.get('retry-after')).toBeTruthy();

    const blockedReal = await app.request('/api/admin/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Admin-Entry': secretAdminPath,
        'x-forwarded-for': '203.0.113.55',
      },
      body: JSON.stringify({ password: 'StrongPass#2026', totpCode: generateTotpCode(totpSecret) }),
    });
    expect(blockedReal.status).toBe(429);
  });

  it('blocks CSRF attacks (missing token or cross-site origin) on admin mutations', async () => {
    const { cookieHeader } = await loginAdmin();

    const noCsrf = await app.request('/api/admin/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: cookieHeader },
      body: JSON.stringify({ phone: '+998 90 999 99 99' }),
    });
    expect(noCsrf.status).toBe(403);

    const crossSite = await app.request('/api/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Host: 'woopypapi.uz',
        Origin: 'https://evil-attacker.example',
        'Sec-Fetch-Site': 'cross-site',
      },
      body: JSON.stringify({}),
    });
    expect(crossSite.status).toBe(403);
  });

  it('revokes admin sessions server-side on logout', async () => {
    const { cookieHeader, csrfToken } = await loginAdmin();

    const logoutRes = await app.request('/api/admin/logout', {
      method: 'POST',
      headers: { Cookie: cookieHeader, 'X-CSRF-Token': csrfToken },
    });
    expect(logoutRes.status).toBe(200);

    const replay = await app.request('/api/admin/orders', {
      headers: { Cookie: cookieHeader },
    });
    expect(replay.status).toBe(401);
  });

  it('rejects spoofed XSS/HTML uploads by inspecting binary magic bytes and sandboxes real images', async () => {
    const { cookieHeader, csrfToken } = await loginAdmin();

    const evilForm = new FormData();
    evilForm.append(
      'file',
      new File(['<html><script>alert(1)</script></html>'], 'evil.png', { type: 'image/png' }),
    );
    const rejected = await app.request('/api/admin/upload', {
      method: 'POST',
      headers: { Cookie: cookieHeader, 'X-CSRF-Token': csrfToken },
      body: evilForm,
    });
    expect(rejected.status).toBe(400);

    const validPngBytes = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
    ]);
    const goodForm = new FormData();
    goodForm.append('file', new File([validPngBytes], 'shoe.png', { type: 'image/png' }));
    const accepted = await app.request('/api/admin/upload', {
      method: 'POST',
      headers: { Cookie: cookieHeader, 'X-CSRF-Token': csrfToken },
      body: goodForm,
    });
    expect(accepted.status).toBe(201);
    const { url } = (await accepted.json()) as { url: string };
    expect(url).toMatch(/^\/uploads\/shoe-.*\.png$/);

    const served = await app.request(url);
    expect(served.status).toBe(200);
    expect(served.headers.get('x-content-type-options')).toBe('nosniff');
    expect(served.headers.get('content-security-policy')).toContain("default-src 'none'");
  });

  it('blocks path traversal, unsafe image URLs, honeypot bots, order flooding, and oversized payloads', async () => {
    const traversal = await app.request('/uploads/..%2F..%2Fpackage.json');
    expect(traversal.status).toBe(404);

    const { cookieHeader, csrfToken } = await loginAdmin();
    const badImg = await app.request('/api/admin/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieHeader, 'X-CSRF-Token': csrfToken },
      body: JSON.stringify({
        sku: 'WP-XSS',
        titleRu: 'Bad Image Test',
        titleUz: 'Bad Image Test',
        line: 'Woopy',
        category: 'sandals',
        gender: 'unisex',
        priceUzs: 100000,
        images: ['javascript:alert(document.cookie)'],
        sizes: [{ euSize: 22, insoleCm: 14.2, stockQty: 1 }],
      }),
    });
    expect(badImg.status).toBe(400);

    const prodRes = await app.request('/api/products/woopy-care-kit');
    const { product } = (await prodRes.json()) as { product: { id: number } };

    const huge = await app.request('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ comment: 'A'.repeat(120 * 1024) }),
    });
    expect(huge.status).toBe(413);

    const bot = await app.request('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '198.51.100.10' },
      body: JSON.stringify({
        locale: 'ru',
        customerName: 'Bot User',
        customerPhone: '+998 90 123 45 67',
        deliveryType: 'pickup',
        paymentMethod: 'cash',
        tryOnExtraSize: false,
        source: 'web',
        website: 'https://spam-bot.example',
        items: [{ productId: product.id, euSize: 0, qty: 1 }],
      }),
    });
    expect(bot.status).toBe(400);

    for (let i = 0; i < 6; i++) {
      const r = await app.request('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '198.51.100.99' },
        body: JSON.stringify({
          locale: 'ru',
          customerName: 'Valid Client',
          customerPhone: '+998 90 123 45 67',
          deliveryType: 'pickup',
          paymentMethod: 'cash',
          tryOnExtraSize: false,
          source: 'web',
          items: [{ productId: product.id, euSize: 0, qty: 1 }],
        }),
      });
      expect(r.status).toBe(201);
    }

    const seventh = await app.request('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '198.51.100.99' },
      body: JSON.stringify({
        locale: 'ru',
        customerName: 'Valid Client',
        customerPhone: '+998 90 123 45 67',
        deliveryType: 'pickup',
        paymentMethod: 'cash',
        tryOnExtraSize: false,
        source: 'web',
        items: [{ productId: product.id, euSize: 0, qty: 1 }],
      }),
    });
    expect(seventh.status).toBe(429);
  });

  it('authenticates with username + password without 2FA when TOTP is disabled and rejects wrong username', async () => {
    const simpleApp = createApp({
      db,
      auth: {
        adminUsername: 'woopy_admin',
        adminPassword: '',
        adminPasswordHash: hashPasswordScrypt('StrongPass#2026'),
        adminPath: secretAdminPath,
        sessionSecret: 'a-very-long-random-test-secret-key-2026',
      },
      uploadsDir,
      distDir,
    });

    const meRes = await simpleApp.request('/api/admin/me', {
      headers: { 'X-Admin-Entry': secretAdminPath },
    });
    expect(meRes.status).toBe(200);
    const meJson = (await meRes.json()) as { totpRequired: boolean; usernameRequired: boolean };
    expect(meJson.totpRequired).toBe(false);
    expect(meJson.usernameRequired).toBe(true);

    // Wrong username with valid password -> 401
    const badUser = await simpleApp.request('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Admin-Entry': secretAdminPath },
      body: JSON.stringify({ username: 'wrong_user', password: 'StrongPass#2026' }),
    });
    expect(badUser.status).toBe(401);

    // Correct username + password (no TOTP needed) -> 200
    const okLogin = await simpleApp.request('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Admin-Entry': secretAdminPath },
      body: JSON.stringify({ username: 'WOOPY_ADMIN', password: 'StrongPass#2026' }),
    });
    expect(okLogin.status).toBe(200);
  });
});
