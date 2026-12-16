/**
 * Resolves local public asset URLs (e.g. `/demo-shoes/...`, `/uploads/...`)
 * so they work both at root `/` (local Express/Hono or Render) and under any
 * GitHub Pages repository subpath (e.g. `/woopy-papi-store/` with `base: './'`).
 */
export function resolveAssetUrl(url: string): string {
  if (!url) return url;
  if (/^(https?:|data:|blob:)/i.test(url)) return url;

  const base = import.meta.env.BASE_URL || '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;

  if (normalizedBase !== '/' && url.startsWith(normalizedBase)) {
    return url;
  }
  if (url.startsWith('./')) {
    return `${normalizedBase}${url.slice(2)}`;
  }
  if (url.startsWith('/')) {
    return `${normalizedBase}${url.slice(1)}`;
  }
  return url;
}
