import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowDownUp,
  ArrowUp,
  ChevronDown,
  Clock,
  GalleryHorizontalEnd,
  Heart,
  Instagram,
  LayoutGrid,
  MessageCircle,
  Percent,
  Phone,
  Plus,
  RefreshCw,
  Ruler,
  Scale,
  Search,
  Send,
  ShoppingBag,
  SlidersHorizontal,
  Store,
  Table2,
  X,
} from 'lucide-react';
import type { Product, ShoeCategory, ShoeGender, StoreSettings } from '@shared/types';
import { useLocale } from '@/context/LocaleContext';
import { useCart } from '@/context/CartContext';
import { useShopper } from '@/context/ShopperContext';
import { api } from '@/lib/api';
import { resolveAssetUrl } from '@/lib/assets';
import {
  buildInstagramUrl,
  buildTelegramUrl,
  captureAttribution,
  type AttributionState,
} from '@/lib/attribution';
import {
  hasActiveDiscount,
  matchesCapsuleFilter,
  type CapsuleId,
} from '@/lib/shopperHelpers';
import { hapticTap, initTelegramMiniApp } from '@/lib/telegram';
import type { NewsStoryAction } from '@/data/newsStories';
import { ProductCard } from './ProductCard';
import { ProductDetailSheet } from './ProductDetailSheet';
import { SizeFinderSheet } from './SizeFinderSheet';
import { CartCheckoutSheet } from './CartCheckoutSheet';
import { ContactSheet } from './ContactSheet';
import { HorizontalRibbon } from './HorizontalRibbon';
import { NewsStoriesBar } from './NewsStoriesBar';
import { InteractiveBrandTitle } from './InteractiveBrandTitle';
import { HeroSection } from './HeroSection';
import { EditorialCapsules } from './EditorialCapsules';
import { SmartPickerSheet } from './SmartPickerSheet';
import { FloatingCartBar } from './FloatingCartBar';
import { ToastBanner } from './ToastBanner';
import { TrustStrip } from './TrustStrip';
import { FaqAccordion } from './FaqAccordion';
import { WishlistSheet } from './WishlistSheet';
import { CompareSheet } from './CompareSheet';
import { Boutique3DLoader } from './Boutique3DLoader';

const ANNOUNCEMENT_DISMISSED_KEY = 'woopy_announcement_dismissed_v1';

type SortMode = 'featured' | 'price_asc' | 'price_desc' | 'discount';

const CATEGORY_CARDS: Array<{ id: 'all' | ShoeCategory; thumb: string }> = [
  { id: 'all', thumb: '/demo-shoes/papi-sandal-sand.jpg' },
  { id: 'sandals', thumb: '/demo-shoes/papi-sandal-blush.jpg' },
  { id: 'sneakers', thumb: '/demo-shoes/woopy-sneaker-ivory.jpg' },
  { id: 'shoes', thumb: '/demo-shoes/woopy-school-navy.jpg' },
  { id: 'demi', thumb: '/demo-shoes/woopy-demi-cognac.jpg' },
  { id: 'winter', thumb: '/demo-shoes/woopy-winter-espresso.jpg' },
  { id: 'tights_socks', thumb: '/demo-shoes/papi-socks-set.jpg' },
  { id: 'accessories', thumb: '/demo-shoes/woopy-insole-ortho.jpg' },
];

const GENDERS: Array<'all' | ShoeGender> = ['all', 'girl', 'boy', 'unisex'];

