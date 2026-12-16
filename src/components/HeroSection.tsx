import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, Image as ImageIcon, Instagram, Layers, Ruler, Sparkles, Wand2 } from 'lucide-react';
import type { Product, ShoeCategory } from '@shared/types';
import { useLocale } from '@/context/LocaleContext';
import type { AttributionState } from '@/lib/attribution';
import { getExplodedImageForSlug } from '@/lib/explodedViews';
import { getAmbientAura } from '@/lib/shopperHelpers';
import { hapticTap } from '@/lib/telegram';
import { OrthoPhotoStage } from './OrthoPhotoStage';
import { ExplodedLayersViewer } from './ExplodedLayersViewer';

interface StageShowcasePreset {
  category: ShoeCategory;
  slug: string;
  image: string;
}

const MOOD_PRESETS: StageShowcasePreset[] = [
  { category: 'sandals', slug: 'papi-sandal-sand', image: '/demo-shoes/papi-sandal-sand.jpg' },
  { category: 'sneakers', slug: 'woopy-sneaker-ivory', image: '/demo-shoes/woopy-sneaker-ivory.jpg' },
  { category: 'winter', slug: 'woopy-winter-espresso', image: '/demo-shoes/woopy-winter-espresso.jpg' },
  { category: 'accessories', slug: 'woopy-insole-ortho', image: '/demo-shoes/woopy-insole-ortho.jpg' },
];

const STAGE_CATEGORIES: StageShowcasePreset[] = [
  { category: 'sandals', slug: 'papi-sandal-sand', image: '/demo-shoes/papi-sandal-sand.jpg' },
  { category: 'sneakers', slug: 'woopy-sneaker-ivory', image: '/demo-shoes/woopy-sneaker-ivory.jpg' },
  { category: 'shoes', slug: 'woopy-school-navy', image: '/demo-shoes/woopy-school-navy.jpg' },
  { category: 'demi', slug: 'woopy-demi-cognac', image: '/demo-shoes/woopy-demi-cognac.jpg' },
  { category: 'winter', slug: 'woopy-winter-espresso', image: '/demo-shoes/woopy-winter-espresso.jpg' },
  { category: 'tights_socks', slug: 'papi-tights-cream', image: '/demo-shoes/papi-socks-set.jpg' },
  { category: 'accessories', slug: 'woopy-insole-ortho', image: '/demo-shoes/woopy-insole-ortho.jpg' },
];

function categoryToMoodIdx(cat: ShoeCategory): number {
  if (cat === 'sandals') return 0;
  if (cat === 'sneakers' || cat === 'shoes' || cat === 'demi') return 1;
  if (cat === 'winter') return 2;
  return 3;
}

interface HeroSectionProps {
  attribution: AttributionState;
  activeCategory: 'all' | ShoeCategory;
  products: Product[];
  onOpenSizeFinder: () => void;
  onOpenSmartPicker: () => void;
  onOpenProduct: (product: Product) => void;
}

