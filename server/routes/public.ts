import { Hono } from 'hono';
import { z } from 'zod';
import { NotFoundError, StockConflictError, type StoreRepository } from '../db/repository.js';
import type { SecurityAuditLogger } from '../security/audit.js';
import { getClientIp, type SecurityLimiters } from '../security/rateLimit.js';
import { stripControlChars } from '../security/uploadGuard.js';

const PHONE_REGEX = /^[+0-9()\s-]{7,30}$/;
const TELEGRAM_HANDLE_REGEX = /^@?[A-Za-z0-9_]{3,32}$/;

const createOrderSchema = z.object({
  locale: z.enum(['ru', 'uz']).default('ru'),
  customerName: z
    .string()
    .transform(stripControlChars)
    .pipe(z.string().min(2, 'Name is too short').max(100)),
  customerPhone: z
    .string()
    .transform(stripControlChars)
    .pipe(z.string().regex(PHONE_REGEX, 'Invalid phone number')),
  telegramUsername: z
    .string()
    .transform(stripControlChars)
    .optional()
    .refine((v) => !v || TELEGRAM_HANDLE_REGEX.test(v), 'Invalid Telegram username'),
  deliveryType: z.enum(['tashkent_courier', 'pickup', 'regions']),
  deliveryAddress: z.string().transform(stripControlChars).pipe(z.string().max(300)).optional(),
  paymentMethod: z.enum(['manager_transfer', 'cash', 'payme_click_link']),
  tryOnExtraSize: z.boolean().default(false),
  footLengthCm: z.number().min(8).max(30).nullable().optional(),
  comment: z.string().transform(stripControlChars).pipe(z.string().max(500)).optional(),
  source: z.enum(['instagram', 'telegram_miniapp', 'web']).default('web'),
  utm: z
    .object({
      utm_source: z.string().max(100).optional(),
      utm_medium: z.string().max(100).optional(),
      utm_campaign: z.string().max(100).optional(),
      utm_content: z.string().max(100).optional(),
      ref: z.string().max(100).optional(),
    })
    .optional(),
  /** Invisible bot honeypot field — must stay empty for real users */
  website: z.string().max(200).optional(),
  items: z
    .array(
      z.object({
        productId: z.number().int().positive(),
        euSize: z.number().int().min(0).max(42),
        qty: z.number().int().min(1).max(20),
      }),
    )
    .min(1, 'Cart is empty')
    .max(20, 'Too many items in one order'),
});

export function createPublicRoutes(
  repo: StoreRepository,
  limiters: SecurityLimiters,
  audit: SecurityAuditLogger,
): Hono {
  const app = new Hono();

  app.get('/products', (c) => {
    const category = c.req.query('category');
    const gender = c.req.query('gender');
    const sizeRaw = c.req.query('size');
    const q = c.req.query('q')?.slice(0, 100);
    const size = sizeRaw ? Number(sizeRaw) : undefined;

    const products = repo.listProducts({
      category: category || undefined,
      gender: gender || undefined,
      size: size !== undefined && Number.isInteger(size) && size >= 0 && size <= 42 ? size : undefined,
      q: q || undefined,
      includeInactive: false,
    });
    return c.json({ products });
  });

  app.get('/products/:idOrSlug', (c) => {
    const param = c.req.param('idOrSlug').slice(0, 120);
    const product = repo.getProductByIdOrSlug(param, false);
    if (!product) {
      return c.json({ error: 'Product not found' }, 404);
    }
    return c.json({ product });
  });

  app.get('/settings', (c) => {
    return c.json({ settings: repo.getSettings() });
  });

  app.post('/orders', async (c) => {
    const ip = getClientIp(c);
    const decision = limiters.orderCreate.check(ip);
    if (!decision.allowed) {
      audit.log('rate_limited', 'warn', ip, 'Order creation rate limit exceeded');
      c.header('Retry-After', String(decision.retryAfterSec));
      return c.json({ error: 'Too many order attempts. Please try again shortly.' }, 429);
    }

    let body: unknown;
    try {
      body = await c.req.json();
    } catch {
      return c.json({ error: 'Invalid JSON body' }, 400);
    }

    const parsed = createOrderSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: 'Validation failed', issues: parsed.error.issues }, 400);
    }

    // Honeypot anti-bot trap
    if (parsed.data.website && parsed.data.website.trim().length > 0) {
      audit.log('bot_blocked', 'warn', ip, 'Order honeypot triggered');
      return c.json({ error: 'Request rejected' }, 400);
    }

    try {
      const { website: _honeypot, ...orderInput } = parsed.data;
      const order = repo.createOrder(orderInput);
      return c.json({ order }, 201);
    } catch (err) {
      if (err instanceof StockConflictError) {
        return c.json({ error: err.message, details: err.details }, 409);
      }
      if (err instanceof NotFoundError) {
        return c.json({ error: err.message }, 404);
      }
      throw err;
    }
  });

  return app;
}
