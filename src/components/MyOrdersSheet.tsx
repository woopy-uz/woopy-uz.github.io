import { Package, Send, X } from 'lucide-react';
import type { StoreSettings } from '@shared/types';
import { useLocale } from '@/context/LocaleContext';
import { useShopper } from '@/context/ShopperContext';
import { buildTelegramUrl } from '@/lib/attribution';
import { MotionSheet } from './MotionSheet';

interface MyOrdersSheetProps {
  open: boolean;
  settings: StoreSettings | null;
  onClose: () => void;
}

export function MyOrdersSheet({ open, settings, onClose }: MyOrdersSheetProps) {
  const { locale, t, formatPrice } = useLocale();
  const { savedOrders } = useShopper();

  return (
    <MotionSheet
      open={open}
      onClose={onClose}
      desktopVariant="modal"
      desktopWidthClass="md:max-w-[560px]"
      ariaLabel={t.myOrdersTitle}
    >
      <div className="flex items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] px-5 pt-6 pb-3.5">
        <div className="flex items-center gap-2">
          <Package className="h-4.5 w-4.5 text-[var(--accent-gold)]" />
          <h2 className="font-display text-[22px] font-semibold text-[var(--ink-primary)]">
            {t.myOrdersTitle}
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--bg-canvas)] text-[var(--ink-primary)]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="overflow-y-auto px-5 py-4 space-y-3">
        {savedOrders.length === 0 ? (
          <div className="py-10 text-center space-y-2.5">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-white border border-[var(--border-hairline)] text-[var(--ink-muted)]">
              <Package className="h-6 w-6" />
            </div>
            <p className="text-[13.5px] text-[var(--ink-muted)] max-w-[260px] mx-auto">
              {t.myOrdersEmpty}
            </p>
          </div>
        ) : (
          savedOrders.map((order) => {
            const dateStr = order.createdAt
              ? new Date(order.createdAt).toLocaleDateString(locale === 'ru' ? 'ru-RU' : 'uz-UZ', {
                  day: '2-digit',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : '';
            const followUpText =
              locale === 'ru'
                ? `Здравствуйте! Хочу уточнить статус заказа ${order.orderNumber} (${formatPrice(order.totalUzs)}).`
                : `Assalomu alaykum! ${order.orderNumber} buyurtma holatini bilmoqchi edim (${formatPrice(order.totalUzs)}).`;

            return (
              <div
                key={order.orderNumber}
                className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-3.5 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-[14px] font-bold text-[var(--ink-primary)] tabular-nums">
                      {order.orderNumber}
                    </div>
                    {dateStr && (
                      <div className="text-[11px] text-[var(--ink-muted)]">{dateStr}</div>
                    )}
                  </div>
                  <span className="rounded-full bg-[var(--accent-sage-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent-sage)]">
                    {t.orderStatuses[order.status] ?? order.status}
                  </span>
                </div>

                <div className="space-y-1 border-t border-[var(--border-hairline)] pt-2">
                  {order.items.map((item, idx) => (
                    <div
                      key={`${order.orderNumber}-${idx}`}
                      className="flex items-baseline justify-between gap-2 text-[12.5px]"
                    >
                      <span className="text-[var(--ink-secondary)] min-w-0 truncate">
                        {item.title} · {item.euSize === 0 ? t.oneSizeLabel : `${item.euSize} ${t.sizeShort}`} × {item.qty}
                      </span>
                      <span className="shrink-0 whitespace-nowrap font-semibold text-[var(--ink-primary)] tabular-nums">
                        {formatPrice(item.priceUzs * item.qty)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between border-t border-[var(--border-hairline)] pt-2 text-[13px]">
                  <span className="text-[var(--ink-muted)]">
                    {t.deliveryOptions[order.deliveryType]}
                  </span>
                  <span className="font-bold text-[var(--ink-primary)] tabular-nums">
                    {formatPrice(order.totalUzs)}
                  </span>
                </div>

                {settings && (
                  <a
                    href={buildTelegramUrl(settings.telegramManager, followUpText)}
                    target="_blank"
                    rel="noreferrer"
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] py-2 text-[12px] font-semibold text-[var(--ink-primary)]"
                  >
                    <Send className="h-3.5 w-3.5 text-[var(--accent-sage)]" />
                    {t.askInTelegram}
                  </a>
                )}
              </div>
            );
          })
        )}
      </div>
    </MotionSheet>
  );
}
