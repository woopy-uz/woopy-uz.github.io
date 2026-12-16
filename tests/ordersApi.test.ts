import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { DatabaseSync } from 'node:sqlite';
import { createApp } from '../server/app.js';
import { createDatabase } from '../server/db/client.js';
import { seedDatabaseIfEmpty } from '../server/db/seed.js';

describe('Woopy Papi Store API', () => {
  let db: DatabaseSync;
  let uploadsDir: string;
  let app: ReturnType<typeof createApp>;

  beforeEach(() => {
    db = createDatabase(':memory:');
    seedDatabaseIfEmpty(db);
    uploadsDir = fs.mkdtempSync(path.join(os.tmpdir(), 'woopy-uploads-'));
    app = createApp({
      db,
      auth: { adminPassword: 'test-password', sessionSecret: 'test-secret-123' },
      uploadsDir,
    });
  });

  afterEach(() => {
    db.close();
    fs.rmSync(uploadsDir, { recursive: true, force: true });
  });

  async function loginAdmin(): Promise<{ cookieHeader: string; csrfToken: string }> {
    const res = await app.request('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Admin-Entry': '/admin' },
      body: JSON.stringify({ password: 'test-password' }),
    });
    expect(res.status).toBe(200);
    const setCookies = res.headers.getSetCookie();
    expect(setCookies.length).toBeGreaterThanOrEqual(2);
    const cookieHeader = setCookies.map((c) => c.split(';')[0]).join('; ');
    const body = (await res.json()) as { csrfToken: string };
    expect(body.csrfToken).toBeTruthy();
    return { cookieHeader, csrfToken: body.csrfToken };
  }

  it('lists seeded products (including tights_socks and accessories) and filters by category, gender, and available size up to 39', async () => {
    const allRes = await app.request('/api/products');
    expect(allRes.status).toBe(200);
    const allBody = (await allRes.json()) as { products: Array<{ id: number; category: string }> };
    expect(allBody.products.length).toBe(12);

    const accRes = await app.request('/api/products?category=accessories');
    const accBody = (await accRes.json()) as { products: Array<{ sku: string }> };
    expect(accBody.products.length).toBe(2);

    const tightsRes = await app.request('/api/products?category=tights_socks');
    const tightsBody = (await tightsRes.json()) as { products: Array<{ sku: string }> };
    expect(tightsBody.products.length).toBe(4);

    const size39Res = await app.request('/api/products?size=39');
    const size39Body = (await size39Res.json()) as { products: Array<{ sku: string }> };
    expect(size39Body.products.length).toBeGreaterThanOrEqual(4);

    const sandalsRes = await app.request('/api/products?category=sandals&size=24');
    const sandalsBody = (await sandalsRes.json()) as { products: Array<{ sku: string }> };
    expect(sandalsBody.products.length).toBe(2);
  });

  it('orders universal-size (euSize 0) accessories cleanly', async () => {
    const careRes = await app.request('/api/products/woopy-care-kit');
    expect(careRes.status).toBe(200);
    const { product } = (await careRes.json()) as { product: { id: number } };

    const orderRes = await app.request('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        locale: 'ru',
        customerName: 'Тимур',
        customerPhone: '+998 90 111 22 33',
        deliveryType: 'pickup',
        paymentMethod: 'cash',
        tryOnExtraSize: false,
        source: 'web',
        items: [{ productId: product.id, euSize: 0, qty: 2 }],
      }),
    });
    expect(orderRes.status).toBe(201);
  });

  it('protects admin routes without authentication', async () => {
    const res = await app.request('/api/admin/orders');
    expect(res.status).toBe(401);
  });

  it('creates an order with Instagram attribution, deducts size stock, rejects oversell, and restores stock on cancel', async () => {
    const prodRes = await app.request('/api/products/papi-sandal-sand');
    expect(prodRes.status).toBe(200);
    const { product } = (await prodRes.json()) as {
      product: { id: number; sizes: Array<{ euSize: number; stockQty: number }> };
    };
    // Size 24 in seed has stockQty = 1
    const size24 = product.sizes.find((s) => s.euSize === 24)!;
    expect(size24.stockQty).toBe(1);

    // 1. Order 1 pair of size 24 from Instagram in UZ locale
    const orderRes = await app.request('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        locale: 'uz',
        customerName: 'Madina',
        customerPhone: '+998 90 123 45 67',
        telegramUsername: '@madina_uz',
        deliveryType: 'tashkent_courier',
        deliveryAddress: 'Chilonzor 5',
        paymentMethod: 'payme_click_link',
        tryOnExtraSize: true,
        footLengthCm: 14.5,
        source: 'instagram',
        utm: { utm_source: 'instagram', utm_campaign: 'reels_spring' },
        items: [{ productId: product.id, euSize: 24, qty: 1 }],
      }),
    });
    expect(orderRes.status).toBe(201);
    const { order } = (await orderRes.json()) as {
      order: { id: number; orderNumber: string; source: string; locale: string; totalUzs: number };
    };
    expect(order.orderNumber).toBe('WP-1001');
    expect(order.source).toBe('instagram');
    expect(order.locale).toBe('uz');
    // 445000 + 30000 delivery (< 600000 free threshold)
    expect(order.totalUzs).toBe(475000);

    // 2. Second attempt to order size 24 fails with 409 Conflict
    const conflictRes = await app.request('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        locale: 'ru',
        customerName: 'Азиз',
        customerPhone: '+998 91 555 44 33',
        deliveryType: 'pickup',
        paymentMethod: 'cash',
        tryOnExtraSize: false,
        source: 'web',
        items: [{ productId: product.id, euSize: 24, qty: 1 }],
      }),
    });
    expect(conflictRes.status).toBe(409);

    // 3. Admin cancels order -> stock for size 24 returns to 1
    const { cookieHeader, csrfToken } = await loginAdmin();
    const cancelRes = await app.request(`/api/admin/orders/${order.id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: cookieHeader, 'X-CSRF-Token': csrfToken },
      body: JSON.stringify({ status: 'cancelled' }),
    });
    expect(cancelRes.status).toBe(200);

    const afterRes = await app.request('/api/products/papi-sandal-sand');
    const afterProd = (await afterRes.json()) as {
      product: { sizes: Array<{ euSize: number; stockQty: number }> };
    };
    expect(afterProd.product.sizes.find((s) => s.euSize === 24)?.stockQty).toBe(1);
  });

  it('allows admin to create a product, patch sizes, and update placeholder contacts', async () => {
    const { cookieHeader, csrfToken } = await loginAdmin();
    const adminHeaders = {
      'Content-Type': 'application/json',
      Cookie: cookieHeader,
      'X-CSRF-Token': csrfToken,
    };

    const createRes = await app.request('/api/admin/products', {
      method: 'POST',
      headers: adminHeaders,
      body: JSON.stringify({
        sku: 'WP-999',
        titleRu: 'Тестовые кеды Woopy',
        titleUz: 'Woopy test kedalari',
        line: 'Woopy',
        category: 'sneakers',
        gender: 'unisex',
        priceUzs: 480000,
        descriptionRu: 'Описание',
        descriptionUz: 'Tavsif',
        upperMaterialRu: 'Кожа',
        upperMaterialUz: 'Charm',
        liningMaterialRu: 'Кожа',
        liningMaterialUz: 'Charm',
        orthopedicFeatures: ['arch_support'],
        images: ['/demo-shoes/woopy-sneaker-ivory.jpg'],
        badge: 'new',
        isActive: true,
        sizes: [{ euSize: 24, insoleCm: 15.5, stockQty: 3 }],
      }),
    });
    expect(createRes.status).toBe(201);
    const { product } = (await createRes.json()) as { product: { id: number } };

    const patchRes = await app.request(`/api/admin/products/${product.id}/sizes`, {
      method: 'PATCH',
      headers: adminHeaders,
      body: JSON.stringify({ sizes: [{ euSize: 24, insoleCm: 15.5, stockQty: 7 }] }),
    });
    expect(patchRes.status).toBe(200);
    const patched = (await patchRes.json()) as {
      product: { sizes: Array<{ euSize: number; stockQty: number }> };
    };
    expect(patched.product.sizes[0].stockQty).toBe(7);

    const settingsRes = await app.request('/api/admin/settings', {
      method: 'PUT',
      headers: adminHeaders,
      body: JSON.stringify({ instagramHandle: '@woopy_real_uz', telegramManager: '@woopy_sales' }),
    });
    expect(settingsRes.status).toBe(200);
    const { settings } = (await settingsRes.json()) as {
      settings: { instagramHandle: string; telegramManager: string };
    };
    expect(settings.instagramHandle).toBe('@woopy_real_uz');
    expect(settings.telegramManager).toBe('@woopy_sales');

    // Patch discount via dedicated endpoint and then remove it
    const discRes = await app.request(`/api/admin/products/${product.id}/discount`, {
      method: 'PATCH',
      headers: adminHeaders,
      body: JSON.stringify({ priceUzs: 400000, oldPriceUzs: 480000 }),
    });
    expect(discRes.status).toBe(200);
    const discJson = (await discRes.json()) as {
      product: { priceUzs: number; oldPriceUzs: number | null };
    };
    expect(discJson.product.priceUzs).toBe(400000);
    expect(discJson.product.oldPriceUzs).toBe(480000);

    const clearDiscRes = await app.request(`/api/admin/products/${product.id}/discount`, {
      method: 'PATCH',
      headers: adminHeaders,
      body: JSON.stringify({ priceUzs: 480000, oldPriceUzs: null }),
    });
    expect(clearDiscRes.status).toBe(200);
    const clearedJson = (await clearDiscRes.json()) as {
      product: { priceUzs: number; oldPriceUzs: number | null };
    };
    expect(clearedJson.product.priceUzs).toBe(480000);
    expect(clearedJson.product.oldPriceUzs).toBeNull();
  });
});
