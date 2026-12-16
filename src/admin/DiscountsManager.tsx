import { useMemo, useState } from 'react';
import { Check, Percent, RotateCcw, Search, Tag } from 'lucide-react';
import {
  applyDiscountToBasePrice,
  getDiscountInfo,
  type DiscountMode,
} from '@shared/discount';
import type { Product } from '@shared/types';
import { api } from '@/lib/api';

interface DiscountsManagerProps {
  products: Product[];
  onUpdated: (product: Product) => void;
}

const formatUzs = (val: number) => `${val.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} сум`;

const PERCENT_PRESETS = [5, 10, 15, 20, 30];
const AMOUNT_PRESETS = [20000, 50000, 100000];

interface ProductDiscountRowProps {
  product: Product;
  onUpdated: (product: Product) => void;
}

function ProductDiscountRow({ product, onUpdated }: ProductDiscountRowProps) {
  const currentInfo = getDiscountInfo(product.priceUzs, product.oldPriceUzs);
  const basePrice = currentInfo.originalPriceUzs;

  const [mode, setMode] = useState<DiscountMode>('percent');
  const [rawValue, setRawValue] = useState<string>(() =>
    currentInfo.hasDiscount ? String(currentInfo.percentOff) : '',
  );
  const [saving, setSaving] = useState(false);
  const [savedFlash, setSavedFlash] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const numericVal = Number(rawValue.replace(/\s+/g, ''));
  const preview = applyDiscountToBasePrice(
    basePrice,
    mode,
    Number.isFinite(numericVal) ? numericVal : 0,
  );

  const handleModeSwitch = (nextMode: DiscountMode) => {
    if (nextMode === mode) return;
    setMode(nextMode);
    if (currentInfo.hasDiscount) {
      setRawValue(
        nextMode === 'percent'
          ? String(currentInfo.percentOff)
          : String(currentInfo.savingsUzs),
      );
    } else {
      setRawValue('');
    }
  };

  const handleApply = async () => {
    if (!Number.isFinite(numericVal) || numericVal <= 0) {
      setError(mode === 'percent' ? 'Укажите процент скидки (например, 15)' : 'Укажите сумму скидки в сумах');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const { product: updated } = await api.adminPatchDiscount(
        product.id,
        preview.priceUzs,
        preview.oldPriceUzs,
      );
      onUpdated(updated);
      setSavedFlash(true);
      window.setTimeout(() => setSavedFlash(false), 1800);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось применить скидку');
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async () => {
    setSaving(true);
    setError(null);
    try {
      const { product: updated } = await api.adminPatchDiscount(product.id, basePrice, null);
      onUpdated(updated);
      setRawValue('');
      setSavedFlash(true);
      window.setTimeout(() => setSavedFlash(false), 1800);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось убрать скидку');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-3.5 space-y-3">
      {/* Header: thumbnail + SKU + live prices */}
      <div className="flex gap-3">
        <img
          src={product.images[0] || '/demo-shoes/papi-sandal-sand.jpg'}
          alt={product.titleRu}
          className="h-18 w-16 rounded-xl object-cover bg-[#F6F2EA] shrink-0"
        />
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-[var(--ink-muted)] tabular-nums">
              {product.sku} · {product.line}
            </span>
            {currentInfo.hasDiscount ? (
              <span className="rounded-full bg-[var(--accent-alert)] px-2 py-0.5 text-[11px] font-bold text-white tabular-nums">
                -{currentInfo.percentOff}%
              </span>
            ) : (
              <span className="rounded-full bg-[var(--bg-linen)] px-2 py-0.5 text-[10.5px] font-medium text-[var(--ink-muted)]">
                Без скидки
              </span>
            )}
          </div>

          <div className="text-[13.5px] font-semibold text-[var(--ink-primary)] truncate">
            {product.titleRu}
          </div>

          {/* Current prices breakdown: without discount vs with discount */}
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 text-[12.5px] tabular-nums">
            <span className="font-bold text-[var(--ink-primary)]">
              {formatUzs(currentInfo.finalPriceUzs)}
            </span>
            {currentInfo.hasDiscount && (
              <>
                <span className="text-[var(--ink-muted)] line-through">
                  {formatUzs(currentInfo.originalPriceUzs)}
                </span>
                <span className="text-[11.5px] font-semibold text-[var(--accent-sage)]">
                  −{formatUzs(currentInfo.savingsUzs)}
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Discount Controls: % or UZS toggle + numeric input + presets */}
      <div className="rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] p-2.5 space-y-2.5">
        <div className="flex items-center gap-2">
          {/* Mode Toggle: % | сум */}
          <div className="inline-flex shrink-0 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-0.5 text-[12px] font-semibold">
            <button
              type="button"
              onClick={() => handleModeSwitch('percent')}
              className={`rounded-md px-2.5 py-1 transition-colors ${
                mode === 'percent'
                  ? 'bg-[var(--ink-primary)] text-white'
                  : 'text-[var(--ink-muted)]'
              }`}
            >
              %
            </button>
            <button
              type="button"
              onClick={() => handleModeSwitch('amount')}
              className={`rounded-md px-2.5 py-1 transition-colors ${
                mode === 'amount'
                  ? 'bg-[var(--ink-primary)] text-white'
                  : 'text-[var(--ink-muted)]'
              }`}
            >
              сум
            </button>
          </div>

          <input
            type="number"
            min={0}
            max={mode === 'percent' ? 95 : Math.max(0, basePrice - 1)}
            step={mode === 'percent' ? 1 : 5000}
            value={rawValue}
            onChange={(e) => {
              setError(null);
              setRawValue(e.target.value);
            }}
            placeholder={mode === 'percent' ? 'Скидка в % (напр. 15)' : 'Скидка в сум (напр. 50000)'}
            aria-label={`Скидка для ${product.titleRu}`}
            className="min-w-0 flex-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[13px] tabular-nums outline-none focus:border-[var(--ink-primary)]"
          />
        </div>

        {/* Quick Preset Chips */}
        <div className="flex flex-wrap gap-1.5">
          {(mode === 'percent' ? PERCENT_PRESETS : AMOUNT_PRESETS).map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => {
                setError(null);
                setRawValue(String(preset));
              }}
              className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold tabular-nums transition-colors ${
                Number(rawValue) === preset
                  ? 'border-[var(--accent-gold)] bg-[var(--accent-gold-soft)] text-[var(--ink-primary)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[var(--accent-gold)]'
              }`}
            >
              {mode === 'percent' ? `-${preset}%` : `-${(preset / 1000).toFixed(0)}k сум`}
            </button>
          ))}
        </div>

        {/* Live Calculation Preview */}
        {preview.savingsUzs > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-1 rounded-lg bg-[var(--accent-sage-soft)] px-2.5 py-1.5 text-[11.5px] tabular-nums">
            <span className="text-[var(--ink-secondary)]">
              Без скидки: <span className="line-through">{formatUzs(basePrice)}</span> →{' '}
              <strong className="text-[var(--ink-primary)]">{formatUzs(preview.priceUzs)}</strong>
            </span>
            <span className="font-bold text-[var(--accent-sage)]">
              Скидка {formatUzs(preview.savingsUzs)} (-{preview.percentOff}%)
            </span>
          </div>
        )}

        {error && (
          <div className="text-[11.5px] font-medium text-[var(--accent-alert)]">{error}</div>
        )}

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleApply()}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[var(--ink-primary)] py-2 px-3 text-[12.5px] font-semibold text-white disabled:opacity-60"
          >
            {savedFlash ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#86D2BE]" />
                Сохранено
              </>
            ) : (
              <>
                <Tag className="h-3.5 w-3.5 text-[#E6C57A]" />
                Применить скидку
              </>
            )}
          </button>

          {currentInfo.hasDiscount && (
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleRemove()}
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-[12px] font-semibold text-[var(--ink-secondary)] hover:border-[var(--accent-alert)] hover:text-[var(--accent-alert)] disabled:opacity-60"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Убрать
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function DiscountsManager({ products, onUpdated }: DiscountsManagerProps) {
  const [filter, setFilter] = useState<'all' | 'discounted' | 'regular'>('all');
  const [query, setQuery] = useState('');

  const discountedCount = useMemo(
    () => products.filter((p) => getDiscountInfo(p.priceUzs, p.oldPriceUzs).hasDiscount).length,
    [products],
  );

  const visibleProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      const hasDisc = getDiscountInfo(p.priceUzs, p.oldPriceUzs).hasDiscount;
      if (filter === 'discounted' && !hasDisc) return false;
      if (filter === 'regular' && hasDisc) return false;
      if (q && !`${p.titleRu} ${p.sku} ${p.line}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [products, filter, query]);

  return (
    <div className="space-y-3.5">
      {/* Summary & Filters Bar */}
      <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]">
              <Percent className="h-4 w-4" />
            </div>
            <div>
              <div className="text-[14px] font-bold text-[var(--ink-primary)]">
                Управление скидками
              </div>
              <div className="text-[11.5px] text-[var(--ink-muted)] tabular-nums">
                Со скидкой: <strong className="text-[var(--ink-primary)]">{discountedCount}</strong> из {products.length} моделей
              </div>
            </div>
          </div>

          <div className="flex gap-1 rounded-xl bg-[var(--bg-canvas)] p-0.5 border border-[var(--border-hairline)] text-[11.5px] font-semibold">
            {(
              [
                ['all', 'Все'],
                ['discounted', 'Со скидкой'],
                ['regular', 'Без скидки'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setFilter(id)}
                className={`rounded-lg px-2.5 py-1 transition-colors ${
                  filter === id
                    ? 'bg-[var(--ink-primary)] text-white'
                    : 'text-[var(--ink-muted)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-muted)]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Поиск модели или артикула..."
            className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] py-2 pl-8 pr-3 text-[13px] outline-none focus:border-[var(--ink-primary)]"
          />
        </div>
      </div>

      {visibleProducts.length === 0 ? (
        <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-8 text-center text-[13px] text-[var(--ink-muted)]">
          Моделей по выбранному фильтру нет.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {visibleProducts.map((product) => (
            <ProductDiscountRow
              key={`${product.id}-${product.priceUzs}-${product.oldPriceUzs ?? 'none'}`}
              product={product}
              onUpdated={onUpdated}
            />
          ))}
        </div>
      )}
    </div>
  );
}
