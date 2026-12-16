import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Edit3,
  Instagram,
  KeyRound,
  LogOut,
  Package,
  Percent,
  Plus,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { getDiscountInfo } from '@shared/discount';
import type { Order, Product, SecurityStatusDto, StoreSettings } from '@shared/types';
import { api } from '@/lib/api';
import { ProductEditor } from './ProductEditor';
import { OrdersManager } from './OrdersManager';
import { SettingsPanel } from './SettingsPanel';
import { SecurityPanel } from './SecurityPanel';
import { DiscountsManager } from './DiscountsManager';

type AdminTab = 'products' | 'discounts' | 'orders' | 'settings' | 'security';

const IDLE_LOCK_MS = 15 * 60 * 1000; // Auto-lock admin panel after 15 min inactivity

interface AdminAppProps {
  onBackToStore: () => void;
}

export function AdminApp({ onBackToStore }: AdminAppProps) {
  const [authChecked, setAuthChecked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [totpRequired, setTotpRequired] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [idleLockedNotice, setIdleLockedNotice] = useState(false);

  const [tab, setTab] = useState<AdminTab>('products');
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [security, setSecurity] = useState<SecurityStatusDto | null>(null);
  const [editingProduct, setEditingProduct] = useState<Product | null | undefined>(undefined);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const loadAdminData = useCallback(async () => {
    const [pRes, oRes, sRes, secRes] = await Promise.all([
      api.adminListProducts(),
      api.adminListOrders(),
      api.getSettings(),
      api.adminGetSecurity(),
    ]);
    setProducts(pRes.products);
    setOrders(oRes.orders);
    setSettings(sRes.settings);
    setSecurity(secRes);
  }, []);

  useEffect(() => {
    api
      .adminMe()
      .then((res) => {
        setAuthenticated(res.authenticated);
        setTotpRequired(Boolean(res.totpRequired));
        if (res.authenticated) void loadAdminData();
      })
      .catch(() => setAuthenticated(false))
      .finally(() => setAuthChecked(true));
  }, [loadAdminData]);

  // 15-minute inactivity auto-lock
  useEffect(() => {
    if (!authenticated) return;
    let timer = window.setTimeout(() => {
      void api.adminLogout().finally(() => {
        setAuthenticated(false);
        setIdleLockedNotice(true);
      });
    }, IDLE_LOCK_MS);

    const resetTimer = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        void api.adminLogout().finally(() => {
          setAuthenticated(false);
          setIdleLockedNotice(true);
        });
      }, IDLE_LOCK_MS);
    };

    const events = ['pointerdown', 'keydown', 'scroll', 'touchstart'] as const;
    for (const ev of events) {
      window.addEventListener(ev, resetTimer, { passive: true });
    }
    return () => {
      window.clearTimeout(timer);
      for (const ev of events) {
        window.removeEventListener(ev, resetTimer);
      }
    };
  }, [authenticated]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setIdleLockedNotice(false);
    try {
      await api.adminLogin(username.trim(), password, totpRequired ? totpCode : undefined);
      setAuthenticated(true);
      setPassword('');
      setTotpCode('');
      await loadAdminData();
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Неверный логин или пароль');
    }
  };

  const handleLogout = async () => {
    await api.adminLogout();
    setAuthenticated(false);
  };

  const quickAdjustSize = async (product: Product, euSize: number, delta: number) => {
    const updatedSizes = product.sizes.map((s) =>
      s.euSize === euSize ? { ...s, stockQty: Math.max(0, s.stockQty + delta) } : s,
    );
    const { product: updated } = await api.adminPatchSizes(product.id, updatedSizes);
    setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
  };

  const handleDelete = async (product: Product) => {
    if (!window.confirm(`Удалить модель ${product.titleRu}?`)) return;
    await api.adminDeleteProduct(product.id);
    setProducts((prev) => prev.filter((p) => p.id !== product.id));
  };

  const copyInstagramLink = async (product: Product) => {
    const url = `${window.location.origin}/?model=${encodeURIComponent(product.slug)}&utm_source=instagram&utm_campaign=stories`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(product.id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      window.prompt('Ссылка для Instagram Stories:', url);
    }
  };

  if (!authChecked) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-[var(--bg-canvas)] text-[14px] text-[var(--ink-muted)]">
        Загрузка...
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-[#EFECE6] p-4">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-[390px] rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-6 space-y-4 shadow-xs"
        >
          <button
            type="button"
            onClick={onBackToStore}
            className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[var(--ink-muted)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> На витрину
          </button>

          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="font-display text-[28px] font-semibold leading-none">WOOPY PAPI</div>
              <p className="mt-1 text-[13px] text-[var(--ink-muted)]">Защищённый вход менеджера</p>
            </div>
            {totpRequired && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-sage-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--accent-sage)]">
                <ShieldCheck className="h-3.5 w-3.5" /> 2FA
              </span>
            )}
          </div>

          {idleLockedNotice && (
            <div className="rounded-xl bg-[var(--accent-gold-soft)] px-3 py-2 text-[12.5px] text-[var(--ink-secondary)]">
              Сессия автоматически заблокирована после 15 минут бездействия.
            </div>
          )}

          <div>
            <label className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1">
              Логин администратора
            </label>
            <input
              type="text"
              required
              autoFocus
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Введите логин"
              className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-[14px] outline-none focus:border-[var(--ink-primary)]"
            />
          </div>

          <div>
            <label className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1">
              Пароль администратора
            </label>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Введите пароль"
              className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-[14px] outline-none focus:border-[var(--ink-primary)]"
            />
          </div>

          {totpRequired && (
            <div>
              <label className="flex items-center gap-1.5 text-[12px] font-medium text-[var(--ink-secondary)] mb-1">
                <KeyRound className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
                Код 2FA (Google Authenticator / Яндекс Ключ)
              </label>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]{6}"
                maxLength={6}
                required
                autoComplete="one-time-code"
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="000000"
                className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-[18px] tracking-[0.25em] text-center font-bold tabular-nums outline-none focus:border-[var(--ink-primary)]"
              />
            </div>
          )}

          {loginError && (
            <div className="rounded-xl bg-[var(--accent-alert-soft)] px-3 py-2 text-[13px] text-[var(--accent-alert)]">
              {loginError}
            </div>
          )}

          <button
            type="submit"
            className="w-full rounded-2xl bg-[var(--ink-primary)] py-3 text-[14px] font-semibold text-white"
          >
            Войти в панель
          </button>
        </form>
      </div>
    );
  }

  const newOrdersCount = orders.filter((o) => o.status === 'new').length;
  const discountedCount = products.filter(
    (p) => getDiscountInfo(p.priceUzs, p.oldPriceUzs).hasDiscount,
  ).length;
  const formatUzs = (val: number) => `${val.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} сум`;

  return (
    <div className="min-h-dvh bg-[var(--bg-canvas)] flex flex-col">
      <div className="flex min-h-dvh w-full flex-col">
        <header className="sticky top-0 z-20 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]">
          <div className="mx-auto w-full max-w-[1140px] px-4 md:px-6 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onBackToStore}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--bg-linen)] text-[var(--ink-primary)]"
                title="На витрину"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <div>
                <div className="text-[15px] font-bold leading-tight">Woopy Papi · Админ</div>
                <div className="text-[11px] text-[var(--ink-muted)]">
                  Моделей: {products.length} · Заказов: {orders.length}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-hairline)] px-2.5 py-1.5 text-[12px] font-medium text-[var(--ink-secondary)]"
            >
              <LogOut className="h-3.5 w-3.5" /> Выйти
            </button>
          </div>

          <div className="mt-3 flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5 md:grid md:grid-cols-5 md:max-w-[700px]">
            <button
              type="button"
              onClick={() => setTab('products')}
              className={`shrink-0 flex items-center justify-center gap-1 rounded-xl px-3 py-2 text-[12px] font-semibold ${
                tab === 'products'
                  ? 'bg-[var(--ink-primary)] text-white'
                  : 'bg-[var(--bg-linen)] text-[var(--ink-secondary)]'
              }`}
            >
              <Package className="h-3.5 w-3.5" /> Товары
            </button>
            <button
              type="button"
              onClick={() => setTab('discounts')}
              className={`shrink-0 flex items-center justify-center gap-1 rounded-xl px-3 py-2 text-[12px] font-semibold ${
                tab === 'discounts'
                  ? 'bg-[var(--ink-primary)] text-white'
                  : 'bg-[var(--bg-linen)] text-[var(--ink-secondary)]'
              }`}
            >
              <Percent className="h-3.5 w-3.5" /> Скидки
              {discountedCount > 0 && (
                <span className="rounded-full bg-[var(--accent-alert)] px-1.5 py-0.2 text-[10px] text-white tabular-nums">
                  {discountedCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setTab('orders')}
              className={`shrink-0 flex items-center justify-center gap-1 rounded-xl px-3 py-2 text-[12px] font-semibold ${
                tab === 'orders'
                  ? 'bg-[var(--ink-primary)] text-white'
                  : 'bg-[var(--bg-linen)] text-[var(--ink-secondary)]'
              }`}
            >
              <ShoppingBag className="h-3.5 w-3.5" /> Заказы
              {newOrdersCount > 0 && (
                <span className="rounded-full bg-[var(--accent-gold)] px-1.5 py-0.2 text-[10px] text-white tabular-nums">
                  {newOrdersCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setTab('settings')}
              className={`shrink-0 flex items-center justify-center gap-1 rounded-xl px-3 py-2 text-[12px] font-semibold ${
                tab === 'settings'
                  ? 'bg-[var(--ink-primary)] text-white'
                  : 'bg-[var(--bg-linen)] text-[var(--ink-secondary)]'
              }`}
            >
              <Settings className="h-3.5 w-3.5" /> Контакты
            </button>
            <button
              type="button"
              onClick={() => setTab('security')}
              className={`shrink-0 flex items-center justify-center gap-1 rounded-xl px-3 py-2 text-[12px] font-semibold ${
                tab === 'security'
                  ? 'bg-[var(--ink-primary)] text-white'
                  : 'bg-[var(--bg-linen)] text-[var(--ink-secondary)]'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" /> Защита
            </button>
          </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1140px] flex-1 p-4 md:p-6 pb-10 space-y-4">
          {tab === 'products' && (
            <>
              <div className="flex md:justify-end">
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="flex w-full md:w-auto md:px-5 items-center justify-center gap-2 rounded-2xl bg-[var(--ink-primary)] py-3 text-[13.5px] font-semibold text-white hover:opacity-95"
                >
                  <Plus className="h-4 w-4" /> Добавить модель обуви
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {products.map((product) => (
                  <div
                    key={product.id}
                    className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-3 space-y-3"
                  >
                    <div className="flex gap-3">
                      <img
                        src={product.images[0] || '/demo-shoes/papi-sandal-sand.jpg'}
                        alt={product.titleRu}
                        className="h-20 w-16 rounded-xl object-cover bg-[#F6F2EA] shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-[11px] text-[var(--ink-muted)]">
                              {product.sku} · {product.line}
                              {!product.isActive && ' · Скрыт'}
                            </div>
                            <div className="text-[14px] font-semibold truncate">
                              {product.titleRu}
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => setEditingProduct(product)}
                              className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--bg-linen)] text-[var(--ink-primary)]"
                              title="Редактировать"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDelete(product)}
                              className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-alert-soft)] text-[var(--accent-alert)]"
                              title="Удалить"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="mt-1 flex items-center justify-between gap-2">
                          <div className="flex items-baseline gap-1.5 flex-wrap tabular-nums">
                            <span className="text-[14px] font-bold">
                              {formatUzs(product.priceUzs)}
                            </span>
                            {(() => {
                              const d = getDiscountInfo(product.priceUzs, product.oldPriceUzs);
                              if (!d.hasDiscount) return null;
                              return (
                                <>
                                  <span className="text-[11.5px] text-[var(--ink-muted)] line-through">
                                    {formatUzs(d.originalPriceUzs)}
                                  </span>
                                  <span className="rounded-full bg-[var(--accent-alert)] px-1.5 py-0.5 text-[10px] font-bold text-white">
                                    -{d.percentOff}%
                                  </span>
                                </>
                              );
                            })()}
                          </div>
                          <button
                            type="button"
                            onClick={() => void copyInstagramLink(product)}
                            className="inline-flex items-center gap-1 rounded-lg bg-[var(--bg-linen)] px-2 py-1 text-[11px] font-semibold text-[var(--ink-secondary)]"
                          >
                            {copiedId === product.id ? (
                              <>
                                <Check className="h-3 w-3 text-[var(--accent-sage)]" /> Скопировано
                              </>
                            ) : (
                              <>
                                <Instagram className="h-3 w-3 text-[#C13584]" /> Ссылка IG
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5 pt-2 border-t border-[var(--border-hairline)]">
                      {product.sizes.map((s) => (
                        <div
                          key={s.euSize}
                          className={`inline-flex items-center gap-1 rounded-lg border px-1.5 py-1 text-[11.5px] tabular-nums ${
                            s.stockQty === 0
                              ? 'border-[var(--border-hairline)] bg-[var(--bg-linen)]/60 text-[var(--ink-muted)]'
                              : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--ink-primary)]'
                          }`}
                        >
                          <span className="font-bold px-0.5">
                            {s.euSize === 0 ? 'Унив.' : s.euSize}
                          </span>
                          <button
                            type="button"
                            onClick={() => void quickAdjustSize(product, s.euSize, -1)}
                            className="h-5 w-5 rounded bg-[var(--bg-surface)] border border-[var(--border-hairline)] font-bold leading-none"
                          >
                            -
                          </button>
                          <span className="min-w-[14px] text-center font-semibold">
                            {s.stockQty}
                          </span>
                          <button
                            type="button"
                            onClick={() => void quickAdjustSize(product, s.euSize, 1)}
                            className="h-5 w-5 rounded bg-[var(--bg-surface)] border border-[var(--border-hairline)] font-bold leading-none"
                          >
                            +
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {tab === 'discounts' && (
            <DiscountsManager
              products={products}
              onUpdated={(updated) =>
                setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)))
              }
            />
          )}

          {tab === 'orders' && (
            <OrdersManager orders={orders} onRefresh={() => void loadAdminData()} />
          )}

          {tab === 'settings' && settings && (
            <SettingsPanel settings={settings} onUpdated={(next) => setSettings(next)} />
          )}

          {tab === 'security' && (
            <SecurityPanel status={security} onRefresh={() => void loadAdminData()} />
          )}
        </main>

        {editingProduct !== undefined && (
          <ProductEditor
            product={editingProduct}
            onClose={() => setEditingProduct(undefined)}
            onSaved={() => void loadAdminData()}
          />
        )}
      </div>
    </div>
  );
}
