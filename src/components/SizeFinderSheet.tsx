import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Ruler, X } from 'lucide-react';
import { recommendSize } from '@shared/sizeChart';
import type { ShoeSeason } from '@shared/types';
import { useLocale } from '@/context/LocaleContext';
import { useShopper } from '@/context/ShopperContext';
import { hapticTap } from '@/lib/telegram';
import { MotionSheet } from './MotionSheet';

interface SizeFinderSheetProps {
  open: boolean;
  initialFootCm: number;
  onClose: () => void;
  onApplySize: (euSize: number, footCm: number) => void;
}

export function SizeFinderSheet({
  open,
  initialFootCm,
  onClose,
  onApplySize,
}: SizeFinderSheetProps) {
  const { t } = useLocale();
  const { childProfile, saveChildProfile } = useShopper();
  const [footCm, setFootCm] = useState(initialFootCm || childProfile?.footCm || 14.5);
  const [season, setSeason] = useState<ShoeSeason>('summer');

  // Keep local slider synced when opening with updated saved/initial foot length
  useEffect(() => {
    if (!open) return;
    const target = initialFootCm || childProfile?.footCm;
    if (target) {
      setFootCm(target);
    }
  }, [open, initialFootCm, childProfile?.footCm]);

  const rec = recommendSize(footCm, season);
  const seasons: ShoeSeason[] = ['summer', 'demi', 'winter'];

  // Visual proportional foot + allowance ruler (normalized against 26.5 cm max insole for EU 39)
  const footPct = Math.min(88, Math.max(34, (footCm / 26.5) * 100));
  const allowancePct = Math.min(100 - footPct, (rec.allowanceCm / 26.5) * 100 + 5);

  return (
    <MotionSheet
      open={open}
      onClose={onClose}
      maxHeightClass="max-h-[92dvh]"
      desktopVariant="modal"
      desktopWidthClass="md:max-w-[600px]"
      ariaLabel={t.sizeFinderTitle}
    >
      <div className="flex items-center justify-between px-4 pt-5 pb-3.5 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        <div className="flex items-center gap-2">
          <Ruler className="h-4 w-4 text-[var(--accent-gold)]" />
          <h2 className="text-[16px] font-semibold text-[var(--ink-primary)]">
            {t.sizeFinderTitle}
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--bg-linen)] text-[var(--ink-primary)]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="overflow-y-auto flex-1 px-4 py-4 space-y-5">
        <p className="text-[13px] text-[var(--ink-muted)] leading-relaxed">
          {t.sizeFinderSubtitle}
        </p>

        {/* Foot length slider + quick age presets + live visual orthopedic ruler */}
        <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-4 space-y-3.5">
          <div className="flex items-baseline justify-between">
            <span className="text-[13px] font-medium text-[var(--ink-secondary)]">
              {t.footLengthLabel}
            </span>
            <span className="text-[24px] font-bold text-[var(--ink-primary)] tabular-nums">
              {footCm.toFixed(1)}{' '}
              <span className="text-[14px] font-medium text-[var(--ink-muted)]">{t.cmUnit}</span>
            </span>
          </div>

          {/* Quick Age Presets */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-medium text-[var(--ink-muted)]">
              {t.agePresetsLabel}
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {t.agePresets.map((preset) => {
                const active = Math.abs(footCm - preset.cm) < 0.15;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      hapticTap('light');
                      setFootCm(preset.cm);
                    }}
                    className={`rounded-xl py-1.5 px-1 text-[11.5px] font-semibold border transition-colors ${
                      active
                        ? 'border-[var(--accent-gold)] bg-[var(--accent-gold-soft)] text-[var(--ink-primary)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)]'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Animated proportional insole ruler */}
          <div className="space-y-1.5">
            <div className="relative h-7 w-full overflow-hidden rounded-full bg-[var(--bg-linen)] p-1 flex items-center">
              <motion.div
                animate={{ width: `${footPct}%` }}
                transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                className="flex h-full items-center justify-end rounded-l-full bg-[var(--ink-primary)] px-2 text-[10.5px] font-semibold text-white tabular-nums"
              >
                {t.rulerFootLabel} {footCm.toFixed(1)}
              </motion.div>
              <motion.div
                animate={{ width: `${allowancePct}%` }}
                transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                className="flex h-full items-center justify-center rounded-r-full bg-[var(--accent-sage)] px-1.5 text-[10px] font-bold text-white tabular-nums whitespace-nowrap"
              >
                +{rec.allowanceCm}
              </motion.div>
            </div>
            <div className="flex justify-between text-[11px] text-[var(--ink-muted)] tabular-nums">
              <span>
                {t.rulerFootLabel} + {t.rulerAllowanceLabel}
              </span>
              <span className="font-semibold text-[var(--accent-sage)]">
                = {rec.targetInsoleCm} {t.cmUnit}
              </span>
            </div>
          </div>

          <input
            type="range"
            min={10.5}
            max={24.8}
            step={0.1}
            value={footCm}
            onChange={(e) => setFootCm(Number(e.target.value))}
            className="woopy-range"
            aria-label={t.footLengthLabel}
          />

          <div className="flex justify-between text-[11px] text-[var(--ink-muted)] tabular-nums">
            <span>10.5 {t.cmUnit}</span>
            <span>17.5 {t.cmUnit}</span>
            <span>24.8 {t.cmUnit}</span>
          </div>
        </div>

        {/* Season pills */}
        <div className="space-y-2">
          <div className="text-[12.5px] font-medium text-[var(--ink-secondary)]">
            {t.seasonLabel}
          </div>
          <div className="grid grid-cols-3 gap-2">
            {seasons.map((s) => {
              const active = season === s;
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    hapticTap('light');
                    setSeason(s);
                  }}
                  className={`relative rounded-xl py-2.5 px-2 text-[12px] font-semibold border transition-colors ${
                    active
                      ? 'text-white border-[var(--ink-primary)]'
                      : 'bg-[var(--bg-surface)] text-[var(--ink-secondary)] border-[var(--border-hairline)]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="season-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-xl bg-[var(--ink-primary)]"
                    />
                  )}
                  <span className="relative z-10">{t.seasons[s]}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Recommendation card with animated EU size */}
        <div className="rounded-2xl bg-[var(--accent-sage-soft)] border border-[var(--accent-sage)]/25 p-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[12px] font-medium text-[var(--accent-sage)]">
                {t.recommendedSizeLabel}
              </div>
              <div className="mt-0.5 flex items-baseline gap-1.5 overflow-hidden">
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span
                    key={rec.euSize}
                    initial={{ y: 16, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: -16, opacity: 0 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                    className="font-display text-[44px] leading-none font-bold text-[var(--ink-primary)] tabular-nums"
                  >
                    {rec.euSize}
                  </motion.span>
                </AnimatePresence>
                <span className="font-sans text-[15px] font-semibold text-[var(--ink-muted)]">
                  EU
                </span>
              </div>
            </div>
            <div className="text-right tabular-nums">
              <div className="text-[11.5px] text-[var(--ink-muted)]">{t.insoleTargetLabel}</div>
              <div className="text-[17px] font-bold text-[var(--ink-primary)]">
                {rec.insoleCm} {t.cmUnit}
              </div>
              <div className="text-[11px] text-[var(--accent-sage)] font-medium">
                {t.allowanceNote} (+{rec.allowanceCm} {t.cmUnit})
              </div>
            </div>
          </div>

          {rec.outOfRange === 'too_small' && (
            <p className="mt-2 text-[12px] text-[var(--accent-alert)]">{t.outOfRangeSmall}</p>
          )}
          {rec.outOfRange === 'too_large' && (
            <p className="mt-2 text-[12px] text-[var(--accent-alert)]">{t.outOfRangeLarge}</p>
          )}
        </div>

        {/* Measurement guide */}
        <div className="rounded-2xl bg-[var(--bg-linen)] p-4 space-y-2.5">
          <div className="text-[13px] font-semibold text-[var(--ink-primary)]">
            {t.howToMeasureTitle}
          </div>
          <ol className="space-y-2 text-[12.5px] text-[var(--ink-secondary)] leading-relaxed">
            {t.howToMeasureSteps.map((step, i) => (
              <li key={i} className="flex gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--bg-surface)] text-[11px] font-bold text-[var(--ink-primary)] border border-[var(--border-hairline)]">
                  {i + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>

      <div className="border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 pt-3 safe-bottom">
        <motion.button
          type="button"
          whileTap={{ scale: 0.98 }}
          onClick={() => {
            hapticTap('medium');
            saveChildProfile({ footCm, euSize: rec.euSize });
            onApplySize(rec.euSize, footCm);
            onClose();
          }}
          className="w-full rounded-2xl bg-[var(--ink-primary)] py-3.5 text-[14.5px] font-semibold text-white"
        >
          {t.showModelsForSize} {rec.euSize}
        </motion.button>
      </div>
    </MotionSheet>
  );
}
