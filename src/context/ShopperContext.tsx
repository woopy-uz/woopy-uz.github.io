import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { Order, ShoeSeason } from '@shared/types';
import {
  normalizeChildProfiles,
  upsertChildProfileList,
  type ChildFootProfile,
} from '@/lib/shopperHelpers';
import { hapticTap } from '@/lib/telegram';

const FAVS_KEY = 'woopy_papi_favorites_v1';
const RECENT_KEY = 'woopy_papi_recent_v1';
const CHILD_KEY = 'woopy_papi_child_profile_v1';
const CHILDREN_KEY = 'woopy_papi_child_profiles_v2';
const ACTIVE_CHILD_KEY = 'woopy_papi_active_child_v2';
const COMPARE_KEY = 'woopy_papi_compare_v1';
const ORDERS_KEY = 'woopy_papi_my_orders_v1';
const CUSTOMER_KEY = 'woopy_papi_customer_v1';

export type { ChildFootProfile };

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

export type CompareToggleResult = 'added' | 'removed' | 'full';

interface ShopperContextValue {
  favorites: number[];
  isFavorite: (productId: number) => boolean;
  toggleFavorite: (productId: number) => boolean;
  compareIds: number[];
  isInCompare: (productId: number) => boolean;
  toggleCompare: (productId: number) => CompareToggleResult;
  clearCompare: () => void;
  recentIds: number[];
  recordViewed: (productId: number) => void;
  /** Active child profile (backward-compatible alias) */
  childProfile: ChildFootProfile | null;
  childProfiles: ChildFootProfile[];
  activeChildId: string | null;
  selectChildProfile: (id: string) => void;
  upsertChildProfile: (profile: {
    id?: string;
    name?: string;
    footCm: number;
    euSize: number;
    season?: ShoeSeason;
  }) => string;
  removeChildProfile: (id: string) => void;
  /** Legacy helper: updates active profile or clears all if null */
  saveChildProfile: (
    profile: { footCm: number; euSize: number; name?: string; season?: ShoeSeason } | null,
  ) => void;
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
  const [compareIds, setCompareIds] = useState<number[]>(() =>
    readStorage<number[]>(COMPARE_KEY, []).slice(0, 3),
  );
  const [recentIds, setRecentIds] = useState<number[]>(() => readStorage(RECENT_KEY, []));
  const [childProfiles, setChildProfiles] = useState<ChildFootProfile[]>(() => {
    const storedV2 = readStorage<unknown>(CHILDREN_KEY, null);
    const legacy = readStorage<{ footCm?: number; euSize?: number } | null>(CHILD_KEY, null);
    return normalizeChildProfiles(storedV2, legacy);
  });
  const [activeChildId, setActiveChildId] = useState<string | null>(() => {
    const savedActive = readStorage<string | null>(ACTIVE_CHILD_KEY, null);
    if (savedActive) return savedActive;
    const storedV2 = readStorage<unknown>(CHILDREN_KEY, null);
    const legacy = readStorage<{ footCm?: number; euSize?: number } | null>(CHILD_KEY, null);
    const list = normalizeChildProfiles(storedV2, legacy);
    return list[0]?.id ?? null;
  });

  const [savedOrders, setSavedOrders] = useState<Order[]>(() => readStorage(ORDERS_KEY, []));
  const [savedCustomer, setSavedCustomer] = useState<SavedCustomerInfo>(() =>
    readStorage(CUSTOMER_KEY, DEFAULT_CUSTOMER),
  );
  const [toast, setToast] = useState<ToastItem | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const favoritesRef = useRef<number[]>(favorites);
  favoritesRef.current = favorites;
  const compareRef = useRef<number[]>(compareIds);
  compareRef.current = compareIds;
  const profilesRef = useRef<ChildFootProfile[]>(childProfiles);
  profilesRef.current = childProfiles;
  const activeIdRef = useRef<string | null>(activeChildId);
  activeIdRef.current = activeChildId;

  const childProfile = useMemo<ChildFootProfile | null>(() => {
    if (childProfiles.length === 0) return null;
    return childProfiles.find((p) => p.id === activeChildId) ?? childProfiles[0];
  }, [childProfiles, activeChildId]);

  useEffect(() => {
    window.localStorage.setItem(FAVS_KEY, JSON.stringify(favorites));
  }, [favorites]);

  useEffect(() => {
    window.localStorage.setItem(COMPARE_KEY, JSON.stringify(compareIds));
  }, [compareIds]);

