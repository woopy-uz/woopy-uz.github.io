import type { DatabaseSync } from 'node:sqlite';

function migrateExistingTablesIfNeeded(db: DatabaseSync): void {
  const prodDdl = db
    .prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'products'")
    .get() as { sql?: string } | undefined;

  if (prodDdl?.sql && (!prodDdl.sql.includes("'accessories'") || !prodDdl.sql.includes("'tights_socks'"))) {
    db.exec('PRAGMA foreign_keys = OFF;');
    db.exec('BEGIN');
    try {
      db.exec(`
        CREATE TABLE products_new (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          sku TEXT NOT NULL UNIQUE,
          slug TEXT NOT NULL UNIQUE,
          title_ru TEXT NOT NULL,
          title_uz TEXT NOT NULL,
          line TEXT NOT NULL CHECK (line IN ('Woopy', 'Papi')),
          category TEXT NOT NULL CHECK (category IN ('sandals', 'sneakers', 'shoes', 'demi', 'winter', 'tights_socks', 'accessories')),
          gender TEXT NOT NULL CHECK (gender IN ('boy', 'girl', 'unisex')),
          price_uzs INTEGER NOT NULL CHECK (price_uzs >= 0),
          old_price_uzs INTEGER,
          description_ru TEXT NOT NULL DEFAULT '',
          description_uz TEXT NOT NULL DEFAULT '',
          upper_material_ru TEXT NOT NULL DEFAULT '',
          upper_material_uz TEXT NOT NULL DEFAULT '',
          lining_material_ru TEXT NOT NULL DEFAULT '',
          lining_material_uz TEXT NOT NULL DEFAULT '',
          orthopedic_features_json TEXT NOT NULL DEFAULT '[]',
          images_json TEXT NOT NULL DEFAULT '[]',
          badge TEXT CHECK (badge IN ('hit', 'new', 'ortho') OR badge IS NULL),
          is_active INTEGER NOT NULL DEFAULT 1,
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          updated_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        INSERT INTO products_new SELECT * FROM products;
        DROP TABLE products;
        ALTER TABLE products_new RENAME TO products;
      `);
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    } finally {
      db.exec('PRAGMA foreign_keys = ON;');
    }
  }

  const sizeDdl = db
    .prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'product_sizes'")
    .get() as { sql?: string } | undefined;

  if (sizeDdl?.sql && sizeDdl.sql.includes('eu_size >= 16')) {
    db.exec('PRAGMA foreign_keys = OFF;');
    db.exec('BEGIN');
    try {
      db.exec(`
        CREATE TABLE product_sizes_new (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
          eu_size INTEGER NOT NULL CHECK (eu_size >= 0 AND eu_size <= 42),
          insole_cm REAL NOT NULL,
          stock_qty INTEGER NOT NULL DEFAULT 0 CHECK (stock_qty >= 0),
          UNIQUE (product_id, eu_size)
        );
        INSERT INTO product_sizes_new SELECT * FROM product_sizes;
        DROP TABLE product_sizes;
        ALTER TABLE product_sizes_new RENAME TO product_sizes;
        CREATE INDEX IF NOT EXISTS idx_product_sizes_product_id ON product_sizes(product_id);
        CREATE INDEX IF NOT EXISTS idx_product_sizes_eu_size ON product_sizes(eu_size);
      `);
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    } finally {
      db.exec('PRAGMA foreign_keys = ON;');
    }
  }
}

export function initSchema(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sku TEXT NOT NULL UNIQUE,
      slug TEXT NOT NULL UNIQUE,
      title_ru TEXT NOT NULL,
      title_uz TEXT NOT NULL,
      line TEXT NOT NULL CHECK (line IN ('Woopy', 'Papi')),
      category TEXT NOT NULL CHECK (category IN ('sandals', 'sneakers', 'shoes', 'demi', 'winter', 'tights_socks', 'accessories')),
      gender TEXT NOT NULL CHECK (gender IN ('boy', 'girl', 'unisex')),
      price_uzs INTEGER NOT NULL CHECK (price_uzs >= 0),
      old_price_uzs INTEGER,
      description_ru TEXT NOT NULL DEFAULT '',
      description_uz TEXT NOT NULL DEFAULT '',
      upper_material_ru TEXT NOT NULL DEFAULT '',
      upper_material_uz TEXT NOT NULL DEFAULT '',
      lining_material_ru TEXT NOT NULL DEFAULT '',
      lining_material_uz TEXT NOT NULL DEFAULT '',
      orthopedic_features_json TEXT NOT NULL DEFAULT '[]',
      images_json TEXT NOT NULL DEFAULT '[]',
      badge TEXT CHECK (badge IN ('hit', 'new', 'ortho') OR badge IS NULL),
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS product_sizes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      eu_size INTEGER NOT NULL CHECK (eu_size >= 0 AND eu_size <= 42),
      insole_cm REAL NOT NULL,
      stock_qty INTEGER NOT NULL DEFAULT 0 CHECK (stock_qty >= 0),
      UNIQUE (product_id, eu_size)
    );

    CREATE INDEX IF NOT EXISTS idx_product_sizes_product_id ON product_sizes(product_id);
    CREATE INDEX IF NOT EXISTS idx_product_sizes_eu_size ON product_sizes(eu_size);

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_number TEXT NOT NULL UNIQUE,
      status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'confirmed', 'delivery', 'completed', 'cancelled')),
      locale TEXT NOT NULL DEFAULT 'ru' CHECK (locale IN ('ru', 'uz')),
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      telegram_username TEXT,
      delivery_type TEXT NOT NULL CHECK (delivery_type IN ('tashkent_courier', 'pickup', 'regions')),
      delivery_address TEXT NOT NULL DEFAULT '',
      payment_method TEXT NOT NULL CHECK (payment_method IN ('manager_transfer', 'cash', 'payme_click_link')),
      try_on_extra_size INTEGER NOT NULL DEFAULT 0,
      foot_length_cm REAL,
      comment TEXT NOT NULL DEFAULT '',
      source TEXT NOT NULL DEFAULT 'web' CHECK (source IN ('instagram', 'telegram_miniapp', 'web')),
      utm_json TEXT NOT NULL DEFAULT '{}',
      total_uzs INTEGER NOT NULL CHECK (total_uzs >= 0),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      product_id INTEGER NOT NULL,
      sku TEXT NOT NULL,
      title TEXT NOT NULL,
      eu_size INTEGER NOT NULL,
      price_uzs INTEGER NOT NULL,
      qty INTEGER NOT NULL CHECK (qty > 0)
    );

    CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);

    CREATE TABLE IF NOT EXISTS store_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS admin_sessions (
      token_hash TEXT PRIMARY KEY,
      ip TEXT NOT NULL DEFAULT '',
      user_agent TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      expires_at TEXT NOT NULL,
      revoked_at TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_admin_sessions_expires ON admin_sessions(expires_at);

    CREATE TABLE IF NOT EXISTS security_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_type TEXT NOT NULL,
      severity TEXT NOT NULL CHECK (severity IN ('info', 'warn', 'critical')),
      ip TEXT NOT NULL DEFAULT '',
      details TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_security_events_created ON security_events(created_at);

    CREATE TABLE IF NOT EXISTS admin_credentials (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  migrateExistingTablesIfNeeded(db);
}
