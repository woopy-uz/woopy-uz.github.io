import { ArrowUpRight, RotateCcw } from 'lucide-react';
import { useLocale } from '@/context/LocaleContext';
import { resolveAssetUrl } from '@/lib/assets';
import type { CapsuleId } from '@/lib/shopperHelpers';
import { hapticTap } from '@/lib/telegram';

interface EditorialCapsulesProps {
  activeCapsule: CapsuleId | null;
  counts: Record<CapsuleId, number>;
  onSelectCapsule: (capsule: CapsuleId | null) => void;
}

const CAPSULE_SPECS: Array<{
  id: CapsuleId;
  image: string;
  surfaceClass: string;
  badgeClass: string;
}> = [
  {
    id: 'first_steps',
    image: '/demo-shoes/papi-sandal-sand.jpg',
    surfaceClass: 'bg-[linear-gradient(135deg,#FDFBF7_0%,#F4ECE0_100%)]',
    badgeClass: 'bg-[var(--accent-gold-soft)] text-[var(--accent-gold)] border-[var(--accent-gold)]/25',
  },
  {
    id: 'school_teen',
    image: '/demo-shoes/woopy-school-navy.jpg',
    surfaceClass: 'bg-[linear-gradient(135deg,#FBFBF9_0%,#ECEFF2_100%)]',
    badgeClass: 'bg-[var(--accent-sage-soft)] text-[var(--accent-sage)] border-[var(--accent-sage)]/25',
  },
  {
    id: 'tights_socks',
    image: '/demo-shoes/papi-socks-set.jpg',
    surfaceClass: 'bg-[linear-gradient(135deg,#FDFBF8_0%,#F3EBE6_100%)]',
    badgeClass: 'bg-white/90 text-[var(--ink-secondary)] border-[var(--border-hairline)]',
  },
];

export function EditorialCapsules({
  activeCapsule,
  counts,
  onSelectCapsule,
}: EditorialCapsulesProps) {
  const { t } = useLocale();

  return (
    <section
      aria-label={t.capsulesHeading}
      className="px-4 pt-4 md:px-6 md:pt-7 lg:px-8 space-y-2.5 md:space-y-3.5"
    >
      <div className="flex items-baseline justify-between gap-3">
        <div>
          <h2 className="font-display text-[21px] md:text-[26px] font-semibold leading-none text-[var(--ink-primary)]">
            {t.capsulesHeading}
          </h2>
          <p className="mt-1 text-[12px] md:text-[13px] text-[var(--ink-muted)]">
            {t.capsulesSubheading}
          </p>
        </div>

        {activeCapsule && (
          <button
            type="button"
            onClick={() => {
              hapticTap('light');
              onSelectCapsule(null);
            }}
            className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1 text-[11.5px] font-semibold text-[var(--accent-gold)] hover:border-[var(--accent-gold)]"
          >
            <RotateCcw className="h-3 w-3" />
            {t.capsuleResetLabel}
          </button>
        )}
      </div>

      {/* Mobile horizontal swipe cards -> Desktop asymmetric 1.25 / 1 / 1 editorial row */}
      <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1 snap-x snap-mandatory md:grid md:grid-cols-12 md:gap-4 md:overflow-visible md:pb-0">
        {CAPSULE_SPECS.map((spec, idx) => {
          const copy = t.capsules[spec.id];
          const active = activeCapsule === spec.id;
          const colClass = idx === 0 ? 'md:col-span-5' : idx === 1 ? 'md:col-span-4' : 'md:col-span-3';

          return (
            <button
              key={spec.id}
              type="button"
              onClick={() => {
                hapticTap('medium');
                onSelectCapsule(active ? null : spec.id);
              }}
              className={`group relative snap-start shrink-0 w-[262px] sm:w-[290px] md:w-auto ${colClass} flex items-stretch justify-between gap-3 overflow-hidden rounded-[22px] border p-3.5 md:p-4 text-left transition-all ${
                spec.surfaceClass
              } ${
                active
                  ? 'border-[var(--ink-primary)] ring-1 ring-[var(--ink-primary)] shadow-[0_14px_30px_rgba(28,25,23,0.1)]'
                  : 'border-[var(--border-hairline)] hover:border-[var(--accent-gold)] hover:shadow-[0_10px_24px_rgba(28,25,23,0.06)]'
              }`}
            >
              <div className="flex flex-1 flex-col justify-between gap-2.5 min-w-0 z-10">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span
                      className={`inline-flex rounded-full border px-2 py-0.5 text-[10.5px] font-semibold tabular-nums ${spec.badgeClass}`}
                    >
                      {copy.badge}
                    </span>
                    <span className="text-[11px] font-medium text-[var(--ink-muted)] tabular-nums">
                      {counts[spec.id]} {t.modelsCountLabel}
                    </span>
                  </div>
                  <h3 className="font-display text-[21px] md:text-[23px] font-semibold leading-[1.08] text-[var(--ink-primary)]">
                    {copy.title}
                  </h3>
                  <p className="text-[11.5px] md:text-[12px] leading-snug text-[var(--ink-secondary)] line-clamp-2">
                    {copy.subtitle}
                  </p>
                </div>

                <span
                  className={`inline-flex w-fit items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    active
                      ? 'bg-[var(--ink-primary)] text-white'
                      : 'bg-white/90 text-[var(--ink-primary)] border border-[var(--border-hairline)] group-hover:bg-[var(--ink-primary)] group-hover:text-white group-hover:border-[var(--ink-primary)]'
                  }`}
                >
                  {copy.cta}
                  <ArrowUpRight className="h-3 w-3" />
                </span>
              </div>

              <div className="relative w-[84px] sm:w-[92px] md:w-[98px] shrink-0 self-center aspect-[3/3.8] overflow-hidden rounded-2xl border border-white/80 bg-[#F6F2EA] shadow-[0_8px_18px_rgba(28,25,23,0.08)]">
                <img
                  src={resolveAssetUrl(spec.image)}
                  alt={copy.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-400 group-hover:scale-105"
                />
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
