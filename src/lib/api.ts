import type {
  CreateOrderInput,
  Order,
  OrderStatus,
  Product,
  ProductInput,
  ProductSizeStock,
  SecurityStatusDto,
  StoreSettings,
} from '@shared/types';
import { resolveAssetUrl } from './assets';

interface StaticCatalogSnapshot {
  generatedAt: string;
  source: string;
  settings: StoreSettings;
  products: Product[];
}

const IS_STATIC_MODE = import.meta.env.VITE_STATIC_MODE === 'true';
let staticSnapshotPromise: Promise<StaticCatalogSnapshot> | null = null;

function normalizeProductAssets(product: Product): Product {
  return {
    ...product,
    images: product.images.map((img) => resolveAssetUrl(img)),
  };
}

function loadStaticSnapshot(): Promise<StaticCatalogSnapshot> {
  if (!staticSnapshotPromise) {
    const snapshotUrl = resolveAssetUrl('/static-data/catalog.json');
    staticSnapshotPromise = fetch(snapshotUrl)
      .then(async (res) => {
        if (!res.ok) {
          throw new Error(`Failed to load static catalog (${res.status})`);
        }
        const data = (await res.json()) as StaticCatalogSnapshot;
        return {
          ...data,
          products: (data.products ?? []).map(normalizeProductAssets),
        };
      })
      .catch((err) => {
        staticSnapshotPromise = null;
        throw err;
      });
  }
  return staticSnapshotPromise;
}

