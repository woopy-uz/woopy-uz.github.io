import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, ChevronLeft, RotateCcw, Sparkles, X } from 'lucide-react';
import { recommendSize } from '@shared/sizeChart';
import type { Product, ShoeCategory, ShoeGender, ShoeSeason } from '@shared/types';
import { useLocale } from '@/context/LocaleContext';
import { useShopper } from '@/context/ShopperContext';
import { resolveAssetUrl } from '@/lib/assets';
import { hapticTap } from '@/lib/telegram';
import { MotionSheet } from './MotionSheet';

interface SmartPickerSheetProps {
  open: boolean;
  products: Product[];
  onClose: () => void;
  onSelectProduct: (product: Product) => void;
}

const CATEGORY_CHOICES: Array<{ id: ShoeCategory; thumb: string; season: ShoeSeason }> = [
  { id: 'sandals', thumb: '/demo-shoes/papi-sandal-sand.jpg', season: 'summer' },
  { id: 'sneakers', thumb: '/demo-shoes/woopy-sneaker-ivory.jpg', season: 'demi' },
  { id: 'shoes', thumb: '/demo-shoes/woopy-school-navy.jpg', season: 'demi' },
  { id: 'demi', thumb: '/demo-shoes/woopy-demi-cognac.jpg', season: 'demi' },
  { id: 'winter', thumb: '/demo-shoes/woopy-winter-espresso.jpg', season: 'winter' },
  { id: 'tights_socks', thumb: '/demo-shoes/papi-socks-set.jpg', season: 'demi' },
  { id: 'accessories', thumb: '/demo-shoes/woopy-insole-ortho.jpg', season: 'summer' },
];