export function StorefrontApp() {
  const { locale, setLocale, t, formatPrice, pickText } = useLocale();
  const { totalCount, syncWithCatalog } = useCart();
  const {
    favorites,
    compareIds,
    recentIds,
    childProfile,
    childProfiles,
    selectChildProfile,
    removeChildProfile,
  } = useShopper();

  const [products, setProducts] = useState<Product[]>([]);
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [attribution, setAttribution] = useState<AttributionState>({ source: 'web', utm: {} });

  const [category, setCategory] = useState<'all' | ShoeCategory>('all');
  const [gender, setGender] = useState<'all' | ShoeGender>('all');
  const [sizeFilter, setSizeFilter] = useState<number | null>(null);
  const [onlyDiscounts, setOnlyDiscounts] = useState(false);
  const [activeCapsule, setActiveCapsule] = useState<CapsuleId | null>(null);
  const [sortMode, setSortMode] = useState<SortMode>('featured');
  // Default to clean vertical 2/3/4-column boutique grid on all screens (prevents accidental sideways swipe on phones)
  const [catalogView, setCatalogView] = useState<'feed' | 'grid'>('grid');
  const [mobileSizesOpen, setMobileSizesOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [sizeFinderOpen, setSizeFinderOpen] = useState(false);
  const [sizeFinderTab, setSizeFinderTab] = useState<'calculator' | 'chart'>('calculator');
  const [sizeFinderStartNew, setSizeFinderStartNew] = useState(false);
  const [savedFootCm, setSavedFootCm] = useState<number | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [smartPickerOpen, setSmartPickerOpen] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);

  const [announcementVisible, setAnnouncementVisible] = useState<boolean>(() => {
    try {
      return window.sessionStorage.getItem(ANNOUNCEMENT_DISMISSED_KEY) !== '1';
    } catch {
      return true;
    }
  });
  const [showScrollTop, setShowScrollTop] = useState(false);

  const catalogRef = useRef<HTMLDivElement | null>(null);
  const pushedHistoryRef = useRef(false);

  const openSizeFinder = useCallback(
    (tab: 'calculator' | 'chart' = 'calculator', startNew = false) => {
      setSizeFinderTab(tab);
      setSizeFinderStartNew(startNew);
      setSizeFinderOpen(true);
    },
    [],
  );

  const anySheetOpen =
    Boolean(selectedProduct) ||
    sizeFinderOpen ||
    cartOpen ||
    contactOpen ||
    smartPickerOpen ||
    wishlistOpen ||
    compareOpen;

  const closeAllSheets = useCallback(() => {
    setSelectedProduct(null);
    setSizeFinderOpen(false);
    setCartOpen(false);
    setContactOpen(false);
    setSmartPickerOpen(false);
    setWishlistOpen(false);
    setCompareOpen(false);
  }, []);

  // Scroll-to-top button visibility
  useEffect(() => {
    const onScroll = () => {
      setShowScrollTop(window.scrollY > 520);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Android / browser Back button closes active modal/sheet instead of leaving the boutique
  useEffect(() => {
    if (anySheetOpen && !pushedHistoryRef.current) {
      window.history.pushState({ woopySheet: true }, '');
      pushedHistoryRef.current = true;
    } else if (!anySheetOpen && pushedHistoryRef.current) {
      pushedHistoryRef.current = false;
      if (window.history.state?.woopySheet === true) {
        window.history.back();
      }
    }
  }, [anySheetOpen]);

  useEffect(() => {
    const onPopState = () => {
      if (pushedHistoryRef.current) {
        pushedHistoryRef.current = false;
        closeAllSheets();
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [closeAllSheets]);

  const loadStore = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const [prodRes, setRes] = await Promise.all([api.getProducts(), api.getSettings()]);
      setProducts(prodRes.products);
      setSettings(setRes.settings);
      syncWithCatalog(prodRes.products);

      const params = new URLSearchParams(window.location.search);
      const modelParam = params.get('model');
      if (modelParam) {
        const matched = prodRes.products.find(
          (p) =>
            p.slug.toLowerCase() === modelParam.toLowerCase() ||
            p.sku.toLowerCase() === modelParam.toLowerCase(),
        );
        if (matched) setSelectedProduct(matched);
      }
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [syncWithCatalog]);

  useEffect(() => {
    initTelegramMiniApp();
    setAttribution(captureAttribution());
    void loadStore();
  }, [loadStore]);

  const availableSizes = useMemo(() => {
    const set = new Set<number>();
    for (const p of products) {
      for (const s of p.sizes) {
        if (s.stockQty > 0 && s.euSize > 0) set.add(s.euSize);
      }
    }
    return Array.from(set).sort((a, b) => a - b);
  }, [products]);

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = { all: products.length };
    for (const p of products) {
      map[p.category] = (map[p.category] ?? 0) + 1;
    }
    return map;
  }, [products]);

  const discountedCount = useMemo(
    () => products.filter((p) => hasActiveDiscount(p)).length,
    [products],
  );

  const capsuleCounts = useMemo<Record<CapsuleId, number>>(
    () => ({
      first_steps: products.filter((p) => matchesCapsuleFilter(p, 'first_steps')).length,
      school_teen: products.filter((p) => matchesCapsuleFilter(p, 'school_teen')).length,
      tights_socks: products.filter((p) => matchesCapsuleFilter(p, 'tights_socks')).length,
    }),
    [products],
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (activeCapsule && !matchesCapsuleFilter(p, activeCapsule)) return false;
      if (category !== 'all' && p.category !== category) return false;
      if (gender !== 'all' && p.gender !== gender && p.gender !== 'unisex') return false;
      if (onlyDiscounts && !hasActiveDiscount(p)) return false;
      if (sizeFilter !== null) {
        const hasSize = p.sizes.some(
          (s) => (s.euSize === sizeFilter || s.euSize === 0) && s.stockQty > 0,
        );
        if (!hasSize) return false;
      }
      if (q) {
        const hay = `${p.titleRu} ${p.titleUz} ${p.sku} ${p.line}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortMode === 'price_asc') {
      return [...list].sort((a, b) => a.priceUzs - b.priceUzs);
    }
    if (sortMode === 'price_desc') {
      return [...list].sort((a, b) => b.priceUzs - a.priceUzs);
    }
    if (sortMode === 'discount') {
      const discountRatio = (p: Product) =>
        p.oldPriceUzs && p.oldPriceUzs > p.priceUzs
          ? (p.oldPriceUzs - p.priceUzs) / p.oldPriceUzs
          : 0;
      return [...list].sort((a, b) => discountRatio(b) - discountRatio(a));
    }
    return list;
  }, [products, activeCapsule, category, gender, onlyDiscounts, sizeFilter, searchQuery, sortMode]);

  const recentProducts = useMemo(
    () =>
      recentIds
        .map((id) => products.find((p) => p.id === id))
        .filter((p): p is Product => Boolean(p)),
    [recentIds, products],
  );

  const hasActiveFilters =
    activeCapsule !== null ||
    category !== 'all' ||
    gender !== 'all' ||
    onlyDiscounts ||
    sizeFilter !== null ||
    sortMode !== 'featured' ||
    searchQuery.trim().length > 0;

  const resetFilters = () => {
    setActiveCapsule(null);
    setCategory('all');
    setGender('all');
    setOnlyDiscounts(false);
    setSizeFilter(null);
    setSortMode('featured');
    setSearchQuery('');
  };

  const handleSelectCapsule = (nextCapsule: CapsuleId | null) => {
    setActiveCapsule(nextCapsule);
    if (nextCapsule === 'tights_socks') {
      setCategory('tights_socks');
      setSizeFilter(null);
    } else if (nextCapsule) {
      setCategory('all');
      setSizeFilter(null);
    }
    if (nextCapsule) {
      catalogRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleNewsAction = (action: NewsStoryAction) => {
    if (action.type === 'size_finder') {
      openSizeFinder('calculator');
      return;
    }
    if (action.type === 'category') {
      setActiveCapsule(null);
      setCategory(action.category);
      catalogRef.current?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    if (action.type === 'product') {
      const target = products.find((p) => p.slug === action.slug);
      if (target) setSelectedProduct(target);
    }
  };

  const activeFeedHeading = activeCapsule
    ? t.capsules[activeCapsule].title
    : category === 'all'
      ? t.collectionFeedTitle
      : t.categories[category];

  return (
    <div className="min-h-dvh bg-[var(--bg-canvas)] flex flex-col overflow-x-clip">
      {/* 3D Orbital Boutique Loading Intro */}
      <Boutique3DLoader ready={!loading} />

      {/* Global Glassmorphic Toast Notifications */}
      <ToastBanner />

      {/* Dismissible Slim Boutique Announcement Strip */}
      <AnimatePresence initial={false}>
        {announcementVisible && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden bg-[#1C1917] text-[#F5EFE5]"
          >
            <div className="mx-auto flex w-full max-w-[1280px] items-center justify-between gap-2 px-3.5 md:px-6 lg:px-8 py-1.5 text-[11px] md:text-[12px]">
              <div className="flex items-center gap-2 min-w-0">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#D9B566]" />
                <span className="truncate font-medium tracking-[0.01em]">
                  {t.announcementStripText}
                </span>
              </div>
              <button
                type="button"
                aria-label="Close announcement"
                onClick={() => {
                  setAnnouncementVisible(false);
                  try {
                    window.sessionStorage.setItem(ANNOUNCEMENT_DISMISSED_KEY, '1');
                  } catch {
                    // ignore
                  }
                }}
                className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-white/60 hover:bg-white/10 hover:text-white transition-colors"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Normal-flow Boutique Header (scrolls smoothly away with the page — never glued to the top) */}
      <header className="relative z-30 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
        <div className="mx-auto flex w-full max-w-[1280px] items-center justify-between gap-2 md:gap-4 px-3 py-2.5 md:px-6 md:py-3.5 lg:px-8">
          <InteractiveBrandTitle
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          />

          {/* Tablet / Laptop / Desktop Primary Navigation */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-5 lg:gap-7 text-[13px] lg:text-[14px] font-medium text-[var(--ink-secondary)]"
          >
            <button
              type="button"
              onClick={() => catalogRef.current?.scrollIntoView({ behavior: 'smooth' })}
              className="hover:text-[var(--ink-primary)] transition-colors whitespace-nowrap"
            >
              {t.navCatalog}
            </button>
            <button
              type="button"
              onClick={() => openSizeFinder('calculator')}
              className="hover:text-[var(--ink-primary)] transition-colors whitespace-nowrap"
            >
              {t.navSizeFinder}
            </button>
            <button
              type="button"
              onClick={() => setSmartPickerOpen(true)}
              className="hidden lg:inline-flex hover:text-[var(--ink-primary)] transition-colors whitespace-nowrap"
            >
              {t.smartPickerCta}
            </button>
            <button
              type="button"
              onClick={() => setContactOpen(true)}
              className="hover:text-[var(--ink-primary)] transition-colors whitespace-nowrap"
            >
              {t.navContact}
            </button>
          </nav>

          <div className="flex items-center gap-1.5 md:gap-2.5 shrink-0">
            {/* Inline Search Field on Large Desktop (xl+) */}
            <div className="relative hidden xl:block w-[258px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-muted)]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="w-full rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-1.5 pl-8 pr-8 text-[12.5px] outline-none focus:border-[var(--ink-primary)]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--ink-muted)]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* Language Switcher RU | UZ with sliding layoutId pill */}
            <div
              className="flex items-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-0.5 text-[11px] md:text-[11.5px] font-semibold"
              role="group"
              aria-label="Language switcher"
            >
              {(['ru', 'uz'] as const).map((lang) => {
                const active = locale === lang;
                return (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setLocale(lang)}
                    className={`relative z-10 rounded-full px-2 md:px-2.5 py-1 transition-colors ${
                      active ? 'text-white' : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="lang-pill"
                        transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                        className="absolute inset-0 -z-10 rounded-full bg-[var(--ink-primary)]"
                      />
                    )}
                    {lang.toUpperCase()}
                  </button>
                );
              })}
            </div>

            {/* Toggle Search Icon on Mobile / Tablet / Compact Laptop (<xl) */}
            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={() => setSearchOpen((v) => !v)}
              aria-label="Search"
              className={`xl:hidden flex h-8.5 w-8.5 md:h-9 md:w-9 items-center justify-center rounded-full border transition-colors ${
                searchOpen
                  ? 'border-[var(--ink-primary)] bg-[var(--ink-primary)] text-white'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:border-[var(--accent-gold)]'
              }`}
            >
              {searchOpen ? <X className="h-4 w-4" /> : <Search className="h-4 w-4" />}
            </motion.button>

            {/* Compare Button in Header (appears when 1-3 items are selected — zero floating overlap!) */}
            <AnimatePresence>
              {compareIds.length > 0 && (
                <motion.button
                  type="button"
                  initial={{ scale: 0.7, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.7, opacity: 0 }}
                  whileTap={{ scale: 0.92 }}
                  onClick={() => {
                    hapticTap('medium');
                    setCompareOpen(true);
                  }}
                  aria-label={`${t.compareButtonLabel} (${compareIds.length})`}
                  className="relative flex h-8.5 w-8.5 md:h-9 md:w-auto md:px-3 md:gap-1.5 items-center justify-center rounded-full border border-[var(--accent-gold)]/60 bg-[var(--accent-gold-soft)] text-[var(--ink-primary)] hover:border-[var(--accent-gold)] transition-colors"
                >
                  <Scale className="h-4 w-4 text-[var(--accent-gold)]" />
                  <span className="hidden md:inline text-[12px] font-semibold">
                    {t.compareButtonLabel}
                  </span>
                  <span className="absolute -top-1 -right-1 md:static flex h-4 min-w-[16px] md:h-4.5 md:min-w-[18px] items-center justify-center rounded-full bg-[var(--ink-primary)] px-1 text-[9.5px] md:text-[10.5px] font-bold text-white tabular-nums">
                    {compareIds.length}
                  </span>
                </motion.button>
              )}
            </AnimatePresence>

            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={() => setWishlistOpen(true)}
              aria-label={t.wishlistTitle}
              className="relative flex h-8.5 w-8.5 md:h-9 md:w-9 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:border-[var(--accent-gold)] transition-colors"
            >
              <Heart
                className={`h-4 w-4 ${favorites.length > 0 ? 'fill-[#D65A62] text-[#D65A62]' : ''}`}
              />
              <AnimatePresence>
                {favorites.length > 0 && (
                  <motion.span
                    key={favorites.length}
                    initial={{ scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.5, opacity: 0 }}
                    transition={{ type: 'spring', stiffness: 520, damping: 22 }}
                    className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#D65A62] px-1 text-[9.5px] font-bold text-white tabular-nums"
                  >
                    {favorites.length}
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={() => setCartOpen(true)}
              aria-label={t.navCart}
              className="relative flex h-8.5 w-8.5 md:h-9 md:w-auto md:px-3.5 md:gap-2 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] md:bg-[var(--ink-primary)] text-[var(--ink-primary)] md:text-white hover:opacity-95 transition-opacity"
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden md:inline text-[12.5px] font-semibold">
                {t.navCart}
              </span>
              <AnimatePresence>
                {totalCount > 0 && (
                  <motion.span
                    key={totalCount}
                    initial={{ scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.5, opacity: 0 }}
                    transition={{ type: 'spring', stiffness: 520, damping: 22 }}
                    className="absolute -top-1 -right-1 md:static flex h-4 min-w-[16px] md:h-5 md:min-w-[20px] items-center justify-center rounded-full bg-[var(--accent-gold)] px-1 text-[9.5px] md:text-[11px] font-bold text-white tabular-nums"
                  >
                    {totalCount}
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.button>
          </div>
        </div>

        {/* Expandable Search Drawer (<xl) */}
        <AnimatePresence>
          {searchOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="xl:hidden overflow-hidden mx-auto w-full max-w-[1280px] px-4 md:px-6 lg:px-8 pb-3"
            >
              <div className="relative md:max-w-[520px] md:ml-auto">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
                <input
                  type="search"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t.searchPlaceholder}
                  className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-2.5 pl-9 pr-9 text-[13.5px] outline-none focus:border-[var(--ink-primary)]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--ink-muted)]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Main Centered Boutique Content */}
      <main
        className={`mx-auto w-full max-w-[1280px] min-w-0 flex-1 ${totalCount > 0 ? 'pb-38 md:pb-24' : 'pb-24 md:pb-12'}`}
      >
        {/* Top News Stories Strip */}
        <NewsStoriesBar onAction={handleNewsAction} />

        {/* Responsive Editorial Hero + Photorealistic Orthopedic Showcase */}
        <HeroSection
          attribution={attribution}
          activeCategory={category}
          products={products}
          onOpenSizeFinder={() => openSizeFinder('calculator')}
          onOpenSmartPicker={() => setSmartPickerOpen(true)}
          onOpenProduct={(p) => setSelectedProduct(p)}
        />

        {/* Editorial Season & Age Capsules */}
        <EditorialCapsules
          activeCapsule={activeCapsule}
          counts={capsuleCounts}
          onSelectCapsule={handleSelectCapsule}
        />

        {/* Swipeable Visual Category Ribbon */}
        <section ref={catalogRef} className="mt-5 md:mt-8 space-y-3 md:space-y-4">
          <HorizontalRibbon
            className="gap-2 md:gap-2.5 px-4 md:px-6 lg:px-8 py-0.5 snap-x snap-mandatory"
            scrollStepPx={240}
            ariaLabel={t.categoriesAriaLabel}
          >
            {CATEGORY_CARDS.map((cat) => {
              const active = category === cat.id;
              const label = cat.id === 'all' ? t.allCategories : t.categories[cat.id];
              const count = categoryCounts[cat.id] ?? 0;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setActiveCapsule(null);
                    setCategory(cat.id);
                  }}
                  className={`relative z-10 snap-start flex shrink-0 items-center gap-2 rounded-2xl pl-1.5 pr-3 md:pr-3.5 py-1.5 text-[13px] md:text-[13.5px] font-semibold border transition-colors ${
                    active
                      ? 'border-[var(--ink-primary)] text-white'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:border-[var(--accent-gold)]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="category-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 -z-10 rounded-2xl bg-[var(--ink-primary)]"
                    />
                  )}
                  <img
                    src={resolveAssetUrl(cat.thumb)}
                    alt={label}
                    draggable={false}
                    className="h-8 w-8 md:h-9 md:w-9 rounded-xl object-cover bg-[#F6F2EA] shrink-0"
                  />
                  <span className="whitespace-nowrap">{label}</span>
                  <span
                    className={`text-[11px] tabular-nums ${
                      active ? 'text-white/75' : 'text-[var(--ink-muted)]'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </HorizontalRibbon>

          {/* Gender + EU Size + Child Profile rail */}
          <div className="px-4 md:px-6 lg:px-8 space-y-2.5">
            <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between min-w-0">
              <div className="flex items-center justify-between gap-2 shrink-0 min-w-0">
                <div className="flex flex-wrap items-center gap-1 md:gap-1.5">
                  {GENDERS.map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setGender(g)}
                      className={`shrink-0 rounded-lg px-2.5 md:px-3 py-1 md:py-1.5 text-[12px] md:text-[13px] font-medium transition-colors ${
                        gender === g
                          ? 'bg-[var(--accent-gold-soft)] text-[var(--ink-primary)] font-semibold'
                          : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                      }`}
                    >
                      {t.genders[g]}
                    </button>
                  ))}

                  {/* 1-Tap Only Discounts Filter Pill */}
                  {discountedCount > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        hapticTap('light');
                        setOnlyDiscounts((v) => !v);
                      }}
                      className={`ml-1 shrink-0 inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 md:py-1.5 text-[12px] md:text-[12.5px] font-semibold transition-colors tabular-nums ${
                        onlyDiscounts
                          ? 'border-[var(--accent-alert)] bg-[var(--accent-alert)] text-white'
                          : 'border-[var(--accent-alert)]/35 bg-[var(--accent-alert-soft)] text-[var(--accent-alert)] hover:border-[var(--accent-alert)]'
                      }`}
                    >
                      <Percent className="h-3 w-3" />
                      <span>{t.onlyDiscountsLabel}</span>
                      <span className="opacity-85">({discountedCount})</span>
                    </button>
                  )}
                </div>

                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="lg:hidden shrink-0 pl-2 border-l border-[var(--border-hairline)] text-[12px] font-semibold text-[var(--accent-gold)]"
                  >
                    {t.clearFilters}
                  </button>
                )}
              </div>

              {/* Size quick filter: Mobile compact in-screen grid (zero off-screen overflow) + Desktop bounded ribbon */}
              {availableSizes.length > 0 && (
                <>
                  {/* Mobile (<md): collapsible 6/7-column EU size grid fitting 100% inside viewport */}
                  <div className="md:hidden space-y-2">
                    <button
                      type="button"
                      aria-expanded={mobileSizesOpen}
                      onClick={() => {
                        hapticTap('light');
                        setMobileSizesOpen((v) => !v);
                      }}
                      className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-[12.5px] font-semibold transition-colors ${
                        sizeFilter !== null
                          ? 'border-[var(--accent-sage)] bg-[var(--accent-sage-soft)] text-[var(--accent-sage)]'
                          : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-primary)]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2 min-w-0">
                        <SlidersHorizontal className="h-3.5 w-3.5 shrink-0 text-[var(--accent-gold)]" />
                        <span className="truncate tabular-nums">
                          {t.sizeFilterLabel}:{' '}
                          <strong>
                            {sizeFilter !== null
                              ? `${sizeFilter} EU`
                              : `${t.allSizes} (${availableSizes[0]}–${availableSizes[availableSizes.length - 1]} EU)`}
                          </strong>
                        </span>
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-[var(--ink-muted)] transition-transform duration-200 ${
                          mobileSizesOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    <AnimatePresence initial={false}>
                      {mobileSizesOpen && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.18 }}
                          className="overflow-hidden"
                        >
                          <div className="grid grid-cols-6 sm:grid-cols-7 gap-1.5 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2.5">
                            <button
                              type="button"
                              onClick={() => {
                                hapticTap('light');
                                setSizeFilter(null);
                                setMobileSizesOpen(false);
                              }}
                              className={`col-span-2 rounded-lg py-1.5 text-[12px] font-semibold border transition-colors ${
                                sizeFilter === null
                                  ? 'border-[var(--accent-gold)] bg-[var(--accent-gold-soft)] text-[var(--ink-primary)]'
                                  : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--ink-muted)]'
                              }`}
                            >
                              {t.allSizes}
                            </button>
                            {availableSizes.map((sz) => (
                              <button
                                key={sz}
                                type="button"
                                onClick={() => {
                                  hapticTap('light');
                                  setSizeFilter(sizeFilter === sz ? null : sz);
                                  setMobileSizesOpen(false);
                                }}
                                className={`rounded-lg py-1.5 text-[12px] font-semibold border tabular-nums transition-colors ${
                                  sizeFilter === sz
                                    ? 'border-[var(--accent-sage)] bg-[var(--accent-sage)] text-white'
                                    : childProfile?.euSize === sz
                                      ? 'border-[var(--accent-sage)]/60 bg-[var(--accent-sage-soft)] text-[var(--accent-sage)]'
                                      : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)]'
                                }`}
                              >
                                {sz}
                              </button>
                            ))}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Tablet / Desktop (md+): bounded horizontal ribbon with scroll arrows */}
                  <div className="hidden md:flex items-center gap-2 min-w-0 flex-1">
                    <div className="min-w-0 flex-1 max-w-full">
                      <HorizontalRibbon
                        className="items-center gap-1.5 pb-0.5"
                        scrollStepPx={180}
                        showArrows={true}
                        ariaLabel={t.sizeFilterLabel}
                      >
                        <span className="inline-flex items-center gap-1 shrink-0 text-[12px] font-medium text-[var(--ink-muted)] mr-1">
                          <SlidersHorizontal className="h-3 w-3" />
                          EU:
                        </span>
                        <button
                          type="button"
                          onClick={() => setSizeFilter(null)}
                          className={`shrink-0 rounded-lg px-2.5 py-1 text-[12px] font-semibold border transition-colors ${
                            sizeFilter === null
                              ? 'border-[var(--accent-gold)] bg-[var(--accent-gold-soft)] text-[var(--ink-primary)]'
                              : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-muted)] hover:border-[var(--accent-gold)]'
                          }`}
                        >
                          {t.allSizes}
                        </button>
                        {availableSizes.map((sz) => (
                          <button
                            key={sz}
                            type="button"
                            onClick={() => setSizeFilter(sizeFilter === sz ? null : sz)}
                            className={`shrink-0 rounded-lg min-w-[34px] px-2 py-1 text-[12px] font-semibold border tabular-nums transition-colors ${
                              sizeFilter === sz
                                ? 'border-[var(--accent-sage)] bg-[var(--accent-sage)] text-white'
                                : childProfile?.euSize === sz
                                  ? 'border-[var(--accent-sage)]/60 bg-[var(--accent-sage-soft)] text-[var(--accent-sage)]'
                                  : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[var(--accent-gold)]'
                            }`}
                          >
                            {sz}
                          </button>
                        ))}
                      </HorizontalRibbon>
                    </div>

                    {hasActiveFilters && (
                      <button
                        type="button"
                        onClick={resetFilters}
                        className="hidden lg:inline-flex shrink-0 pl-2.5 border-l border-[var(--border-hairline)] text-[12.5px] font-semibold text-[var(--accent-gold)] hover:underline"
                      >
                        {t.clearFilters}
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>

            {/* Multi-Child Foot Profiles Bar ("Мои дети") — clean 2-row mobile layout, zero cramped pill wrapping */}
            {childProfiles.length > 0 && childProfile && (
              <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2 rounded-2xl bg-[var(--accent-sage-soft)]/80 border border-[var(--accent-sage)]/25 px-3 md:px-4 py-2.5 text-[12px] md:text-[12.5px]">
                <div className="flex items-center justify-between gap-2 sm:contents">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--accent-sage)] shrink-0">
                    <Ruler className="h-3.5 w-3.5" />
                    {t.myChildrenLabel}:
                  </span>

                  {/* 1-tap toggle filter by active child's EU size */}
                  <button
                    type="button"
                    onClick={() => {
                      hapticTap('light');
                      setSizeFilter(
                        sizeFilter === childProfile.euSize ? null : childProfile.euSize,
                      );
                    }}
                    className={`sm:order-last shrink-0 whitespace-nowrap rounded-xl px-2.5 py-1 font-semibold tabular-nums transition-colors ${
                      sizeFilter === childProfile.euSize
                        ? 'bg-[var(--ink-primary)] text-white'
                        : 'bg-white text-[var(--ink-primary)] border border-[var(--border-hairline)] hover:border-[var(--ink-primary)]'
                    }`}
                  >
                    {t.onlyMySizeLabel} ({childProfile.euSize})
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 sm:flex-1">
                  {childProfiles.map((prof, idx) => {
                    const active = prof.id === childProfile.id;
                    const label = prof.name || `${t.defaultChildPrefix} ${idx + 1}`;
                    return (
                      <div
                        key={prof.id}
                        className={`inline-flex shrink-0 items-center rounded-xl border transition-colors ${
                          active
                            ? 'border-[var(--accent-sage)] bg-[var(--accent-sage)] text-white shadow-xs'
                            : 'border-[var(--accent-sage)]/30 bg-white/85 text-[var(--ink-primary)] hover:border-[var(--accent-sage)]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            selectChildProfile(prof.id);
                            if (sizeFilter !== null) {
                              setSizeFilter(prof.euSize);
                            }
                          }}
                          className="px-2.5 py-1 font-semibold tabular-nums whitespace-nowrap"
                        >
                          {label} · {prof.euSize} EU
                        </button>
                        <button
                          type="button"
                          aria-label={`Remove ${label}`}
                          onClick={() => {
                            removeChildProfile(prof.id);
                            if (sizeFilter === prof.euSize) setSizeFilter(null);
                          }}
                          className="pr-2 pl-0.5 py-1 opacity-70 hover:opacity-100"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    );
                  })}

                  {childProfiles.length < 3 && (
                    <button
                      type="button"
                      onClick={() => openSizeFinder('calculator', true)}
                      className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-xl border border-dashed border-[var(--accent-sage)]/50 bg-white/60 px-2.5 py-1 font-semibold text-[var(--accent-sage)] hover:bg-white transition-colors"
                    >
                      <Plus className="h-3 w-3" />
                      {t.addChildLabel}
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Collection Feed Header + Sort + Feed / Grid Switcher */}
        <section className="mt-4 md:mt-7">
          <div className="px-4 md:px-6 lg:px-8 mb-2.5 md:mb-4 flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <div className="flex items-baseline justify-between md:justify-start gap-2.5">
              <h2 className="font-display text-[22px] md:text-[28px] font-semibold leading-none text-[var(--ink-primary)]">
                {activeFeedHeading}
              </h2>
              <span className="text-[11.5px] md:text-[13px] text-[var(--ink-muted)] tabular-nums whitespace-nowrap shrink-0">
                {filteredProducts.length} {t.modelsCountLabel}
              </span>
            </div>

            <div className="flex items-center justify-between md:justify-end gap-2 flex-wrap">
              {compareIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    hapticTap('medium');
                    setCompareOpen(true);
                  }}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[var(--ink-primary)] px-3 py-1.5 text-[11.5px] md:text-[12px] font-semibold text-white hover:opacity-92 transition-opacity"
                >
                  <Scale className="h-3.5 w-3.5 text-[#E6C57A]" />
                  <span>{t.compareButtonLabel}</span>
                  <span className="rounded-full bg-[#B58E43] px-1.5 text-[10.5px] font-bold tabular-nums">
                    {compareIds.length}
                  </span>
                </button>
              )}

              <label className="relative inline-flex items-center">
                <ArrowDownUp className="pointer-events-none absolute left-2.5 h-3 w-3 text-[var(--ink-muted)]" />
                <select
                  aria-label={t.sortLabel}
                  value={sortMode}
                  onChange={(e) => setSortMode(e.target.value as SortMode)}
                  className="rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] pl-7 pr-3 py-1.5 text-[11.5px] md:text-[12.5px] font-semibold text-[var(--ink-secondary)] outline-none focus:border-[var(--ink-primary)] cursor-pointer"
                >
                  {(['featured', 'price_asc', 'price_desc', 'discount'] as SortMode[]).map(
                    (sm) => (
                      <option key={sm} value={sm}>
                        {t.sortOptions[sm]}
                      </option>
                    ),
                  )}
                </select>
              </label>

              <div className="inline-flex shrink-0 items-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-0.5 text-[11.5px] md:text-[12px] font-semibold">
                {(['feed', 'grid'] as const).map((mode) => {
                  const active = catalogView === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setCatalogView(mode)}
                      className={`relative z-10 inline-flex items-center gap-1 rounded-full px-2.5 md:px-3 py-1 transition-colors ${
                        active ? 'text-white' : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="catalog-view-pill"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 -z-10 rounded-full bg-[var(--ink-primary)]"
                        />
                      )}
                      {mode === 'feed' ? (
                        <>
                          <GalleryHorizontalEnd className="h-3.5 w-3.5" />
                          {t.viewFeedLabel}
                        </>
                      ) : (
                        <>
                          <LayoutGrid className="h-3.5 w-3.5" />
                          {t.viewGridLabel}
                        </>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Product Feed (Horizontal swipeable ribbon) OR Responsive 2 / 3 / 4-Column Boutique Grid */}
          {loading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4 lg:gap-5 px-4 md:px-6 lg:px-8">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="aspect-[3/4.5] rounded-2xl bg-[var(--bg-linen)] animate-pulse"
                />
              ))}
            </div>
          ) : loadError ? (
            <div className="mx-4 md:mx-6 lg:mx-8 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-8 text-center space-y-2.5">
              <h3 className="text-[15px] font-semibold text-[var(--ink-primary)]">
                {t.loadErrorTitle}
              </h3>
              <p className="text-[13px] text-[var(--ink-muted)]">{t.loadErrorHint}</p>
              <button
                type="button"
                onClick={() => void loadStore()}
                className="mt-1 inline-flex items-center gap-1.5 rounded-xl bg-[var(--ink-primary)] px-4 py-2.5 text-[13px] font-semibold text-white"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                {t.retryLoadLabel}
              </button>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="mx-4 md:mx-6 lg:mx-8 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-8 text-center space-y-2.5">
              <h3 className="text-[15px] font-semibold text-[var(--ink-primary)]">
                {t.emptyCatalogTitle}
              </h3>
              <p className="text-[13px] text-[var(--ink-muted)]">{t.emptyCatalogHint}</p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-1 inline-flex rounded-xl bg-[var(--ink-primary)] px-4 py-2 text-[13px] font-semibold text-white"
                >
                  {t.clearFilters}
                </button>
              )}
            </div>
          ) : catalogView === 'feed' ? (
            <HorizontalRibbon
              className="gap-3 md:gap-4 px-4 md:px-6 lg:px-8 pb-2 snap-x snap-mandatory"
              scrollStepPx={280}
              ariaLabel={activeFeedHeading}
            >
              {filteredProducts.map((product, idx) => (
                <div
                  key={product.id}
                  className="snap-start w-[216px] md:w-[248px] lg:w-[272px] shrink-0 flex flex-col"
                >
                  <ProductCard
                    product={product}
                    index={idx}
                    onSelect={(p) => setSelectedProduct(p)}
                    onOpenCart={() => setCartOpen(true)}
                    onOpenCompare={() => setCompareOpen(true)}
                  />
                </div>
              ))}
            </HorizontalRibbon>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4 lg:gap-5 px-4 md:px-6 lg:px-8">
              {filteredProducts.map((product, idx) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  index={idx}
                  onSelect={(p) => setSelectedProduct(p)}
                  onOpenCart={() => setCartOpen(true)}
                  onOpenCompare={() => setCompareOpen(true)}
                />
              ))}
            </div>
          )}
        </section>

        {/* Recently Viewed Mini-Ribbon (appears after browsing 2+ pairs) */}
        {recentProducts.length >= 2 && (
          <section className="mt-6 md:mt-10 space-y-2.5 md:space-y-3">
            <div className="flex items-center gap-1.5 px-4 md:px-6 lg:px-8 text-[13px] md:text-[15px] font-semibold text-[var(--ink-secondary)]">
              <Clock className="h-3.5 w-3.5 md:h-4 md:w-4 text-[var(--accent-gold)]" />
              <span>{t.recentlyViewedTitle}</span>
            </div>
            <HorizontalRibbon
              className="gap-2.5 md:gap-4 px-4 md:px-6 lg:px-8 pb-1 snap-x snap-mandatory"
              scrollStepPx={220}
              ariaLabel={t.recentlyViewedTitle}
            >
              {recentProducts.map((p) => {
                const pTitle = pickText(p.titleRu, p.titleUz);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedProduct(p)}
                    className="snap-start flex w-[144px] md:w-[196px] shrink-0 flex-col overflow-hidden rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-left transition-transform active:scale-[0.97] hover:border-[var(--accent-gold)]"
                  >
                    <div className="aspect-[4/3.6] w-full bg-[#F6F2EA] overflow-hidden">
                      <img
                        src={resolveAssetUrl(p.images[0] || '/demo-shoes/papi-sandal-sand.jpg')}
                        alt={pTitle}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="p-2 md:p-2.5 space-y-0.5">
                      <div className="text-[11.5px] md:text-[13px] font-semibold text-[var(--ink-primary)] truncate">
                        {pTitle}
                      </div>
                      <div className="text-[11.5px] md:text-[12.5px] font-bold text-[var(--accent-gold)] tabular-nums">
                        {formatPrice(p.priceUzs)}
                      </div>
                    </div>
                  </button>
                );
              })}
            </HorizontalRibbon>
          </section>
        )}

        {/* Boutique Trust & Orthopedic Standards */}
        <TrustStrip />

        {/* Parent FAQ Accordion */}
        <FaqAccordion onOpenSizeFinder={() => openSizeFinder('calculator')} />
      </main>

      {/* Boutique Tablet / Laptop / Desktop Footer (NO admin links) */}
      <footer className="hidden md:block border-t border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        <div className="mx-auto grid w-full max-w-[1280px] grid-cols-3 gap-8 px-6 lg:px-8 py-8 text-[13px]">
          <div className="space-y-2">
            <div className="font-display text-[22px] font-semibold tracking-[0.04em] text-[var(--ink-primary)]">
              WOOPY PAPI
            </div>
            <p className="text-[var(--ink-muted)] leading-relaxed max-w-[300px]">
              {t.brandSubtitle}
            </p>
          </div>

          <div className="space-y-2">
            <div className="text-[12px] font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
              {t.contactSheetTitle}
            </div>
            {settings && (
              <>
                <p className="text-[var(--ink-secondary)]">
                  {pickText(settings.addressRu, settings.addressUz)}
                </p>
                <p className="text-[var(--ink-muted)]">
                  {pickText(settings.workingHoursRu, settings.workingHoursUz)}
                </p>
                <a
                  href={`tel:${settings.phone.replace(/\s+/g, '')}`}
                  className="inline-flex items-center gap-1.5 font-semibold text-[var(--ink-primary)] hover:text-[var(--accent-gold)] tabular-nums"
                >
                  <Phone className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
                  {settings.phone}
                </a>
              </>
            )}
          </div>

          <div className="space-y-2.5">
            <div className="text-[12px] font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
              Instagram · Telegram
            </div>
            <div className="flex flex-wrap gap-2">
              {settings && (
                <>
                  <a
                    href={buildInstagramUrl(settings.instagramHandle)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-[12.5px] font-semibold text-[var(--ink-primary)] hover:border-[var(--accent-gold)]"
                  >
                    <Instagram className="h-3.5 w-3.5 text-[#C13584]" />
                    Instagram
                  </a>
                  <a
                    href={buildTelegramUrl(settings.telegramManager)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-[12.5px] font-semibold text-[var(--ink-primary)] hover:border-[var(--accent-gold)]"
                  >
                    <Send className="h-3.5 w-3.5 text-[#229ED9]" />
                    Telegram
                  </a>
                </>
              )}
              <button
                type="button"
                onClick={() => openSizeFinder('chart')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-[12.5px] font-semibold text-[var(--ink-primary)] hover:border-[var(--accent-gold)]"
              >
                <Table2 className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
                {t.sizeChartFooterBtn}
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* Subtle Floating Scroll-to-Top Button (strictly spaced above FloatingCartBar with zero overlap) */}
      <AnimatePresence>
        {showScrollTop && !anySheetOpen && (
          <motion.button
            type="button"
            aria-label={t.scrollToTopLabel}
            initial={{ opacity: 0, y: 12, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.9 }}
            transition={{ duration: 0.18 }}
            onClick={() => {
              hapticTap('light');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`fixed right-4 md:right-6 z-28 flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 backdrop-blur-md text-[var(--ink-primary)] shadow-[0_8px_22px_rgba(28,25,23,0.12)] hover:border-[var(--accent-gold)] transition-all ${
              totalCount > 0 ? 'bottom-[148px] md:bottom-[90px]' : 'bottom-[78px] md:bottom-6'
            }`}
          >
            <ArrowUp className="h-4 w-4" />
          </motion.button>
        )}
      </AnimatePresence>

      {/* Floating Luxury Cart Pill (on Desktop appears only after scrolling past Hero so it never overlaps Hero CTA) */}
      <FloatingCartBar
        settings={settings}
        visible={!anySheetOpen}
        showOnDesktop={showScrollTop}
        onOpenCart={() => setCartOpen(true)}
      />

      {/* Sticky Bottom Navigation Bar (Mobile only — hidden on tablet/laptop/PC) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 backdrop-blur-md px-2 pt-2 safe-bottom">
        <div className="mx-auto grid max-w-[480px] grid-cols-4 gap-1">
          <button
            type="button"
            onClick={() => catalogRef.current?.scrollIntoView({ behavior: 'smooth' })}
            className="flex flex-col items-center gap-0.5 py-1 text-[var(--ink-primary)]"
          >
            <Store className="h-5 w-5" />
            <span className="text-[11px] font-semibold">{t.navCatalog}</span>
          </button>

          <button
            type="button"
            onClick={() => openSizeFinder('calculator')}
            className="flex flex-col items-center gap-0.5 py-1 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
          >
            <Ruler className="h-5 w-5" />
            <span className="text-[11px] font-medium">{t.navSizeFinder}</span>
          </button>

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="relative flex flex-col items-center gap-0.5 py-1 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
          >
            <div className="relative">
              <ShoppingBag className="h-5 w-5" />
              {totalCount > 0 && (
                <span className="absolute -top-1 -right-2 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--accent-gold)] px-1 text-[9.5px] font-bold text-white tabular-nums">
                  {totalCount}
                </span>
              )}
            </div>
            <span className="text-[11px] font-medium">{t.navCart}</span>
          </button>

          <button
            type="button"
            onClick={() => setContactOpen(true)}
            className="flex flex-col items-center gap-0.5 py-1 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
          >
            <MessageCircle className="h-5 w-5" />
            <span className="text-[11px] font-medium">{t.navContact}</span>
          </button>
        </div>
      </nav>

      {/* Interactive 15-Second Smart Shoe Picker */}
      <SmartPickerSheet
        open={smartPickerOpen}
        products={products}
        onClose={() => setSmartPickerOpen(false)}
        onSelectProduct={(p) => setSelectedProduct(p)}
      />

      {/* Responsive Modals & Desktop Slide-Over Drawers */}
      <ProductDetailSheet
        product={selectedProduct}
        allProducts={products}
        settings={settings}
        onClose={() => setSelectedProduct(null)}
        onOpenSizeFinder={() => openSizeFinder('calculator')}
        onOpenCart={() => setCartOpen(true)}
        onSelectProduct={(p) => setSelectedProduct(p)}
      />

      <SizeFinderSheet
        open={sizeFinderOpen}
        initialFootCm={savedFootCm ?? childProfile?.footCm ?? 14.5}
        initialTab={sizeFinderTab}
        startNewChild={sizeFinderStartNew}
        onClose={() => setSizeFinderOpen(false)}
        onApplySize={(euSize, footCm) => {
          setSavedFootCm(footCm);
          setActiveCapsule(null);
          setSizeFilter(euSize);
          catalogRef.current?.scrollIntoView({ behavior: 'smooth' });
        }}
      />

      <CartCheckoutSheet
        open={cartOpen}
        products={products}
        settings={settings}
        savedFootCm={savedFootCm}
        onClose={() => setCartOpen(false)}
      />

      <ContactSheet
        open={contactOpen}
        settings={settings}
        onClose={() => setContactOpen(false)}
        onOpenSizeChart={() => openSizeFinder('chart')}
      />

      <WishlistSheet
        open={wishlistOpen}
        products={products}
        settings={settings}
        onClose={() => setWishlistOpen(false)}
        onOpenProduct={(p) => setSelectedProduct(p)}
      />

      <CompareSheet
        open={compareOpen}
        products={products}
        onClose={() => setCompareOpen(false)}
        onOpenProduct={(p) => setSelectedProduct(p)}
      />
    </div>
  );
}
