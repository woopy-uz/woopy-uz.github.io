import { useState } from 'react';
import { Instagram, Phone, Send } from 'lucide-react';
import type { Order, OrderStatus } from '@shared/types';
import { api } from '@/lib/api';
import { buildTelegramUrl } from '@/lib/attribution';

const STATUS_LABELS: Record<OrderStatus, string> = {
  new: 'Новый',
  confirmed: 'Подтверждён',
  delivery: 'В доставке',
  completed: 'Выполнен',
  cancelled: 'Отменён',
};

const STATUS_COLORS: Record<OrderStatus, string> = {
  new: 'bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]',
  confirmed: 'bg-blue-50 text-blue-700',
  delivery: 'bg-amber-50 text-amber-800',
  completed: 'bg-[var(--accent-sage-soft)] text-[var(--accent-sage)]',
  cancelled: 'bg-[var(--accent-alert-soft)] text-[var(--accent-alert)]',
};

const DELIVERY_LABELS: Record<Order['deliveryType'], string> = {
  tashkent_courier: 'Курьер (Ташкент)',
  pickup: 'Самовывоз',
  regions: 'Регионы',
};

interface OrdersManagerProps {
  orders: Order[];
  onRefresh: () => void;
}

export function OrdersManager({ orders, onRefresh }: OrdersManagerProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const visible =
    statusFilter === 'all' ? orders : orders.filter((o) => o.status === statusFilter);

  const changeStatus = async (order: Order, next: OrderStatus) => {
    setBusyId(order.id);
    setError(null);
    try {
      await api.adminUpdateOrderStatus(order.id, next);
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка обновления статуса');
    } finally {
      setBusyId(null);
    }
  };

  const formatUzs = (val: number) => `${val.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} сум`;

  return (
    <div className="space-y-3">
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {(['all', 'new', 'confirmed', 'delivery', 'completed', 'cancelled'] as const).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`shrink-0 rounded-full px-3 py-1.5 text-[12px] font-semibold border ${
              statusFilter === st
                ? 'border-[var(--ink-primary)] bg-[var(--ink-primary)] text-white'
                : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-secondary)]'
            }`}
          >
            {st === 'all' ? `Все (${orders.length})` : STATUS_LABELS[st]}
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded-xl bg-[var(--accent-alert-soft)] p-3 text-[13px] text-[var(--accent-alert)]">
          {error}
        </div>
      )}

      {visible.length === 0 ? (
        <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-8 text-center text-[13.5px] text-[var(--ink-muted)]">
          Заказов в этом статусе пока нет
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
          {visible.map((order) => (
            <div
              key={order.id}
              className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-3.5 space-y-3 text-[13px]"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-[15px] tabular-nums">#{order.orderNumber}</span>
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${STATUS_COLORS[order.status]}`}>
                      {STATUS_LABELS[order.status]}
                    </span>
                    {order.source === 'instagram' && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-pink-50 px-2 py-0.5 text-[11px] font-semibold text-pink-700">
                        <Instagram className="h-3 w-3" /> Instagram
                      </span>
                    )}
                    {order.source === 'telegram_miniapp' && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-700">
                        <Send className="h-3 w-3" /> Telegram
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 text-[11.5px] text-[var(--ink-muted)] tabular-nums">
                    {order.createdAt} · {order.locale.toUpperCase()}
                    {order.utm.utm_campaign ? ` · ${order.utm.utm_campaign}` : ''}
                  </div>
                </div>
                <span className="font-bold text-[15px] tabular-nums shrink-0">
                  {formatUzs(order.totalUzs)}
                </span>
              </div>

              <div className="rounded-xl bg-[var(--bg-canvas)] p-2.5 space-y-1">
                <div className="font-semibold text-[var(--ink-primary)]">
                  {order.customerName} ·{' '}
                  <a href={`tel:${order.customerPhone.replace(/\s+/g, '')}`} className="underline tabular-nums">
                    {order.customerPhone}
                  </a>
                </div>
                <div className="text-[12px] text-[var(--ink-secondary)]">
                  {DELIVERY_LABELS[order.deliveryType]}
                  {order.deliveryAddress ? ` — ${order.deliveryAddress}` : ''}
                </div>
                {order.tryOnExtraSize && (
                  <div className="text-[12px] font-semibold text-[var(--accent-gold)]">
                    + Примерка соседнего размера
                  </div>
                )}
                {order.footLengthCm && (
                  <div className="text-[12px] text-[var(--ink-secondary)]">
                    Стопа ребёнка: {order.footLengthCm} см
                  </div>
                )}
                {order.comment && (
                  <div className="text-[12px] text-[var(--ink-muted)] italic">«{order.comment}»</div>
                )}
              </div>

              <div className="space-y-1 text-[12.5px]">
                {order.items.map((it) => (
                  <div key={it.id} className="flex justify-between gap-2">
                    <span>
                      {it.title} ({it.sku}) ·{' '}
                      <strong>{it.euSize === 0 ? 'Универсальный' : `${it.euSize} EU`}</strong> ×{' '}
                      {it.qty}
                    </span>
                    <span className="tabular-nums font-medium shrink-0 whitespace-nowrap">{formatUzs(it.priceUzs * it.qty)}</span>
                  </div>
                ))}
              </div>

              <div className="flex items-center gap-2 pt-1 border-t border-[var(--border-hairline)]">
                <select
                  disabled={busyId === order.id}
                  value={order.status}
                  onChange={(e) => void changeStatus(order, e.target.value as OrderStatus)}
                  className="flex-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-[12.5px] font-semibold"
                >
                  {(Object.keys(STATUS_LABELS) as OrderStatus[]).map((st) => (
                    <option key={st} value={st}>
                      {STATUS_LABELS[st]}
                    </option>
                  ))}
                </select>

                <a
                  href={`tel:${order.customerPhone.replace(/\s+/g, '')}`}
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--ink-primary)]"
                  title="Позвонить"
                >
                  <Phone className="h-4 w-4" />
                </a>

                {order.telegramUsername && (
                  <a
                    href={buildTelegramUrl(order.telegramUsername)}
                    target="_blank"
                    rel="noreferrer"
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[#229ED9]"
                    title={order.telegramUsername}
                  >
                    <Send className="h-4 w-4" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