export function SmartPickerSheet({
  open,
  products,
  onClose,
  onSelectProduct,
}: SmartPickerSheetProps) {
  const { t, formatPrice, pickText } = useLocale();
  const { childProfile, saveChildProfile } = useShopper();
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [gender, setGender] = useState<'all' | ShoeGender>('all');
  const [category, setCategory] = useState<ShoeCategory>('sandals');
  const [footCm, setFootCm] = useState<number>(childProfile?.footCm ?? 14.5);
  const [useFootFilter, setUseFootFilter] = useState<boolean>(false);

  // Reset wizard cleanly every time it opens
  useEffect(() => {
    if (!open) return;
    setStep(1);
    setUseFootFilter(false);
    if (childProfile?.footCm) {
      setFootCm(childProfile.footCm);
    }
  }, [open, childProfile?.footCm]);

  const selectedSeason: ShoeSeason =
    CATEGORY_CHOICES.find((c) => c.id === category)?.season ?? 'summer';
  const rec = recommendSize(footCm, selectedSeason);

  const { matched, isFallback } = useMemo(() => {
    const byCatAndGender = products.filter((p) => {
      if (p.category !== category) return false;
      if (gender !== 'all' && p.gender !== gender && p.gender !== 'unisex') return false;
      return true;
    });

    if (!useFootFilter || category === 'accessories') {
      const list = byCatAndGender.length > 0 ? byCatAndGender : products.slice(0, 3);
      return { matched: list, isFallback: byCatAndGender.length === 0 };
    }

    const withSize = byCatAndGender.filter((p) =>
      p.sizes.some((s) => (s.euSize === rec.euSize || s.euSize === 0) && s.stockQty > 0),
    );
    if (withSize.length > 0) {
      return { matched: withSize, isFallback: false };
    }

    const anyWithSize = products.filter((p) =>
      p.sizes.some((s) => s.euSize === rec.euSize && s.stockQty > 0),
    );
    return {
      matched: byCatAndGender.length > 0 ? byCatAndGender : anyWithSize.slice(0, 4),
      isFallback: true,
    };
  }, [products, category, gender, useFootFilter, rec.euSize]);

  const restart = () => {
    hapticTap('light');
    setStep(1);
    setUseFootFilter(false);
  };

  const goBack = () => {
    hapticTap('light');
    if (step === 2) setStep(1);
    else if (step === 3) setStep(2);
    else if (step === 4) setStep(category === 'accessories' ? 2 : 3);
  };

  return (
    <MotionSheet
      open={open}
      onClose={onClose}
      maxHeightClass="max-h-[90dvh]"
      desktopVariant="modal"
      desktopWidthClass="md:max-w-[620px]"
      ariaLabel={t.smartPickerTitle}
    >
      <div className="flex items-center justify-between px-4 pt-5 pb-3.5 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[var(--accent-gold)]" />
          <div>
            <h2 className="text-[15.5px] font-bold leading-tight text-[var(--ink-primary)]">
              {t.smartPickerTitle}
            </h2>
            <p className="text-[11px] text-[var(--ink-muted)]">{t.smartPickerSubtitle}</p>
          </div>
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

      {/* Step progress indicator + Back action */}
      <div className="px-4 pt-3 space-y-2">
        <div className="flex gap-1.5">
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              className={`h-1 flex-1 rounded-full transition-colors ${
                step === 4
                  ? 'bg-[var(--accent-sage)]'
                  : s <= step
                    ? 'bg-[var(--accent-gold)]'
                    : 'bg-[var(--bg-linen-deep)]'
              }`}
            />
          ))}
        </div>
        {step > 1 && (
          <button
            type="button"
            onClick={goBack}
            className="inline-flex items-center gap-1 text-[12px] font-semibold text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            {t.backStepLabel}
          </button>
        )}
      </div>

      <div className="overflow-y-auto flex-1 px-4 py-4 safe-bottom">
        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div
              key="step-1"
              initial={{ opacity: 0, x: 14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -14 }}
              transition={{ duration: 0.18 }}
              className="space-y-3"
            >
              <h3 className="font-display text-[24px] font-semibold text-[var(--ink-primary)]">
                {t.smartPickerStep1}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                {(['girl', 'boy', 'all'] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => {
                      hapticTap('light');
                      setGender(g);
                      setStep(2);
                    }}
                    className="flex items-center justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-4 text-left text-[15px] font-semibold text-[var(--ink-primary)] transition-colors hover:border-[var(--accent-gold)] active:scale-[0.99]"
                  >
                    <span>{t.genders[g]}</span>
                    <ArrowRight className="h-4 w-4 text-[var(--accent-gold)]" />
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="step-2"
              initial={{ opacity: 0, x: 14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -14 }}
              transition={{ duration: 0.18 }}
              className="space-y-3"
            >
              <h3 className="font-display text-[24px] font-semibold text-[var(--ink-primary)]">
                {t.smartPickerStep2}
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5">
                {CATEGORY_CHOICES.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      hapticTap('light');
                      setCategory(c.id);
                      if (c.id === 'accessories') {
                        setUseFootFilter(false);
                        setStep(4);
                      } else {
                        setStep(3);
                      }
                    }}
                    className="flex items-center gap-2.5 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2.5 text-left transition-colors hover:border-[var(--accent-gold)] active:scale-[0.98]"
                  >
                    <img
                      src={resolveAssetUrl(c.thumb)}
                      alt={t.categories[c.id]}
                      className="h-12 w-12 rounded-xl object-cover bg-[#F6F2EA] shrink-0"
                    />
                    <span className="text-[13.5px] font-semibold text-[var(--ink-primary)]">
                      {t.categories[c.id]}
                    </span>
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div
              key="step-3"
              initial={{ opacity: 0, x: 14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -14 }}
              transition={{ duration: 0.18 }}
              className="space-y-4"
            >
              <h3 className="font-display text-[24px] font-semibold text-[var(--ink-primary)]">
                {t.smartPickerStep3}
              </h3>

              <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-4 space-y-3">
                <div className="flex items-baseline justify-between">
                  <span className="text-[13px] font-medium text-[var(--ink-secondary)]">
                    {t.footLengthLabel}
                  </span>
                  <span className="text-[24px] font-bold tabular-nums">
                    {footCm.toFixed(1)}{' '}
                    <span className="text-[13px] text-[var(--ink-muted)]">{t.cmUnit}</span>
                  </span>
                </div>
                <input
                  type="range"
                  min={10.5}
                  max={24.8}
                  step={0.1}
                  value={footCm}
                  onChange={(e) => setFootCm(Number(e.target.value))}
                  className="woopy-range"
                />
                <div className="flex items-center justify-between text-[12.5px] text-[var(--accent-sage)] font-semibold tabular-nums">
                  <span>
                    {t.recommendedSizeLabel}: {rec.euSize} EU
                  </span>
                  <span>
                    {t.insoleTargetLabel}: {rec.insoleCm} {t.cmUnit}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    hapticTap('medium');
                    saveChildProfile({ footCm, euSize: rec.euSize });
                    setUseFootFilter(true);
                    setStep(4);
                  }}
                  className="w-full rounded-2xl bg-[var(--ink-primary)] py-3.5 text-[14px] font-semibold text-white"
                >
                  {t.showModelsForSize} {rec.euSize} EU
                </button>
                <button
                  type="button"
                  onClick={() => {
                    hapticTap('light');
                    setUseFootFilter(false);
                    setStep(4);
                  }}
                  className="w-full rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-3 text-[13.5px] font-semibold text-[var(--ink-secondary)]"
                >
                  {t.smartPickerSkipFoot}
                </button>
              </div>
            </motion.div>
          )}

          {step === 4 && (
            <motion.div
              key="step-4"
              initial={{ opacity: 0, x: 14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -14 }}
              transition={{ duration: 0.18 }}
              className="space-y-3.5"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-[24px] font-semibold text-[var(--ink-primary)]">
                  {t.smartPickerResultsTitle}
                </h3>
                <button
                  type="button"
                  onClick={restart}
                  className="inline-flex items-center gap-1 text-[12px] font-semibold text-[var(--accent-gold)]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {t.smartPickerRestart}
                </button>
              </div>

              {isFallback && (
                <p className="rounded-xl bg-[var(--bg-linen)] px-3 py-2 text-[12px] text-[var(--ink-secondary)]">
                  {t.smartPickerNoExact}
                </p>
              )}

              <div className="space-y-2.5">
                {matched.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      onClose();
                      onSelectProduct(p);
                    }}
                    className="flex w-full items-center gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2.5 text-left transition-transform active:scale-[0.985]"
                  >
                    <img
                      src={resolveAssetUrl(p.images[0] || '/demo-shoes/papi-sandal-sand.jpg')}
                      alt={pickText(p.titleRu, p.titleUz)}
                      className="h-20 w-16 rounded-xl object-cover bg-[#F6F2EA] shrink-0"
                    />
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="text-[11px] text-[var(--ink-muted)]">
                        {p.line} · {t.categories[p.category]}
                      </div>
                      <div className="text-[14px] font-semibold text-[var(--ink-primary)] truncate">
                        {pickText(p.titleRu, p.titleUz)}
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[14px] font-bold tabular-nums">
                          {formatPrice(p.priceUzs)}
                        </span>
                        <span className="rounded-lg bg-[var(--ink-primary)] px-2.5 py-1 text-[11px] font-semibold text-white">
                          {t.smartPickerOpenModel}
                        </span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionSheet>
  );
}
