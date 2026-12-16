import { AnimatePresence, motion } from 'motion/react';
import { Check, X } from 'lucide-react';
import { useShopper } from '@/context/ShopperContext';
import { resolveAssetUrl } from '@/lib/assets';

export function ToastBanner() {
  const { toast, dismissToast } = useShopper();

  return (
    <div className="pointer-events-none fixed top-3 left-1/2 z-[60] w-full max-w-[420px] -translate-x-1/2 px-3 md:top-auto md:bottom-6 md:left-1/2 md:right-auto md:-translate-x-1/2 md:max-w-[440px] md:px-0">
      <AnimatePresence mode="wait">
        {toast && (
          <motion.div
            key={toast.id}
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: -16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 460, damping: 32 }}
            className="pointer-events-auto flex items-center gap-2.5 rounded-2xl bg-white/95 backdrop-blur-md border border-[var(--border-hairline)] p-2.5 shadow-[0_14px_34px_rgba(28,25,23,0.16)]"
          >
            {toast.image ? (
              <div className="h-10 w-10 shrink-0 overflow-hidden rounded-xl bg-[#F5F2EB] border border-[var(--border-hairline)]">
                <img src={resolveAssetUrl(toast.image)} alt="" className="h-full w-full object-cover" />
              </div>
            ) : (
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-sage-soft)] text-[var(--accent-sage)]">
                <Check className="h-4.5 w-4.5" />
              </div>
            )}

            <div className="min-w-0 flex-1">
              <div className="text-[12.5px] sm:text-[13px] font-semibold leading-snug text-[var(--ink-primary)]">
                {toast.title}
              </div>
              {toast.subtitle && (
                <div className="text-[11.5px] text-[var(--ink-muted)] truncate">
                  {toast.subtitle}
                </div>
              )}
            </div>

            {toast.actionLabel && toast.onAction && (
              <button
                type="button"
                onClick={() => {
                  const fn = toast.onAction;
                  dismissToast();
                  fn?.();
                }}
                className="shrink-0 rounded-xl bg-[var(--ink-primary)] px-2.5 py-1.5 text-[11.5px] font-semibold text-white"
              >
                {toast.actionLabel}
              </button>
            )}

            <button
              type="button"
              onClick={dismissToast}
              aria-label="Close notification"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[var(--ink-muted)] hover:bg-black/5"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
