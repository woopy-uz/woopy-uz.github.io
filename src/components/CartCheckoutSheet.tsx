import { useMemo } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ExternalLink,
  Instagram,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { getDiscountInfo } from '@shared/discount';
import type { Product, StoreSettings } from '@shared/types';
import { useLocale } from '@/context/LocaleContext';
import { resolveAssetUrl } from '@/lib/assets';
import { useCart } from '@/context/CartContext';
import { useShopper } from '@/context/ShopperContext';
import { buildInstagramDirectUrl } from '@/lib/attribution';
import { hapticTap } from '@/lib/telegram';
import { MotionSheet } from './MotionSheet';

interface CartCheckoutSheetProps {
  open: boolean;
  products: Product[];
  settings: StoreSettings | null;
  savedFootCm: number | null;
  onClose: () => void;
}

export function CartCheckoutSheet({
  open,
  products,
  settings,
  onClose,
}: CartCheckoutSheetProps) {
  const { t, formatPrice, pickText } = useLocale();
  const { items, subtotalUzs, addItem, updateQty, removeItem, clearCart } = useCart();
  const { childProfile, showToast } = useShopper();

  const igHandle = settings?.instagramHandle ?? '@woopy.uz';
  const igDirectUrl = buildInstagramDirectUrl(igHandle);

  const originalSubtotalUzs = items.reduce((sum, item) => {
    const info = getDiscountInfo(item.priceUzs, item.oldPriceUzs);
    return sum + info.originalPriceUzs * item.qty;
  }, 0);
  const totalSavingsUzs = Math.max(0, originalSubtotalUzs - subtotalUzs);
  const totalPercentOff =
    totalSavingsUzs > 0 && originalSubtotalUzs > 0
      ? Math.max(1, Math.round((totalSavingsUzs / originalSubtotalUzs) * 100))
      : 0;

  // Smart 1-tap upsell: in-stock tights, socks, and accessories not yet in the cart
  const upsellAccessories = useMemo(() => {
    const cartProductIds = new Set(items.map((i) => i.productId));
    return products
      .filter(
        (p) =>
          (p.category === 'accessories' || p.category === 'tights_socks') &&
          p.isActive &&
          !cartProductIds.has(p.id) &&
          p.sizes.some((s) => s.stockQty > 0),
      )
      .slice(0, 4);
  }, [products, items]);

  const handleQuickAddAccessory = (acc: Product) => {
    const sizeObj =
      acc.sizes.find((s) => s.euSize === 0 && s.stockQty > 0) ??
      (childProfile
        ? acc.sizes.find((s) => s.euSize === childProfile.euSize && s.stockQty > 0)
        : undefined) ??
      acc.sizes.find((s) => s.stockQty > 0);
    if (!sizeObj) return;
    hapticTap('medium');
    addItem(acc, sizeObj.euSize);
    showToast({
      title: t.addedToCart,
      subtitle: pickText(acc.titleRu, acc.titleUz),
      image: acc.images[0],
    });
  };

  return (
    <MotionSheet
      open={open}
      onClose={onClose}
      maxHeightClass="max-h-[93dvh]"
      desktopVariant="drawer"
      desktopWidthClass="md:max-w-[460px]"
      ariaLabel={t.cartTitle}
    >
      {/* Top bar */}
      <div className="flex items-center justify-between px-4 pt-5 pb-3.5 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        <div className="flex items-center gap-2">
          <ShoppingBag className="h-4 w-4 text-[var(--accent-gold)]" />
          <h2 className="text-[16px] font-semibold text-[var(--ink-primary)]">
            {t.cartTitle}
          </h2>
        </div>
        <div className="flex items-center gap-2">
          {items.length > 0 && (
            <button
              type="button"
              onClick={clearCart}
              className="text-[12px] font-medium text-[var(--ink-muted)] hover:text-[var(--accent-alert)]"
            >
              {t.clearCartLabel}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--bg-linen)] text-[var(--ink-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="px-6 py-12 text-center space-y-3 safe-bottom">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--bg-linen)] text-[var(--ink-muted)]">
            <ShoppingBag className="h-5 w-5" />
          </div>
          <h3 className="text-[16px] font-semibold text-[var(--ink-primary)]">
            {t.cartEmptyTitle}
          </h3>
          <p className="text-[13px] text-[var(--ink-muted)]">{t.cartEmptyHint}</p>
          <button
            type="button"
            onClick={onClose}
            className="mt-2 inline-flex rounded-2xl bg-[var(--ink-primary)] px-6 py-3 text-[13.5px] font-semibold text-white"
          >
            {t.continueShopping}
          </button>
        </div>
      ) : (
        <div className="flex flex-col flex-1 overflow-hidden">
          <div className="overflow-y-auto flex-1 px-4 py-4 space-y-5">
            {/* Items list */}
            <div className="space-y-2.5">
              <AnimatePresence initial={false}>
                {items.map((item) => (
                  <motion.div
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, height: 0, marginBottom: 0 }}
                    transition={{ duration: 0.2 }}
                    key={`${item.productId}-${item.euSize}`}
                    className="flex gap-3 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-2.5"
                  >
                    <img
                      src={resolveAssetUrl(item.image || '/demo-shoes/papi-sandal-sand.jpg')}
                      alt={pickText(item.titleRu, item.titleUz)}
                      className="h-20 w-16 rounded-xl object-cover bg-[#F6F2EA] shrink-0"
                    />
                    <div className="flex flex-1 flex-col justify-between min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[13.5px] font-semibold text-[var(--ink-primary)] truncate">
                            {pickText(item.titleRu, item.titleUz)}
                          </div>
                          <div className="text-[12px] text-[var(--ink-muted)] tabular-nums">
                            {item.euSize === 0
                              ? `${t.oneSizeLabel} · ${item.sku}`
                              : `${item.euSize} EU (${item.insoleCm} ${t.cmUnit}) · ${item.sku}`}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeItem(item.productId, item.euSize)}
                          aria-label="Remove"
                          className="p-1 text-[var(--ink-muted)]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <div className="flex flex-col tabular-nums">
                          <div className="flex items-baseline gap-1.5 flex-wrap">
                            <span className="text-[13.5px] font-bold">
                              {formatPrice(item.priceUzs * item.qty)}
                            </span>
                            {(() => {
                              const d = getDiscountInfo(item.priceUzs, item.oldPriceUzs);
                              if (!d.hasDiscount) return null;
                              return (
                                <>
                                  <span className="text-[11px] text-[var(--ink-muted)] line-through">
                                    {formatPrice(d.originalPriceUzs * item.qty)}
                                  </span>
                                  <span className="rounded-full bg-[var(--accent-alert)] px-1.5 py-0.2 text-[9.5px] font-bold text-white">
                                    -{d.percentOff}%
                                  </span>
                                </>
                              );
                            })()}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 rounded-xl bg-[var(--bg-linen)] px-1.5 py-1">
                          <button
                            type="button"
                            aria-label={t.decreaseQtyLabel}
                            onClick={() => updateQty(item.productId, item.euSize, item.qty - 1)}
                            className="flex h-6 w-6 items-center justify-center rounded-lg bg-[var(--bg-surface)] text-[var(--ink-primary)]"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="min-w-[18px] text-center text-[13px] font-semibold tabular-nums">
                            {item.qty}
                          </span>
                          <button
                            type="button"
                            aria-label={t.increaseQtyLabel}
                            disabled={item.qty >= item.maxStock}
                            onClick={() => updateQty(item.productId, item.euSize, item.qty + 1)}
                            className="flex h-6 w-6 items-center justify-center rounded-lg bg-[var(--bg-surface)] text-[var(--ink-primary)] disabled:opacity-40"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>

            {/* 1-Tap Accessory Upsell Rail */}
            {upsellAccessories.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-[12.5px] font-semibold text-[var(--ink-secondary)]">
                  <Sparkles className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
                  <span>{t.upsellTitle}</span>
                </div>
                <div className="flex gap-2 overflow-x-auto no-scrollbar pb-0.5">
                  {upsellAccessories.map((acc) => {
                    const accTitle = pickText(acc.titleRu, acc.titleUz);
                    return (
                      <div
                        key={acc.id}
                        className="flex w-[258px] shrink-0 items-center gap-2.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-2.5"
                      >
                        <img
                          src={resolveAssetUrl(acc.images[0] || '/demo-shoes/papi-sandal-sand.jpg')}
                          alt={accTitle}
                          className="h-12 w-12 shrink-0 rounded-xl object-cover bg-[#F6F2EA]"
                        />
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="text-[12px] leading-snug font-semibold text-[var(--ink-primary)] line-clamp-2">
                            {accTitle}
                          </div>
                          <div className="text-[11.5px] font-bold text-[var(--accent-gold)] tabular-nums whitespace-nowrap">
                            {formatPrice(acc.priceUzs)}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleQuickAddAccessory(acc)}
                          className="shrink-0 rounded-xl bg-[var(--ink-primary)] px-2.5 py-1.5 text-[11px] font-semibold text-white active:scale-95 transition-transform"
                        >
                          +{t.upsellAdd}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Totals with/without discount breakdown */}
            <div className="rounded-2xl bg-[var(--bg-linen)] p-3.5 space-y-1.5 text-[13px] tabular-nums">
              {totalSavingsUzs > 0 && (
                <>
                  <div className="flex items-center justify-between text-[var(--ink-muted)]">
                    <span>{t.withoutDiscountLabel}</span>
                    <span className="line-through">{formatPrice(originalSubtotalUzs)}</span>
                  </div>
                  <div className="flex items-center justify-between font-semibold text-[var(--accent-sage)]">
                    <span>{t.discountLabel}</span>
                    <span>
                      −{formatPrice(totalSavingsUzs)} (-{totalPercentOff}%)
                    </span>
                  </div>
                </>
              )}
              <div
                className={`flex items-center justify-between text-[15px] font-bold text-[var(--ink-primary)] ${
                  totalSavingsUzs > 0 ? 'pt-1.5 border-t border-[var(--border-hairline)]' : ''
                }`}
              >
                <span>{totalSavingsUzs > 0 ? t.withDiscountLabel : t.totalLabel}</span>
                <span>{formatPrice(subtotalUzs)}</span>
              </div>
            </div>
          </div>

          {/* Direct Redirect to Instagram — everything negotiated in Instagram DM */}
          <div className="border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 pt-3 safe-bottom">
            <a
              href={igDirectUrl}
              target="_blank"
              rel="noreferrer"
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[linear-gradient(135deg,#1C1917_0%,#4A2038_55%,#A2356C_100%)] py-3.5 px-4 text-[14.5px] font-semibold text-white shadow-xs transition-transform active:scale-[0.985]"
            >
              <Instagram className="h-4.5 w-4.5 shrink-0" />
              <span>{t.openInstagram}</span>
              <ExternalLink className="h-3.5 w-3.5 opacity-80 shrink-0" />
            </a>
          </div>
        </div>
      )}
    </MotionSheet>
  );
}
