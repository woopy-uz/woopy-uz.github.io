import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, RotateCcw, ShieldCheck, Sparkles } from 'lucide-react';
import { useLocale } from '@/context/LocaleContext';
import { resolveAssetUrl } from '@/lib/assets';
import { hapticTap } from '@/lib/telegram';

export type OrthoPinId = 'rigid_heel' | 'arch_support' | 'flex_sole';

interface PinCoord {
  id: OrthoPinId;
  xPct: number;
  yPct: number;
}

const DEFAULT_PINS: PinCoord[] = [
  { id: 'rigid_heel', xPct: 33, yPct: 44 },
  { id: 'arch_support', xPct: 54, yPct: 56 },
  { id: 'flex_sole', xPct: 68, yPct: 71 },
];

interface OrthoPhotoStageProps {
  image: string;
  alt: string;
  heightClass?: string;
  showPins?: boolean;
  /** Soft ambient leather aura tint around the photo stage */
  ambientColor?: string;
  /** Optional controlled pin state (used when orthopedic passport chips trigger zoom) */
  selectedPin?: OrthoPinId | null;
  onPinChange?: (pin: OrthoPinId | null) => void;
  /** Notifies parent when user is actively inspecting a hotspot pin */
  onActivePinChange?: (active: boolean) => void;
  /** Optional model quick-bar overlaid cleanly at the bottom (used in Hero showcase) */
  showcaseLabel?: string;
  showcasePrice?: string;
  onOpenShowcaseModel?: () => void;
}

/**
 * Photorealistic interactive shoe stage with subtle 3D tilt parallax,
 * dynamic ambient leather aura, and pulsing orthopedic inspection hotspots with smooth photo zoom.
 */
