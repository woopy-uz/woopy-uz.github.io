import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useLocale } from '@/context/LocaleContext';
import { resolveAssetUrl } from '@/lib/assets';

const BRAND_LETTERS = 'WOOPY PAPI'.split('');
const MIN_DURATION_MS = 1950;
const MAX_DURATION_MS = 2700;

interface Boutique3DLoaderProps {
  /** Signals when initial storefront catalog data has loaded */
  ready: boolean;
}

const FLOATING_PARTICLES = [
  { x: -115, y: -72, size: 6, delay: 0.1, color: '#D9B566' },
  { x: 122, y: -58, size: 5, delay: 0.25, color: '#2D6A5B' },
  { x: -136, y: 24, size: 4, delay: 0.35, color: '#B58E43' },
  { x: 132, y: 38, size: 6, delay: 0.18, color: '#E6C57A' },
  { x: -78, y: 92, size: 5, delay: 0.42, color: '#2D6A5B' },
  { x: 86, y: 84, size: 4, delay: 0.3, color: '#C8A04B' },
];

/**
 * Luxury GPU-accelerated 3D boutique splash intro:
 * - True CSS 3D perspective stage with intersecting orbital champagne-gold gyroscopic rings
 * - Floating 3D double-bezel shoe medallion with coin-flip entrance, specular sheen, and living shadow
 * - Per-letter 3D perspective flip-in for the WOOPY PAPI wordmark
 * - Smooth veil dissolve into the storefront (tap anywhere or press Escape to skip)
 */
