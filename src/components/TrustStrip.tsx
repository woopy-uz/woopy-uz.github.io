import { RefreshCw, ShieldCheck, Sparkles, Truck } from 'lucide-react';
import { useLocale } from '@/context/LocaleContext';

const TRUST_ICONS = [Sparkles, Truck, ShieldCheck, RefreshCw];

export function TrustStrip() {
  const { t } = useLocale();

  return (
    <section className="px-4 pt-6 pb-2 md:px-6 md:pt-10 lg:px-8">
      <div className="rounded-[26px] md:rounded-[30px] bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-4 md:p-6 lg:p-7 shadow-[0_8px_24px_rgba(28,25,23,0.03)]">
        <div className="flex items-center justify-between mb-3 md:mb-5">
          <h2 className="font-display text-[20px] md:text-[26px] font-semibold text-[var(--ink-primary)]">
            {t.trustSectionTitle}
          </h2>
          <span className="rounded-full bg-[var(--accent-gold-soft)] px-2.5 md:px-3 py-0.5 md:py-1 text-[10.5px] md:text-[11.5px] font-semibold text-[var(--accent-gold)]">
            Türkiye
          </span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 md:gap-4">
          {t.trustItems.map((item, idx) => {
            const Icon = TRUST_ICONS[idx % TRUST_ICONS.length];
            return (
              <div
                key={item.title}
                className="rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] p-3 md:p-4 space-y-1.5 md:space-y-2"
              >
                <div className="flex h-8 w-8 md:h-9 md:w-9 items-center justify-center rounded-xl bg-white border border-[var(--border-hairline)] text-[var(--accent-sage)]">
                  <Icon className="h-4 w-4 md:h-4.5 md:w-4.5" />
                </div>
                <div className="text-[12.5px] md:text-[14px] font-semibold leading-snug text-[var(--ink-primary)]">
                  {item.title}
                </div>
                <p className="text-[11px] md:text-[12.5px] leading-relaxed text-[var(--ink-muted)]">
                  {item.subtitle}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
