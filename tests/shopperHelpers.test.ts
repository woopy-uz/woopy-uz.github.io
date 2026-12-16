import { describe, expect, it } from 'vitest';
import type { Product } from '@shared/types';
import {
  computeFreeDeliveryProgress,
  formatUzPhone,
  getAmbientAura,
  syncCartEntries,
  type SyncableCartItem,
} from '../src/lib/shopperHelpers';
import { buildInstagramDirectUrl } from '../src/lib/attribution';
import { applyDiscountToBasePrice, getDiscountInfo } from '../shared/discount';

const mockProduct = (overrides: Partial<Product> = {}): Product => ({
  id: 1,
  sku: 'WP-001',
  slug: 'papi-sandal-sand',
  titleRu: 'Сандалии Papi Sand',
  titleUz: 'Papi Sand sandallar',
  line: 'Papi',
  category: 'sandals',
  gender: 'unisex',
  priceUzs: 540000,
  oldPriceUzs: null,
  descriptionRu: '',
  descriptionUz: '',
  upperMaterialRu: 'Кожа',
  upperMaterialUz: 'Charm',
  liningMaterialRu: 'Кожа',
  liningMaterialUz: 'Charm',
  orthopedicFeatures: ['rigid_heel'],
  images: ['/demo-shoes/papi-sandal-sand.jpg'],
  badge: 'hit',
  isActive: true,
  sizes: [
    { euSize: 24, insoleCm: 15.2, stockQty: 2 },
    { euSize: 25, insoleCm: 15.8, stockQty: 0 },
  ],
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
  ...overrides,
});

describe('formatUzPhone', () => {
  it('formats full 9-digit local input with +998 prefix', () => {
    expect(formatUzPhone('901234567')).toBe('+998 (90) 123-45-67');
    expect(formatUzPhone('+998 90 123 45 67')).toBe('+998 (90) 123-45-67');
  });

  it('handles partial typing and empty input gracefully', () => {
    expect(formatUzPhone('')).toBe('+998 ');
    expect(formatUzPhone('+998')).toBe('+998 ');
    expect(formatUzPhone('99890')).toBe('+998 (90');
    expect(formatUzPhone('99890123')).toBe('+998 (90) 123');
    expect(formatUzPhone('9989012345')).toBe('+998 (90) 123-45');
  });

  it('truncates extra digits beyond 9 local digits', () => {
    expect(formatUzPhone('+998 90 123 45 67 899')).toBe('+998 (90) 123-45-67');
  });
});

describe('syncCartEntries', () => {
  const baseEntry: SyncableCartItem = {
    productId: 1,
    sku: 'WP-001',
    slug: 'papi-sandal-sand',
    titleRu: 'Old Title',
    titleUz: 'Old Uz',
    image: '/old.jpg',
    priceUzs: 490000,
    euSize: 24,
    insoleCm: 15.2,
    qty: 5,
    maxStock: 5,
  };

  it('updates stale price, title, image and clamps qty to live stock', () => {
    const res = syncCartEntries([baseEntry], [mockProduct()]);
    expect(res.changedCount).toBe(1);
    expect(res.removedCount).toBe(0);
    expect(res.items).toHaveLength(1);
    expect(res.items[0].priceUzs).toBe(540000);
    expect(res.items[0].qty).toBe(2);
    expect(res.items[0].maxStock).toBe(2);
    expect(res.items[0].titleRu).toBe('Сандалии Papi Sand');
    expect(res.items[0].image).toBe('/demo-shoes/papi-sandal-sand.jpg');
  });

  it('removes out-of-stock sizes and inactive products', () => {
    const outOfStockEntry: SyncableCartItem = { ...baseEntry, euSize: 25, qty: 1 };
    const missingProductEntry: SyncableCartItem = { ...baseEntry, productId: 999 };
    const inactiveProduct = mockProduct({ id: 2, isActive: false });
    const inactiveEntry: SyncableCartItem = { ...baseEntry, productId: 2 };

    const res = syncCartEntries(
      [outOfStockEntry, missingProductEntry, inactiveEntry],
      [mockProduct(), inactiveProduct],
    );
    expect(res.items).toHaveLength(0);
    expect(res.removedCount).toBe(3);
  });

  it('reports zero mutations when cart already matches catalog', () => {
    const syncedEntry: SyncableCartItem = {
      ...baseEntry,
      titleRu: 'Сандалии Papi Sand',
      titleUz: 'Papi Sand sandallar',
      image: '/demo-shoes/papi-sandal-sand.jpg',
      priceUzs: 540000,
      qty: 1,
      maxStock: 2,
    };
    const res = syncCartEntries([syncedEntry], [mockProduct()]);
    expect(res.changedCount).toBe(0);
    expect(res.removedCount).toBe(0);
  });
});

