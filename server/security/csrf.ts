import crypto from 'node:crypto';
import type { Context, Next } from 'hono';
import { getCookie, setCookie } from 'hono/cookie';
import type { SecurityAuditLogger } from './audit.js';
import { getClientIp } from './rateLimit.js';

export const CSRF_COOKIE_NAME = 'woopy_csrf_token';
export const CSRF_HEADER_NAME = 'x-csrf-token';

export function isHttpsRequest(c: Context): boolean {
  const proto = c.req.header('x-forwarded-proto');
  return proto === 'https' || c.req.url.startsWith('https://');
}

export function ensureCsrfCookie(c: Context): string {
  const existing = getCookie(c, CSRF_COOKIE_NAME);
  if (existing && /^[a-f0-9]{48,64}$/i.test(existing)) {
    return existing;
  }
  const token = crypto.randomBytes(24).toString('hex');
  setCookie(c, CSRF_COOKIE_NAME, token, {
    httpOnly: false, // Must be readable by same-origin JS for double-submit header
    sameSite: 'Strict',
    secure: isHttpsRequest(c),
    path: '/',
    maxAge: 60 * 60 * 24,
  });
  return token;
}

function isSameOriginAllowed(c: Context): boolean {
  const fetchSite = c.req.header('sec-fetch-site')?.toLowerCase();
  if (fetchSite && fetchSite === 'cross-site') {
    return false;
  }

  const origin = c.req.header('origin');
  if (!origin) return true;

  const host = c.req.header('x-forwarded-host') || c.req.header('host');
  if (!host) return true;

  try {
    const parsedOrigin = new URL(origin);
    // Allow matching host (including dev Vite proxy on localhost/127.0.0.1)
    if (parsedOrigin.host.toLowerCase() === host.toLowerCase()) return true;
    const isLocalOrigin =
      parsedOrigin.hostname === 'localhost' || parsedOrigin.hostname === '127.0.0.1';
    const isLocalHost = host.startsWith('localhost') || host.startsWith('127.0.0.1');
    return isLocalOrigin && isLocalHost;
  } catch {
    return false;
  }
}

/**
 * Enforces Same-Origin policy on all mutating requests across the API.
 */
export function sameOriginGuard(audit?: SecurityAuditLogger) {
  return async (c: Context, next: Next) => {
    const method = c.req.method.toUpperCase();
    if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
      await next();
      return;
    }

    if (!isSameOriginAllowed(c)) {
      audit?.log('csrf_blocked', 'warn', getClientIp(c), `Cross-origin blocked on ${method} ${c.req.path}`);
      return c.json({ error: 'Cross-site request blocked' }, 403);
    }

    await next();
  };
}

/**
 * Enforces Double-Submit CSRF token verification on protected admin mutations.
 */
export function requireAdminCsrf(audit?: SecurityAuditLogger) {
  return async (c: Context, next: Next) => {
    const method = c.req.method.toUpperCase();
    if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
      await next();
      return;
    }

    const cookieToken = getCookie(c, CSRF_COOKIE_NAME);
    const headerToken = c.req.header(CSRF_HEADER_NAME);

    if (!cookieToken || !headerToken) {
      audit?.log('csrf_blocked', 'warn', getClientIp(c), `Missing CSRF token on ${method} ${c.req.path}`);
      return c.json({ error: 'Invalid CSRF token' }, 403);
    }

    const a = Buffer.from(cookieToken);
    const b = Buffer.from(headerToken);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      audit?.log('csrf_blocked', 'warn', getClientIp(c), `CSRF token mismatch on ${method} ${c.req.path}`);
      return c.json({ error: 'Invalid CSRF token' }, 403);
    }

    await next();
  };
}
