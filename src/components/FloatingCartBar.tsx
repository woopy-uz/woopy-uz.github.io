import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Instagram, ShoppingBag } from 'lucide-react';
import type { StoreSettings } from '@shared/types';
import { useCart } from '@/context/CartContext';
import { useLocale } from '@/context/LocaleContext';
import { resolveAssetUrl } from '@/lib/assets';
import { hapticTap } from '@/lib/telegram';

interface FloatingCartBarProps {
  settings: StoreSettings | null;
  visible: boolean;
  showOnDesktop?: boolean;
  onOpenCart: () => void;
}

export function FloatingCartBar({
  settings,
  visible,
  showOnDesktop = true,
  onOpenCart,
}: FloatingCartBarProps) {
  const { items, totalCount, subtotalUzs } = useCart();
  const { t, formatPrice } = useLocale();

  const igHandle = settings?.instagramHandle ?? '@woopy.uz';
  const previewThumbs = items.slice(0, 2);

  return (
    <AnimatePresence>
      {visible && totalCount > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 24, scale: 0.96 }}
          transition={{ type: 'spring', stiffness: 420, damping: 30 }}
          className={`pointer-events-none fixed bottom-[74px] left-1/2 z-30 w-full max-w-[480px] -translate-x-1/2 px-4 md:bottom-5 md:left-auto md:right-6 md:translate-x-0 md:max-w-[330px] md:px-0 ${
            showOnDesktop ? '' : 'md:hidden'
          }`}
        >
          <button
            type="button"
            onClick={() => {
              hapticTap('medium');
              onOpenCart();
            }}
            className="pointer-events-auto relative w-full overflow-hidden rounded-2xl bg-[#1C1917]/95 backdrop-blur-md text-white shadow-[0_14px_34px_rgba(28,25,23,0.28)] border border-white/10 text-left transition-transform active:scale-[0.985]"
          >
            <div className="flex items-center justify-between gap-2 px-2.5 py-2.5">
              {/* Stacked product thumbnails */}
              <div className="flex items-center gap-2 min-w-0">
                <div className="flex -space-x-3 shrink-0">
                  {previewThumbs.map((item) => (
                    <div
                      key={`${item.productId}-${item.euSize}`}
                      className="h-9 w-9 overflow-hidden rounded-xl border-2 border-[#1C1917] bg-[#F5F2EB]"
                    >
                      {item.image ? (
                        <img
                          src={resolveAssetUrl(item.image)}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-[#1C1917]">
                          <ShoppingBag className="h-3.5 w-3.5" />
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[13.5px] font-bold tabular-nums text-white">
                      {formatPrice(subtotalUzs)}
                    </span>
                    <span className="rounded-full bg-white/14 px-1.5 py-0.5 text-[10px] font-semibold text-[#F4D996] tabular-nums">
                      {totalCount}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 text-[10.5px] text-white/75 truncate">
                    <Instagram className="h-3 w-3 shrink-0 text-[#E6A3C2]" />
                    <span className="truncate">{igHandle}</span>
                  </div>
                </div>
              </div>

              {/* Action pill */}
              <span className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[linear-gradient(135deg,#E7C87E_0%,#C9A14A_100%)] px-2.5 py-2 text-[11.5px] font-bold text-[#1C1917] shadow-xs">
                {t.floatingCartCheckout}
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
