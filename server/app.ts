import fs from 'node:fs';
import path from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { Hono } from 'hono';
import { matchesAdminPath, normalizeAdminPath, type AuthConfig } from './auth.js';
import { StoreRepository } from './db/repository.js';
import { createAdminRoutes } from './routes/admin.js';
import { createPublicRoutes } from './routes/public.js';
import { SecurityAuditLogger } from './security/audit.js';
import { sameOriginGuard } from './security/csrf.js';
import { bodySizeLimitMiddleware, securityHeadersMiddleware } from './security/headers.js';
import { createSecurityLimiters, getClientIp } from './security/rateLimit.js';

export interface AppOptions {
  db: DatabaseSync;
  auth: Omit<AuthConfig, 'adminPath'> & { adminPath?: string };
  uploadsDir: string;
  distDir?: string;
}

const MIME_BY_EXT: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
};

const UPLOAD_ALLOWED_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.avif']);

function serveStaticFile(
  baseDir: string,
  relativePath: string,
  options: { uploadsOnly?: boolean } = {},
): Response | null {
  if (!relativePath || relativePath.includes('\0')) return null;

  let decoded: string;
  try {
    decoded = decodeURIComponent(relativePath);
  } catch {
    return null;
  }
  if (decoded.includes('\0') || decoded.includes('..')) return null;

  const resolvedBase = path.resolve(baseDir);
  const fullPath = path.resolve(resolvedBase, decoded);
  if (!fullPath.startsWith(resolvedBase + path.sep)) return null;
  if (!fs.existsSync(fullPath)) return null;

  const stat = fs.lstatSync(fullPath);
  if (!stat.isFile() || stat.isSymbolicLink()) return null;

  const ext = path.extname(fullPath).toLowerCase();
  if (options.uploadsOnly && !UPLOAD_ALLOWED_EXT.has(ext)) {
    return null;
  }

  const contentType = MIME_BY_EXT[ext] ?? 'application/octet-stream';
  const body = fs.readFileSync(fullPath);
  const headers: Record<string, string> = {
    'Content-Type': contentType,
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=86400',
  };
  if (options.uploadsOnly) {
    headers['Content-Security-Policy'] = "default-src 'none'; sandbox";
  }

  return new Response(body, { headers });
}

export function createApp(options: AppOptions): Hono {
  const app = new Hono();
  const repo = new StoreRepository(options.db);
  const audit = new SecurityAuditLogger(options.db);
  const limiters = createSecurityLimiters();
  const resolvedUploads = path.resolve(options.uploadsDir);
  const resolvedAuth: AuthConfig = {
    ...options.auth,
    adminPath: normalizeAdminPath(options.auth.adminPath),
  };

  // 1. Global OWASP security headers & strict CSP
  app.use('*', securityHeadersMiddleware());

  // 2. Request body size caps (100 KB JSON; 15 MB multipart upload)
  app.use('/api/*', bodySizeLimitMiddleware(100 * 1024, ['/api/admin/upload']));
  app.use('/api/admin/upload', bodySizeLimitMiddleware(15 * 1024 * 1024, [], { skipClone: true }));

  // 3. Global API rate limit
  app.use('/api/*', async (c, next) => {
    const ip = getClientIp(c);
    const decision = limiters.apiGeneral.check(ip);
    if (!decision.allowed) {
      audit.log('rate_limited', 'warn', ip, `API rate limit exceeded on ${c.req.path}`);
      c.header('Retry-After', String(decision.retryAfterSec));
      return c.json({ error: 'Too many requests' }, 429);
    }
    await next();
  });

  // 4. Same-Origin CSRF defense on all mutating API requests
  app.use('/api/*', sameOriginGuard(audit));

  app.get('/api/health', (c) => c.json({ ok: true }));
  app.route('/api', createPublicRoutes(repo, limiters, audit));
  app.route(
    '/api/admin',
    createAdminRoutes(options.db, repo, resolvedAuth, resolvedUploads, limiters, audit),
  );

  app.get('/uploads/*', (c) => {
    const rel = c.req.path.replace(/^\/uploads\//, '');
    const res = serveStaticFile(resolvedUploads, rel, { uploadsOnly: true });
    return res ?? c.json({ error: 'File not found' }, 404);
  });

  if (options.distDir && fs.existsSync(options.distDir)) {
    const resolvedDist = path.resolve(options.distDir);
    const indexHtmlPath = path.join(resolvedDist, 'index.html');

    app.get('*', (c) => {
      const reqPathname = c.req.path;

      // Block classic /admin probes when a hidden secret ADMIN_PATH is configured
      if (
        resolvedAuth.adminPath !== '/admin' &&
        (reqPathname === '/admin' || reqPathname.startsWith('/admin/'))
      ) {
        audit.log('admin_probe', 'warn', getClientIp(c), `Blocked probe to public ${reqPathname}`);
        return c.text('Not found', 404);
      }

      // Secret Admin Portal Gate: dynamically inject portal marker ONLY on exact secret URL
      if (matchesAdminPath(reqPathname, resolvedAuth.adminPath) && fs.existsSync(indexHtmlPath)) {
        const html = fs
          .readFileSync(indexHtmlPath, 'utf8')
          .replace('<head>', '<head>\n    <meta name="woopy-portal" content="enabled" />');
        return new Response(html, {
          headers: {
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'no-store, no-cache, must-revalidate, private',
            'X-Robots-Tag': 'noindex, nofollow',
          },
        });
      }

      const reqPath = reqPathname === '/' ? 'index.html' : reqPathname.replace(/^\//, '');
      const fileRes = serveStaticFile(resolvedDist, reqPath);
      if (fileRes) return fileRes;

      const indexRes = serveStaticFile(resolvedDist, 'index.html');
      return indexRes ?? c.text('Not found', 404);
    });
  }

  app.onError((err, c) => {
    console.error('[API Error]', err);
    return c.json({ error: 'Internal server error' }, 500);
  });

  return app;
}
