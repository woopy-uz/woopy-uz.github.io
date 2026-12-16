import { useState } from 'react';
import { ArrowUpRight, Check, Copy, Heart, Instagram, Send, Trash2, X } from 'lucide-react';
import type { Product, StoreSettings } from '@shared/types';
import { useLocale } from '@/context/LocaleContext';
import { useShopper } from '@/context/ShopperContext';
import { buildInstagramDirectUrl, buildTelegramUrl } from '@/lib/attribution';
import { resolveAssetUrl } from '@/lib/assets';
import { MotionSheet } from './MotionSheet';

interface WishlistSheetProps {
  open: boolean;
  products: Product[];
  settings: StoreSettings | null;
  onClose: () => void;
  onOpenProduct: (product: Product) => void;
}

export function WishlistSheet({
  open,
  products,
  settings,
  onClose,
  onOpenProduct,
}: WishlistSheetProps) {
  const { locale, t, formatPrice, pickText } = useLocale();
  const { favorites, toggleFavorite, showToast } = useShopper();
  const [copied, setCopied] = useState(false);

  const favProducts = favorites
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is Product => Boolean(p));

  const shareText = (() => {
    const header =
      locale === 'ru'
        ? 'Подборка Woopy Papi из избранного:'
        : 'Woopy Papi saralangan juftlar:';
    const lines = favProducts.map(
      (p, i) => `${i + 1}. ${pickText(p.titleRu, p.titleUz)} — ${formatPrice(p.priceUzs)} (${p.sku})`,
    );
    return [header, ...lines].join('\n');
  })();

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      showToast({ title: t.wishlistCopied });
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <MotionSheet
      open={open}
      onClose={onClose}
      desktopVariant="drawer"
      desktopWidthClass="md:max-w-[430px]"
      ariaLabel={t.wishlistTitle}
    >
      <div className="flex items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] px-5 pt-6 pb-3.5">
        <div className="flex items-center gap-2">
          <Heart className="h-4.5 w-4.5 fill-[#D65A62] text-[#D65A62]" />
          <h2 className="font-display text-[22px] font-semibold text-[var(--ink-primary)]">
            {t.wishlistTitle}
          </h2>
          {favProducts.length > 0 && (
            <span className="rounded-full bg-[var(--accent-gold-soft)] px-2 py-0.5 text-[11px] font-bold text-[var(--accent-gold)] tabular-nums">
              {favProducts.length}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--bg-canvas)] text-[var(--ink-primary)]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="overflow-y-auto px-5 py-4 space-y-3">
        {favProducts.length === 0 ? (
          <div className="py-10 text-center space-y-2.5">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-white border border-[var(--border-hairline)] text-[var(--ink-muted)]">
              <Heart className="h-6 w-6" />
            </div>
            <h3 className="font-display text-[20px] font-semibold text-[var(--ink-primary)]">
              {t.wishlistEmptyTitle}
            </h3>
            <p className="text-[13px] text-[var(--ink-muted)] max-w-[280px] mx-auto">
              {t.wishlistEmptyHint}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-2 rounded-2xl bg-[var(--ink-primary)] px-6 py-3 text-[13.5px] font-semibold text-white"
            >
              {t.continueShopping}
            </button>
          </div>
        ) : (
          <>
            <div className="space-y-2.5">
              {favProducts.map((product) => {
                const title = pickText(product.titleRu, product.titleUz);
                const availCount = product.sizes.filter((s) => s.stockQty > 0).length;
                return (
                  <div
                    key={product.id}
                    className="flex items-center gap-3 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-2.5"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenProduct(product);
                      }}
                      className="flex flex-1 min-w-0 items-center gap-3 text-left"
                    >
                      <img
                        src={resolveAssetUrl(product.images[0] || '/demo-shoes/papi-sandal-sand.jpg')}
                        alt={title}
                        className="h-16 w-16 shrink-0 rounded-xl object-cover bg-[#F5F2EB]"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-[10.5px] font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
                          {product.line} · {t.categories[product.category]}
                        </div>
                        <div className="text-[13.5px] font-semibold text-[var(--ink-primary)] truncate">
                          {title}
                        </div>
                        <div className="mt-0.5 flex items-center gap-2">
                          <span className="text-[13px] font-bold text-[var(--ink-primary)] tabular-nums">
                            {formatPrice(product.priceUzs)}
                          </span>
                          <span className="text-[11px] text-[var(--accent-sage)]">
                            {availCount > 0 ? t.inStockLabel : t.outOfStockLabel}
                          </span>
                        </div>
                      </div>
                      <ArrowUpRight className="h-4 w-4 shrink-0 text-[var(--ink-muted)]" />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        toggleFavorite(product.id);
                        showToast({ title: t.removedFromWishlist, subtitle: title });
                      }}
                      aria-label={t.removeFromWishlistLabel}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-canvas)] text-[var(--ink-muted)] hover:text-[#B42318]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="pt-2 space-y-2">
              {settings && (
                <a
                  href={buildInstagramDirectUrl(settings.instagramHandle)}
                  target="_blank"
                  rel="noreferrer"
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[linear-gradient(135deg,#1C1917_0%,#4A2038_55%,#A2356C_100%)] py-3.5 text-[14px] font-semibold text-white"
                >
                  <Instagram className="h-4 w-4" />
                  {t.openInstagram}
                </a>
              )}
              {settings && (
                <a
                  href={buildTelegramUrl(settings.telegramManager, shareText)}
                  target="_blank"
                  rel="noreferrer"
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-3 text-[13.5px] font-semibold text-[var(--ink-primary)]"
                >
                  <Send className="h-4 w-4 text-[#229ED9]" />
                  {t.wishlistShareTelegram}
                </a>
              )}
              <button
                type="button"
                onClick={handleCopy}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-3 text-[13.5px] font-semibold text-[var(--ink-primary)]"
              >
                {copied ? (
                  <Check className="h-4 w-4 text-[var(--accent-sage)]" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
                {copied ? t.wishlistCopied : t.wishlistCopySelection}
              </button>
            </div>
          </>
        )}
      </div>
    </MotionSheet>
  );
}
