import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Check, Heart, Plus, Scale } from 'lucide-react';
import { getDiscountInfo } from '@shared/discount';
import type { Product } from '@shared/types';
import { useCart } from '@/context/CartContext';
import { useLocale } from '@/context/LocaleContext';
import { useShopper } from '@/context/ShopperContext';
import { resolveAssetUrl } from '@/lib/assets';
import { hapticTap } from '@/lib/telegram';

interface ProductCardProps {
  product: Product;
  index?: number;
  onSelect: (product: Product) => void;
  onOpenCart?: () => void;
  onOpenCompare?: () => void;
}

export function ProductCard({
  product,
  index = 0,
  onSelect,
  onOpenCart,
  onOpenCompare,
}: ProductCardProps) {
  const { t, formatPrice, pickText } = useLocale();
  const { addItem } = useCart();
  const {
    isFavorite,
    toggleFavorite,
    isInCompare,
    toggleCompare,
    childProfile,
    showToast,
  } = useShopper();

  const title = pickText(product.titleRu, product.titleUz);
  const inStockSizes = useMemo(
    () => product.sizes.filter((s) => s.stockQty > 0),
    [product.sizes],
  );
  const cover = resolveAssetUrl(product.images[0] || '/demo-shoes/papi-sandal-sand.jpg');
  const secondPhoto =
    product.images.length > 1 ? resolveAssetUrl(product.images[1]) : null;
  const favored = isFavorite(product.id);
  const compared = isInCompare(product.id);
  const discount = getDiscountInfo(product.priceUzs, product.oldPriceUzs);

  const hasChildSize =
    childProfile !== null &&
    inStockSizes.some((s) => s.euSize === childProfile.euSize);

  // Pick up to 4 quick-select sizes, always prioritizing child's saved EU size when in stock
  const quickSizes = useMemo(() => {
    if (inStockSizes.length <= 4) return inStockSizes;
    if (childProfile) {
      const childMatch = inStockSizes.find((s) => s.euSize === childProfile.euSize);
      if (childMatch) {
        const others = inStockSizes.filter((s) => s.euSize !== childProfile.euSize).slice(0, 3);
        return [childMatch, ...others].sort((a, b) => a.euSize - b.euSize);
      }
    }
    return inStockSizes.slice(0, 4);
  }, [inStockSizes, childProfile]);

  const defaultQuickSize = useMemo(() => {
    if (childProfile) {
      const match = inStockSizes.find((s) => s.euSize === childProfile.euSize);
      if (match) return match.euSize;
    }
    return inStockSizes[0]?.euSize ?? null;
  }, [inStockSizes, childProfile]);

  const [pickedSize, setPickedSize] = useState<number | null>(null);
  const [justQuickAdded, setJustQuickAdded] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });

  const activeQuickSize =
    pickedSize !== null && inStockSizes.some((s) => s.euSize === pickedSize)
      ? pickedSize
      : defaultQuickSize;

  const activeSizeObj = inStockSizes.find((s) => s.euSize === activeQuickSize) ?? null;
  const isLowStock =
    activeSizeObj !== null && activeSizeObj.stockQty >= 1 && activeSizeObj.stockQty <= 2;

  const badgeStyles: Record<string, string> = {
    hit: 'bg-[var(--ink-primary)] text-white',
    new: 'bg-[var(--accent-gold)] text-white',
    ortho: 'bg-[var(--accent-sage)] text-white',
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 7,
      ry: (px - 0.5) * 8,
      gx: px * 100,
      gy: py * 100,
      active: true,
    });
  };

  const resetTilt = () => setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });

  const handleFavoriteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    const added = toggleFavorite(product.id);
    showToast({
      title: added ? t.addedToWishlist : t.removedFromWishlist,
      subtitle: title,
      image: cover,
    });
  };

  const handleCompareClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    const result = toggleCompare(product.id);
    if (result === 'full') {
      showToast({
        title: t.compareMaxReached,
        subtitle: t.compareButtonLabel,
        actionLabel: onOpenCompare ? t.compareButtonLabel : undefined,
        onAction: onOpenCompare,
      });
      return;
    }
    showToast({
      title: result === 'added' ? t.compareAddedToast : t.compareRemovedToast,
      subtitle: title,
      image: cover,
      actionLabel: result === 'added' && onOpenCompare ? t.compareButtonLabel : undefined,
      onAction: onOpenCompare,
    });
  };

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (activeQuickSize === null) return;
    hapticTap('medium');
    addItem(product, activeQuickSize);
    setJustQuickAdded(true);
    window.setTimeout(() => setJustQuickAdded(false), 1200);
    showToast({
      title: t.addedToCart,
      subtitle:
        activeQuickSize === 0 ? `${title} · ${t.oneSizeLabel}` : `${title} · ${activeQuickSize} EU`,
      image: cover,
      actionLabel: onOpenCart ? t.navCart : undefined,
      onAction: onOpenCart,
    });
  };

  return (
    <motion.article
      onPointerMove={handlePointerMove}
      onPointerLeave={resetTilt}
      initial={{ opacity: 0, y: 12 }}
      animate={{
        opacity: 1,
        y: 0,
        rotateX: tilt.active ? tilt.rx : 0,
        rotateY: tilt.active ? tilt.ry : 0,
      }}
      transition={{
        opacity: { duration: 0.24, delay: Math.min(index * 0.04, 0.2) },
        y: { type: 'spring', stiffness: 360, damping: 28 },
        rotateX: { type: 'spring', stiffness: 280, damping: 24 },
        rotateY: { type: 'spring', stiffness: 280, damping: 24 },
      }}
      style={
        tilt.active
          ? { transformPerspective: 800, transformStyle: 'preserve-3d' }
          : undefined
      }
      className="group relative flex flex-col text-left bg-[var(--bg-surface)] rounded-2xl border border-[var(--border-hairline)] overflow-hidden transition-[box-shadow,border-color,transform] duration-250 md:hover:-translate-y-1 hover:border-[var(--accent-gold)]/70 hover:shadow-[0_14px_30px_rgba(28,25,23,0.09)]"
    >
      {/* Subtle warm specular sheen on 3D tilt */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 transition-opacity duration-300"
        style={{
          opacity: tilt.active ? 1 : 0,
          background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,250,240,0.34), transparent 58%)`,
        }}
      />

      <div className="relative aspect-[3/4] w-full bg-[#F6F2EA] overflow-hidden">
        <button
          type="button"
          onClick={() => onSelect(product)}
          aria-label={title}
          className="block h-full w-full cursor-pointer text-left focus:outline-none"
        >
          <img
            src={cover}
            alt={title}
            loading="lazy"
            className={`h-full w-full object-cover transition-all duration-400 ${
              secondPhoto
                ? 'group-hover:opacity-0 group-hover:scale-[1.03]'
                : 'group-hover:scale-[1.04]'
            }`}
          />
          {secondPhoto && (
            <img
              src={secondPhoto}
              alt=""
              aria-hidden="true"
              loading="lazy"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-0 scale-[1.02] transition-all duration-400 group-hover:opacity-100 group-hover:scale-[1.05]"
            />
          )}
        </button>

        {(product.badge || discount.hasDiscount) && (
          <div className="pointer-events-none absolute top-2.5 left-2.5 z-10 flex flex-wrap items-center gap-1 max-w-[calc(100%-52px)]">
            {discount.hasDiscount && (
              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold tracking-wide bg-[var(--accent-alert)] text-white shadow-xs tabular-nums">
                -{discount.percentOff}%
              </span>
            )}
            {product.badge && (
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold tracking-wide ${badgeStyles[product.badge]}`}
              >
                {t.badges[product.badge]}
              </span>
            )}
          </div>
        )}

        {/* Top-right action stack: Wishlist Heart + Compare Scale (true sibling buttons, never nested) */}
        <div
          onPointerEnter={resetTilt}
          className="absolute top-2 right-2 z-20 flex flex-col gap-1.5"
        >
          <motion.button
            type="button"
            whileTap={{ scale: 0.82 }}
            onClick={handleFavoriteClick}
            aria-label={favored ? t.removeFromWishlistLabel : t.addToWishlistLabel}
            aria-pressed={favored}
            className={`flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur-xs transition-colors ${
              favored
                ? 'bg-white border-[#D65A62]/40 text-[#D65A62] shadow-xs'
                : 'bg-white/95 border-[var(--border-hairline)] text-[var(--ink-primary)] shadow-xs hover:text-[#D65A62]'
            }`}
          >
            <Heart
              className={`h-4 w-4 transition-transform ${favored ? 'fill-[#D65A62] scale-105' : ''}`}
            />
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.84 }}
            onClick={handleCompareClick}
            aria-label={t.compareButtonLabel}
            aria-pressed={compared}
            title={t.compareButtonLabel}
            className={`flex h-7.5 w-7.5 self-center items-center justify-center rounded-full border backdrop-blur-xs transition-colors ${
              compared
                ? 'bg-[var(--ink-primary)] border-[var(--ink-primary)] text-white shadow-xs'
                : 'bg-white/95 border-[var(--border-hairline)] text-[var(--ink-primary)] shadow-xs hover:border-[var(--accent-gold)]'
            }`}
          >
            <Scale className="h-3.5 w-3.5" />
          </motion.button>
        </div>

        {/* Multi-photo indicator dots */}
        {product.images.length > 1 && (
          <div className="pointer-events-none absolute bottom-2 left-1/2 z-10 -translate-x-1/2 flex items-center gap-1 rounded-full bg-black/25 px-1.5 py-0.5 backdrop-blur-xs">
            {product.images.slice(0, 4).map((_, i) => (
              <span
                key={i}
                className={`h-1.5 rounded-full transition-all ${
                  i === 0 ? 'w-3 bg-white' : 'w-1.5 bg-white/55'
                }`}
              />
            ))}
          </div>
        )}

        {/* Child Foot Size Match Badge */}
        {hasChildSize && childProfile && (
          <span className="pointer-events-none absolute bottom-2 left-2 z-10 inline-flex items-center gap-1 rounded-full bg-[var(--accent-sage)]/95 px-2 py-0.5 text-[10.5px] font-semibold text-white shadow-xs tabular-nums">
            <Check className="h-3 w-3" />
            {t.yourSizeInStock} {childProfile.euSize}
          </span>
        )}

        <span className="pointer-events-none absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-white/92 backdrop-blur-xs text-[11px] font-medium text-[var(--ink-secondary)]">
          {product.line}
        </span>
      </div>

      <div className="flex flex-1 flex-col justify-between p-2.5 sm:p-3 gap-2">
        <button
          type="button"
          onClick={() => onSelect(product)}
          className="text-left focus:outline-none cursor-pointer"
        >
          <h3 className="text-[12.5px] sm:text-[13.5px] leading-snug font-semibold text-[var(--ink-primary)] line-clamp-2 hover:text-[var(--accent-gold)] transition-colors">
            {title}
          </h3>
          <p className="mt-0.5 text-[11px] sm:text-[11.5px] text-[var(--ink-muted)] truncate">
            {pickText(product.upperMaterialRu, product.upperMaterialUz)}
          </p>
        </button>

        <div onPointerEnter={resetTilt} className="space-y-2">
          <div className="space-y-0.5 tabular-nums">
            <div className="flex items-baseline gap-1.5 flex-wrap">
              <span className="text-[13.5px] sm:text-[14px] font-bold text-[var(--ink-primary)]">
                {formatPrice(discount.finalPriceUzs)}
              </span>
              {discount.hasDiscount && (
                <span className="text-[11px] text-[var(--ink-muted)] line-through">
                  {formatPrice(discount.originalPriceUzs)}
                </span>
              )}
            </div>
            <div className="flex items-center justify-between gap-1 flex-wrap">
              {discount.hasDiscount ? (
                <span className="text-[10.5px] font-semibold text-[var(--accent-sage)]">
                  −{formatPrice(discount.savingsUzs)} (-{discount.percentOff}%)
                </span>
              ) : (
                <span />
              )}
              {isLowStock && activeSizeObj && (
                <span className="text-[10px] font-semibold text-[var(--accent-alert)]">
                  {activeSizeObj.stockQty === 1 ? t.lastPairLabel : t.fewPairsLeftLabel}
                </span>
              )}
            </div>
          </div>

          {/* Interactive 1-tap size chips + quick add button (outside card-open click handler!) */}
          {inStockSizes.length > 0 ? (
            <div className="flex items-center justify-between gap-1.5 pt-1.5 border-t border-[var(--border-hairline)]/80">
              <div className="flex items-center gap-1 min-w-0 flex-wrap">
                {inStockSizes.length === 1 && inStockSizes[0].euSize === 0 ? (
                  <span className="rounded-md bg-[var(--accent-sage-soft)] px-1.5 py-0.5 text-[10.5px] font-semibold text-[var(--accent-sage)]">
                    {t.oneSizeLabel}
                  </span>
                ) : (
                  <>
                    {quickSizes.map((s) => {
                      const selected = activeQuickSize === s.euSize;
                      return (
                        <button
                          key={s.euSize}
                          type="button"
                          aria-pressed={selected}
                          onClick={(e) => {
                            e.stopPropagation();
                            hapticTap('light');
                            setPickedSize(s.euSize);
                          }}
                          className={`min-h-[24px] min-w-[26px] rounded-md px-1.5 py-0.5 text-[10.5px] font-semibold tabular-nums border transition-colors ${
                            selected
                              ? 'border-[var(--ink-primary)] bg-[var(--ink-primary)] text-white'
                              : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] hover:border-[var(--accent-gold)]'
                          }`}
                        >
                          {s.euSize}
                        </button>
                      );
                    })}
                    {inStockSizes.length > quickSizes.length && (
                      <button
                        type="button"
                        onClick={() => onSelect(product)}
                        className="text-[10px] font-semibold text-[var(--ink-muted)] hover:text-[var(--ink-primary)] tabular-nums px-0.5"
                      >
                        +{inStockSizes.length - quickSizes.length}
                      </button>
                    )}
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={handleQuickAdd}
                aria-label={`${t.quickAddLabel} ${activeQuickSize ?? ''}`}
                className={`shrink-0 inline-flex h-7 items-center gap-1 rounded-lg px-2 text-[11px] font-semibold transition-colors ${
                  justQuickAdded
                    ? 'bg-[var(--accent-sage)] text-white'
                    : 'bg-[var(--bg-linen)] text-[var(--ink-primary)] hover:bg-[var(--ink-primary)] hover:text-white'
                }`}
              >
                {justQuickAdded ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  <>
                    <Plus className="h-3 w-3" />
                    <span className="hidden sm:inline">{t.quickAddLabel}</span>
                  </>
                )}
              </button>
            </div>
          ) : (
            <div className="text-[11px] font-medium text-[var(--accent-alert)]">
              {t.outOfStockLabel}
            </div>
          )}
        </div>
      </div>
    </motion.article>
  );
}