export function OrthoPhotoStage({
  image,
  alt,
  heightClass = 'h-[248px]',
  showPins = true,
  ambientColor,
  selectedPin,
  onPinChange,
  onActivePinChange,
  showcaseLabel,
  showcasePrice,
  onOpenShowcaseModel,
}: OrthoPhotoStageProps) {
  const { t } = useLocale();
  const [internalPin, setInternalPin] = useState<OrthoPinId | null>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 40, hovered: false });

  const isControlled = selectedPin !== undefined;
  const activePin = isControlled ? selectedPin : internalPin;
  const setActivePin = (next: OrthoPinId | null) => {
    if (!isControlled) setInternalPin(next);
    onPinChange?.(next);
  };

  // Reset uncontrolled zoomed pin whenever image changes or pins are disabled
  useEffect(() => {
    if (!isControlled) {
      setInternalPin(null);
    }
  }, [image, showPins, isControlled]);

  useEffect(() => {
    onActivePinChange?.(activePin !== null);
  }, [activePin, onActivePinChange]);

  useEffect(() => {
    return () => {
      onActivePinChange?.(false);
    };
  }, [onActivePinChange]);

  const pinCopy: Record<OrthoPinId, { title: string; desc: string }> = {
    rigid_heel: { title: t.hotspotHeelTitle, desc: t.hotspotHeelDesc },
    arch_support: { title: t.hotspotArchTitle, desc: t.hotspotArchDesc },
    flex_sole: { title: t.hotspotSoleTitle, desc: t.hotspotSoleDesc },
  };

  const activeCoord = showPins ? DEFAULT_PINS.find((p) => p.id === activePin) ?? null : null;

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch' || activePin) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 6,
      ry: (px - 0.5) * 7,
      gx: px * 100,
      gy: py * 100,
      hovered: true,
    });
  };

  const resetTilt = () => setTilt({ rx: 0, ry: 0, gx: 50, gy: 40, hovered: false });

  return (
    <motion.div
      onPointerMove={handlePointerMove}
      onPointerLeave={resetTilt}
      animate={{
        rotateX: activePin ? 0 : tilt.rx,
        rotateY: activePin ? 0 : tilt.ry,
      }}
      transition={{ type: 'spring', stiffness: 260, damping: 24 }}
      style={{
        transformPerspective: 900,
        boxShadow: ambientColor ? `0 12px 30px -10px ${ambientColor}` : undefined,
      }}
      className={`relative ${heightClass} w-full overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[#F6F2EA] select-none transition-shadow duration-500`}
    >
      {/* Animated studio photograph with zoom-to-hotspot focus */}
      <AnimatePresence mode="wait">
        <motion.div
          key={image}
          initial={{ opacity: 0.25, scale: 1.04 }}
          animate={{
            opacity: 1,
            scale: activeCoord ? 1.26 : 1,
          }}
          exit={{ opacity: 0.2, scale: 0.98 }}
          transition={{ type: 'spring', stiffness: 220, damping: 26 }}
          style={{
            transformOrigin: activeCoord
              ? `${activeCoord.xPct}% ${activeCoord.yPct}%`
              : '50% 50%',
          }}
          className="h-full w-full"
        >
          <img
            src={resolveAssetUrl(image)}
            alt={alt}
            className="h-full w-full object-cover"
            draggable={false}
          />
        </motion.div>
      </AnimatePresence>

      {/* Subtle ambient color glow wash at frame edges */}
      {ambientColor && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-all duration-500"
          style={{
            background: `radial-gradient(circle at 80% 18%, ${ambientColor}, transparent 58%)`,
          }}
        />
      )}

      {/* Warm satin sheen on tilt */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: tilt.hovered && !activePin ? 1 : 0,
          background: `radial-gradient(circle 180px at ${tilt.gx}% ${tilt.gy}%, rgba(255,250,240,0.34), transparent 70%)`,
        }}
      />

      {/* Top-right instruction pill (clears top-left Photo/Layers switcher cleanly) */}
      {showPins && !activePin && (
        <div className="pointer-events-none hidden sm:block absolute top-3 right-3 z-10">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/88 backdrop-blur-xs px-2.5 py-1 text-[11px] font-semibold text-[var(--ink-secondary)] border border-[var(--border-hairline)]">
            <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent-sage)]" />
            {t.inspectPhotoHint}
          </span>
        </div>
      )}

      {/* Interactive pulsing orthopedic hotspot pins on the real shoe photo */}
      {showPins &&
        DEFAULT_PINS.map((pin) => {
          const isSelected = activePin === pin.id;
          return (
            <button
              key={pin.id}
              type="button"
              onClick={() => {
                hapticTap('light');
                setActivePin(isSelected ? null : pin.id);
              }}
              style={{ left: `${pin.xPct}%`, top: `${pin.yPct}%` }}
              aria-label={pinCopy[pin.id].title}
              className="absolute z-20 -translate-x-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center"
            >
              <span
                className={`absolute inline-flex h-6 w-6 rounded-full ${
                  isSelected
                    ? 'bg-[var(--accent-sage)]/35 animate-ping'
                    : 'bg-[var(--accent-gold)]/45 animate-ping'
                }`}
              />
              <span
                className={`relative flex h-4.5 w-4.5 items-center justify-center rounded-full border-2 border-white shadow-md transition-transform ${
                  isSelected
                    ? 'scale-125 bg-[var(--accent-sage)]'
                    : 'bg-[var(--ink-primary)] hover:scale-110'
                }`}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#F2D38B]" />
              </span>
            </button>
          );
        })}

      {/* Floating Orthopedic Info Card when a hotspot pin is active */}
      <AnimatePresence>
        {showPins && activePin && (
          <motion.div
            key={activePin}
            initial={{ opacity: 0, y: 10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
            className="absolute bottom-2.5 left-2.5 right-2.5 z-30 rounded-2xl bg-white/95 backdrop-blur-md border border-[var(--border-hairline)] p-3 shadow-md"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[12.5px] font-bold text-[var(--ink-primary)]">
                <Sparkles className="h-3.5 w-3.5 text-[var(--accent-sage)] shrink-0" />
                {pinCopy[activePin].title}
              </div>
              <button
                type="button"
                onClick={() => {
                  hapticTap('light');
                  setActivePin(null);
                }}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent-gold)] shrink-0"
              >
                <RotateCcw className="h-3 w-3" />
                {t.resetZoomLabel}
              </button>
            </div>
            <p className="mt-1 text-[12px] leading-snug text-[var(--ink-secondary)]">
              {pinCopy[activePin].desc}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Optional Hero Model Quick-Open Bar (visible when no pin popup is open) */}
      {!activePin && showcaseLabel && onOpenShowcaseModel && (
        <button
          type="button"
          onClick={onOpenShowcaseModel}
          className="absolute bottom-2.5 left-2.5 right-2.5 z-20 flex items-center justify-between gap-2 rounded-2xl bg-white/92 backdrop-blur-md border border-[var(--border-hairline)] px-3 py-2 text-left shadow-xs transition-transform active:scale-[0.985]"
        >
          <div className="min-w-0">
            <div className="text-[12.5px] font-semibold text-[var(--ink-primary)] truncate">
              {showcaseLabel}
            </div>
            {showcasePrice && (
              <div className="text-[11.5px] font-bold text-[var(--accent-gold)] tabular-nums">
                {showcasePrice}
              </div>
            )}
          </div>
          <span className="inline-flex shrink-0 items-center gap-0.5 rounded-xl bg-[var(--ink-primary)] px-2.5 py-1.5 text-[11px] font-semibold text-white">
            {t.heroOpenModelCta}
            <ArrowUpRight className="h-3 w-3 text-[#E6C57A]" />
          </span>
        </button>
      )}
    </motion.div>
  );
}
