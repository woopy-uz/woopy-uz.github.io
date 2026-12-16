import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useLocale } from '@/context/LocaleContext';
import { hapticTap } from '@/lib/telegram';

const LETTERS = 'WOOPY PAPI'.split('');

interface InteractiveBrandTitleProps {
  onClick?: () => void;
}

/**
 * Interactive kinetic brand wordmark:
 * - Individual spring-animated letters ripple with champagne-gold glow on hover or tap.
 * - Tapping cycles the boutique signature tagline smoothly and scrolls to top.
 */
export function InteractiveBrandTitle({ onClick }: InteractiveBrandTitleProps) {
  const { t } = useLocale();
  const [waveTick, setWaveTick] = useState(0);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [taglineIdx, setTaglineIdx] = useState(0);

  const triggerWave = () => {
    hapticTap('light');
    setWaveTick((prev) => prev + 1);
    setTaglineIdx((prev) => (prev + 1) % t.brandTaglines.length);
    onClick?.();
  };

  return (
    <button
      type="button"
      onClick={triggerWave}
      className="group min-w-0 shrink text-left focus:outline-none select-none"
      aria-label="WOOPY PAPI"
    >
      <div className="flex items-baseline font-display text-[20px] sm:text-[23px] md:text-[27px] lg:text-[29px] font-semibold tracking-[0.04em] sm:tracking-[0.05em] leading-none text-[var(--ink-primary)] whitespace-nowrap">
        {LETTERS.map((ch, idx) => {
          const isSpace = ch === ' ';
          const isHovered = hoveredIdx === idx;
          const isNeighbor = hoveredIdx !== null && Math.abs(hoveredIdx - idx) === 1;

          if (isSpace) {
            return <span key={idx} className="inline-block w-2" />;
          }

          return (
            <motion.span
              key={`${idx}-${waveTick}`}
              onPointerEnter={() => setHoveredIdx(idx)}
              onPointerLeave={() => setHoveredIdx(null)}
              initial={waveTick > 0 ? { y: 0, color: '#1C1917' } : false}
              animate={
                isHovered
                  ? { y: -4.5, scale: 1.09, color: '#B58E43' }
                  : isNeighbor
                    ? { y: -1.8, scale: 1.02, color: '#5A4624' }
                    : waveTick > 0
                      ? {
                          y: [0, -5.5, 0],
                          color: ['#1C1917', '#B58E43', '#1C1917'],
                        }
                      : { y: 0, scale: 1, color: '#1C1917' }
              }
              transition={
                isHovered || isNeighbor
                  ? { type: 'spring', stiffness: 460, damping: 22 }
                  : {
                      duration: 0.48,
                      delay: idx * 0.032,
                      ease: [0.22, 1, 0.36, 1],
                    }
              }
              className="inline-block will-change-transform"
            >
              {ch}
            </motion.span>
          );
        })}
      </div>

      <div className="mt-0.5 h-[14px] overflow-hidden">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`${taglineIdx}-${t.brandTaglines[taglineIdx]}`}
            initial={{ y: 10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -10, opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="text-[10px] sm:text-[10.5px] font-medium whitespace-nowrap text-[var(--ink-muted)] group-hover:text-[var(--accent-gold)] transition-colors"
          >
            {t.brandTaglines[taglineIdx]}
          </motion.div>
        </AnimatePresence>
      </div>
    </button>
  );
}
