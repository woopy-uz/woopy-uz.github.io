import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { Order } from '@shared/types';
import { hapticTap } from '@/lib/telegram';

const FAVS_KEY = 'woopy_papi_favorites_v1';
const RECENT_KEY = 'woopy_papi_recent_v1';
const CHILD_KEY = 'woopy_papi_child_profile_v1';
const ORDERS_KEY = 'woopy_papi_my_orders_v1';
const CUSTOMER_KEY = 'woopy_papi_customer_v1';

export interface ChildFootProfile {
  footCm: number;
  euSize: number;
}

export interface SavedCustomerInfo {
  name: string;
  phone: string;
  telegram: string;
  address: string;
}

export interface ToastItem {
  id: number;
  title: string;
  subtitle?: string;
  image?: string;
  actionLabel?: string;
  onAction?: () => void;
}

interface ShopperContextValue {
  favorites: number[];
  isFavorite: (productId: number) => boolean;
  toggleFavorite: (productId: number) => boolean;
  recentIds: number[];
  recordViewed: (productId: number) => void;
  childProfile: ChildFootProfile | null;
  saveChildProfile: (profile: ChildFootProfile | null) => void;
  savedOrders: Order[];
  saveLocalOrder: (order: Order) => void;
  savedCustomer: SavedCustomerInfo;
  saveCustomerInfo: (patch: Partial<SavedCustomerInfo>) => void;
  toast: ToastItem | null;
  showToast: (item: Omit<ToastItem, 'id'>) => void;
  dismissToast: () => void;
}

const DEFAULT_CUSTOMER: SavedCustomerInfo = {
  name: '',
  phone: '+998 ',
  telegram: '',
  address: '',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

const ShopperContext = createContext<ShopperContextValue | null>(null);

export function ShopperProvider({ children }: { children: React.ReactNode }) {
  const [favorites, setFavorites] = useState<number[]>(() => readStorage(FAVS_KEY, []));
  const [recentIds, setRecentIds] = useState<number[]>(() => readStorage(RECENT_KEY, []));
  const [childProfile, setChildProfile] = useState<ChildFootProfile | null>(() =>
    readStorage(CHILD_KEY, null),
  );
  const [savedOrders, setSavedOrders] = useState<Order[]>(() => readStorage(ORDERS_KEY, []));
  const [savedCustomer, setSavedCustomer] = useState<SavedCustomerInfo>(() =>
    readStorage(CUSTOMER_KEY, DEFAULT_CUSTOMER),
  );
  const [toast, setToast] = useState<ToastItem | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const favoritesRef = useRef<number[]>(favorites);
  favoritesRef.current = favorites;

  useEffect(() => {
    window.localStorage.setItem(FAVS_KEY, JSON.stringify(favorites));
  }, [favorites]);

  useEffect(() => {
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(recentIds));
  }, [recentIds]);

  useEffect(() => {
    if (childProfile) {
      window.localStorage.setItem(CHILD_KEY, JSON.stringify(childProfile));
    } else {
      window.localStorage.removeItem(CHILD_KEY);
    }
  }, [childProfile]);

  useEffect(() => {
    window.localStorage.setItem(ORDERS_KEY, JSON.stringify(savedOrders.slice(0, 15)));
  }, [savedOrders]);

  useEffect(() => {
    window.localStorage.setItem(CUSTOMER_KEY, JSON.stringify(savedCustomer));
  }, [savedCustomer]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  const showToast = useCallback((item: Omit<ToastItem, 'id'>) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    const id = Date.now();
    setToast({ ...item, id });
    toastTimerRef.current = window.setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 3200);
  }, []);

  const toggleFavorite = useCallback((productId: number): boolean => {
    hapticTap('light');
    const willAdd = !favoritesRef.current.includes(productId);
    setFavorites((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [productId, ...prev],
    );
    return willAdd;
  }, []);

  const recordViewed = useCallback((productId: number) => {
    setRecentIds((prev) => [productId, ...prev.filter((id) => id !== productId)].slice(0, 8));
  }, []);

  const saveLocalOrder = useCallback((order: Order) => {
    setSavedOrders((prev) => [order, ...prev.filter((o) => o.orderNumber !== order.orderNumber)].slice(0, 15));
  }, []);

  const saveCustomerInfo = useCallback((patch: Partial<SavedCustomerInfo>) => {
    setSavedCustomer((prev) => ({ ...prev, ...patch }));
  }, []);

  const value = useMemo<ShopperContextValue>(
    () => ({
      favorites,
      isFavorite: (id: number) => favorites.includes(id),
      toggleFavorite,
      recentIds,
      recordViewed,
      childProfile,
      saveChildProfile: setChildProfile,
      savedOrders,
      saveLocalOrder,
      savedCustomer,
      saveCustomerInfo,
      toast,
      showToast,
      dismissToast,
    }),
    [
      favorites,
      toggleFavorite,
      recentIds,
      recordViewed,
      childProfile,
      savedOrders,
      saveLocalOrder,
      savedCustomer,
      saveCustomerInfo,
      toast,
      showToast,
      dismissToast,
    ],
  );

  return <ShopperContext.Provider value={value}>{children}</ShopperContext.Provider>;
}

export function useShopper(): ShopperContextValue {
  const ctx = useContext(ShopperContext);
  if (!ctx) throw new Error('useShopper must be used inside ShopperProvider');
  return ctx;
}
