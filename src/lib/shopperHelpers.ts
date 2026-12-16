import type { Product, ShoeCategory } from '@shared/types';

export interface SyncableCartItem {
  productId: number;
  sku: string;
  slug: string;
  titleRu: string;
  titleUz: string;
  image: string;
  priceUzs: number;
  oldPriceUzs?: number | null;
  euSize: number;
  insoleCm: number;
  qty: number;
  maxStock: number;
}

/**
 * Formats an Uzbekistan phone input cleanly as `+998 (XX) XXX-XX-XX`
 * while staying forgiving during backspacing or paste.
 */
export function formatUzPhone(raw: string): string {
  const digitsOnly = raw.replace(/\D/g, '');
  if (!digitsOnly) return '+998 ';

  let local = digitsOnly;
  if (local.startsWith('998')) {
    local = local.slice(3);
  }
  local = local.slice(0, 9);

  if (local.length === 0) return '+998 ';
  if (local.length <= 2) return `+998 (${local}`;
  if (local.length <= 5) return `+998 (${local.slice(0, 2)}) ${local.slice(2)}`;
  if (local.length <= 7) {
    return `+998 (${local.slice(0, 2)}) ${local.slice(2, 5)}-${local.slice(5)}`;
  }
  return `+998 (${local.slice(0, 2)}) ${local.slice(2, 5)}-${local.slice(5, 7)}-${local.slice(7, 9)}`;
}

export interface CartSyncResult<T extends SyncableCartItem> {
  items: T[];
  changedCount: number;
  removedCount: number;
}

/**
 * Reconciles persisted localStorage cart entries against live catalog products.
 * Updates prices/titles/stock and removes entries whose product or size is no longer in stock.
 */
export function syncCartEntries<T extends SyncableCartItem>(
  entries: T[],
  products: Product[],
): CartSyncResult<T> {
  const productMap = new Map(products.map((p) => [p.id, p]));
  const next: T[] = [];
  let changedCount = 0;
  let removedCount = 0;

  for (const item of entries) {
    const live = productMap.get(item.productId);
    if (!live || !live.isActive) {
      removedCount += 1;
      continue;
    }
    const sizeObj = live.sizes.find((s) => s.euSize === item.euSize);
    if (!sizeObj || sizeObj.stockQty <= 0) {
      removedCount += 1;
      continue;
    }

    const clampedQty = Math.min(item.qty, sizeObj.stockQty);
    const nextImage = live.images[0] ?? item.image;
    const mutated =
      item.priceUzs !== live.priceUzs ||
      (item.oldPriceUzs ?? null) !== (live.oldPriceUzs ?? null) ||
      item.maxStock !== sizeObj.stockQty ||
      item.qty !== clampedQty ||
      item.titleRu !== live.titleRu ||
      item.titleUz !== live.titleUz ||
      item.image !== nextImage;

    if (mutated) changedCount += 1;

    next.push({
      ...item,
      titleRu: live.titleRu,
      titleUz: live.titleUz,
      image: nextImage,
      priceUzs: live.priceUzs,
      oldPriceUzs: live.oldPriceUzs,
      insoleCm: sizeObj.insoleCm,
      maxStock: sizeObj.stockQty,
      qty: clampedQty,
    });
  }

  return { items: next, changedCount, removedCount };
}

export interface FreeDeliveryProgress {
  remainingUzs: number;
  percent: number;
  unlocked: boolean;
}

export function computeFreeDeliveryProgress(
  subtotalUzs: number,
  freeFromUzs: number,
): FreeDeliveryProgress {
  if (freeFromUzs <= 0) {
    return { remainingUzs: 0, percent: 100, unlocked: subtotalUzs > 0 };
  }
  const safeSub = Math.max(0, subtotalUzs);
  const remainingUzs = Math.max(0, freeFromUzs - safeSub);
  const percent = Math.min(100, Math.round((safeSub / freeFromUzs) * 100));
  return { remainingUzs, percent, unlocked: safeSub >= freeFromUzs && safeSub > 0 };
}

/**
 * Returns a soft warm boutique ambient glow rgba matching each shoe model's leather palette.
 */
export function getAmbientAura(slug: string, category: ShoeCategory): string {
  const s = slug.toLowerCase();
  if (s.includes('blush')) return 'rgba(218, 152, 154, 0.22)';
  if (s.includes('navy') || category === 'shoes') return 'rgba(60, 88, 134, 0.16)';
  if (s.includes('cognac') || category === 'demi') return 'rgba(182, 114, 62, 0.20)';
  if (s.includes('espresso') || category === 'winter') return 'rgba(116, 78, 56, 0.20)';
  if (s.includes('ivory') || category === 'sneakers') return 'rgba(181, 142, 67, 0.16)';
  if (category === 'tights_socks') return 'rgba(202, 160, 146, 0.19)';
  if (category === 'accessories') return 'rgba(45, 106, 91, 0.16)';
  return 'rgba(205, 166, 98, 0.18)';
}
