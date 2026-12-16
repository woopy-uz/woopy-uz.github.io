import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Layers, MoveHorizontal, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { useLocale } from '@/context/LocaleContext';
import { resolveAssetUrl } from '@/lib/assets';
import { hapticTap } from '@/lib/telegram';

export type ShoeLayerId = 'upper' | 'lining' | 'insole' | 'sole';

interface LayerPinSpec {
  id: ShoeLayerId;
  num: number;
  xPct: number;
  yPct: number;
}

const LAYER_PINS: LayerPinSpec[] = [
  { id: 'upper', num: 1, xPct: 24, yPct: 24 },
  { id: 'lining', num: 2, xPct: 78, yPct: 48 },
  { id: 'insole', num: 3, xPct: 24, yPct: 68 },
  { id: 'sole', num: 4, xPct: 76, yPct: 82 },
];

interface ExplodedLayersViewerProps {
  assembledImage: string;
  explodedImage: string;
  alt: string;
  upperMaterial?: string;
  liningMaterial?: string;
  isWinter?: boolean;
  heightClass?: string;
  selectedLayer?: ShoeLayerId | null;
  onLayerChange?: (layer: ShoeLayerId | null) => void;
  /** Compact mode for Hero stage */
  compact?: boolean;
}

/**
 * Interactive 4-layer orthopedic exploded-view breakdown:
 * - Tap numbered layer hotspots or bottom pills to smoothly zoom into Upper / Lining / Arch Insole / Outsole
 * - Toggle Before/After curtain slider (`Собрано ↔ По слоям`) to wipe between intact shoe and exploded layers
 */