function filterStaticProducts(
  products: Product[],
  params?: { category?: string; gender?: string; size?: number; q?: string },
): Product[] {
  const query = params?.q?.trim().toLowerCase() ?? '';
  return products.filter((p) => {
    if (!p.isActive) return false;
    if (params?.category && params.category !== 'all' && p.category !== params.category) {
      return false;
    }
    if (
      params?.gender &&
      params.gender !== 'all' &&
      p.gender !== params.gender &&
      p.gender !== 'unisex'
    ) {
      return false;
    }
    if (
      params?.size &&
      Number.isFinite(params.size) &&
      !p.sizes.some((s) => s.euSize === params.size && s.stockQty > 0)
    ) {
      return false;
    }
    if (query) {
      const hay = `${p.titleRu} ${p.titleUz} ${p.sku} ${p.line}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });
}

let cachedCsrfToken = '';

function readCsrfFromCookie(): string {
  if (typeof document === 'undefined') return cachedCsrfToken;
  const match = document.cookie.match(/(?:^|;\s*)woopy_csrf_token=([^;]+)/);
  if (match?.[1]) {
    cachedCsrfToken = decodeURIComponent(match[1]);
  }
  return cachedCsrfToken;
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const method = (init?.method ?? 'GET').toUpperCase();
  const isMutation = method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS';
  const csrf = isMutation && url.startsWith('/api/admin') ? readCsrfFromCookie() : '';

  const res = await fetch(url, {
    credentials: 'include',
    ...init,
    headers: {
      ...(init?.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...(csrf ? { 'X-CSRF-Token': csrf } : {}),
      ...(init?.headers ?? {}),
    },
  });

  const data = (await res.json().catch(() => ({}))) as { error?: string; csrfToken?: string } & T;
  if (typeof data.csrfToken === 'string' && data.csrfToken) {
    cachedCsrfToken = data.csrfToken;
  }
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  async getProducts(params?: { category?: string; gender?: string; size?: number; q?: string }) {
    if (IS_STATIC_MODE) {
      const snap = await loadStaticSnapshot();
      return { products: filterStaticProducts(snap.products, params) };
    }
    const search = new URLSearchParams();
    if (params?.category && params.category !== 'all') search.set('category', params.category);
    if (params?.gender && params.gender !== 'all') search.set('gender', params.gender);
    if (params?.size) search.set('size', String(params.size));
    if (params?.q?.trim()) search.set('q', params.q.trim());
    const qs = search.toString();
    const res = await request<{ products: Product[] }>(`/api/products${qs ? `?${qs}` : ''}`);
    return { products: res.products.map(normalizeProductAssets) };
  },

  async getProduct(idOrSlug: string | number) {
    if (IS_STATIC_MODE) {
      const snap = await loadStaticSnapshot();
      const target = String(idOrSlug);
      const found = snap.products.find((p) => String(p.id) === target || p.slug === target);
      if (!found) {
        throw new Error('Product not found');
      }
      return { product: found };
    }
    const res = await request<{ product: Product }>(
      `/api/products/${encodeURIComponent(String(idOrSlug))}`,
    );
    return { product: normalizeProductAssets(res.product) };
  },

  async getSettings() {
    if (IS_STATIC_MODE) {
      const snap = await loadStaticSnapshot();
      return { settings: snap.settings };
    }
    return request<{ settings: StoreSettings }>('/api/settings');
  },

  createOrder(payload: CreateOrderInput) {
    return request<{ order: Order }>('/api/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  // Admin endpoints
  adminMe() {
    return request<{
      authenticated: boolean;
      csrfToken?: string;
      totpRequired?: boolean;
      usernameRequired?: boolean;
    }>('/api/admin/me', {
      headers: {
        'X-Admin-Entry': typeof window !== 'undefined' ? window.location.pathname : '/',
      },
    });
  },

  adminLogin(username: string, password: string, totpCode?: string) {
    return request<{
      authenticated: boolean;
      csrfToken?: string;
      totpRequired?: boolean;
      usernameRequired?: boolean;
    }>('/api/admin/login', {
      method: 'POST',
      headers: {
        'X-Admin-Entry': typeof window !== 'undefined' ? window.location.pathname : '/',
      },
      body: JSON.stringify({ username, password, totpCode }),
    });
  },

  adminChangePassword(payload: {
    currentPassword: string;
    newUsername?: string;
    totpCode?: string;
    newPassword: string;
  }) {
    return request<{ ok: boolean; csrfToken?: string }>('/api/admin/password', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  adminLogout() {
    return request<{ ok: boolean }>('/api/admin/logout', { method: 'POST' });
  },

  adminGetSecurity() {
    return request<SecurityStatusDto>('/api/admin/security');
  },

  adminRevokeAllSessions() {
    return request<{ ok: boolean; revoked: number; csrfToken?: string }>(
      '/api/admin/sessions/revoke-all',
      { method: 'POST' },
    );
  },

  adminListProducts(q?: string) {
    const qs = q?.trim() ? `?q=${encodeURIComponent(q.trim())}` : '';
    return request<{ products: Product[] }>(`/api/admin/products${qs}`);
  },

  adminCreateProduct(input: ProductInput) {
    return request<{ product: Product }>('/api/admin/products', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  adminUpdateProduct(id: number, input: ProductInput) {
    return request<{ product: Product }>(`/api/admin/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(input),
    });
  },

  adminPatchSizes(id: number, sizes: ProductSizeStock[]) {
    return request<{ product: Product }>(`/api/admin/products/${id}/sizes`, {
      method: 'PATCH',
      body: JSON.stringify({ sizes }),
    });
  },

  adminPatchDiscount(id: number, priceUzs: number, oldPriceUzs: number | null) {
    return request<{ product: Product }>(`/api/admin/products/${id}/discount`, {
      method: 'PATCH',
      body: JSON.stringify({ priceUzs, oldPriceUzs }),
    });
  },

  adminDeleteProduct(id: number) {
    return request<{ ok: boolean }>(`/api/admin/products/${id}`, { method: 'DELETE' });
  },

  adminUploadImage(file: File) {
    const form = new FormData();
    form.append('file', file);
    return request<{ url: string }>('/api/admin/upload', {
      method: 'POST',
      body: form,
    });
  },

  adminListOrders(status?: string) {
    const qs = status && status !== 'all' ? `?status=${encodeURIComponent(status)}` : '';
    return request<{ orders: Order[] }>(`/api/admin/orders${qs}`);
  },

  adminUpdateOrderStatus(id: number, status: OrderStatus) {
    return request<{ order: Order }>(`/api/admin/orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  adminUpdateSettings(patch: Partial<StoreSettings>) {
    return request<{ settings: StoreSettings }>('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(patch),
    });
  },
};