  useEffect(() => {
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(recentIds));
  }, [recentIds]);

  useEffect(() => {
    if (childProfiles.length > 0) {
      window.localStorage.setItem(CHILDREN_KEY, JSON.stringify(childProfiles));
      const active = childProfiles.find((p) => p.id === activeChildId) ?? childProfiles[0];
      window.localStorage.setItem(ACTIVE_CHILD_KEY, JSON.stringify(active.id));
      window.localStorage.setItem(
        CHILD_KEY,
        JSON.stringify({ footCm: active.footCm, euSize: active.euSize }),
      );
    } else {
      window.localStorage.removeItem(CHILDREN_KEY);
      window.localStorage.removeItem(ACTIVE_CHILD_KEY);
      window.localStorage.removeItem(CHILD_KEY);
    }
  }, [childProfiles, activeChildId]);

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

  const toggleCompare = useCallback((productId: number): CompareToggleResult => {
    hapticTap('light');
    const current = compareRef.current;
    if (current.includes(productId)) {
      setCompareIds((prev) => prev.filter((id) => id !== productId));
      return 'removed';
    }
    if (current.length >= 3) {
      return 'full';
    }
    setCompareIds((prev) => (prev.includes(productId) || prev.length >= 3 ? prev : [...prev, productId]));
    return 'added';
  }, []);

  const clearCompare = useCallback(() => {
    setCompareIds([]);
  }, []);

  const selectChildProfile = useCallback((id: string) => {
    hapticTap('light');
    setActiveChildId(id);
  }, []);

  const upsertChildProfile = useCallback(
    (incoming: {
      id?: string;
      name?: string;
      footCm: number;
      euSize: number;
      season?: ShoeSeason;
    }): string => {
      const result = upsertChildProfileList(profilesRef.current, incoming, 3);
      setChildProfiles(result.profiles);
      setActiveChildId(result.activeId);
      return result.activeId;
    },
    [],
  );

  const removeChildProfile = useCallback((id: string) => {
    hapticTap('light');
    setChildProfiles((prev) => {
      const next = prev.filter((p) => p.id !== id);
      if (activeIdRef.current === id) {
        setActiveChildId(next[0]?.id ?? null);
      }
      return next;
    });
  }, []);

  const saveChildProfile = useCallback(
    (profile: { footCm: number; euSize: number; name?: string; season?: ShoeSeason } | null) => {
      if (!profile) {
        setChildProfiles([]);
        setActiveChildId(null);
        return;
      }
      const existingActive =
        profilesRef.current.find((p) => p.id === activeIdRef.current) ?? profilesRef.current[0];
      const result = upsertChildProfileList(
        profilesRef.current,
        {
          id: existingActive?.id,
          name: profile.name ?? existingActive?.name ?? '',
          footCm: profile.footCm,
          euSize: profile.euSize,
          season: profile.season ?? existingActive?.season ?? 'summer',
        },
        3,
      );
      setChildProfiles(result.profiles);
      setActiveChildId(result.activeId);
    },
    [],
  );

  const recordViewed = useCallback((productId: number) => {
    setRecentIds((prev) => [productId, ...prev.filter((id) => id !== productId)].slice(0, 8));
  }, []);

  const saveLocalOrder = useCallback((order: Order) => {
    setSavedOrders((prev) =>
      [order, ...prev.filter((o) => o.orderNumber !== order.orderNumber)].slice(0, 15),
    );
  }, []);

  const saveCustomerInfo = useCallback((patch: Partial<SavedCustomerInfo>) => {
    setSavedCustomer((prev) => ({ ...prev, ...patch }));
  }, []);

  const value = useMemo<ShopperContextValue>(
    () => ({
      favorites,
      isFavorite: (id: number) => favorites.includes(id),
      toggleFavorite,
      compareIds,
      isInCompare: (id: number) => compareIds.includes(id),
      toggleCompare,
      clearCompare,
      recentIds,
      recordViewed,
      childProfile,
      childProfiles,
      activeChildId,
      selectChildProfile,
      upsertChildProfile,
      removeChildProfile,
      saveChildProfile,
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
      compareIds,
      toggleCompare,
      clearCompare,
      recentIds,
      recordViewed,
      childProfile,
      childProfiles,
      activeChildId,
      selectChildProfile,
      upsertChildProfile,
      removeChildProfile,
      saveChildProfile,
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
