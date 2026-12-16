export type DiscountMode = 'percent' | 'amount';

export interface DiscountInfo {
  hasDiscount: boolean;
  originalPriceUzs: number;
  finalPriceUzs: number;
  savingsUzs: number;
  percentOff: number;
}

/**
 * Computes normalized discount breakdown from live selling price (`priceUzs`)
 * and original pre-discount price (`oldPriceUzs`).
 */
export function getDiscountInfo(
  priceUzs: number,
  oldPriceUzs?: number | null,
): DiscountInfo {
  const safePrice = Math.max(0, Math.round(priceUzs));
  const safeOld =
    typeof oldPriceUzs === 'number' && Number.isFinite(oldPriceUzs)
      ? Math.round(oldPriceUzs)
      : null;

  if (safeOld !== null && safeOld > safePrice && safeOld > 0) {
    const savingsUzs = safeOld - safePrice;
    const percentOff = Math.max(1, Math.min(99, Math.round((savingsUzs / safeOld) * 100)));
    return {
      hasDiscount: true,
      originalPriceUzs: safeOld,
      finalPriceUzs: safePrice,
      savingsUzs,
      percentOff,
    };
  }

  return {
    hasDiscount: false,
    originalPriceUzs: safePrice,
    finalPriceUzs: safePrice,
    savingsUzs: 0,
    percentOff: 0,
  };
}

export interface AppliedDiscountResult {
  priceUzs: number;
  oldPriceUzs: number | null;
  savingsUzs: number;
  percentOff: number;
}

/**
 * Applies either a percentage discount (`1..95%`) or a fixed UZS amount discount
 * to a product's original base price (`basePriceUzs`).
 * Entering `<= 0` clears the discount cleanly (`oldPriceUzs = null`).
 */
export function applyDiscountToBasePrice(
  basePriceUzs: number,
  mode: DiscountMode,
  rawValue: number,
): AppliedDiscountResult {
  const base = Math.max(0, Math.round(basePriceUzs));
  if (base <= 0 || !Number.isFinite(rawValue) || rawValue <= 0) {
    return { priceUzs: base, oldPriceUzs: null, savingsUzs: 0, percentOff: 0 };
  }

  let discountUzs = 0;
  if (mode === 'percent') {
    const pct = Math.min(95, Math.max(0, rawValue));
    discountUzs = Math.round((base * pct) / 100);
  } else {
    discountUzs = Math.min(base - 1, Math.max(0, Math.round(rawValue)));
  }

  if (discountUzs <= 0) {
    return { priceUzs: base, oldPriceUzs: null, savingsUzs: 0, percentOff: 0 };
  }

  const finalPrice = Math.max(1, base - discountUzs);
  const actualSavings = base - finalPrice;
  const percentOff = Math.max(1, Math.min(99, Math.round((actualSavings / base) * 100)));

  return {
    priceUzs: finalPrice,
    oldPriceUzs: base,
    savingsUzs: actualSavings,
    percentOff,
  };
}
