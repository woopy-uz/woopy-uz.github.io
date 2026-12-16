import type { DatabaseSync } from 'node:sqlite';
import { getInsoleForSize } from '../../shared/sizeChart.js';
import type {
  CreateOrderInput,
  Order,
  OrderItem,
  OrderStatus,
  Product,
  ProductInput,
  ProductSizeStock,
  StoreSettings,
  UtmMeta,
} from '../../shared/types.js';
import { DEFAULT_SETTINGS } from './seed.js';

export class StockConflictError extends Error {
  constructor(
    message: string,
    public readonly details: { productId: number; euSize: number; available: number; requested: number },
  ) {
    super(message);
    this.name = 'StockConflictError';
  }
}

export class NotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'NotFoundError';
  }
}

interface RawProductRow {
  id: number;
  sku: string;
  slug: string;
  title_ru: string;
  title_uz: string;
  line: 'Woopy' | 'Papi';
  category: Product['category'];
  gender: Product['gender'];
  price_uzs: number;
  old_price_uzs: number | null;
  description_ru: string;
  description_uz: string;
  upper_material_ru: string;
  upper_material_uz: string;
  lining_material_ru: string;
  lining_material_uz: string;
  orthopedic_features_json: string;
  images_json: string;
  badge: Product['badge'];
  is_active: number;
  created_at: string;
  updated_at: string;
}

interface RawSizeRow {
  product_id: number;
  eu_size: number;
  insole_cm: number;
  stock_qty: number;
}

interface RawOrderRow {
  id: number;
  order_number: string;
  status: OrderStatus;
  locale: 'ru' | 'uz';
  customer_name: string;
  customer_phone: string;
  telegram_username: string | null;
  delivery_type: Order['deliveryType'];
  delivery_address: string;
  payment_method: Order['paymentMethod'];
  try_on_extra_size: number;
  foot_length_cm: number | null;
  comment: string;
  source: Order['source'];
  utm_json: string;
  total_uzs: number;
  created_at: string;
}

interface RawOrderItemRow {
  id: number;
  order_id: number;
  product_id: number;
  sku: string;
  title: string;
  eu_size: number;
  price_uzs: number;
  qty: number;
}

function safeJsonParse<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || `model-${Date.now()}`
  );
}