export function Boutique3DLoader({ ready }: Boutique3DLoaderProps) {
  const { locale, t } = useLocale();
  const [visible, setVisible] = useState(true);
  const [minElapsed, setMinElapsed] = useState(false);

  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    const minMs = reducedMotion ? 380 : MIN_DURATION_MS;
    const minTimer = window.setTimeout(() => setMinElapsed(true), minMs);
    const maxTimer = window.setTimeout(() => setVisible(false), reducedMotion ? 600 : MAX_DURATION_MS);
    return () => {
      window.clearTimeout(minTimer);
      window.clearTimeout(maxTimer);
    };
  }, [reducedMotion]);

  useEffect(() => {
    if (minElapsed && ready) {
      setVisible(false);
    }
  }, [minElapsed, ready]);

  // Lock page scrolling during the brief intro and allow Escape skip
  useEffect(() => {
    if (!visible) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        setVisible(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [visible]);

  const skipLabel = locale === 'uz' ? "O'tkazib yuborish" : 'Пропустить';

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          role="status"
          aria-live="polite"
          aria-label="WOOPY PAPI"
          initial={{ opacity: 1 }}
          exit={{
            opacity: 0,
            scale: 1.05,
            filter: 'blur(6px)',
            transition: { duration: 0.48, ease: [0.22, 1, 0.36, 1] },
          }}
          onClick={() => setVisible(false)}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_50%_40%,#FFFFFF_0%,#FAF6EE_52%,#EFE8DA_100%)] px-6 select-none cursor-pointer"
        >
          {/* Warm volumetric champagne aura pulsing gently in the background */}
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0.35, scale: 0.85 }}
            animate={{ opacity: [0.45, 0.8, 0.55], scale: [0.92, 1.08, 1] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none absolute h-[340px] w-[340px] md:h-[460px] md:w-[460px] rounded-full blur-3xl"
            style={{
              background:
                'radial-gradient(circle, rgba(217,181,102,0.34) 0%, rgba(45,106,91,0.12) 48%, transparent 72%)',
            }}
          />

          {/* True 3D Perspective Stage */}
          <div
            className="relative flex h-[230px] w-[230px] md:h-[280px] md:w-[280px] items-center justify-center"
            style={{ perspective: '1100px' }}
          >
            {/* Floating ambient gold & sage depth particles */}
            {FLOATING_PARTICLES.map((p, idx) => (
              <motion.span
                key={idx}
                aria-hidden="true"
                initial={{ opacity: 0, scale: 0, x: p.x * 0.6, y: p.y * 0.6 }}
                animate={{
                  opacity: [0, 0.85, 0.25],
                  scale: [0.4, 1.15, 0.7],
                  x: p.x,
                  y: [p.y + 12, p.y - 10, p.y - 22],
                }}
                transition={{
                  duration: 2.1,
                  delay: p.delay,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
                style={{
                  width: p.size,
                  height: p.size,
                  backgroundColor: p.color,
                  boxShadow: `0 0 12px ${p.color}`,
                }}
                className="pointer-events-none absolute rounded-full"
              />
            ))}

            {/* 3D Gyroscopic Orbital Assembly */}
            <div
              className="relative flex h-full w-full items-center justify-center"
              style={{ transformStyle: 'preserve-3d' }}
            >
              {/* Ring 1: Outer Champagne-Gold Tilted Orbit + Glowing Bead */}
              <motion.div
                aria-hidden="true"
                initial={{ opacity: 0, scale: 0.55, rotateX: 72, rotateY: -22, rotateZ: -40 }}
                animate={{
                  opacity: 1,
                  scale: 1,
                  rotateX: 68,
                  rotateY: -18,
                  rotateZ: reducedMotion ? 0 : 320,
                }}
                transition={{
                  opacity: { duration: 0.45 },
                  scale: { type: 'spring', stiffness: 200, damping: 20 },
                  rotateZ: { duration: 2.6, ease: 'linear', repeat: Infinity },
                }}
                style={{ transformStyle: 'preserve-3d' }}
                className="pointer-events-none absolute h-[216px] w-[216px] md:h-[264px] md:w-[264px] rounded-full border-[1.8px] border-[#C9A14A]/70 shadow-[0_0_24px_rgba(201,161,74,0.25)]"
              >
                <span className="absolute -top-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full bg-[radial-gradient(circle,#FFF7DF_0%,#C89E44_70%)] shadow-[0_0_12px_rgba(200,158,68,0.9)]" />
              </motion.div>

              {/* Ring 2: Counter-Rotating Sage-Gold Precision Ring */}
              <motion.div
                aria-hidden="true"
                initial={{ opacity: 0, scale: 0.6, rotateX: -62, rotateY: 32, rotateZ: 30 }}
                animate={{
                  opacity: 0.9,
                  scale: 1,
                  rotateX: -58,
                  rotateY: 28,
                  rotateZ: reducedMotion ? 0 : -330,
                }}
                transition={{
                  opacity: { duration: 0.5, delay: 0.08 },
                  scale: { type: 'spring', stiffness: 190, damping: 20, delay: 0.08 },
                  rotateZ: { duration: 3.1, ease: 'linear', repeat: Infinity },
                }}
                style={{ transformStyle: 'preserve-3d' }}
                className="pointer-events-none absolute h-[182px] w-[182px] md:h-[224px] md:w-[224px] rounded-full border-[1.5px] border-[#2D6A5B]/45"
              >
                <span className="absolute -bottom-1 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-[#2D6A5B] shadow-[0_0_10px_rgba(45,106,91,0.75)]" />
              </motion.div>

              {/* Ring 3: Vertical Equatorial Hairline Halo */}
              <motion.div
                aria-hidden="true"
                initial={{ opacity: 0, rotateY: 0, rotateX: 16 }}
                animate={{
                  opacity: 0.5,
                  rotateY: reducedMotion ? 0 : 360,
                  rotateX: 16,
                }}
                transition={{
                  opacity: { duration: 0.5, delay: 0.14 },
                  rotateY: { duration: 4.2, ease: 'linear', repeat: Infinity },
                }}
                style={{ transformStyle: 'preserve-3d' }}
                className="pointer-events-none absolute h-[156px] w-[156px] md:h-[192px] md:w-[192px] rounded-full border border-[#B58E43]/40"
              />

              {/* Centerpiece: Floating 3D Double-Bezel Studio Medallion */}
              <motion.div
                initial={{ opacity: 0, scale: 0.45, rotateY: -165, rotateX: 22 }}
                animate={{
                  opacity: 1,
                  scale: 1,
                  y: reducedMotion ? 0 : [-4, 5, -4],
                  rotateY: reducedMotion ? 0 : [-12, 12, -12],
                  rotateX: reducedMotion ? 0 : [7, -5, 7],
                }}
                transition={{
                  opacity: { duration: 0.42 },
                  scale: { type: 'spring', stiffness: 220, damping: 18 },
                  y: { duration: 2.2, repeat: Infinity, ease: 'easeInOut' },
                  rotateY: {
                    duration: 2.6,
                    delay: 0.35,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  },
                  rotateX: {
                    duration: 2.6,
                    delay: 0.35,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  },
                }}
                style={{ transformStyle: 'preserve-3d' }}
                className="relative h-[126px] w-[126px] md:h-[154px] md:w-[154px] rounded-full p-[3.5px] bg-[linear-gradient(140deg,#F5E0A6_0%,#B58E43_48%,#FFF4D2_100%)] shadow-[0_22px_42px_rgba(28,25,23,0.22),0_4px_12px_rgba(181,142,67,0.32)]"
              >
                <div className="relative h-full w-full overflow-hidden rounded-full border-[2.5px] border-[#FAF7F1] bg-[#F5F1E8]">
                  <img
                    src={resolveAssetUrl('/demo-shoes/papi-sandal-sand.jpg')}
                    alt="Woopy Papi"
                    className="h-full w-full object-cover scale-[1.06]"
                    draggable={false}
                  />
                  {/* Diagonal satin specular light sweep across the 3D coin */}
                  <motion.div
                    aria-hidden="true"
                    initial={{ x: '-140%', rotate: 24 }}
                    animate={{ x: '180%', rotate: 24 }}
                    transition={{
                      duration: 1.35,
                      delay: 0.35,
                      repeat: Infinity,
                      repeatDelay: 0.9,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="pointer-events-none absolute -inset-y-8 w-12 bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.68),transparent)]"
                  />
                </div>
              </motion.div>
            </div>

            {/* Breathing 3D floating ground shadow underneath the medallion */}
            <motion.div
              aria-hidden="true"
              initial={{ opacity: 0, scaleX: 0.4 }}
              animate={{
                opacity: [0.22, 0.34, 0.22],
                scaleX: [0.88, 1.06, 0.88],
              }}
              transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
              className="pointer-events-none absolute -bottom-1 h-4 w-28 md:w-36 rounded-full bg-[#1C1917]/30 blur-md"
            />
          </div>

          {/* 3D Perspective Kinetic Brand Wordmark */}
          <div
            className="mt-6 md:mt-8 flex flex-col items-center text-center"
            style={{ perspective: '700px' }}
          >
            <div
              className="flex items-baseline font-display text-[36px] md:text-[46px] font-semibold tracking-[0.09em] leading-none text-[var(--ink-primary)]"
              style={{ transformStyle: 'preserve-3d' }}
            >
              {BRAND_LETTERS.map((ch, idx) =>
                ch === ' ' ? (
                  <span key={idx} className="inline-block w-3 md:w-4" />
                ) : (
                  <motion.span
                    key={idx}
                    initial={{ opacity: 0, rotateX: -85, y: 20, scale: 0.86 }}
                    animate={{ opacity: 1, rotateX: 0, y: 0, scale: 1 }}
                    transition={{
                      type: 'spring',
                      stiffness: 280,
                      damping: 22,
                      delay: 0.16 + idx * 0.045,
                    }}
                    style={{ transformOrigin: '50% 80%' }}
                    className="inline-block"
                  >
                    {ch}
                  </motion.span>
                ),
              )}
            </div>

            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.55 }}
              className="mt-2 text-[12px] md:text-[13.5px] font-medium tracking-[0.08em] uppercase text-[var(--ink-muted)]"
            >
              {t.brandSubtitle}
            </motion.p>

            {/* Luxury hairline champagne loading progress bar */}
            <div className="mt-5 h-[2.5px] w-44 md:w-56 overflow-hidden rounded-full bg-[#1C1917]/10">
              <motion.div
                initial={{ x: '-100%' }}
                animate={{ x: '0%' }}
                transition={{ duration: MIN_DURATION_MS / 1000, ease: [0.22, 1, 0.36, 1] }}
                className="h-full w-full rounded-full bg-[linear-gradient(90deg,#D9B566_0%,#B58E43_55%,#2D6A5B_100%)]"
              />
            </div>

            <motion.span
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.55 }}
              transition={{ delay: 0.85, duration: 0.35 }}
              className="mt-3 text-[11px] font-medium text-[var(--ink-muted)]"
            >
              {skipLabel}
            </motion.span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
