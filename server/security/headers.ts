import type { Context, Next } from 'hono';

const CSP_POLICY = [
  "default-src 'self'",
  "script-src 'self' https://telegram.org",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data: blob: https:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self' https://web.telegram.org https://*.telegram.org",
].join('; ');

export function securityHeadersMiddleware() {
  return async (c: Context, next: Next) => {
    await next();

    if (!c.res.headers.has('Content-Security-Policy')) {
      c.header('Content-Security-Policy', CSP_POLICY);
    }
    c.header('X-Content-Type-Options', 'nosniff');
    c.header('Referrer-Policy', 'strict-origin-when-cross-origin');
    c.header('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=()');
    c.header('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    c.header('Cross-Origin-Resource-Policy', 'same-origin');
    c.header('X-DNS-Prefetch-Control', 'off');

    const proto = c.req.header('x-forwarded-proto') || (c.req.url.startsWith('https://') ? 'https' : 'http');
    if (proto === 'https') {
      c.header('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }

    if (c.req.path.startsWith('/api/')) {
      c.header('Cache-Control', 'no-store, no-cache, must-revalidate, private');
      c.header('Pragma', 'no-cache');
    }
  };
}

export function bodySizeLimitMiddleware(
  maxBytes: number,
  skipPaths: string[] = [],
  options: { skipClone?: boolean } = {},
) {
  return async (c: Context, next: Next) => {
    const method = c.req.method.toUpperCase();
    if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
      await next();
      return;
    }
    if (skipPaths.some((p) => c.req.path.startsWith(p))) {
      await next();
      return;
    }

    const contentLength = Number(c.req.header('content-length') ?? 0);
    if (Number.isFinite(contentLength) && contentLength > maxBytes) {
      return c.json({ error: 'Файл слишком большой (максимум 14 МБ)' }, 413);
    }

    // Clone check when Transfer-Encoding: chunked omits content-length (skipped for multipart streams)
    if (!options.skipClone && !c.req.header('content-length')) {
      const cloned = c.req.raw.clone();
      const buf = await cloned.arrayBuffer().catch(() => null);
      if (buf && buf.byteLength > maxBytes) {
        return c.json({ error: 'Payload too large' }, 413);
      }
    }

    await next();
  };
}
