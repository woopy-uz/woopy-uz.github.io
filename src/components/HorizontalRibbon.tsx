import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface HorizontalRibbonProps {
  children: React.ReactNode;
  className?: string;
  scrollStepPx?: number;
  ariaLabel?: string;
  showArrows?: boolean;
}

/**
 * Smooth horizontal feed supporting touch swipe, desktop mouse-drag scrolling,
 * snap scrolling, and unobtrusive left/right scroll buttons.
 */
export function HorizontalRibbon({
  children,
  className = '',
  scrollStepPx = 220,
  ariaLabel,
  showArrows = true,
}: HorizontalRibbonProps) {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef({ active: false, startX: 0, startScroll: 0, moved: false });
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(false);

  const updateScrollState = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    setCanLeft(el.scrollLeft > 12);
    setCanRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 12);
  }, []);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    updateScrollState();
    el.addEventListener('scroll', updateScrollState, { passive: true });
    const ro = new ResizeObserver(updateScrollState);
    ro.observe(el);
    return () => {
      el.removeEventListener('scroll', updateScrollState);
      ro.disconnect();
    };
  }, [updateScrollState, children]);

  const scrollBy = (dir: -1 | 1) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * scrollStepPx, behavior: 'smooth' });
  };

  const onMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = scrollerRef.current;
    if (!el || e.button !== 0) return;
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startScroll: el.scrollLeft,
      moved: false,
    };
  };

  const onMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = scrollerRef.current;
    if (!el || !dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    if (Math.abs(dx) > 6) {
      dragRef.current.moved = true;
    }
    if (dragRef.current.moved) {
      el.scrollLeft = dragRef.current.startScroll - dx;
    }
  };

  const endMouseDrag = () => {
    dragRef.current.active = false;
  };

  const onClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    if (dragRef.current.moved) {
      e.preventDefault();
      e.stopPropagation();
      dragRef.current.moved = false;
    }
  };

  return (
    <div className="relative group/ribbon w-full min-w-0 max-w-full">
      <div
        ref={scrollerRef}
        role="region"
        aria-label={ariaLabel}
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={endMouseDrag}
        onMouseLeave={endMouseDrag}
        onClickCapture={onClickCapture}
        className={`flex overflow-x-auto overscroll-x-contain touch-pan-x no-scrollbar scroll-smooth select-none cursor-grab active:cursor-grabbing ${className}`}
      >
        {children}
      </div>

      {showArrows && canLeft && (
        <button
          type="button"
          onClick={() => scrollBy(-1)}
          aria-label="Scroll left"
          className="hidden md:flex absolute left-1 top-1/2 z-20 -translate-y-1/2 h-7 w-7 items-center justify-center rounded-full bg-white/95 backdrop-blur-xs border border-[var(--border-hairline)] text-[var(--ink-primary)] shadow-sm opacity-0 group-hover/ribbon:opacity-100 focus-visible:opacity-100 transition-opacity hover:bg-white"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
      )}

      {showArrows && canRight && (
        <button
          type="button"
          onClick={() => scrollBy(1)}
          aria-label="Scroll right"
          className="hidden md:flex absolute right-1 top-1/2 z-20 -translate-y-1/2 h-7 w-7 items-center justify-center rounded-full bg-white/95 backdrop-blur-xs border border-[var(--border-hairline)] text-[var(--ink-primary)] shadow-sm opacity-0 group-hover/ribbon:opacity-100 focus-visible:opacity-100 transition-opacity hover:bg-white"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