export function ExplodedLayersViewer({
  assembledImage,
  explodedImage,
  alt,
  upperMaterial,
  liningMaterial,
  isWinter = false,
  heightClass = 'h-full',
  selectedLayer,
  onLayerChange,
  compact = false,
}: ExplodedLayersViewerProps) {
  const { t } = useLocale();
  const [internalLayer, setInternalLayer] = useState<ShoeLayerId | null>(null);
  const [curtainMode, setCurtainMode] = useState(false);
  const [splitPct, setSplitPct] = useState(54);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  const activeLayer = selectedLayer !== undefined ? selectedLayer : internalLayer;
  const setActiveLayer = (next: ShoeLayerId | null) => {
    setInternalLayer(next);
    onLayerChange?.(next);
  };

  useEffect(() => {
    setInternalLayer(null);
    setCurtainMode(false);
    setSplitPct(54);
  }, [explodedImage]);

  const activeSpec = LAYER_PINS.find((p) => p.id === activeLayer) ?? null;

  const getLayerDetail = (id: ShoeLayerId): { title: string; detail: string } => {
    const title = t.layerNames[id];
    if (id === 'upper') {
      return {
        title,
        detail: upperMaterial
          ? `${upperMaterial}. ${t.layerDescriptions.upper}`
          : t.layerDescriptions.upper,
      };
    }
    if (id === 'lining') {
      return {
        title,
        detail: liningMaterial
          ? `${liningMaterial}. ${t.layerDescriptions.lining}`
          : t.layerDescriptions.lining,
      };
    }
    if (id === 'sole') {
      return {
        title,
        detail: isWinter ? t.layerDescriptions.winterSole : t.layerDescriptions.sole,
      };
    }
    return { title, detail: t.layerDescriptions.insole };
  };

  const updateSplitFromClientX = (clientX: number) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = Math.min(92, Math.max(8, ((clientX - rect.left) / rect.width) * 100));
    setSplitPct(Math.round(pct));
  };

  const assembledSrc = resolveAssetUrl(assembledImage);
  const explodedSrc = resolveAssetUrl(explodedImage);

  return (
    <div
      ref={stageRef}
      onPointerMove={(e) => {
        if (curtainMode && draggingRef.current) {
          updateSplitFromClientX(e.clientX);
        }
      }}
      onPointerUp={() => {
        draggingRef.current = false;
      }}
      onPointerLeave={() => {
        draggingRef.current = false;
      }}
      className={`relative w-full ${heightClass} overflow-hidden rounded-2xl bg-[#F6F2EA] select-none`}
    >
      {curtainMode ? (
        /* Interactive Before / After Curtain Wipe: Assembled Shoe <-> Exploded 4 Layers */
        <div
          onPointerDown={(e) => {
            draggingRef.current = true;
            updateSplitFromClientX(e.clientX);
          }}
          className="relative h-full w-full cursor-ew-resize touch-none"
        >
          {/* Base layer: Exploded view */}
          <img
            src={explodedSrc}
            alt={`${alt} — ${t.viewLayersTab}`}
            className="h-full w-full object-contain bg-[#F6F2EA]"
            draggable={false}
          />

          {/* Clipped overlay: Assembled shoe */}
          <div
            className="pointer-events-none absolute inset-0 overflow-hidden"
            style={{ clipPath: `inset(0 ${100 - splitPct}% 0 0)` }}
          >
            <img
              src={assembledSrc}
              alt={alt}
              className="h-full w-full object-cover"
              draggable={false}
            />
          </div>

          {/* Curtain divider hairline + gold drag handle */}
          <div
            className="pointer-events-none absolute inset-y-0 z-20 w-[2px] bg-[#B58E43] shadow-[0_0_12px_rgba(28,25,23,0.3)]"
            style={{ left: `${splitPct}%` }}
          >
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full bg-[var(--ink-primary)] text-[#E6C57A] border-2 border-white shadow-md">
              <MoveHorizontal className="h-4 w-4" />
            </div>
          </div>

          {/* Left / Right corner captions */}
          <span className="pointer-events-none absolute bottom-12 left-3 z-20 rounded-full bg-white/92 backdrop-blur-xs border border-[var(--border-hairline)] px-2.5 py-0.5 text-[10.5px] font-semibold text-[var(--ink-primary)]">
            {t.layersCurtainAssembled}
          </span>
          <span className="pointer-events-none absolute bottom-12 right-3 z-20 rounded-full bg-[var(--ink-primary)]/90 backdrop-blur-xs px-2.5 py-0.5 text-[10.5px] font-semibold text-white">
            {t.layersCurtainExploded}
          </span>

          {/* Accessible range fallback at bottom */}
          <div className="absolute inset-x-4 bottom-2.5 z-20 flex items-center gap-2 rounded-full bg-white/92 backdrop-blur-md border border-[var(--border-hairline)] px-3 py-1.5">
            <span className="text-[10.5px] font-medium text-[var(--ink-muted)] whitespace-nowrap">
              {t.layersCurtainDragHint}
            </span>
            <input
              type="range"
              min={8}
              max={92}
              value={splitPct}
              aria-label={t.layersCurtainDragHint}
              onPointerDown={(e) => e.stopPropagation()}
              onChange={(e) => setSplitPct(Number(e.target.value))}
              className="woopy-range flex-1"
            />
          </div>
        </div>
      ) : (
        /* Exploded 4-Layer Interactive Hotspot View */
        <div className="relative h-full w-full">
          <motion.div
            animate={{
              scale: activeSpec ? 1.38 : 1,
            }}
            transition={{ type: 'spring', stiffness: 230, damping: 28 }}
            style={{
              transformOrigin: activeSpec ? `50% ${activeSpec.yPct}%` : '50% 50%',
            }}
            className="h-full w-full"
          >
            <img
              src={explodedSrc}
              alt={`${alt} — ${t.viewLayersTab}`}
              className="h-full w-full object-contain bg-[#F6F2EA]"
              draggable={false}
            />
          </motion.div>

          {/* 4 Numbered Layer Hotspots */}
          {LAYER_PINS.map((pin) => {
            const isSelected = activeLayer === pin.id;
            return (
              <motion.button
                key={pin.id}
                type="button"
                aria-label={`${pin.num}. ${t.layerNames[pin.id]}`}
                aria-pressed={isSelected}
                onClick={(e) => {
                  e.stopPropagation();
                  hapticTap('light');
                  setActiveLayer(isSelected ? null : pin.id);
                }}
                whileTap={{ scale: 0.9 }}
                style={{ left: `${pin.xPct}%`, top: `${pin.yPct}%` }}
                className="absolute z-20 -translate-x-1/2 -translate-y-1/2 group flex items-center gap-1"
              >
                {!isSelected && (
                  <span className="absolute -inset-1 rounded-full bg-[var(--accent-gold)]/28 animate-ping" />
                )}
                <span
                  className={`relative flex h-6.5 w-6.5 items-center justify-center rounded-full border-2 text-[11px] font-bold tabular-nums shadow-md transition-all ${
                    isSelected
                      ? 'border-white bg-[var(--accent-sage)] text-white scale-110'
                      : 'border-white bg-[var(--ink-primary)] text-[#F2D58F] group-hover:scale-105'
                  }`}
                >
                  {pin.num}
                </span>
              </motion.button>
            );
          })}

          {/* Bottom Bar: Selected Layer Info Card OR Quick 1-2-3-4 Layer Pills */}
          <div className="absolute inset-x-2.5 bottom-2.5 z-25">
            <AnimatePresence mode="wait">
              {activeLayer ? (
                <motion.div
                  key={activeLayer}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  transition={{ type: 'spring', stiffness: 380, damping: 28 }}
                  className="rounded-2xl bg-white/95 backdrop-blur-md border border-[var(--border-hairline)] p-3 shadow-[0_12px_28px_rgba(28,25,23,0.16)]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--accent-sage)] text-[10.5px] font-bold text-white tabular-nums">
                          {activeSpec?.num}
                        </span>
                        <span className="text-[12.5px] font-bold text-[var(--ink-primary)]">
                          {getLayerDetail(activeLayer).title}
                        </span>
                      </div>
                      <p className="text-[11.5px] leading-snug text-[var(--ink-secondary)]">
                        {getLayerDetail(activeLayer).detail}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        hapticTap('light');
                        setActiveLayer(null);
                      }}
                      aria-label={t.zoomOutHint}
                      className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--bg-linen)] px-2 py-1 text-[10.5px] font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                    >
                      <RotateCcw className="h-3 w-3" />
                      {t.clearFilters}
                    </button>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="layer-pills"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 6 }}
                  className="flex flex-wrap items-center justify-center gap-1 rounded-2xl bg-white/88 backdrop-blur-md border border-[var(--border-hairline)] p-1.5 shadow-xs"
                >
                  {LAYER_PINS.map((pin) => (
                    <button
                      key={pin.id}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        hapticTap('light');
                        setActiveLayer(pin.id);
                      }}
                      className="inline-flex items-center gap-1 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] px-2 py-1 text-[10.5px] font-semibold text-[var(--ink-primary)] hover:border-[var(--accent-gold)] transition-colors"
                    >
                      <span className="text-[var(--accent-gold)] font-bold tabular-nums">
                        {pin.num}
                      </span>
                      <span className={compact ? 'hidden sm:inline' : ''}>
                        {t.layerNames[pin.id]}
                      </span>
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      )}

      {/* Mode toggle: 4 Layers Pins <-> Assembled/Exploded Curtain Slider (mobile clears top-right Share/Heart/Close!) */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          hapticTap('light');
          setActiveLayer(null);
          setCurtainMode((v) => !v);
        }}
        className={`absolute ${
          compact ? 'top-3 right-3' : 'top-14 left-3.5 md:top-3.5 md:left-auto md:right-3.5'
        } z-25 inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold shadow-xs backdrop-blur-md transition-colors ${
          curtainMode
            ? 'border-[var(--ink-primary)] bg-[var(--ink-primary)] text-white'
            : 'border-[var(--border-hairline)] bg-white/92 text-[var(--ink-primary)] hover:border-[var(--accent-gold)]'
        }`}
      >
        {curtainMode ? (
          <>
            <Layers className="h-3 w-3 text-[#E6C57A]" />
            <span>{t.layersPinsLabel}</span>
          </>
        ) : (
          <>
            <SlidersHorizontal className="h-3 w-3 text-[var(--accent-gold)]" />
            <span>{t.layersCurtainLabel}</span>
          </>
        )}
      </button>
    </div>
  );
}
