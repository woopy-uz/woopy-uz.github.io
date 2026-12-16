import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const catalogPath = path.resolve(rootDir, 'public/static-data/catalog.json');
const viteBin = path.resolve(rootDir, 'node_modules/vite/bin/vite.js');
const tsxBin = path.resolve(rootDir, 'node_modules/tsx/dist/cli.mjs');

if (!fs.existsSync(catalogPath)) {
  console.log('[build:pages] public/static-data/catalog.json missing — generating from seed...');
  const exp = spawnSync(
    process.execPath,
    [tsxBin, 'scripts/export-static-catalog.ts', '--seed'],
    { cwd: rootDir, stdio: 'inherit' },
  );
  if (exp.status !== 0) {
    process.exit(exp.status ?? 1);
  }
}

const build = spawnSync(process.execPath, [viteBin, 'build'], {
  cwd: rootDir,
  stdio: 'inherit',
  env: {
    ...process.env,
    VITE_STATIC_MODE: 'true',
    VITE_BASE_PATH: process.env.VITE_BASE_PATH || './',
  },
});

if (build.status !== 0) {
  process.exit(build.status ?? 1);
}

const indexHtml = path.resolve(rootDir, 'dist/index.html');
const notFoundHtml = path.resolve(rootDir, 'dist/404.html');
if (fs.existsSync(indexHtml)) {
  fs.copyFileSync(indexHtml, notFoundHtml);
  console.log('[build:pages] Copied dist/index.html -> dist/404.html for GitHub Pages SPA fallback.');
}
