import fs from 'node:fs';
import path from 'node:path';
import { createDatabase } from '../server/db/client.js';
import { StoreRepository } from '../server/db/repository.js';
import { seedDatabaseIfEmpty } from '../server/db/seed.js';

const args = new Set(process.argv.slice(2));
const useSeedOnly = args.has('--seed');
const rootDir = process.cwd();
const dbPath = path.resolve(rootDir, process.env.DB_PATH ?? 'data/woopy.db');
const uploadsDir = path.resolve(rootDir, process.env.UPLOADS_DIR ?? 'data/uploads');
const outPath = path.resolve(rootDir, 'public/static-data/catalog.json');
const publicUploadsDir = path.resolve(rootDir, 'public/uploads');

const hasLiveDb = !useSeedOnly && fs.existsSync(dbPath);
const db = createDatabase(hasLiveDb ? dbPath : ':memory:');
seedDatabaseIfEmpty(db);

const repo = new StoreRepository(db);
const products = repo.listProducts({ includeInactive: false });
const settings = repo.getSettings();

// Copy any local /uploads/* images referenced by active products into public/uploads/
// so GitHub Pages serves custom photos uploaded in the local Admin panel.
let copiedUploads = 0;
if (hasLiveDb && fs.existsSync(uploadsDir)) {
  const referencedFiles = new Set<string>();
  for (const product of products) {
    for (const img of product.images) {
      const m = img.match(/^\/uploads\/([A-Za-z0-9._-]+)$/);
      if (m?.[1]) referencedFiles.add(m[1]);
    }
  }
  if (referencedFiles.size > 0) {
    fs.mkdirSync(publicUploadsDir, { recursive: true });
    for (const filename of referencedFiles) {
      const src = path.join(uploadsDir, filename);
      const dst = path.join(publicUploadsDir, filename);
      if (fs.existsSync(src)) {
        fs.copyFileSync(src, dst);
        copiedUploads += 1;
      }
    }
  }
}

fs.mkdirSync(path.dirname(outPath), { recursive: true });
const payload = {
  generatedAt: new Date().toISOString(),
  source: hasLiveDb ? 'sqlite' : 'seed',
  settings,
  products,
};
fs.writeFileSync(outPath, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
db.close();

console.log(
  `[export:static] Exported ${products.length} products (${payload.source}) -> ${path.relative(rootDir, outPath)}` +
    (copiedUploads > 0 ? ` (+${copiedUploads} uploaded images)` : ''),
);
