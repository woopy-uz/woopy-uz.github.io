import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Plus, Ruler, Table2, Trash2, UserPlus, X } from 'lucide-react';
import { recommendSize, WOOPY_SIZE_CHART } from '@shared/sizeChart';
import type { ShoeSeason } from '@shared/types';
import { useLocale } from '@/context/LocaleContext';
import { useShopper } from '@/context/ShopperContext';
import { hapticTap } from '@/lib/telegram';
import { MotionSheet } from './MotionSheet';

function getApproxAgeLabel(euSize: number, locale: 'ru' | 'uz'): string {
  if (euSize <= 19) return locale === 'ru' ? '9–12 мес.' : '9–12 oy';
  if (euSize <= 21) return locale === 'ru' ? '1–1.5 г.' : '1–1.5 yosh';
  if (euSize <= 23) return locale === 'ru' ? '1.5–2.5 г.' : '1.5–2.5 yosh';
  if (euSize <= 25) return locale === 'ru' ? '2.5–3.5 г.' : '2.5–3.5 yosh';
  if (euSize <= 27) return locale === 'ru' ? '3.5–4.5 г.' : '3.5–4.5 yosh';
  if (euSize <= 29) return locale === 'ru' ? '5–6 л.' : '5–6 yosh';
  if (euSize <= 32) return locale === 'ru' ? '6–8 л.' : '6–8 yosh';
  if (euSize <= 35) return locale === 'ru' ? '8–10 л.' : '8–10 yosh';
  if (euSize <= 37) return locale === 'ru' ? '10–12 л.' : '10–12 yosh';
  return locale === 'ru' ? '12–14 л.' : '12–14 yosh';
}

interface SizeFinderSheetProps {
  open: boolean;
  initialFootCm: number;
  initialTab?: 'calculator' | 'chart';
  startNewChild?: boolean;
  onClose: () => void;
  onApplySize: (euSize: number, footCm: number) => void;
}

