import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronDown, Ruler } from 'lucide-react';
import { useLocale } from '@/context/LocaleContext';
import { hapticTap } from '@/lib/telegram';

interface FaqAccordionProps {
  onOpenSizeFinder: () => void;
}

export function FaqAccordion({ onOpenSizeFinder }: FaqAccordionProps) {
  const { t } = useLocale();
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section
      aria-label={t.faqTitle}
      className="px-4 pt-5 pb-4 md:px-6 md:pt-8 md:pb-6 lg:px-8"
    >
      <div className="rounded-[26px] md:rounded-[30px] bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-4 md:p-6 lg:p-7 shadow-[0_8px_24px_rgba(28,25,23,0.03)]">
        <div className="mb-3.5 md:mb-5">
          <h2 className="font-display text-[21px] md:text-[26px] font-semibold text-[var(--ink-primary)]">
            {t.faqTitle}
          </h2>
          <p className="mt-0.5 text-[12px] md:text-[13px] text-[var(--ink-muted)]">
            {t.faqSubtitle}
          </p>
        </div>

        <div className="divide-y divide-[var(--border-hairline)]">
          {t.faqItems.map((item, idx) => {
            const expanded = openIdx === idx;
            return (
              <div key={item.q} className="py-2.5 md:py-3 first:pt-0 last:pb-0">
                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() => {
                    hapticTap('light');
                    setOpenIdx(expanded ? null : idx);
                  }}
                  className="flex w-full items-center justify-between gap-3 text-left py-1"
                >
                  <span className="text-[13.5px] md:text-[14.5px] font-semibold text-[var(--ink-primary)] leading-snug">
                    {item.q}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[var(--accent-gold)] transition-transform duration-200 ${
                      expanded ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                <AnimatePresence initial={false}>
                  {expanded && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden"
                    >
                      <div className="pt-1.5 pb-1 pr-6 space-y-2.5 text-[12.5px] md:text-[13.5px] leading-relaxed text-[var(--ink-secondary)]">
                        <p>{item.a}</p>
                        {item.hasSizeFinderCta && (
                          <button
                            type="button"
                            onClick={() => {
                              hapticTap('medium');
                              onOpenSizeFinder();
                            }}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-sage-soft)] border border-[var(--accent-sage)]/25 px-3 py-1.5 text-[12px] font-semibold text-[var(--accent-sage)] hover:bg-[var(--accent-sage)] hover:text-white transition-colors"
                          >
                            <Ruler className="h-3.5 w-3.5" />
                            {t.faqOpenSizeFinder}
                          </button>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