export function HeroSection({
  attribution,
  activeCategory,
  products,
  onOpenSizeFinder,
  onOpenSmartPicker,
  onOpenProduct,
}: HeroSectionProps) {
  const { t, formatPrice, pickText } = useLocale();
  const [moodIdx, setMoodIdx] = useState(0);
  const [manualOverride, setManualOverride] = useState<ShoeCategory | null>(null);
  const [pinActive, setPinActive] = useState(false);
  const [layersMode, setLayersMode] = useState(false);
  const [spotlight, setSpotlight] = useState({ x: 50, y: 20 });

  useEffect(() => {
    if (activeCategory !== 'all') {
      setManualOverride(activeCategory);
      setMoodIdx(categoryToMoodIdx(activeCategory));
    } else {
      setManualOverride(null);
    }
  }, [activeCategory]);

  // Pause auto-cycling while the shopper is inspecting an orthopedic pin, viewing exploded layers, or picked a category
  useEffect(() => {
    if (pinActive || layersMode || manualOverride !== null) return;
    const id = window.setInterval(() => {
      setMoodIdx((prev) => (prev + 1) % MOOD_PRESETS.length);
    }, 4800);
    return () => window.clearInterval(id);
  }, [pinActive, layersMode, manualOverride]);

  const handlePinActiveChange = useCallback((active: boolean) => {
    setPinActive(active);
  }, []);

  const moodPreset = MOOD_PRESETS[moodIdx];
  const stageSpec =
    manualOverride !== null
      ? STAGE_CATEGORIES.find((s) => s.category === manualOverride) ?? STAGE_CATEGORIES[0]
      : moodPreset;

  const matchedProduct =
    products.find((p) => p.slug === stageSpec.slug) ??
    products.find((p) => p.category === stageSpec.category) ??
    null;

  const explodedHeroImage = getExplodedImageForSlug(matchedProduct?.slug ?? stageSpec.slug);
  const showLayersNow = layersMode && Boolean(explodedHeroImage);

  useEffect(() => {
    if (!explodedHeroImage && layersMode) {
      setLayersMode(false);
    }
  }, [explodedHeroImage, layersMode]);

  const ambientAura = getAmbientAura(matchedProduct?.slug ?? stageSpec.slug, stageSpec.category);

  const handleCycleWord = () => {
    hapticTap('medium');
    const next = (moodIdx + 1) % MOOD_PRESETS.length;
    setMoodIdx(next);
    setManualOverride(null);
  };

  const interactiveWord = t.heroInteractiveWords[moodIdx];

  return (
    <section className="px-4 pt-2.5 md:px-6 md:pt-4 lg:px-8">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 280, damping: 28 }}
        onPointerMove={(e) => {
          if (e.pointerType === 'touch') return;
          const r = e.currentTarget.getBoundingClientRect();
          setSpotlight({
            x: ((e.clientX - r.left) / r.width) * 100,
            y: ((e.clientY - r.top) / r.height) * 100,
          });
        }}
        className="relative overflow-hidden rounded-[28px] md:rounded-[34px] bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-4 md:p-7 lg:p-9 shadow-[0_10px_34px_rgba(28,25,23,0.05)]"
      >
        {/* Dynamic Ambient Leather Aura reacting to the active model */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-all duration-700"
          style={{
            background: `radial-gradient(circle 340px at ${spotlight.x}% ${spotlight.y}%, ${ambientAura}, transparent 72%)`,
          }}
        />

        {/* Responsive editorial layout: 1-column stack on mobile, 2-column flagship split on tablet/laptop/PC */}
        <div className="relative z-10 grid grid-cols-1 gap-3.5 md:grid-cols-[1.08fr_0.92fr] lg:grid-cols-[1.12fr_0.88fr] md:gap-x-8 lg:gap-x-12 md:gap-y-5 md:items-center">
          {/* Column 1, Row 1: Top bar + Kinetic Editorial Headline */}
          <div className="min-w-0 space-y-3.5 md:space-y-4 md:col-start-1 md:row-start-1 md:self-end">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 flex-wrap">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.95 }}
                  onClick={() => {
                    hapticTap('medium');
                    onOpenSmartPicker();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[var(--ink-primary)] px-3 py-1.5 md:px-3.5 md:py-1.5 text-[11.5px] md:text-[12px] font-semibold text-white shadow-xs hover:opacity-95 transition-opacity"
                >
                  <Wand2 className="h-3.5 w-3.5 text-[#E6C57A]" />
                  {t.heroBadgeLabel}
                  <ArrowUpRight className="h-3 w-3 text-white/75" />
                </motion.button>

                {attribution.source === 'instagram' && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-gold-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--accent-gold)]">
                    <Instagram className="h-3 w-3" />
                    Instagram
                  </span>
                )}
              </div>

              <span className="text-[11px] md:text-[12px] font-semibold text-[var(--ink-muted)] tabular-nums">
                Woopy · Papi
              </span>
            </div>

            <div className="space-y-1.5 md:space-y-2.5">
              <h1 className="font-display text-[34px] md:text-[42px] lg:text-[52px] leading-[1.05] font-semibold tracking-[-0.01em] text-[var(--ink-primary)]">
                <span className="block">{t.heroInteractivePrefix}</span>
                <span className="mt-1 md:mt-1.5 inline-flex items-center gap-2 flex-wrap">
                  <motion.button
                    type="button"
                    onClick={handleCycleWord}
                    whileTap={{ scale: 0.96 }}
                    whileHover={{ y: -1 }}
                    className="group relative inline-flex items-center gap-1.5 rounded-2xl bg-[linear-gradient(120deg,#F7EFE0_0%,#F1E3C6_100%)] px-3.5 md:px-4 py-0.5 border border-[var(--accent-gold)]/45 text-[var(--ink-primary)] italic shadow-[0_2px_10px_rgba(181,142,67,0.16)]"
                  >
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.span
                        key={interactiveWord}
                        initial={{ y: 12, opacity: 0, filter: 'blur(3px)' }}
                        animate={{ y: 0, opacity: 1, filter: 'blur(0px)' }}
                        exit={{ y: -12, opacity: 0, filter: 'blur(3px)' }}
                        transition={{ type: 'spring', stiffness: 360, damping: 26 }}
                        className="inline-block text-[#7E5D1E]"
                      >
                        {interactiveWord}
                      </motion.span>
                    </AnimatePresence>
                    <Sparkles className="h-4 w-4 md:h-5 md:w-5 text-[var(--accent-gold)] transition-transform group-hover:rotate-12" />
                  </motion.button>
                  <span className="font-sans text-[11px] md:text-[12px] font-medium text-[var(--ink-muted)] not-italic">
                    {t.heroInteractiveTapHint}
                  </span>
                </span>
              </h1>

              <p className="text-[12.5px] md:text-[14.5px] lg:text-[15.5px] leading-relaxed text-[var(--ink-muted)] max-w-[500px]">
                {t.heroSubheading}
              </p>
            </div>
          </div>

          {/* Column 2 (spans 2 rows on tablet/desktop): Interactive Photorealistic Lookbook / Exploded Layers Stage */}
          <div className="relative min-w-0 md:col-start-2 md:row-start-1 md:row-span-2">
            {explodedHeroImage && (
              <div className="absolute top-3 left-3 z-30 inline-flex items-center rounded-full bg-white/92 backdrop-blur-md p-0.5 border border-[var(--border-hairline)] shadow-xs">
                <button
                  type="button"
                  onClick={() => {
                    hapticTap('light');
                    setLayersMode(false);
                  }}
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    !showLayersNow
                      ? 'bg-[var(--ink-primary)] text-white'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  <ImageIcon className="h-3 w-3" />
                  {t.viewPhotoTab}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    hapticTap('light');
                    setLayersMode(true);
                  }}
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    showLayersNow
                      ? 'bg-[var(--ink-primary)] text-white'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  <Layers className="h-3 w-3" />
                  {t.viewLayersTab}
                </button>
              </div>
            )}

            {showLayersNow && explodedHeroImage ? (
              <div className="overflow-hidden rounded-[22px] border border-[var(--border-hairline)] bg-[#F6F2EA]">
                <ExplodedLayersViewer
                  assembledImage={matchedProduct?.images[0] ?? stageSpec.image}
                  explodedImage={explodedHeroImage}
                  alt={matchedProduct ? pickText(matchedProduct.titleRu, matchedProduct.titleUz) : 'Woopy Papi'}
                  upperMaterial={
                    matchedProduct
                      ? pickText(matchedProduct.upperMaterialRu, matchedProduct.upperMaterialUz)
                      : undefined
                  }
                  liningMaterial={
                    matchedProduct
                      ? pickText(matchedProduct.liningMaterialRu, matchedProduct.liningMaterialUz)
                      : undefined
                  }
                  isWinter={stageSpec.category === 'winter'}
                  heightClass="h-[276px] md:h-[370px] lg:h-[430px]"
                  compact={true}
                />
              </div>
            ) : (
              <OrthoPhotoStage
                image={matchedProduct?.images[0] ?? stageSpec.image}
                alt={matchedProduct ? pickText(matchedProduct.titleRu, matchedProduct.titleUz) : 'Woopy Papi'}
                heightClass="h-[256px] md:h-[370px] lg:h-[430px]"
                showPins={stageSpec.category !== 'accessories' && stageSpec.category !== 'tights_socks'}
                ambientColor={ambientAura}
                onActivePinChange={handlePinActiveChange}
                showcaseLabel={
                  matchedProduct ? pickText(matchedProduct.titleRu, matchedProduct.titleUz) : undefined
                }
                showcasePrice={matchedProduct ? formatPrice(matchedProduct.priceUzs) : undefined}
                onOpenShowcaseModel={matchedProduct ? () => onOpenProduct(matchedProduct) : undefined}
              />
            )}
          </div>

          {/* Column 1, Row 2: Quick Showcase Switcher Pills + Dual Boutique CTA Row */}
          <div className="min-w-0 space-y-3.5 md:space-y-4 md:col-start-1 md:row-start-2 md:self-start">
            <div className="flex flex-wrap items-center gap-1.5">
              {STAGE_CATEGORIES.map((sc) => {
                const active = stageSpec.category === sc.category;
                return (
                  <button
                    key={sc.category}
                    type="button"
                    onClick={() => {
                      hapticTap('light');
                      setManualOverride(sc.category);
                      setMoodIdx(categoryToMoodIdx(sc.category));
                    }}
                    className={`shrink-0 rounded-full px-2.5 md:px-3 py-1 md:py-1.5 text-[11.5px] md:text-[12px] font-semibold border transition-colors ${
                      active
                        ? 'border-[var(--accent-gold)] bg-[var(--accent-gold-soft)] text-[var(--ink-primary)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--ink-muted)] hover:border-[var(--accent-gold)]/50'
                    }`}
                  >
                    {t.categories[sc.category]}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-[1.25fr_0.9fr] md:max-w-[460px] gap-2 md:gap-3 pt-0.5">
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={onOpenSizeFinder}
                className="flex items-center justify-center gap-1.5 rounded-2xl bg-[var(--ink-primary)] py-3 md:py-3.5 px-3 md:px-4 text-[12.5px] md:text-[13.5px] font-semibold text-white hover:opacity-95 transition-opacity"
              >
                <Ruler className="h-4 w-4 text-[#E5C887] shrink-0" />
                <span className="truncate">{t.heroCtaSize}</span>
              </motion.button>

              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => {
                  hapticTap('medium');
                  onOpenSmartPicker();
                }}
                className="flex items-center justify-center gap-1.5 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] py-3 md:py-3.5 px-3 md:px-4 text-[12.5px] md:text-[13.5px] font-semibold text-[var(--ink-primary)] hover:border-[var(--accent-gold)] transition-colors"
              >
                <Wand2 className="h-4 w-4 text-[var(--accent-gold)] shrink-0" />
                <span className="truncate">{t.smartPickerCta}</span>
              </motion.button>
            </div>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
