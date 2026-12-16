import { useState } from 'react';
import { motion } from 'motion/react';
import { Check, Heart } from 'lucide-react';
import { getDiscountInfo } from '@shared/discount';
import type { Product } from '@shared/types';
import { useLocale } from '@/context/LocaleContext';
import { useShopper } from '@/context/ShopperContext';
import { resolveAssetUrl } from '@/lib/assets';

interface ProductCardProps {
  product: Product;
  index?: number;
  onSelect: (product: Product) => void;
}

export function ProductCard({ product, index = 0, onSelect }: ProductCardProps) {
  const { t, formatPrice, pickText } = useLocale();
  const { isFavorite, toggleFavorite, childProfile, showToast } = useShopper();

  const title = pickText(product.titleRu, product.titleUz);
  const inStockSizes = product.sizes.filter((s) => s.stockQty > 0);
  const cover = resolveAssetUrl(product.images[0] || '/demo-shoes/papi-sandal-sand.jpg');
  const favored = isFavorite(product.id);
  const discount = getDiscountInfo(product.priceUzs, product.oldPriceUzs);

  const hasChildSize =
    childProfile !== null &&
    product.sizes.some((s) => s.euSize === childProfile.euSize && s.stockQty > 0);

  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });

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

  return (
    <motion.div
      role="button"
      tabIndex={0}
      onClick={() => onSelect(product)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(product);
        }
      }}
      onPointerMove={handlePointerMove}
      onPointerLeave={resetTilt}
      initial={{ opacity: 0, y: 14 }}
      animate={{
        opacity: 1,
        y: 0,
        rotateX: tilt.rx,
        rotateY: tilt.ry,
      }}
      whileHover={{ y: -4 }}
      whileTap={{ scale: 0.965 }}
      transition={{
        opacity: { duration: 0.28, delay: Math.min(index * 0.045, 0.25) },
        y: { type: 'spring', stiffness: 360, damping: 26 },
        rotateX: { type: 'spring', stiffness: 280, damping: 24 },
        rotateY: { type: 'spring', stiffness: 280, damping: 24 },
      }}
      style={{ transformPerspective: 800, transformStyle: 'preserve-3d' }}
      className="group relative flex cursor-pointer flex-col text-left bg-[var(--bg-surface)] rounded-2xl border border-[var(--border-hairline)] overflow-hidden will-change-transform transition-shadow duration-300 hover:border-[var(--accent-gold)]/70 hover:shadow-[0_14px_30px_rgba(28,25,23,0.09)]"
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
        <img
          src={cover}
          alt={title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
        />

        {(product.badge || discount.hasDiscount) && (
          <div className="absolute top-2.5 left-2.5 z-10 flex flex-wrap items-center gap-1 max-w-[calc(100%-52px)]">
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

        {/* Spring Wishlist Heart Toggle */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.82 }}
          onClick={handleFavoriteClick}
          aria-label={favored ? t.removedFromWishlist : t.addedToWishlist}
          aria-pressed={favored}
          className={`absolute top-2 right-2 z-20 flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur-xs transition-colors ${
            favored
              ? 'bg-white/95 border-[#D65A62]/30 text-[#D65A62] shadow-xs'
              : 'bg-white/82 border-white/60 text-[var(--ink-secondary)] hover:text-[#D65A62]'
          }`}
        >
          <Heart className={`h-4 w-4 transition-transform ${favored ? 'fill-[#D65A62] scale-105' : ''}`} />
        </motion.button>

        {/* Child Foot Size Match Badge */}
        {hasChildSize && childProfile && (
          <span className="absolute bottom-2 left-2 z-10 inline-flex items-center gap-1 rounded-full bg-[var(--accent-sage)]/95 px-2 py-0.5 text-[10.5px] font-semibold text-white shadow-xs tabular-nums">
            <Check className="h-3 w-3" />
            {t.yourSizeInStock} {childProfile.euSize}
          </span>
        )}

        <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-white/88 backdrop-blur-xs text-[11px] font-medium text-[var(--ink-secondary)]">
          {product.line}
        </span>
      </div>

      <div className="flex flex-1 flex-col justify-between p-3 gap-2">
        <div>
          <h3 className="text-[13.5px] leading-snug font-semibold text-[var(--ink-primary)] line-clamp-2">
            {title}
          </h3>
          <p className="mt-0.5 text-[11.5px] text-[var(--ink-muted)] truncate">
            {pickText(product.upperMaterialRu, product.upperMaterialUz)}
          </p>
        </div>

        <div className="space-y-1.5">
          <div className="space-y-0.5 tabular-nums">
            <div className="flex items-baseline gap-1.5 flex-wrap">
              <span className="text-[14px] font-bold text-[var(--ink-primary)]">
                {formatPrice(discount.finalPriceUzs)}
              </span>
              {discount.hasDiscount && (
                <span className="text-[11px] text-[var(--ink-muted)] line-through">
                  {formatPrice(discount.originalPriceUzs)}
                </span>
              )}
            </div>
            {discount.hasDiscount && (
              <div className="text-[10.5px] font-semibold text-[var(--accent-sage)]">
                {t.discountLabel}: −{formatPrice(discount.savingsUzs)} (-{discount.percentOff}%)
              </div>
            )}
          </div>

          <div className="text-[11px] text-[var(--ink-muted)] tabular-nums truncate">
            {inStockSizes.length > 0 ? (
              inStockSizes.length === 1 && inStockSizes[0].euSize === 0 ? (
                <span className="text-[var(--accent-sage)] font-medium">{t.oneSizeLabel}</span>
              ) : (
                <>
                  {t.availableSizesPrefix}:{' '}
                  <span className="text-[var(--ink-secondary)] font-medium">
                    {inStockSizes
                      .slice(0, 5)
                      .map((s) => (s.euSize === 0 ? t.oneSizeLabel : s.euSize))
                      .join(', ')}
                    {inStockSizes.length > 5 ? ` +${inStockSizes.length - 5}` : ''}
                  </span>
                </>
              )
            ) : (
              <span className="text-[var(--accent-alert)]">{t.outOfStockLabel}</span>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
