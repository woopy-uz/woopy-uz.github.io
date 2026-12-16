import { useEffect, useState } from 'react';
import type React from 'react';
import { AnimatePresence, motion, useDragControls, type PanInfo } from 'motion/react';

let activeSheetLockCount = 0;
let previousBodyOverflow = '';

function useIsDesktop(): boolean {
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 768px)').matches : false,
  );

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    setIsDesktop(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return isDesktop;
}

interface MotionSheetProps {
  open: boolean;
  onClose: () => void;
  maxHeightClass?: string;
  /** Desktop (768px+) presentation style: centered modal dialog or right-side slide-over drawer */
  desktopVariant?: 'modal' | 'drawer';
  /** Desktop max-width Tailwind class (e.g. "md:max-w-[880px]" for 2-column product detail) */
  desktopWidthClass?: string;
  ariaLabel?: string;
  children: React.ReactNode;
}

export function MotionSheet({
  open,
  onClose,
  maxHeightClass = 'max-h-[92dvh]',
  desktopVariant = 'modal',
  desktopWidthClass = 'md:max-w-[560px]',
  ariaLabel,
  children,
}: MotionSheetProps) {
  const dragControls = useDragControls();
  const isDesktop = useIsDesktop();

  // Lock background page scrolling while any modal/sheet is open
  useEffect(() => {
    if (!open) return;
    if (activeSheetLockCount === 0) {
      previousBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }
    activeSheetLockCount += 1;
    return () => {
      activeSheetLockCount = Math.max(0, activeSheetLockCount - 1);
      if (activeSheetLockCount === 0) {
        document.body.style.overflow = previousBodyOverflow;
      }
    };
  }, [open]);

  // Close sheet on Escape key
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.y > 95 || info.velocity.y > 420) {
      onClose();
    }
  };

  const isDrawer = isDesktop && desktopVariant === 'drawer';
  const isModal = isDesktop && desktopVariant === 'modal';

  const backdropLayoutClass = isDrawer
    ? 'items-stretch justify-end'
    : isModal
      ? 'items-center justify-center p-6'
      : 'items-end justify-center';

  const containerStyleClass = isDrawer
    ? `h-dvh max-h-dvh w-full ${desktopWidthClass} rounded-l-3xl shadow-[-16px_0_48px_rgba(28,25,23,0.2)]`
    : isModal
      ? `max-h-[88dvh] w-full ${desktopWidthClass} rounded-3xl shadow-[0_24px_70px_rgba(28,25,23,0.22)] border border-[var(--border-hairline)]`
      : `${maxHeightClass} w-full max-w-[480px] rounded-t-3xl shadow-[0_-12px_40px_rgba(28,25,23,0.18)]`;

  const motionVariants = isDrawer
    ? {
        initial: { x: '100%', opacity: 0.9 },
        animate: { x: 0, opacity: 1 },
        exit: { x: '100%', opacity: 0.9 },
        transition: { type: 'spring' as const, stiffness: 360, damping: 36, mass: 0.9 },
      }
    : isModal
      ? {
          initial: { opacity: 0, scale: 0.95, y: 14 },
          animate: { opacity: 1, scale: 1, y: 0 },
          exit: { opacity: 0, scale: 0.96, y: 10 },
          transition: { type: 'spring' as const, stiffness: 400, damping: 32 },
        }
      : {
          initial: { y: '100%' },
          animate: { y: 0 },
          exit: { y: '100%' },
          transition: { type: 'spring' as const, stiffness: 360, damping: 34, mass: 0.9 },
        };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className={`fixed inset-0 z-50 flex bg-black/45 backdrop-blur-[3px] ${backdropLayoutClass}`}
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={ariaLabel}
            initial={motionVariants.initial}
            animate={motionVariants.animate}
            exit={motionVariants.exit}
            transition={motionVariants.transition}
            drag={isDesktop ? false : 'y'}
            dragControls={dragControls}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.04, bottom: 0.55 }}
            onDragEnd={isDesktop ? undefined : handleDragEnd}
            className={`relative flex flex-col bg-[var(--bg-canvas)] overflow-hidden ${containerStyleClass}`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Mobile tactile swipe-down handle (hidden on tablet/desktop) */}
            {!isDesktop && (
              <div
                onPointerDown={(e) => dragControls.start(e)}
                className="absolute top-0 left-0 right-0 z-20 flex h-6 cursor-grab touch-none items-center justify-center active:cursor-grabbing"
                aria-hidden="true"
              >
                <div className="h-1 w-10 rounded-full bg-black/20" />
              </div>
            )}

            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