describe('computeFreeDeliveryProgress', () => {
  it('computes remaining amount and percentage before threshold', () => {
    const p = computeFreeDeliveryProgress(520000, 650000);
    expect(p.remainingUzs).toBe(130000);
    expect(p.percent).toBe(80);
    expect(p.unlocked).toBe(false);
  });

  it('marks unlocked when subtotal meets or exceeds threshold', () => {
    const p = computeFreeDeliveryProgress(650000, 650000);
    expect(p.remainingUzs).toBe(0);
    expect(p.percent).toBe(100);
    expect(p.unlocked).toBe(true);
  });
});

describe('getAmbientAura', () => {
  it('returns tailored leather aura colors per colorway and category', () => {
    expect(getAmbientAura('papi-sandal-blush', 'sandals')).toContain('218, 152, 154');
    expect(getAmbientAura('woopy-school-navy', 'shoes')).toContain('60, 88, 134');
    expect(getAmbientAura('woopy-insole-ortho', 'accessories')).toContain('45, 106, 91');
  });
});

describe('buildInstagramDirectUrl', () => {
  it('normalizes handle and builds official ig.me/m direct DM link', () => {
    expect(buildInstagramDirectUrl('@woopy.uz')).toBe('https://ig.me/m/woopy.uz');
    expect(buildInstagramDirectUrl('https://instagram.com/my.shop_uz/')).toBe('https://ig.me/m/my.shop_uz');
    expect(buildInstagramDirectUrl('https://ig.me/m/woopy_kids')).toBe('https://ig.me/m/woopy_kids');
    expect(buildInstagramDirectUrl('   ')).toBe('https://ig.me/m/woopy.uz');
  });
});

describe('discount helpers (% and UZS amount)', () => {
  it('computes discount breakdown when oldPriceUzs > priceUzs', () => {
    const info = getDiscountInfo(445000, 495000);
    expect(info.hasDiscount).toBe(true);
    expect(info.originalPriceUzs).toBe(495000);
    expect(info.finalPriceUzs).toBe(445000);
    expect(info.savingsUzs).toBe(50000);
    expect(info.percentOff).toBe(10);
  });

  it('applies percentage discount and fixed UZS amount discount cleanly', () => {
    const pct = applyDiscountToBasePrice(500000, 'percent', 15);
    expect(pct.priceUzs).toBe(425000);
    expect(pct.oldPriceUzs).toBe(500000);
    expect(pct.savingsUzs).toBe(75000);
    expect(pct.percentOff).toBe(15);

    const amt = applyDiscountToBasePrice(500000, 'amount', 60000);
    expect(amt.priceUzs).toBe(440000);
    expect(amt.oldPriceUzs).toBe(500000);
    expect(amt.savingsUzs).toBe(60000);
    expect(amt.percentOff).toBe(12);

    const cleared = applyDiscountToBasePrice(500000, 'percent', 0);
    expect(cleared.priceUzs).toBe(500000);
    expect(cleared.oldPriceUzs).toBeNull();
  });
});
