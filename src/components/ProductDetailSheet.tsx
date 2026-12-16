import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Heart,
  Image as ImageIcon,
  Instagram,
  Layers,
  Plus,
  Ruler,
  Send,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { getDiscountInfo } from '@shared/discount';
import type { Product, StoreSettings } from '@shared/types';
import { useLocale } from '@/context/LocaleContext';
import { useCart } from '@/context/CartContext';
import { useShopper } from '@/context/ShopperContext';
import { buildInstagramDirectUrl, buildTelegramUrl } from '@/lib/attribution';
import { resolveAssetUrl } from '@/lib/assets';
import { findCompanionProducts, getAmbientAura } from '@/lib/shopperHelpers';
import { getAssembledImageForProduct, getExplodedImageForProduct } from '@/lib/explodedViews';
import { hapticTap } from '@/lib/telegram';
import { MotionSheet } from './MotionSheet';
import { OrthoPhotoStage, type OrthoPinId } from './OrthoPhotoStage';
import { ExplodedLayersViewer, type ShoeLayerId } from './ExplodedLayersViewer';

const PIN_FEATURE_MAP: Record<string, OrthoPinId> = {
  rigid_heel: 'rigid_heel',
  arch_support: 'arch_support',
  flex_sole: 'flex_sole',
};

const LAYER_FEATURE_MAP: Record<string, ShoeLayerId> = {
  rigid_heel: 'upper',
  natural_leather: 'upper',
  velcro_fit: 'upper',
  natural_fur: 'lining',
  arch_support: 'insole',
  flex_sole: 'sole',
  anti_slip: 'sole',
};

interface ProductDetailSheetProps {
  product: Product | null;
  allProducts?: Product[];
  settings: StoreSettings | null;
  onClose: () => void;
  onOpenSizeFinder: () => void;
  onOpenCart: () => void;
  onSelectProduct?: (product: Product) => void;
}

