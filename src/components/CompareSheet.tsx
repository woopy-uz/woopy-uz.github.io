import { ArrowUpRight, Check, Scale, ShieldCheck, Trash2, X } from 'lucide-react';
import { getDiscountInfo } from '@shared/discount';
import type { Product } from '@shared/types';
import { useLocale } from '@/context/LocaleContext';
import { useShopper } from '@/context/ShopperContext';
import { resolveAssetUrl } from '@/lib/assets';
import { hapticTap } from '@/lib/telegram';
import { MotionSheet } from './MotionSheet';

interface CompareSheetProps {
  open: boolean;
  products: Product[];
  onClose: () => void;
  onOpenProduct: (product: Product) => void;
}

export function CompareSheet({
  open,
  products,
  onClose,
  onOpenProduct,
}: CompareSheetProps) {
  const { t, formatPrice, pickText } = useLocale();
  const { compareIds, toggleCompare, clearCompare, childProfile } = useShopper();

  const items = compareIds
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is Product => Boolean(p));

  return (
    <MotionSheet
      open={open}
      onClose={onClose}
      maxHeightClass="max-h-[92dvh]"
      desktopVariant="modal"
      desktopWidthClass="md:max-w-[880px]"
      ariaLabel={t.compareTitle}
    >
      <div className="flex items-center justify-between px-4 md:px-6 pt-5 pb-3.5 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        <div className="flex items-center gap-2">
          <Scale className="h-4 w-4 text-[var(--accent-gold)]" />
          <h2 className="text-[16px] font-semibold text-[var(--ink-primary)]">
            {t.compareTitle}
            {items.length > 0 && (
              <span className="ml-1.5 text-[12.5px] font-medium text-[var(--ink-muted)] tabular-nums">
                ({items.length}/3)
              </span>
            )}
          </h2>
        </div>

        <div className="flex items-center gap-2">
          {items.length > 0 && (
            <button
              type="button"
              onClick={() => {
                hapticTap('light');
                clearCompare();
              }}
              className="text-[12px] font-medium text-[var(--ink-muted)] hover:text-[var(--accent-alert)]"
            >
              {t.compareClearLabel}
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

      <div className="overflow-y-auto flex-1 px-4 md:px-6 py-4 safe-bottom">
        {items.length === 0 ? (
          <div className="py-12 text-center space-y-2.5">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--bg-linen)] text-[var(--ink-muted)]">
              <Scale className="h-5 w-5" />
            </div>
            <p className="text-[13.5px] text-[var(--ink-muted)] max-w-[300px] mx-auto">
              {t.compareEmptyHint}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-[12.5px] text-[var(--ink-muted)]">{t.compareSubtitle}</p>

            <div className="overflow-x-auto pb-2 -mx-1 px-1">
              <div
                className="grid gap-3 min-w-[540px]"
                style={{
                  gridTemplateColumns: `repeat(${items.length}, minmax(175px, 1fr))`,
                }}
              >
                {items.map((product) => {
                  const title = pickText(product.titleRu, product.titleUz);
                  const cover = resolveAssetUrl(
                    product.images[0] || '/demo-shoes/papi-sandal-sand.jpg',
                  );
                  const discount = getDiscountInfo(product.priceUzs, product.oldPriceUzs);
                  const inStock = product.sizes.filter((s) => s.stockQty > 0);
                  const hasChildMatch =
                    childProfile !== null &&
                    inStock.some((s) => s.euSize === childProfile.euSize);

                  return (
                    <div
                      key={product.id}
                      className="flex flex-col rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden"
                    >
                      {/* Photo header */}
                      <div className="relative aspect-[4/3.6] bg-[#F6F2EA] overflow-hidden">
                        <img
                          src={cover}
                          alt={title}
                          className="h-full w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => toggleCompare(product.id)}
                          aria-label="Remove from compare"
                          className="absolute top-2 right-2 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-[var(--ink-muted)] hover:text-[var(--accent-alert)] shadow-xs"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                        <span className="absolute bottom-2 left-2 rounded-md bg-white/90 px-2 py-0.5 text-[10.5px] font-semibold text-[var(--ink-secondary)]">
                          {product.line} · {product.sku}
                        </span>
                      </div>

                      <div className="flex flex-1 flex-col justify-between p-3 space-y-3 text-[12px]">
                        <div>
                          <div className="text-[13.5px] font-semibold leading-snug text-[var(--ink-primary)] line-clamp-2 min-h-[38px]">
                            {title}
                          </div>

                          {/* Price & discount */}
                          <div className="mt-2.5 pt-2.5 border-t border-[var(--border-hairline)] space-y-1 tabular-nums">
                            <div className="text-[10.5px] font-medium text-[var(--ink-muted)]">
                              {t.compareRows.price}
                            </div>
                            <div className="flex items-baseline gap-1.5 flex-wrap">
                              <span className="text-[15px] font-bold text-[var(--ink-primary)]">
                                {formatPrice(discount.finalPriceUzs)}
                              </span>
                              {discount.hasDiscount && (
                                <span className="text-[11px] text-[var(--ink-muted)] line-through">
                                  {formatPrice(discount.originalPriceUzs)}
                                </span>
                              )}
                            </div>
                            {discount.hasDiscount && (
                              <span className="inline-flex rounded-full bg-[var(--accent-sage-soft)] px-2 py-0.5 text-[10.5px] font-semibold text-[var(--accent-sage)]">
                                −{formatPrice(discount.savingsUzs)} (-{discount.percentOff}%)
                              </span>
                            )}
                          </div>

                          {/* Orthopedic features (only for footwear / orthopedic insoles with relevant tags) */}
                          {product.category !== 'tights_socks' &&
                            product.orthopedicFeatures.length > 0 && (
                              <div className="mt-2.5 pt-2.5 border-t border-[var(--border-hairline)] space-y-1.5">
                                <div className="text-[10.5px] font-medium text-[var(--ink-muted)]">
                                  {t.compareRows.ortho}
                                </div>
                                <div className="flex flex-wrap gap-1">
                                  {product.orthopedicFeatures.map((feat) => (
                                    <span
                                      key={feat}
                                      className="inline-flex items-center gap-1 rounded-md bg-[var(--bg-canvas)] border border-[var(--border-hairline)] px-1.5 py-0.5 text-[10.5px] font-medium text-[var(--ink-secondary)]"
                                    >
                                      <ShieldCheck className="h-3 w-3 text-[var(--accent-sage)] shrink-0" />
                                      {t.orthoFeatures[feat] ?? feat}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            )}

                          {/* Materials */}
                          <div className="mt-2.5 pt-2.5 border-t border-[var(--border-hairline)] space-y-1.5">
                            <div>
                              <span className="text-[10.5px] text-[var(--ink-muted)]">
                                {t.compareRows.upper}:{' '}
                              </span>
                              <span className="font-medium text-[var(--ink-primary)]">
                                {pickText(product.upperMaterialRu, product.upperMaterialUz)}
                              </span>
                            </div>
                            <div>
                              <span className="text-[10.5px] text-[var(--ink-muted)]">
                                {t.compareRows.lining}:{' '}
                              </span>
                              <span className="font-medium text-[var(--ink-primary)]">
                                {pickText(product.liningMaterialRu, product.liningMaterialUz)}
                              </span>
                            </div>
                          </div>

                          {/* Sizes in stock */}
                          <div className="mt-2.5 pt-2.5 border-t border-[var(--border-hairline)] space-y-1.5">
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-[10.5px] font-medium text-[var(--ink-muted)]">
                                {t.compareRows.sizes}
                              </span>
                              {hasChildMatch && childProfile && (
                                <span className="inline-flex items-center gap-0.5 rounded-full bg-[var(--accent-sage)] px-1.5 py-0.5 text-[10px] font-semibold text-white tabular-nums">
                                  <Check className="h-2.5 w-2.5" />
                                  {childProfile.euSize}
                                </span>
                              )}
                            </div>
                            <div className="flex flex-wrap gap-1 tabular-nums">
                              {inStock.map((s) => (
                                <span
                                  key={s.euSize}
                                  className={`rounded-md px-1.5 py-0.5 text-[10.5px] font-semibold ${
                                    childProfile?.euSize === s.euSize
                                      ? 'bg-[var(--accent-sage-soft)] text-[var(--accent-sage)] border border-[var(--accent-sage)]/40'
                                      : 'bg-[var(--bg-canvas)] text-[var(--ink-secondary)] border border-[var(--border-hairline)]'
                                  }`}
                                >
                                  {s.euSize === 0 ? t.oneSizeLabel : s.euSize}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            hapticTap('medium');
                            onClose();
                            onOpenProduct(product);
                          }}
                          className="inline-flex w-full items-center justify-center gap-1 rounded-xl bg-[var(--ink-primary)] py-2.5 text-[12.5px] font-semibold text-white hover:opacity-92 transition-opacity"
                        >
                          {t.compareOpenModel}
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </MotionSheet>
  );
}