export function SizeFinderSheet({
  open,
  initialFootCm,
  initialTab = 'calculator',
  startNewChild = false,
  onClose,
  onApplySize,
}: SizeFinderSheetProps) {
  const { t, locale } = useLocale();
  const {
    childProfile,
    childProfiles,
    selectChildProfile,
    upsertChildProfile,
    removeChildProfile,
  } = useShopper();

  const [tab, setTab] = useState<'calculator' | 'chart'>(initialTab);
  const [footCm, setFootCm] = useState(initialFootCm || childProfile?.footCm || 14.5);
  const [season, setSeason] = useState<ShoeSeason>('summer');
  const [childName, setChildName] = useState(childProfile?.name ?? '');
  const [editingId, setEditingId] = useState<string | undefined>(childProfile?.id);

  useEffect(() => {
    if (!open) return;
    setTab(initialTab);
    if (startNewChild && childProfiles.length < 3) {
      setEditingId(undefined);
      setChildName('');
      setFootCm(17.5);
      return;
    }
    const targetProfile = childProfile;
    setEditingId(targetProfile?.id);
    setChildName(targetProfile?.name ?? '');
    const targetFoot = targetProfile?.footCm || initialFootCm || 14.5;
    setFootCm(targetFoot);
  }, [open, initialTab, startNewChild, initialFootCm, childProfile, childProfiles.length]);

  const rec = recommendSize(footCm, season);
  const seasons: ShoeSeason[] = ['summer', 'demi', 'winter'];

  // Visual proportional foot + allowance ruler (normalized against 26.5 cm max insole for EU 39)
  const footPct = Math.min(88, Math.max(34, (footCm / 26.5) * 100));
  const allowancePct = Math.min(100 - footPct, (rec.allowanceCm / 26.5) * 100 + 5);

  const handleSaveAndApply = (asNew = false) => {
    hapticTap('medium');
    upsertChildProfile({
      id: asNew ? undefined : editingId,
      name: childName.trim(),
      footCm,
      euSize: rec.euSize,
    });
    onApplySize(rec.euSize, footCm);
    onClose();
  };

  const handleChartRowPick = (euSize: number, insoleCm: number) => {
    hapticTap('medium');
    const approxFoot = Number(Math.max(10.5, insoleCm - 0.7).toFixed(1));
    onApplySize(euSize, approxFoot);
    onClose();
  };

  return (
    <MotionSheet
      open={open}
      onClose={onClose}
      maxHeightClass="max-h-[92dvh]"
      desktopVariant="modal"
      desktopWidthClass="md:max-w-[640px]"
      ariaLabel={t.sizeFinderTitle}
    >
      {/* Header + Mode Switcher */}
      <div className="px-4 pt-5 pb-3 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-3">
        <div className="flex items-center justify-between gap-2">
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

        {/* Calculator / Full 18-39 EU Table Tabs */}
        <div className="grid grid-cols-2 rounded-xl bg-[var(--bg-linen)] p-1 text-[12.5px] font-semibold">
          <button
            type="button"
            onClick={() => {
              hapticTap('light');
              setTab('calculator');
            }}
            className={`relative inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 transition-colors ${
              tab === 'calculator'
                ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-xs'
                : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
            }`}
          >
            <Ruler className="h-3.5 w-3.5" />
            {t.sizeTabCalculator}
          </button>
          <button
            type="button"
            onClick={() => {
              hapticTap('light');
              setTab('chart');
            }}
            className={`relative inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 transition-colors ${
              tab === 'chart'
                ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-xs'
                : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
            }`}
          >
            <Table2 className="h-3.5 w-3.5" />
            {t.sizeTabChart}
          </button>
        </div>
      </div>

      {tab === 'calculator' ? (
        <>
          <div className="overflow-y-auto flex-1 px-4 py-4 space-y-4">
            {/* Multi-Child Profiles Switcher (up to 3 children) */}
            {childProfiles.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11.5px] font-semibold text-[var(--ink-muted)]">
                  {t.myChildrenLabel} ({childProfiles.length}/3)
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {childProfiles.map((prof, idx) => {
                    const isEditing = editingId === prof.id;
                    const label = prof.name || `${t.defaultChildPrefix} ${idx + 1}`;
                    return (
                      <div
                        key={prof.id}
                        className={`inline-flex items-center rounded-xl border text-[12px] font-semibold transition-colors ${
                          isEditing
                            ? 'border-[var(--accent-sage)] bg-[var(--accent-sage-soft)] text-[var(--accent-sage)]'
                            : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-secondary)]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            selectChildProfile(prof.id);
                            setEditingId(prof.id);
                            setChildName(prof.name);
                            setFootCm(prof.footCm);
                          }}
                          className="px-2.5 py-1.5 tabular-nums"
                        >
                          {label} · {prof.euSize} EU
                        </button>
                        <button
                          type="button"
                          aria-label={`Remove ${label}`}
                          onClick={() => {
                            removeChildProfile(prof.id);
                            if (editingId === prof.id) {
                              setEditingId(undefined);
                              setChildName('');
                            }
                          }}
                          className="pr-2 pl-0.5 py-1.5 opacity-65 hover:opacity-100 hover:text-[var(--accent-alert)]"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    );
                  })}

                  {childProfiles.length < 3 && (
                    <button
                      type="button"
                      onClick={() => {
                        hapticTap('light');
                        setEditingId(undefined);
                        setChildName('');
                        setFootCm(18.5);
                      }}
                      className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[12px] font-semibold transition-colors ${
                        editingId === undefined
                          ? 'border-[var(--accent-gold)] bg-[var(--accent-gold-soft)] text-[var(--ink-primary)]'
                          : 'border-dashed border-[var(--border-hairline)] text-[var(--ink-muted)] hover:border-[var(--accent-gold)] hover:text-[var(--ink-primary)]'
                      }`}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      {t.addChildLabel}
                    </button>
                  )}
                </div>
              </div>
            )}

            <p className="text-[13px] text-[var(--ink-muted)] leading-relaxed">
              {t.sizeFinderSubtitle}
            </p>

            {/* Optional child name label */}
            <div className="space-y-1">
              <label
                htmlFor="woopy-child-name"
                className="block text-[11.5px] font-medium text-[var(--ink-muted)]"
              >
                {t.childNameLabel}
              </label>
              <input
                id="woopy-child-name"
                type="text"
                maxLength={24}
                value={childName}
                onChange={(e) => setChildName(e.target.value)}
                placeholder={t.childNamePlaceholder}
                className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]/75 outline-none focus:border-[var(--accent-gold)]"
              />
            </div>

            {/* Foot length slider + quick age presets + live visual orthopedic ruler */}
            <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-4 space-y-3.5">
              <div className="flex items-baseline justify-between">
                <span className="text-[13px] font-medium text-[var(--ink-secondary)]">
                  {t.footLengthLabel}
                </span>
                <span className="text-[24px] font-bold text-[var(--ink-primary)] tabular-nums">
                  {footCm.toFixed(1)}{' '}
                  <span className="text-[14px] font-medium text-[var(--ink-muted)]">
                    {t.cmUnit}
                  </span>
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

          <div className="border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 pt-3 safe-bottom space-y-2">
            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={() => handleSaveAndApply(false)}
              className="w-full rounded-2xl bg-[var(--ink-primary)] py-3.5 text-[14.5px] font-semibold text-white"
            >
              {t.showModelsForSize} {rec.euSize} EU
            </motion.button>
            {editingId && childProfiles.length < 3 && (
              <button
                type="button"
                onClick={() => handleSaveAndApply(true)}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] py-2 text-[12.5px] font-semibold text-[var(--ink-secondary)] hover:border-[var(--accent-gold)]"
              >
                <UserPlus className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
                {t.saveAsNewChildLabel} ({rec.euSize} EU)
              </button>
            )}
          </div>
        </>
      ) : (
        /* Full Interactive 18-39 EU Size Chart */
        <div className="overflow-y-auto flex-1 px-4 py-4 space-y-3 safe-bottom">
          <p className="text-[12.5px] text-[var(--ink-muted)]">{t.sizeChartTapHint}</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {WOOPY_SIZE_CHART.map((row) => {
              const isMatch =
                childProfile?.euSize === row.euSize || rec.euSize === row.euSize;
              return (
                <button
                  key={row.euSize}
                  type="button"
                  onClick={() => handleChartRowPick(row.euSize, row.insoleCm)}
                  className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-left transition-colors tabular-nums ${
                    isMatch
                      ? 'border-[var(--accent-sage)] bg-[var(--accent-sage-soft)] text-[var(--ink-primary)]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--accent-gold)]'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex min-w-[46px] items-center justify-center rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-hairline)] px-2 py-0.5 text-[13px] font-bold text-[var(--ink-primary)]">
                      {row.euSize}
                    </span>
                    <div>
                      <div className="text-[13px] font-semibold text-[var(--ink-primary)]">
                        {row.insoleCm.toFixed(1)} {t.cmUnit}
                      </div>
                      <div className="text-[11px] text-[var(--ink-muted)]">
                        {getApproxAgeLabel(row.euSize, locale)}
                      </div>
                    </div>
                  </div>
                  {isMatch ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-sage)] px-2 py-0.5 text-[10.5px] font-semibold text-white">
                      <Check className="h-3 w-3" />
                      {t.sizeChartEuCol}
                    </span>
                  ) : (
                    <span className="text-[11px] font-semibold text-[var(--accent-gold)]">
                      {t.sizeChartInsoleCol} →
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </MotionSheet>
  );
}
