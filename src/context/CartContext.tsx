import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { Product } from '@shared/types';
import { hapticTap } from '@/lib/telegram';
import { syncCartEntries, type CartSyncResult, type SyncableCartItem } from '@/lib/shopperHelpers';

const CART_KEY = 'woopy_papi_cart_v1';

export type CartEntry = SyncableCartItem;

interface CartContextValue {
  items: CartEntry[];
  totalCount: number;
  subtotalUzs: number;
  addItem: (product: Product, euSize: number) => void;
  updateQty: (productId: number, euSize: number, nextQty: number) => void;
  removeItem: (productId: number, euSize: number) => void;
  clearCart: () => void;
  getItemQty: (productId: number, euSize: number) => number;
  syncWithCatalog: (products: Product[]) => CartSyncResult<CartEntry>;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartEntry[]>(() => {
    try {
      const raw = window.localStorage.getItem(CART_KEY);
      return raw ? (JSON.parse(raw) as CartEntry[]) : [];
    } catch {
      return [];
    }
  });

  const itemsRef = useRef<CartEntry[]>(items);
  itemsRef.current = items;

  useEffect(() => {
    window.localStorage.setItem(CART_KEY, JSON.stringify(items));
  }, [items]);

  const syncWithCatalog = useCallback((products: Product[]): CartSyncResult<CartEntry> => {
    const current = itemsRef.current;
    if (current.length === 0) {
      return { items: [], changedCount: 0, removedCount: 0 };
    }
    const result = syncCartEntries(current, products);
    if (result.changedCount > 0 || result.removedCount > 0) {
      setItems(result.items);
    }
    return result;
  }, []);

  const value = useMemo<CartContextValue>(() => {
    const addItem = (product: Product, euSize: number) => {
      const sizeObj = product.sizes.find((s) => s.euSize === euSize);
      if (!sizeObj || sizeObj.stockQty <= 0) return;

      hapticTap('medium');
      setItems((prev) => {
        const idx = prev.findIndex((i) => i.productId === product.id && i.euSize === euSize);
        if (idx >= 0) {
          const updated = [...prev];
          const curr = updated[idx];
          updated[idx] = {
            ...curr,
            priceUzs: product.priceUzs,
            oldPriceUzs: product.oldPriceUzs,
            maxStock: sizeObj.stockQty,
            qty: Math.min(curr.qty + 1, sizeObj.stockQty),
          };
          return updated;
        }
        return [
          ...prev,
          {
            productId: product.id,
            sku: product.sku,
            slug: product.slug,
            titleRu: product.titleRu,
            titleUz: product.titleUz,
            image: product.images[0] ?? '',
            priceUzs: product.priceUzs,
            oldPriceUzs: product.oldPriceUzs,
            euSize,
            insoleCm: sizeObj.insoleCm,
            qty: 1,
            maxStock: sizeObj.stockQty,
          },
        ];
      });
    };

    const updateQty = (productId: number, euSize: number, nextQty: number) => {
      hapticTap('light');
      setItems((prev) => {
        if (nextQty <= 0) {
          return prev.filter((i) => !(i.productId === productId && i.euSize === euSize));
        }
        return prev.map((i) =>
          i.productId === productId && i.euSize === euSize
            ? { ...i, qty: Math.min(nextQty, i.maxStock) }
            : i,
        );
      });
    };

    const removeItem = (productId: number, euSize: number) => {
      hapticTap('light');
      setItems((prev) => prev.filter((i) => !(i.productId === productId && i.euSize === euSize)));
    };

    const clearCart = () => setItems([]);

    const getItemQty = (productId: number, euSize: number) =>
      items.find((i) => i.productId === productId && i.euSize === euSize)?.qty ?? 0;

    const totalCount = items.reduce((sum, i) => sum + i.qty, 0);
    const subtotalUzs = items.reduce((sum, i) => sum + i.priceUzs * i.qty, 0);

    return {
      items,
      totalCount,
      subtotalUzs,
      addItem,
      updateQty,
      removeItem,
      clearCart,
      getItemQty,
      syncWithCatalog,
    };
  }, [items, syncWithCatalog]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
