import { ArrowRight, Clock, Instagram, MapPin, Phone, Ruler, Send, X } from 'lucide-react';
import type { StoreSettings } from '@shared/types';
import { useLocale } from '@/context/LocaleContext';
import { buildInstagramDirectUrl, buildTelegramUrl } from '@/lib/attribution';
import { MotionSheet } from './MotionSheet';

interface ContactSheetProps {
  open: boolean;
  settings: StoreSettings | null;
  onClose: () => void;
  onOpenSizeChart: () => void;
}

export function ContactSheet({ open, settings, onClose, onOpenSizeChart }: ContactSheetProps) {
  const { t, pickText } = useLocale();

  const ig = settings?.instagramHandle ?? '@woopy.uz';
  const tg = settings?.telegramManager ?? '@woopypapi_manager';
  const phone = settings?.phone ?? '+998 90 000 00 00';
  const address = settings ? pickText(settings.addressRu, settings.addressUz) : '';
  const hours = settings ? pickText(settings.workingHoursRu, settings.workingHoursUz) : '';

  return (
    <MotionSheet
      open={open}
      onClose={onClose}
      maxHeightClass="max-h-[88dvh]"
      desktopVariant="modal"
      desktopWidthClass="md:max-w-[520px]"
      ariaLabel={t.contactSheetTitle}
    >
      <div className="flex items-center justify-between px-4 pt-5 pb-3.5 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        <h2 className="font-display text-[22px] font-semibold text-[var(--ink-primary)]">
          {t.contactSheetTitle}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--bg-linen)] text-[var(--ink-primary)]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="p-4 space-y-4 safe-bottom overflow-y-auto">
        <p className="text-[13.5px] text-[var(--ink-secondary)] leading-relaxed">
          {t.contactSheetSubtitle}
        </p>

        {/* Quick Size Chart 18-39 EU access */}
        <button
          type="button"
          onClick={() => {
            onClose();
            onOpenSizeChart();
          }}
          className="flex w-full items-center justify-between gap-3 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] px-4 py-3.5 text-left transition-transform active:scale-[0.99] hover:border-[var(--accent-gold)]"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]">
              <Ruler className="h-4.5 w-4.5" />
            </div>
            <div>
              <div className="text-[13.5px] font-semibold text-[var(--ink-primary)]">
                {t.sizeChartFooterBtn}
              </div>
              <div className="text-[11.5px] text-[var(--ink-muted)]">
                {t.sizeFinderTitle}
              </div>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-[var(--ink-muted)] shrink-0" />
        </button>

        <div className="grid grid-cols-2 gap-2.5">
          <a
            href={buildInstagramDirectUrl(ig)}
            target="_blank"
            rel="noreferrer"
            className="flex flex-col items-start gap-1.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-3.5"
          >
            <Instagram className="h-5 w-5 text-[#C13584]" />
            <span className="text-[13px] font-semibold text-[var(--ink-primary)]">
              {t.openInstagram}
            </span>
            <span className="text-[12px] text-[var(--ink-muted)] truncate w-full">{ig}</span>
          </a>

          <a
            href={buildTelegramUrl(tg)}
            target="_blank"
            rel="noreferrer"
            className="flex flex-col items-start gap-1.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-3.5"
          >
            <Send className="h-5 w-5 text-[#229ED9]" />
            <span className="text-[13px] font-semibold text-[var(--ink-primary)]">
              {t.openTelegram}
            </span>
            <span className="text-[12px] text-[var(--ink-muted)] truncate w-full">{tg}</span>
          </a>
        </div>

        <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] divide-y divide-[var(--border-hairline)] text-[13px]">
          <a href={`tel:${phone.replace(/\s+/g, '')}`} className="flex items-center gap-3 p-3.5">
            <Phone className="h-4 w-4 text-[var(--accent-gold)] shrink-0" />
            <span className="font-semibold text-[var(--ink-primary)] tabular-nums">{phone}</span>
            <span className="ml-auto text-[12px] text-[var(--accent-gold)] font-semibold">
              {t.callBoutique}
            </span>
          </a>
          {address && (
            <div className="flex items-start gap-3 p-3.5">
              <MapPin className="h-4 w-4 text-[var(--accent-gold)] shrink-0 mt-0.5" />
              <div>
                <div className="text-[11px] text-[var(--ink-muted)]">{t.boutiqueAddressLabel}</div>
                <div className="text-[var(--ink-primary)]">{address}</div>
              </div>
            </div>
          )}
          {hours && (
            <div className="flex items-start gap-3 p-3.5">
              <Clock className="h-4 w-4 text-[var(--accent-gold)] shrink-0 mt-0.5" />
              <div>
                <div className="text-[11px] text-[var(--ink-muted)]">{t.workingHoursLabel}</div>
                <div className="text-[var(--ink-primary)]">{hours}</div>
              </div>
            </div>
          )}
        </div>
      </div>
    </MotionSheet>
  );
}