export function ProductDetailSheet({
  product,
  allProducts = [],
  settings,
  onClose,
  onOpenSizeFinder,
  onOpenCart,
  onSelectProduct,
}: ProductDetailSheetProps) {
  const { locale, t, formatPrice, pickText } = useLocale();
  const { addItem, getItemQty } = useCart();
  const { isFavorite, toggleFavorite, recordViewed, childProfile, showToast } = useShopper();

  const [viewMode, setViewMode] = useState<'photo' | 'inspect'>('photo');
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [selectedSize, setSelectedSize] = useState<number | null>(null);
  const [justAdded, setJustAdded] = useState(false);

  // Interactive photo loupe zoom + 3D satin tilt state
  const [zoomed, setZoomed] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 });
  const [photoTilt, setPhotoTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 45, hovered: false });

  // Interactive orthopedic passport + synced exploded layer / hotspot pin state
  const [activeFeature, setActiveFeature] = useState<string | null>(null);
  const [activeInspectPin, setActiveInspectPin] = useState<OrthoPinId | null>(null);
  const [activeLayer, setActiveLayer] = useState<ShoeLayerId | null>(null);

  const justAddedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (justAddedTimerRef.current) {
        window.clearTimeout(justAddedTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!product) return;
    recordViewed(product.id);
    setViewMode('photo');
    setActiveImageIdx(0);
    setJustAdded(false);
    setZoomed(false);
    setZoomOrigin({ x: 50, y: 50 });
    setActiveFeature(null);
    setActiveInspectPin(null);
    setActiveLayer(null);

    // Auto-select saved child foot size if available in stock, otherwise first available size
    const matchingChildSize =
      childProfile !== null
        ? product.sizes.find((s) => s.euSize === childProfile.euSize && s.stockQty > 0)
        : undefined;
    const firstAvailable = matchingChildSize ?? product.sizes.find((s) => s.stockQty > 0);
    setSelectedSize(firstAvailable?.euSize ?? null);
  }, [product, childProfile, recordViewed]);

  const title = product ? pickText(product.titleRu, product.titleUz) : '';
  const description = product ? pickText(product.descriptionRu, product.descriptionUz) : '';
  const upper = product ? pickText(product.upperMaterialRu, product.upperMaterialUz) : '';
  const lining = product ? pickText(product.liningMaterialRu, product.liningMaterialUz) : '';
  const images = (
    product && product.images.length > 0 ? product.images : ['/demo-shoes/papi-sandal-sand.jpg']
  ).map(resolveAssetUrl);
  const explodedImage = getExplodedImageForProduct(product);
  const assembledImage = product ? getAssembledImageForProduct(product) : images[0];
  const currentSizeObj = product?.sizes.find((s) => s.euSize === selectedSize) ?? null;
  const favored = product ? isFavorite(product.id) : false;
  const inCartQty =
    product && currentSizeObj ? getItemQty(product.id, currentSizeObj.euSize) : 0;
  const ambientAura = product ? getAmbientAura(product.slug, product.category) : undefined;
  const discount = product ? getDiscountInfo(product.priceUzs, product.oldPriceUzs) : null;
  const companions = product
    ? findCompanionProducts(product, allProducts, selectedSize, 3)
    : [];

  const handleAdd = () => {
    if (!product || !currentSizeObj || currentSizeObj.stockQty <= 0) return;
    addItem(product, currentSizeObj.euSize);
    setJustAdded(true);
    if (justAddedTimerRef.current) window.clearTimeout(justAddedTimerRef.current);
    justAddedTimerRef.current = window.setTimeout(() => setJustAdded(false), 1800);

    const sizeBadge =
      currentSizeObj.euSize === 0 ? t.oneSizeLabel : `${currentSizeObj.euSize} EU`;
    showToast({
      title: t.addedToCart,
      subtitle: `${title} · ${sizeBadge}`,
      image: images[0],
    });
  };

  const handleShare = async () => {
    if (!product) return;
    hapticTap('light');
    const url = `${window.location.origin}/?model=${encodeURIComponent(product.slug)}`;
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `Woopy Papi — ${title}`,
          text: `${title} · ${formatPrice(product.priceUzs)}`,
          url,
        });
        return;
      } catch {
        // Fallback to clipboard copy
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      showToast({
        title: t.shareModelCopied,
        subtitle: title,
        image: images[0],
      });
    } catch {
      // ignore clipboard errors
    }
  };

  const handlePhotoPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const py = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));

    if (zoomed) {
      setZoomOrigin({ x: px * 100, y: py * 100 });
      return;
    }

    if (e.pointerType === 'touch') return;
    setPhotoTilt({
      rx: (0.5 - py) * 6,
      ry: (px - 0.5) * 7,
      gx: px * 100,
      gy: py * 100,
      hovered: true,
    });
  };

  const handleToggleZoom = (e: React.MouseEvent<HTMLDivElement>) => {
    hapticTap('light');
    if (!zoomed) {
      const rect = e.currentTarget.getBoundingClientRect();
      const px = Math.min(90, Math.max(10, ((e.clientX - rect.left) / rect.width) * 100));
      const py = Math.min(90, Math.max(10, ((e.clientY - rect.top) / rect.height) * 100));
      setZoomOrigin({ x: px, y: py });
      setPhotoTilt({ rx: 0, ry: 0, gx: 50, gy: 45, hovered: false });
      setZoomed(true);
    } else {
      setZoomed(false);
    }
  };

  const handleFeatureChipClick = (feat: string) => {
    hapticTap('light');
    const isSame = activeFeature === feat;
    if (isSame) {
      setActiveFeature(null);
      setActiveInspectPin(null);
      setActiveLayer(null);
      return;
    }

    setActiveFeature(feat);
    if (
      product &&
      product.category !== 'accessories' &&
      product.category !== 'tights_socks'
    ) {
      const mappedLayer = LAYER_FEATURE_MAP[feat];
      if (explodedImage && mappedLayer) {
        setZoomed(false);
        setViewMode('inspect');
        setActiveLayer(mappedLayer);
        return;
      }
      const mappedPin = PIN_FEATURE_MAP[feat];
      if (mappedPin) {
        setZoomed(false);
        setViewMode('inspect');
        setActiveInspectPin(mappedPin);
      }
    }
  };

  const stepImage = (delta: -1 | 1) => {
    hapticTap('light');
    setZoomed(false);
    setActiveImageIdx((prev) => (prev + delta + images.length) % images.length);
  };

  const igHandle = settings?.instagramHandle ?? '@woopy.uz';
  const instagramDirectHref = buildInstagramDirectUrl(igHandle);

  const askText = product
    ? locale === 'uz'
      ? `Assalomu alaykum! Woopy Papi modeli bo'yicha so'ramoqchiman: ${title} (${product.sku})${selectedSize !== null ? `, ${selectedSize === 0 ? t.oneSizeLabel : `${selectedSize}-o'lcham`}` : ''}.`
      : `Здравствуйте! Интересует модель Woopy Papi: ${title} (${product.sku})${selectedSize !== null ? `, ${selectedSize === 0 ? t.oneSizeLabel : `размер ${selectedSize}`}` : ''}.`
    : '';

  const telegramHref = buildTelegramUrl(settings?.telegramManager ?? '@woopypapi_manager', askText);

  const isFootwear =
    product !== null &&
    product.category !== 'accessories' &&
    product.category !== 'tights_socks';

  // Compute live insole & child foot fit margin (footwear only — not socks/tights or care kits)
  const fitEvaluation = (() => {
    if (
      !isFootwear ||
      !currentSizeObj ||
      currentSizeObj.euSize === 0 ||
      currentSizeObj.insoleCm <= 0
    ) {
      return null;
    }
    const insolePct = Math.min(100, Math.max(24, ((currentSizeObj.insoleCm - 10) / 16) * 100));
    if (!childProfile) {
      return { insolePct, marginCm: null, footPct: null, tone: 'neutral' as const, label: null };
    }
    const marginCm = Number((currentSizeObj.insoleCm - childProfile.footCm).toFixed(1));
    const footPct = Math.min(
      insolePct,
      Math.max(16, ((childProfile.footCm - 10) / 16) * 100),
    );
    if (marginCm < 0.4) {
      return { insolePct, marginCm, footPct, tone: 'snug' as const, label: t.fitStatusSnug };
    }
    if (marginCm <= 1.2) {
      return { insolePct, marginCm, footPct, tone: 'perfect' as const, label: t.fitStatusPerfect };
    }
    return { insolePct, marginCm, footPct, tone: 'roomy' as const, label: t.fitStatusRoomy };
  })();

  return (
    <MotionSheet
      open={Boolean(product)}
      onClose={onClose}
      maxHeightClass="max-h-[93dvh]"
      desktopVariant="modal"
      desktopWidthClass="md:max-w-[920px]"
      ariaLabel={title}
    >
      {product && (
        <>
          {/* Mobile floating actions over photo (desktop uses dedicated non-overlapping header strip) */}
          <div className="md:hidden absolute top-3.5 right-3.5 z-30 flex items-center gap-1.5">
            <motion.button
              type="button"
              whileTap={{ scale: 0.88 }}
              onClick={handleShare}
              aria-label={t.shareModelLabel}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/92 text-[var(--ink-primary)] shadow-xs border border-[var(--border-hairline)] hover:border-[var(--accent-gold)]"
            >
              <Share2 className="h-4 w-4" />
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.85 }}
              onClick={() => {
                const added = toggleFavorite(product.id);
                showToast({
                  title: added ? t.addedToWishlist : t.removedFromWishlist,
                  subtitle: title,
                  image: images[0],
                });
              }}
              aria-label={favored ? t.removeFromWishlistLabel : t.addToWishlistLabel}
              aria-pressed={favored}
              className={`flex h-9 w-9 items-center justify-center rounded-full shadow-xs border transition-colors ${
                favored
                  ? 'bg-white border-[#D65A62]/35 text-[#D65A62]'
                  : 'bg-white/92 border-[var(--border-hairline)] text-[var(--ink-primary)] hover:border-[#D65A62]/40'
              }`}
            >
              <Heart className={`h-4 w-4 ${favored ? 'fill-[#D65A62]' : ''}`} />
            </motion.button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/92 text-[var(--ink-primary)] shadow-xs border border-[var(--border-hairline)] hover:bg-[var(--bg-linen)]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Mobile: vertical scroll + sticky footer. Tablet/PC (md+): 2-column interactive editorial modal */}
          <div className="flex flex-1 flex-col overflow-hidden md:grid md:grid-cols-[1.04fr_1fr] md:h-[min(700px,86dvh)]">
            <div className="flex-1 overflow-y-auto md:contents">
              {/* Left Column / Top Media: Interactive 3D Tilt + 2x Zoom Loupe | Orthopedic Inspector */}
              <div className="relative aspect-[4/4.1] md:aspect-auto md:h-full w-full bg-[#F6F2EA] overflow-hidden md:border-r md:border-[var(--border-hairline)] select-none">
                {ambientAura && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-10"
                    style={{
                      background: `radial-gradient(circle at 18% 85%, ${ambientAura}, transparent 58%)`,
                    }}
                  />
                )}

                {/* Mode Switcher: Photo | Exploded Layers (or Orthopedic Inspector fallback) */}
                {product.category !== 'accessories' && product.category !== 'tights_socks' && (
                  <div className="absolute top-3.5 left-3.5 z-30 inline-flex items-center rounded-full bg-white/92 backdrop-blur-md p-0.5 border border-[var(--border-hairline)] shadow-xs">
                    {(['photo', 'inspect'] as const).map((mode) => {
                      const active = viewMode === mode;
                      return (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => {
                            hapticTap('light');
                            setZoomed(false);
                            setViewMode(mode);
                            if (mode === 'photo') {
                              setActiveInspectPin(null);
                              setActiveLayer(null);
                            }
                          }}
                          className={`relative z-10 inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11.5px] font-semibold transition-colors ${
                            active ? 'text-white' : 'text-[var(--ink-secondary)]'
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="detail-view-pill"
                              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                              className="absolute inset-0 -z-10 rounded-full bg-[var(--ink-primary)]"
                            />
                          )}
                          {mode === 'photo' ? (
                            <>
                              <ImageIcon className="h-3.5 w-3.5" />
                              {t.viewPhotoTab}
                            </>
                          ) : explodedImage ? (
                            <>
                              <Layers className="h-3.5 w-3.5" />
                              {t.viewLayersTab}
                            </>
                          ) : (
                            <>
                              <ShieldCheck className="h-3.5 w-3.5" />
                              {t.viewInspectTab}
                            </>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}

                <AnimatePresence mode="wait">
                  {viewMode === 'photo' ? (
                    <motion.div
                      key="photo-view"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.18 }}
                      className="relative h-full w-full"
                    >
                      {/* Interactive 3D tilt + click-to-zoom 2x studio stage */}
                      <motion.div
                        onPointerMove={handlePhotoPointerMove}
                        onPointerLeave={() => {
                          setPhotoTilt({ rx: 0, ry: 0, gx: 50, gy: 45, hovered: false });
                        }}
                        onClick={handleToggleZoom}
                        animate={{
                          rotateX: zoomed ? 0 : photoTilt.rx,
                          rotateY: zoomed ? 0 : photoTilt.ry,
                        }}
                        transition={{ type: 'spring', stiffness: 260, damping: 24 }}
                        style={{ transformPerspective: 1000 }}
                        className={`h-full w-full overflow-hidden ${
                          zoomed ? 'cursor-zoom-out' : 'cursor-zoom-in'
                        }`}
                      >
                        <AnimatePresence mode="wait">
                          <motion.img
                            key={images[activeImageIdx] ?? images[0]}
                            src={images[activeImageIdx] ?? images[0]}
                            alt={title}
                            draggable={false}
                            initial={{ opacity: 0.35, scale: 1.03 }}
                            animate={{
                              opacity: 1,
                              scale: zoomed ? 1.95 : 1,
                            }}
                            exit={{ opacity: 0.25 }}
                            transition={{ type: 'spring', stiffness: 230, damping: 26 }}
                            style={{
                              transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
                            }}
                            className="h-full w-full object-cover will-change-transform"
                          />
                        </AnimatePresence>

                        {/* Satin specular reflection following cursor */}
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
                          style={{
                            opacity: photoTilt.hovered && !zoomed ? 1 : 0,
                            background: `radial-gradient(circle 200px at ${photoTilt.gx}% ${photoTilt.gy}%, rgba(255,250,240,0.36), transparent 70%)`,
                          }}
                        />
                      </motion.div>

                      {/* Interactive Zoom Indicator Pill */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          hapticTap('light');
                          setZoomed((z) => !z);
                          if (zoomed) setZoomOrigin({ x: 50, y: 50 });
                        }}
                        className="absolute bottom-3 left-3 z-20 inline-flex items-center gap-1.5 rounded-full bg-white/90 backdrop-blur-md border border-[var(--border-hairline)] px-2.5 py-1 text-[11px] font-semibold text-[var(--ink-secondary)] shadow-xs hover:border-[var(--accent-gold)]"
                      >
                        {zoomed ? (
                          <>
                            <ZoomOut className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
                            {t.zoomOutHint}
                          </>
                        ) : (
                          <>
                            <ZoomIn className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
                            {t.tapToZoomHint}
                          </>
                        )}
                      </button>

                      {/* Multi-photo navigation arrows & thumbnail rail */}
                      {images.length > 1 && (
                        <>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              stepImage(-1);
                            }}
                            aria-label="Previous photo"
                            className="absolute left-3 top-1/2 z-20 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 border border-[var(--border-hairline)] text-[var(--ink-primary)] shadow-xs hover:bg-white"
                          >
                            <ChevronLeft className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              stepImage(1);
                            }}
                            aria-label="Next photo"
                            className="absolute right-3 top-1/2 z-20 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 border border-[var(--border-hairline)] text-[var(--ink-primary)] shadow-xs hover:bg-white"
                          >
                            <ChevronRight className="h-4 w-4" />
                          </button>

                          <div className="absolute bottom-3 right-3 z-20 flex items-center gap-1.5 rounded-2xl bg-white/88 backdrop-blur-md p-1 border border-[var(--border-hairline)] shadow-xs">
                            {images.map((img, idx) => (
                              <button
                                key={img + idx}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  hapticTap('light');
                                  setZoomed(false);
                                  setActiveImageIdx(idx);
                                }}
                                aria-label={`Photo ${idx + 1}`}
                                className={`h-9 w-9 overflow-hidden rounded-xl border-2 transition-all ${
                                  idx === activeImageIdx
                                    ? 'border-[var(--ink-primary)] scale-105'
                                    : 'border-transparent opacity-70 hover:opacity-100'
                                }`}
                              >
                                <img src={img} alt="" className="h-full w-full object-cover" />
                              </button>
                            ))}
                          </div>
                        </>
                      )}
                    </motion.div>
                  ) : (
                    <motion.div
                      key="inspect-view"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="h-full w-full p-2 pt-14 md:p-4 md:pt-16"
                    >
                      {explodedImage ? (
                        <ExplodedLayersViewer
                          assembledImage={assembledImage}
                          explodedImage={explodedImage}
                          alt={title}
                          upperMaterial={upper}
                          liningMaterial={lining}
                          isWinter={product.category === 'winter'}
                          heightClass="h-full"
                          selectedLayer={activeLayer}
                          onLayerChange={(layer) => setActiveLayer(layer)}
                        />
                      ) : (
                        <OrthoPhotoStage
                          image={images[activeImageIdx] ?? images[0]}
                          alt={title}
                          heightClass="h-full"
                          showPins={true}
                          ambientColor={ambientAura}
                          selectedPin={activeInspectPin}
                          onPinChange={(pin) => {
                            setActiveInspectPin(pin);
                            setActiveFeature(pin);
                          }}
                        />
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Right Column on Desktop (dedicated top action strip + scrollable content + pinned footer) */}
              <div className="md:flex md:flex-col md:h-full md:overflow-hidden">
                <div className="hidden md:flex shrink-0 items-center justify-between gap-2 px-6 py-3 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]">
                  <div className="flex items-center gap-2 text-[12px] text-[var(--ink-muted)] min-w-0">
                    <span className="truncate">
                      {product.line} · {t.categories[product.category]}
                    </span>
                    <span className="tabular-nums shrink-0 text-[var(--ink-secondary)] font-medium">
                      {product.sku}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.88 }}
                      onClick={handleShare}
                      aria-label={t.shareModelLabel}
                      className="flex h-8.5 w-8.5 items-center justify-center rounded-full bg-[var(--bg-canvas)] text-[var(--ink-primary)] border border-[var(--border-hairline)] hover:border-[var(--accent-gold)]"
                    >
                      <Share2 className="h-4 w-4" />
                    </motion.button>

                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.85 }}
                      onClick={() => {
                        const added = toggleFavorite(product.id);
                        showToast({
                          title: added ? t.addedToWishlist : t.removedFromWishlist,
                          subtitle: title,
                          image: images[0],
                        });
                      }}
                      aria-label={favored ? t.removeFromWishlistLabel : t.addToWishlistLabel}
                      aria-pressed={favored}
                      className={`flex h-8.5 w-8.5 items-center justify-center rounded-full border transition-colors ${
                        favored
                          ? 'bg-white border-[#D65A62]/35 text-[#D65A62]'
                          : 'bg-[var(--bg-canvas)] border-[var(--border-hairline)] text-[var(--ink-primary)] hover:border-[#D65A62]/40'
                      }`}
                    >
                      <Heart className={`h-4 w-4 ${favored ? 'fill-[#D65A62]' : ''}`} />
                    </motion.button>

                    <button
                      type="button"
                      onClick={onClose}
                      aria-label="Close"
                      className="flex h-8.5 w-8.5 items-center justify-center rounded-full bg-[var(--bg-linen)] text-[var(--ink-primary)] hover:bg-[var(--bg-linen-deep)]"
                    >
                      <X className="h-4.5 w-4.5" />
                    </button>
                  </div>
                </div>

                <div className="px-4 pt-4 pb-8 md:px-6 md:pt-5 md:pb-8 md:flex-1 md:overflow-y-auto space-y-5">
                  {/* Header + Price with/without discount */}
                  <div>
                    <div className="flex md:hidden items-center justify-between text-[12px] text-[var(--ink-muted)]">
                      <span>
                        {product.line} · {t.categories[product.category]}
                      </span>
                      <span className="tabular-nums">{product.sku}</span>
                    </div>
                    <h2 className="mt-1 font-display text-[26px] md:text-[30px] leading-[1.12] font-semibold text-[var(--ink-primary)]">
                      {title}
                    </h2>
                    <div className="mt-2 space-y-1.5 tabular-nums">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <span className="text-[20px] md:text-[22px] font-bold text-[var(--ink-primary)]">
                          {formatPrice(product.priceUzs)}
                        </span>
                        {discount?.hasDiscount && (
                          <>
                            <span className="text-[14px] text-[var(--ink-muted)] line-through">
                              {formatPrice(discount.originalPriceUzs)}
                            </span>
                            <span className="rounded-full bg-[var(--accent-alert)] px-2 py-0.5 text-[11.5px] font-bold text-white">
                              -{discount.percentOff}%
                            </span>
                          </>
                        )}
                      </div>
                      {discount?.hasDiscount && (
                        <div className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-sage-soft)] border border-[var(--accent-sage)]/25 px-2.5 py-1 text-[12px] font-semibold text-[var(--accent-sage)]">
                          <span>
                            {t.youSaveLabel}: {formatPrice(discount.savingsUzs)} (-{discount.percentOff}%)
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Interactive Size Picker + Live Insole Fit Gauge */}
                  <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-3.5 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[13px] font-semibold text-[var(--ink-primary)]">
                        {t.selectSizePrompt}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenSizeFinder();
                        }}
                        className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[var(--accent-gold)] hover:underline"
                      >
                        <Ruler className="h-3.5 w-3.5" />
                        {t.navSizeFinder}
                      </button>
                    </div>

                    <div
                      className={
                        product.sizes.length === 1 && product.sizes[0].euSize === 0
                          ? 'grid grid-cols-1 gap-2'
                          : 'grid grid-cols-4 gap-2'
                      }
                    >
                      {product.sizes.map((s) => {
                        const disabled = s.stockQty <= 0;
                        const active = selectedSize === s.euSize;
                        const isUniversal = s.euSize === 0;
                        const isChildMatch = childProfile?.euSize === s.euSize && !disabled;
                        return (
                          <motion.button
                            key={s.euSize}
                            type="button"
                            disabled={disabled}
                            whileTap={disabled ? undefined : { scale: 0.92 }}
                            onClick={() => {
                              hapticTap('light');
                              setSelectedSize(s.euSize);
                            }}
                            className={`relative flex flex-col items-center justify-center rounded-xl py-2 px-1 border transition-colors tabular-nums ${
                              disabled
                                ? 'border-[var(--border-hairline)] bg-[var(--bg-linen)]/60 text-[var(--ink-muted)]/55 line-through cursor-not-allowed'
                                : active
                                  ? 'border-[var(--ink-primary)] bg-[var(--ink-primary)] text-white shadow-xs'
                                  : isChildMatch
                                    ? 'border-[var(--accent-sage)] bg-[var(--accent-sage-soft)] text-[var(--ink-primary)]'
                                    : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--ink-primary)] hover:border-[var(--accent-gold)]'
                            }`}
                          >
                            <span className="text-[14px] font-bold">
                              {isUniversal ? t.oneSizeLabel : s.euSize}
                            </span>
                            {!isUniversal && (
                              <span
                                className={`text-[10.5px] ${
                                  active ? 'text-white/80' : 'text-[var(--ink-muted)]'
                                }`}
                              >
                                {s.insoleCm} {t.cmUnit}
                              </span>
                            )}
                          </motion.button>
                        );
                      })}
                    </div>

                    {/* Animated Live Insole & Fit Margin Bar */}
                    {fitEvaluation && currentSizeObj && (
                      <div className="space-y-1.5 pt-1">
                        <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-linen)]">
                          <motion.div
                            initial={false}
                            animate={{ width: `${fitEvaluation.insolePct}%` }}
                            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                            className="h-full rounded-full bg-[linear-gradient(90deg,#D9B566_0%,#B58E43_100%)]"
                          />
                          {fitEvaluation.footPct !== null && (
                            <motion.div
                              initial={false}
                              animate={{ width: `${fitEvaluation.footPct}%` }}
                              transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                              className="absolute inset-y-0 left-0 rounded-full bg-[var(--ink-primary)]"
                            />
                          )}
                        </div>
                        {fitEvaluation.marginCm !== null && fitEvaluation.label && (
                          <div
                            className={`flex items-center justify-between gap-2 text-[11.5px] font-semibold tabular-nums ${
                              fitEvaluation.tone === 'perfect'
                                ? 'text-[var(--accent-sage)]'
                                : fitEvaluation.tone === 'snug'
                                  ? 'text-[var(--accent-alert)]'
                                  : 'text-[var(--accent-gold)]'
                            }`}
                          >
                            <span>
                              {t.fitMarginLabel}:{' '}
                              {fitEvaluation.marginCm >= 0
                                ? `+${fitEvaluation.marginCm}`
                                : fitEvaluation.marginCm}{' '}
                              {t.cmUnit}
                            </span>
                            <span className="truncate">{fitEvaluation.label}</span>
                          </div>
                        )}
                      </div>
                    )}

                    {currentSizeObj && (
                      <div className="flex items-center justify-between gap-2 text-[12px] pt-1 border-t border-[var(--border-hairline)]">
                        <span className="text-[var(--ink-muted)] tabular-nums">
                          {currentSizeObj.euSize === 0 ? (
                            <strong className="text-[var(--ink-primary)]">{t.oneSizeLabel}</strong>
                          ) : (
                            <>
                              {isFootwear ? t.insoleLabel : t.footSizeApproxLabel}:{' '}
                              <strong className="text-[var(--ink-primary)]">
                                {currentSizeObj.insoleCm} {t.cmUnit}
                              </strong>
                            </>
                          )}
                        </span>

                        <div className="flex items-center gap-2">
                          {inCartQty > 0 && (
                            <span className="rounded-full bg-[var(--accent-gold-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--accent-gold)] tabular-nums">
                              {t.inCartQtyLabel}: {inCartQty}
                            </span>
                          )}
                          {currentSizeObj.stockQty === 1 ? (
                            <span className="font-semibold text-[var(--accent-alert)]">
                              {t.lastPairLabel}
                            </span>
                          ) : (
                            <span className="font-semibold text-[var(--accent-sage)]">
                              {t.inStockLabel} ({currentSizeObj.stockQty})
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Description */}
                  {description && (
                    <p className="text-[13.5px] leading-relaxed text-[var(--ink-secondary)]">
                      {description}
                    </p>
                  )}

                  {/* Interactive Orthopedic Passport (shoes) or Material Specs (tights/socks/accessories) */}
                  <div className="rounded-2xl bg-[var(--bg-linen)] p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-[13.5px] font-semibold text-[var(--ink-primary)]">
                        <ShieldCheck className="h-4 w-4 text-[var(--accent-sage)]" />
                        {isFootwear ? t.productPassportTitle : t.materialSpecsTitle}
                      </div>
                      {isFootwear && product.orthopedicFeatures.length > 0 && (
                        <span className="text-[10.5px] font-medium text-[var(--ink-muted)]">
                          {t.orthoPassportTapHint}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 text-[12.5px]">
                      <div className="rounded-xl bg-[var(--bg-surface)] p-2.5 border border-[var(--border-hairline)]">
                        <div className="text-[11px] text-[var(--ink-muted)]">{t.upperMaterial}</div>
                        <div className="mt-0.5 font-medium text-[var(--ink-primary)]">{upper}</div>
                      </div>
                      <div className="rounded-xl bg-[var(--bg-surface)] p-2.5 border border-[var(--border-hairline)]">
                        <div className="text-[11px] text-[var(--ink-muted)]">{t.liningMaterial}</div>
                        <div className="mt-0.5 font-medium text-[var(--ink-primary)]">{lining}</div>
                      </div>
                    </div>

                    {isFootwear && product.orthopedicFeatures.length > 0 && (
                      <div className="space-y-2">
                        <div className="flex flex-wrap gap-1.5">
                          {product.orthopedicFeatures.map((feat) => {
                            const isActive = activeFeature === feat;
                            const hasPhotoPin =
                              Boolean(PIN_FEATURE_MAP[feat]) &&
                              product.category !== 'accessories' &&
                              product.category !== 'tights_socks';
                            return (
                              <motion.button
                                key={feat}
                                type="button"
                                whileTap={{ scale: 0.94 }}
                                onClick={() => handleFeatureChipClick(feat)}
                                aria-pressed={isActive}
                                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11.5px] font-semibold border transition-colors ${
                                  isActive
                                    ? 'border-[var(--accent-sage)] bg-[var(--accent-sage)] text-white shadow-xs'
                                    : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[var(--accent-gold)]'
                                }`}
                              >
                                {hasPhotoPin ? (
                                  <Sparkles
                                    className={`h-3 w-3 ${
                                      isActive ? 'text-[#F4D996]' : 'text-[var(--accent-gold)]'
                                    }`}
                                  />
                                ) : (
                                  <Check
                                    className={`h-3 w-3 ${
                                      isActive ? 'text-white' : 'text-[var(--accent-sage)]'
                                    }`}
                                  />
                                )}
                                {t.orthoFeatures[feat] ?? feat}
                              </motion.button>
                            );
                          })}
                        </div>

                        <AnimatePresence mode="wait">
                          {activeFeature && t.orthoFeatureDescriptions[activeFeature] && (
                            <motion.div
                              key={activeFeature}
                              initial={{ opacity: 0, y: -4 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -4 }}
                              transition={{ duration: 0.16 }}
                              className="rounded-xl bg-[var(--bg-surface)] border border-[var(--accent-sage)]/30 p-3 text-[12px] leading-relaxed text-[var(--ink-secondary)]"
                            >
                              <div className="font-semibold text-[var(--ink-primary)] mb-0.5">
                                {t.orthoFeatures[activeFeature] ?? activeFeature}
                              </div>
                              {t.orthoFeatureDescriptions[activeFeature]}
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    )}
                  </div>

                  {/* Pair-With Companion Strip: matching tights/socks & care kit */}
                  {companions.length > 0 && (
                    <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-3.5 space-y-2.5">
                      <div>
                        <div className="flex items-center gap-1.5 text-[13px] font-semibold text-[var(--ink-primary)]">
                          <Sparkles className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
                          <span>{t.pairWithTitle}</span>
                        </div>
                        <p className="text-[11.5px] text-[var(--ink-muted)] mt-0.5">
                          {t.pairWithSubtitle}
                        </p>
                      </div>

                      <div className="space-y-2">
                        {companions.map(({ product: comp, recommendedSize, exactSizeMatch }) => {
                          const compTitle = pickText(comp.titleRu, comp.titleUz);
                          const compCover = resolveAssetUrl(
                            comp.images[0] || '/demo-shoes/papi-socks-set.jpg',
                          );
                          const compQtyInCart = getItemQty(comp.id, recommendedSize);

                          return (
                            <div
                              key={comp.id}
                              className="flex items-center gap-2.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] p-2"
                            >
                              <button
                                type="button"
                                onClick={() => onSelectProduct?.(comp)}
                                className="flex flex-1 min-w-0 items-center gap-2.5 text-left"
                              >
                                <img
                                  src={compCover}
                                  alt={compTitle}
                                  className="h-12 w-12 shrink-0 rounded-xl object-cover bg-[#F6F2EA]"
                                />
                                <div className="min-w-0 flex-1">
                                  <div className="text-[12px] font-semibold text-[var(--ink-primary)] truncate">
                                    {compTitle}
                                  </div>
                                  <div className="mt-0.5 flex items-center gap-1.5 flex-wrap tabular-nums">
                                    <span className="text-[12px] font-bold text-[var(--accent-gold)]">
                                      {formatPrice(comp.priceUzs)}
                                    </span>
                                    <span className="text-[10.5px] text-[var(--ink-muted)]">
                                      {recommendedSize === 0
                                        ? t.oneSizeLabel
                                        : `${recommendedSize} EU`}
                                    </span>
                                    {exactSizeMatch && (
                                      <span className="rounded-full bg-[var(--accent-sage-soft)] px-1.5 py-0.5 text-[9.5px] font-semibold text-[var(--accent-sage)]">
                                        {t.pairWithMatchSize}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  hapticTap('medium');
                                  addItem(comp, recommendedSize);
                                  showToast({
                                    title: t.addedToCart,
                                    subtitle:
                                      recommendedSize === 0
                                        ? compTitle
                                        : `${compTitle} · ${recommendedSize} EU`,
                                    image: compCover,
                                    actionLabel: t.navCart,
                                    onAction: () => {
                                      onClose();
                                      onOpenCart();
                                    },
                                  });
                                }}
                                className={`shrink-0 inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11.5px] font-semibold transition-colors ${
                                  compQtyInCart > 0
                                    ? 'bg-[var(--accent-sage)] text-white'
                                    : 'bg-[var(--ink-primary)] text-white hover:opacity-92'
                                }`}
                              >
                                {compQtyInCart > 0 ? (
                                  <>
                                    <Check className="h-3 w-3" />
                                    <span>{compQtyInCart}</span>
                                  </>
                                ) : (
                                  <>
                                    <Plus className="h-3 w-3" />
                                    <span>{t.pairWithAddLabel}</span>
                                  </>
                                )}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Secondary action: Telegram quick question */}
                  <a
                    href={telegramHref}
                    target="_blank"
                    rel="noreferrer"
                    className="flex w-full items-center justify-center gap-2 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-3 text-[13.5px] font-semibold text-[var(--ink-primary)] hover:border-[var(--accent-gold)] transition-colors"
                  >
                    <Send className="h-4 w-4 text-[#229ED9]" />
                    {t.askInTelegram}
                  </a>
                </div>

                {/* Desktop Sticky CTA bar inside right column: Buy in Instagram Direct + Add to Cart */}
                <div className="hidden md:flex border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] px-6 py-4 gap-2.5">
                  {currentSizeObj && currentSizeObj.stockQty > 0 ? (
                    <a
                      href={instagramDirectHref}
                      target="_blank"
                      rel="noreferrer"
                      className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[linear-gradient(135deg,#1C1917_0%,#4A2038_55%,#A2356C_100%)] py-3.5 px-4 text-[14px] font-semibold text-white hover:opacity-95 transition-opacity"
                    >
                      <Instagram className="h-4 w-4 shrink-0" />
                      <span>{t.buyInInstagram}</span>
                    </a>
                  ) : (
                    <span className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[var(--bg-linen-deep)] py-3.5 px-4 text-[14px] font-semibold text-[var(--ink-muted)] cursor-not-allowed">
                      {t.outOfStockLabel}
                    </span>
                  )}

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    disabled={!currentSizeObj || currentSizeObj.stockQty <= 0}
                    onClick={handleAdd}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-2xl border px-4 py-3.5 text-[13.5px] font-semibold whitespace-nowrap transition-colors ${
                      justAdded
                        ? 'border-[var(--accent-sage)] bg-[var(--accent-sage)] text-white'
                        : !currentSizeObj
                          ? 'border-[var(--border-hairline)] bg-[var(--bg-linen)] text-[var(--ink-muted)] cursor-not-allowed'
                          : 'border-[var(--ink-primary)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:bg-[var(--bg-linen)]'
                    }`}
                  >
                    {justAdded ? (
                      <>
                        <Check className="h-4 w-4" />
                        {t.navCart}
                      </>
                    ) : (
                      <>
                        <ShoppingBag className="h-4 w-4" />
                        <span>{t.navCart}</span>
                        {inCartQty > 0 && (
                          <span className="rounded-full bg-[var(--accent-gold)] px-1.5 py-0.5 text-[10.5px] font-bold text-white tabular-nums">
                            {inCartQty}
                          </span>
                        )}
                      </>
                    )}
                  </motion.button>
                </div>
              </div>
            </div>

            {/* Mobile Sticky CTA bar: Buy in Instagram Direct + Add to Cart */}
            <div className="md:hidden border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 pt-3 safe-bottom flex gap-2">
              {currentSizeObj && currentSizeObj.stockQty > 0 ? (
                <a
                  href={instagramDirectHref}
                  target="_blank"
                  rel="noreferrer"
                  className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[linear-gradient(135deg,#1C1917_0%,#4A2038_55%,#A2356C_100%)] py-3.5 px-3.5 text-[14px] font-semibold text-white active:scale-[0.98] transition-transform"
                >
                  <Instagram className="h-4 w-4 shrink-0" />
                  <span className="truncate">{t.buyInInstagram}</span>
                </a>
              ) : (
                <span className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[var(--bg-linen-deep)] py-3.5 px-3.5 text-[14px] font-semibold text-[var(--ink-muted)] cursor-not-allowed">
                  {t.outOfStockLabel}
                </span>
              )}

              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                disabled={!currentSizeObj || currentSizeObj.stockQty <= 0}
                onClick={handleAdd}
                className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-2xl border px-3.5 py-3.5 text-[13.5px] font-semibold whitespace-nowrap transition-colors ${
                  justAdded
                    ? 'border-[var(--accent-sage)] bg-[var(--accent-sage)] text-white'
                    : !currentSizeObj
                      ? 'border-[var(--border-hairline)] bg-[var(--bg-linen)] text-[var(--ink-muted)] cursor-not-allowed'
                      : 'border-[var(--ink-primary)] bg-[var(--bg-surface)] text-[var(--ink-primary)]'
                }`}
              >
                {justAdded ? (
                  <Check className="h-4 w-4" />
                ) : (
                  <ShoppingBag className="h-4 w-4" />
                )}
                <span>{t.navCart}</span>
                {inCartQty > 0 && (
                  <span className="rounded-full bg-[var(--accent-gold)] px-1.5 py-0.5 text-[10.5px] font-bold text-white tabular-nums">
                    {inCartQty}
                  </span>
                )}
              </motion.button>
            </div>
          </div>
        </>
      )}
    </MotionSheet>
  );
}
