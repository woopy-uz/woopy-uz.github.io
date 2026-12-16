import { getDiscountInfo } from '@shared/discount';
import type { Product, ShoeCategory, ShoeSeason } from '@shared/types';

export interface ChildFootProfile {
  id: string;
  name: string;
  footCm: number;
  euSize: number;
  season?: ShoeSeason;
}

export type CapsuleId = 'first_steps' | 'school_teen' | 'tights_socks';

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

/**
 * Safely migrates a legacy single `{ footCm, euSize }` object into a list of ChildFootProfile items.
 */
export function normalizeChildProfiles(
  storedList: unknown,
  legacySingle?: { footCm?: number; euSize?: number } | null,
): ChildFootProfile[] {
  if (Array.isArray(storedList)) {
    const valid = storedList
      .filter(
        (item): item is ChildFootProfile =>
          typeof item === 'object' &&
          item !== null &&
          typeof (item as ChildFootProfile).id === 'string' &&
          typeof (item as ChildFootProfile).footCm === 'number' &&
          typeof (item as ChildFootProfile).euSize === 'number',
      )
      .slice(0, 3)
      .map((item) => ({
        id: item.id,
        name: typeof item.name === 'string' ? item.name.trim() : '',
        footCm: item.footCm,
        euSize: item.euSize,
        season:
          item.season === 'summer' || item.season === 'demi' || item.season === 'winter'
            ? item.season
            : 'summer',
      }));
    if (valid.length > 0) return valid;
  }

  if (
    legacySingle &&
    typeof legacySingle.footCm === 'number' &&
    typeof legacySingle.euSize === 'number'
  ) {
    return [
      {
        id: 'child-1',
        name: '',
        footCm: legacySingle.footCm,
        euSize: legacySingle.euSize,
      },
    ];
  }

  return [];
}

/**
 * Inserts or updates a child foot profile while keeping at most `maxProfiles` entries.
 */
export function upsertChildProfileList(
  list: ChildFootProfile[],
  incoming: { id?: string; name?: string; footCm: number; euSize: number; season?: ShoeSeason },
  maxProfiles = 3,
): { profiles: ChildFootProfile[]; activeId: string } {
  const trimmedName = (incoming.name ?? '').trim().slice(0, 24);
  const season: ShoeSeason = incoming.season ?? 'summer';
  if (incoming.id && list.some((p) => p.id === incoming.id)) {
    return {
      profiles: list.map((p) =>
        p.id === incoming.id
          ? {
              ...p,
              name: trimmedName,
              footCm: incoming.footCm,
              euSize: incoming.euSize,
              season,
            }
          : p,
      ),
      activeId: incoming.id,
    };
  }

  const nextId = incoming.id || `child-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const created: ChildFootProfile = {
    id: nextId,
    name: trimmedName,
    footCm: incoming.footCm,
    euSize: incoming.euSize,
    season,
  };

  if (list.length >= maxProfiles) {
    return {
      profiles: [...list.slice(0, maxProfiles - 1), created],
      activeId: nextId,
    };
  }

  return {
    profiles: [...list, created],
    activeId: nextId,
  };
}

export function hasActiveDiscount(product: Product): boolean {
  return getDiscountInfo(product.priceUzs, product.oldPriceUzs).hasDiscount;
}

export function matchesCapsuleFilter(product: Product, capsule: CapsuleId): boolean {
  if (!product.isActive) return false;
  if (capsule === 'tights_socks') {
    return product.category === 'tights_socks';
  }
  const isFootwear =
    product.category !== 'accessories' && product.category !== 'tights_socks';
  if (!isFootwear) return false;

  if (capsule === 'first_steps') {
    return product.sizes.some((s) => s.euSize >= 18 && s.euSize <= 25 && s.stockQty > 0);
  }
  // school_teen: 31-39 EU
  return product.sizes.some((s) => s.euSize >= 31 && s.euSize <= 39 && s.stockQty > 0);
}

/**
 * Recommends up to 3 companion items (tights/socks + accessories) for a shoe product,
 * prioritizing socks/tights that carry the same EU size currently selected by the shopper.
 */
export function findCompanionProducts(
  product: Product,
  allProducts: Product[],
  preferredEuSize: number | null,
  limit = 3,
): Array<{ product: Product; recommendedSize: number; exactSizeMatch: boolean }> {
  if (product.category === 'accessories' || product.category === 'tights_socks') {
    return [];
  }

  const candidates = allProducts.filter(
    (p) =>
      p.id !== product.id &&
      p.isActive &&
      (p.category === 'tights_socks' || p.category === 'accessories') &&
      p.sizes.some((s) => s.stockQty > 0),
  );

  const scored = candidates.map((p) => {
    const exactMatch =
      preferredEuSize !== null &&
      preferredEuSize > 0 &&
      p.sizes.some((s) => s.euSize === preferredEuSize && s.stockQty > 0);
    const universalSize = p.sizes.find((s) => s.euSize === 0 && s.stockQty > 0);
    const closestSize =
      preferredEuSize !== null && preferredEuSize > 0
        ? [...p.sizes]
            .filter((s) => s.stockQty > 0 && s.euSize > 0)
            .sort(
              (a, b) =>
                Math.abs(a.euSize - preferredEuSize) - Math.abs(b.euSize - preferredEuSize),
            )[0]
        : undefined;
    const fallbackSize = p.sizes.find((s) => s.stockQty > 0);

    const chosenSize = exactMatch
      ? preferredEuSize!
      : (universalSize?.euSize ?? closestSize?.euSize ?? fallbackSize?.euSize ?? 0);

    let score = 0;
    if (p.category === 'tights_socks') score += 30;
    if (exactMatch) score += 25;
    if (p.category === 'accessories') score += 15;
    if (hasActiveDiscount(p)) score += 5;

    return {
      product: p,
      recommendedSize: chosenSize,
      exactSizeMatch: exactMatch,
      score,
    };
  });

  scored.sort((a, b) => b.score - a.score);

  // Aim for mix: up to 2 tights/socks + 1 accessory when available
  const tights = scored.filter((s) => s.product.category === 'tights_socks');
  const accs = scored.filter((s) => s.product.category === 'accessories');
  const picked: typeof scored = [];
  if (tights[0]) picked.push(tights[0]);
  if (accs[0]) picked.push(accs[0]);
  for (const item of scored) {
    if (picked.length >= limit) break;
    if (!picked.some((x) => x.product.id === item.product.id)) {
      picked.push(item);
    }
  }

  return picked.slice(0, limit).map(({ product: p, recommendedSize, exactSizeMatch }) => ({
    product: p,
    recommendedSize,
    exactSizeMatch,
  }));
}