function mapProduct(row: RawProductRow, sizes: ProductSizeStock[]): Product {
  return {
    id: row.id,
    sku: row.sku,
    slug: row.slug,
    titleRu: row.title_ru,
    titleUz: row.title_uz,
    line: row.line,
    category: row.category,
    gender: row.gender,
    priceUzs: row.price_uzs,
    oldPriceUzs: row.old_price_uzs,
    descriptionRu: row.description_ru,
    descriptionUz: row.description_uz,
    upperMaterialRu: row.upper_material_ru,
    upperMaterialUz: row.upper_material_uz,
    liningMaterialRu: row.lining_material_ru,
    liningMaterialUz: row.lining_material_uz,
    orthopedicFeatures: safeJsonParse<string[]>(row.orthopedic_features_json, []),
    images: safeJsonParse<string[]>(row.images_json, []),
    badge: row.badge,
    isActive: row.is_active === 1,
    sizes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapOrder(row: RawOrderRow, items: OrderItem[]): Order {
  return {
    id: row.id,
    orderNumber: row.order_number,
    status: row.status,
    locale: row.locale,
    customerName: row.customer_name,
    customerPhone: row.customer_phone,
    telegramUsername: row.telegram_username,
    deliveryType: row.delivery_type,
    deliveryAddress: row.delivery_address,
    paymentMethod: row.payment_method,
    tryOnExtraSize: row.try_on_extra_size === 1,
    footLengthCm: row.foot_length_cm,
    comment: row.comment,
    source: row.source,
    utm: safeJsonParse<UtmMeta>(row.utm_json, {}),
    totalUzs: row.total_uzs,
    items,
    createdAt: row.created_at,
  };
}

export interface ProductFilter {
  category?: string;
  gender?: string;
  size?: number;
  q?: string;
  includeInactive?: boolean;
}

export class StoreRepository {
  constructor(private readonly db: DatabaseSync) {}

  private fetchSizesMap(productIds: number[]): Map<number, ProductSizeStock[]> {
    const map = new Map<number, ProductSizeStock[]>();
    if (productIds.length === 0) return map;
    const placeholders = productIds.map(() => '?').join(',');
    const rows = this.db
      .prepare(
        `SELECT product_id, eu_size, insole_cm, stock_qty
         FROM product_sizes
         WHERE product_id IN (${placeholders})
         ORDER BY eu_size ASC`,
      )
      .all(...productIds) as unknown as RawSizeRow[];

    for (const r of rows) {
      const list = map.get(r.product_id) ?? [];
      list.push({ euSize: r.eu_size, insoleCm: r.insole_cm, stockQty: r.stock_qty });
      map.set(r.product_id, list);
    }
    return map;
  }

  listProducts(filter: ProductFilter = {}): Product[] {
    const clauses: string[] = [];
    const params: Array<string | number> = [];

    if (!filter.includeInactive) {
      clauses.push('p.is_active = 1');
    }
    if (filter.category && filter.category !== 'all') {
      clauses.push('p.category = ?');
      params.push(filter.category);
    }
    if (filter.gender && filter.gender !== 'all') {
      clauses.push('(p.gender = ? OR p.gender = \'unisex\')');
      params.push(filter.gender);
    }
    if (filter.size && Number.isFinite(filter.size)) {
      clauses.push(
        'EXISTS (SELECT 1 FROM product_sizes ps WHERE ps.product_id = p.id AND ps.eu_size = ? AND ps.stock_qty > 0)',
      );
      params.push(filter.size);
    }
    if (filter.q && filter.q.trim()) {
      const like = `%${filter.q.trim().toLowerCase()}%`;
      clauses.push(
        '(LOWER(p.title_ru) LIKE ? OR LOWER(p.title_uz) LIKE ? OR LOWER(p.sku) LIKE ? OR LOWER(p.line) LIKE ?)',
      );
      params.push(like, like, like, like);
    }

    const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const rows = this.db
      .prepare(`SELECT p.* FROM products p ${where} ORDER BY p.id DESC`)
      .all(...params) as unknown as RawProductRow[];

    const sizesMap = this.fetchSizesMap(rows.map((r) => r.id));
    return rows.map((r) => mapProduct(r, sizesMap.get(r.id) ?? []));
  }

  getProductByIdOrSlug(idOrSlug: string | number, includeInactive = false): Product | null {
    const isNumeric = typeof idOrSlug === 'number' || /^\d+$/.test(idOrSlug);
    const activeClause = includeInactive ? '' : 'AND is_active = 1';
    const row = (
      isNumeric
        ? this.db
            .prepare(`SELECT * FROM products WHERE id = ? ${activeClause}`)
            .get(Number(idOrSlug))
        : this.db
            .prepare(`SELECT * FROM products WHERE (slug = ? OR LOWER(sku) = LOWER(?)) ${activeClause}`)
            .get(String(idOrSlug), String(idOrSlug))
    ) as RawProductRow | undefined;

    if (!row) return null;
    const sizesMap = this.fetchSizesMap([row.id]);
    return mapProduct(row, sizesMap.get(row.id) ?? []);
  }

  createProduct(input: ProductInput): Product {
    const slug = slugify(input.slug?.trim() || `${input.line}-${input.sku}`);
    const insertProduct = this.db.prepare(`
      INSERT INTO products (
        sku, slug, title_ru, title_uz, line, category, gender,
        price_uzs, old_price_uzs, description_ru, description_uz,
        upper_material_ru, upper_material_uz, lining_material_ru, lining_material_uz,
        orthopedic_features_json, images_json, badge, is_active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertSize = this.db.prepare(
      'INSERT INTO product_sizes (product_id, eu_size, insole_cm, stock_qty) VALUES (?, ?, ?, ?)',
    );

    let newId = 0;
    this.db.exec('BEGIN');
    try {
      const res = insertProduct.run(
        input.sku.trim(),
        slug,
        input.titleRu.trim(),
        input.titleUz.trim() || input.titleRu.trim(),
        input.line,
        input.category,
        input.gender,
        Math.round(input.priceUzs),
        input.oldPriceUzs ? Math.round(input.oldPriceUzs) : null,
        input.descriptionRu ?? '',
        input.descriptionUz ?? '',
        input.upperMaterialRu ?? '',
        input.upperMaterialUz ?? '',
        input.liningMaterialRu ?? '',
        input.liningMaterialUz ?? '',
        JSON.stringify(input.orthopedicFeatures ?? []),
        JSON.stringify(input.images ?? []),
        input.badge ?? null,
        input.isActive === false ? 0 : 1,
      );
      newId = Number(res.lastInsertRowid);
      for (const s of input.sizes) {
        insertSize.run(
          newId,
          s.euSize,
          s.euSize === 0 ? 0 : s.insoleCm || getInsoleForSize(s.euSize),
          Math.max(0, Math.round(s.stockQty)),
        );
      }
      this.db.exec('COMMIT');
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }

    return this.getProductByIdOrSlug(newId, true)!;
  }

  updateProduct(id: number, input: ProductInput): Product {
    const existing = this.getProductByIdOrSlug(id, true);
    if (!existing) throw new NotFoundError('Product not found');

    const slug = slugify(input.slug?.trim() || existing.slug);
    const updateStmt = this.db.prepare(`
      UPDATE products SET
        sku = ?, slug = ?, title_ru = ?, title_uz = ?, line = ?, category = ?, gender = ?,
        price_uzs = ?, old_price_uzs = ?, description_ru = ?, description_uz = ?,
        upper_material_ru = ?, upper_material_uz = ?, lining_material_ru = ?, lining_material_uz = ?,
        orthopedic_features_json = ?, images_json = ?, badge = ?, is_active = ?,
        updated_at = datetime('now')
      WHERE id = ?
    `);
    const deleteSizes = this.db.prepare('DELETE FROM product_sizes WHERE product_id = ?');
    const insertSize = this.db.prepare(
      'INSERT INTO product_sizes (product_id, eu_size, insole_cm, stock_qty) VALUES (?, ?, ?, ?)',
    );

    this.db.exec('BEGIN');
    try {
      updateStmt.run(
        input.sku.trim(),
        slug,
        input.titleRu.trim(),
        input.titleUz.trim() || input.titleRu.trim(),
        input.line,
        input.category,
        input.gender,
        Math.round(input.priceUzs),
        input.oldPriceUzs ? Math.round(input.oldPriceUzs) : null,
        input.descriptionRu ?? '',
        input.descriptionUz ?? '',
        input.upperMaterialRu ?? '',
        input.upperMaterialUz ?? '',
        input.liningMaterialRu ?? '',
        input.liningMaterialUz ?? '',
        JSON.stringify(input.orthopedicFeatures ?? []),
        JSON.stringify(input.images ?? []),
        input.badge ?? null,
        input.isActive === false ? 0 : 1,
        id,
      );
      deleteSizes.run(id);
      for (const s of input.sizes) {
        insertSize.run(
          id,
          s.euSize,
          s.euSize === 0 ? 0 : s.insoleCm || getInsoleForSize(s.euSize),
          Math.max(0, Math.round(s.stockQty)),
        );
      }
      this.db.exec('COMMIT');
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }

    return this.getProductByIdOrSlug(id, true)!;
  }

  updateProductSizes(id: number, sizes: ProductSizeStock[]): Product {
    const existing = this.getProductByIdOrSlug(id, true);
    if (!existing) throw new NotFoundError('Product not found');

    const upsert = this.db.prepare(`
      INSERT INTO product_sizes (product_id, eu_size, insole_cm, stock_qty)
      VALUES (?, ?, ?, ?)
      ON CONFLICT(product_id, eu_size) DO UPDATE SET
        insole_cm = excluded.insole_cm,
        stock_qty = excluded.stock_qty
    `);

    this.db.exec('BEGIN');
    try {
      for (const s of sizes) {
        upsert.run(
          id,
          s.euSize,
          s.euSize === 0 ? 0 : s.insoleCm || getInsoleForSize(s.euSize),
          Math.max(0, Math.round(s.stockQty)),
        );
      }
      this.db.prepare("UPDATE products SET updated_at = datetime('now') WHERE id = ?").run(id);
      this.db.exec('COMMIT');
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }

    return this.getProductByIdOrSlug(id, true)!;
  }

  updateProductDiscount(id: number, priceUzs: number, oldPriceUzs: number | null): Product {
    const existing = this.getProductByIdOrSlug(id, true);
    if (!existing) throw new NotFoundError('Product not found');

    const safePrice = Math.max(0, Math.round(priceUzs));
    const safeOld =
      oldPriceUzs !== null && oldPriceUzs > safePrice ? Math.round(oldPriceUzs) : null;

    this.db
      .prepare(
        "UPDATE products SET price_uzs = ?, old_price_uzs = ?, updated_at = datetime('now') WHERE id = ?",
      )
      .run(safePrice, safeOld, id);

    return this.getProductByIdOrSlug(id, true)!;
  }

  deleteProduct(id: number): void {
    const res = this.db.prepare('DELETE FROM products WHERE id = ?').run(id);
    if (res.changes === 0) throw new NotFoundError('Product not found');
  }

  createOrder(input: CreateOrderInput): Order {
    if (!input.items.length) {
      throw new Error('Order must contain at least one item');
    }

    const selectProduct = this.db.prepare('SELECT id, sku, title_ru, title_uz, price_uzs, is_active FROM products WHERE id = ?');
    const selectStock = this.db.prepare(
      'SELECT stock_qty FROM product_sizes WHERE product_id = ? AND eu_size = ?',
    );
    const decrementStock = this.db.prepare(
      'UPDATE product_sizes SET stock_qty = stock_qty - ? WHERE product_id = ? AND eu_size = ? AND stock_qty >= ?',
    );

    let orderId = 0;

    this.db.exec('BEGIN IMMEDIATE');
    try {
      const preparedItems: Array<{
        productId: number;
        sku: string;
        title: string;
        euSize: number;
        priceUzs: number;
        qty: number;
      }> = [];

      // Aggregate duplicate (productId, euSize) entries before stock checks
      const aggregated = new Map<string, { productId: number; euSize: number; qty: number }>();
      for (const item of input.items) {
        const key = `${item.productId}:${item.euSize}`;
        const prev = aggregated.get(key);
        if (prev) {
          prev.qty += item.qty;
        } else {
          aggregated.set(key, { productId: item.productId, euSize: item.euSize, qty: item.qty });
        }
      }

      let subtotal = 0;
      for (const item of aggregated.values()) {
        const prod = selectProduct.get(item.productId) as
          | { id: number; sku: string; title_ru: string; title_uz: string; price_uzs: number; is_active: number }
          | undefined;
        if (!prod || prod.is_active !== 1) {
          throw new NotFoundError(`Product #${item.productId} not available`);
        }

        const stockRow = selectStock.get(item.productId, item.euSize) as { stock_qty: number } | undefined;
        const available = stockRow?.stock_qty ?? 0;
        if (available < item.qty) {
          throw new StockConflictError(
            `Not enough stock for ${prod.sku} size ${item.euSize} (available: ${available}, requested: ${item.qty})`,
            { productId: item.productId, euSize: item.euSize, available, requested: item.qty },
          );
        }

        const updated = decrementStock.run(item.qty, item.productId, item.euSize, item.qty);
        if (updated.changes === 0) {
          throw new StockConflictError(`Concurrent stock conflict for ${prod.sku} size ${item.euSize}`, {
            productId: item.productId,
            euSize: item.euSize,
            available: 0,
            requested: item.qty,
          });
        }

        subtotal += prod.price_uzs * item.qty;
        preparedItems.push({
          productId: prod.id,
          sku: prod.sku,
          title: input.locale === 'uz' ? prod.title_uz : prod.title_ru,
          euSize: item.euSize,
          priceUzs: prod.price_uzs,
          qty: item.qty,
        });
      }

      const settings = this.getSettings();
      const deliveryFee =
        input.deliveryType === 'tashkent_courier' && subtotal < settings.freeDeliveryFromUzs
          ? settings.tashkentDeliveryUzs
          : 0;
      const totalUzs = subtotal + deliveryFee;

      const countRow = this.db.prepare('SELECT COALESCE(MAX(id), 0) as maxId FROM orders').get() as {
        maxId: number;
      };
      const orderNumber = `WP-${1001 + countRow.maxId}`;

      const insertOrder = this.db.prepare(`
        INSERT INTO orders (
          order_number, status, locale, customer_name, customer_phone, telegram_username,
          delivery_type, delivery_address, payment_method, try_on_extra_size, foot_length_cm,
          comment, source, utm_json, total_uzs
        ) VALUES (?, 'new', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      const res = insertOrder.run(
        orderNumber,
        input.locale,
        input.customerName.trim(),
        input.customerPhone.trim(),
        input.telegramUsername?.trim() || null,
        input.deliveryType,
        input.deliveryAddress?.trim() || '',
        input.paymentMethod,
        input.tryOnExtraSize ? 1 : 0,
        input.footLengthCm ?? null,
        input.comment?.trim() || '',
        input.source,
        JSON.stringify(input.utm ?? {}),
        totalUzs,
      );
      orderId = Number(res.lastInsertRowid);

      const insertItem = this.db.prepare(`
        INSERT INTO order_items (order_id, product_id, sku, title, eu_size, price_uzs, qty)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);
      for (const pi of preparedItems) {
        insertItem.run(orderId, pi.productId, pi.sku, pi.title, pi.euSize, pi.priceUzs, pi.qty);
      }

      this.db.exec('COMMIT');
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }

    return this.getOrderById(orderId)!;
  }

  listOrders(status?: string): Order[] {
    const rows = (
      status && status !== 'all'
        ? this.db
            .prepare('SELECT * FROM orders WHERE status = ? ORDER BY id DESC')
            .all(status)
        : this.db.prepare('SELECT * FROM orders ORDER BY id DESC').all()
    ) as unknown as RawOrderRow[];

    if (rows.length === 0) return [];

    const orderIds = rows.map((r) => r.id);
    const placeholders = orderIds.map(() => '?').join(',');
    const itemRows = this.db
      .prepare(`SELECT * FROM order_items WHERE order_id IN (${placeholders}) ORDER BY id ASC`)
      .all(...orderIds) as unknown as RawOrderItemRow[];

    const itemsMap = new Map<number, OrderItem[]>();
    for (const r of itemRows) {
      const list = itemsMap.get(r.order_id) ?? [];
      list.push({
        id: r.id,
        orderId: r.order_id,
        productId: r.product_id,
        sku: r.sku,
        title: r.title,
        euSize: r.eu_size,
        priceUzs: r.price_uzs,
        qty: r.qty,
      });
      itemsMap.set(r.order_id, list);
    }

    return rows.map((r) => mapOrder(r, itemsMap.get(r.id) ?? []));
  }

  getOrderById(id: number): Order | null {
    const row = this.db.prepare('SELECT * FROM orders WHERE id = ?').get(id) as
      | RawOrderRow
      | undefined;
    if (!row) return null;
    const itemRows = this.db
      .prepare('SELECT * FROM order_items WHERE order_id = ? ORDER BY id ASC')
      .all(id) as unknown as RawOrderItemRow[];
    const items: OrderItem[] = itemRows.map((r) => ({
      id: r.id,
      orderId: r.order_id,
      productId: r.product_id,
      sku: r.sku,
      title: r.title,
      euSize: r.eu_size,
      priceUzs: r.price_uzs,
      qty: r.qty,
    }));
    return mapOrder(row, items);
  }

  updateOrderStatus(id: number, nextStatus: OrderStatus): Order {
    const existing = this.getOrderById(id);
    if (!existing) throw new NotFoundError('Order not found');
    if (existing.status === nextStatus) return existing;

    const restoreStock = this.db.prepare(
      'UPDATE product_sizes SET stock_qty = stock_qty + ? WHERE product_id = ? AND eu_size = ?',
    );
    const deductStock = this.db.prepare(
      'UPDATE product_sizes SET stock_qty = stock_qty - ? WHERE product_id = ? AND eu_size = ? AND stock_qty >= ?',
    );

    this.db.exec('BEGIN IMMEDIATE');
    try {
      if (existing.status !== 'cancelled' && nextStatus === 'cancelled') {
        for (const item of existing.items) {
          restoreStock.run(item.qty, item.productId, item.euSize);
        }
      } else if (existing.status === 'cancelled' && nextStatus !== 'cancelled') {
        for (const item of existing.items) {
          const res = deductStock.run(item.qty, item.productId, item.euSize, item.qty);
          if (res.changes === 0) {
            throw new StockConflictError(
              `Cannot restore order: insufficient stock for ${item.sku} size ${item.euSize}`,
              { productId: item.productId, euSize: item.euSize, available: 0, requested: item.qty },
            );
          }
        }
      }

      this.db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(nextStatus, id);
      this.db.exec('COMMIT');
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }

    return this.getOrderById(id)!;
  }

  getSettings(): StoreSettings {
    const rows = this.db.prepare('SELECT key, value FROM store_settings').all() as Array<{
      key: string;
      value: string;
    }>;
    const map = new Map(rows.map((r) => [r.key, r.value]));
    return {
      storeName: map.get('storeName') ?? DEFAULT_SETTINGS.storeName,
      instagramHandle: map.get('instagramHandle') ?? DEFAULT_SETTINGS.instagramHandle,
      telegramManager: map.get('telegramManager') ?? DEFAULT_SETTINGS.telegramManager,
      phone: map.get('phone') ?? DEFAULT_SETTINGS.phone,
      addressRu: map.get('addressRu') ?? DEFAULT_SETTINGS.addressRu,
      addressUz: map.get('addressUz') ?? DEFAULT_SETTINGS.addressUz,
      workingHoursRu: map.get('workingHoursRu') ?? DEFAULT_SETTINGS.workingHoursRu,
      workingHoursUz: map.get('workingHoursUz') ?? DEFAULT_SETTINGS.workingHoursUz,
      tashkentDeliveryUzs: Number(
        map.get('tashkentDeliveryUzs') ?? DEFAULT_SETTINGS.tashkentDeliveryUzs,
      ),
      freeDeliveryFromUzs: Number(
        map.get('freeDeliveryFromUzs') ?? DEFAULT_SETTINGS.freeDeliveryFromUzs,
      ),
      tryOnNoteRu: map.get('tryOnNoteRu') ?? DEFAULT_SETTINGS.tryOnNoteRu,
      tryOnNoteUz: map.get('tryOnNoteUz') ?? DEFAULT_SETTINGS.tryOnNoteUz,
    };
  }

  updateSettings(patch: Partial<StoreSettings>): StoreSettings {
    const current = this.getSettings();
    const merged: StoreSettings = { ...current, ...patch };
    const upsert = this.db.prepare('INSERT OR REPLACE INTO store_settings (key, value) VALUES (?, ?)');
    this.db.exec('BEGIN');
    try {
      for (const [k, v] of Object.entries(merged)) {
        upsert.run(k, String(v));
      }
      this.db.exec('COMMIT');
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }
    return this.getSettings();
  }
}
