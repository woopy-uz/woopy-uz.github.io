import { useCallback, useEffect, useState } from 'react';
import { Link2, Percent, Plus, Trash2, Upload, X } from 'lucide-react';
import {
  applyDiscountToBasePrice,
  getDiscountInfo,
  type DiscountMode,
} from '@shared/discount';
import { getInsoleForSize, WOOPY_SIZE_CHART } from '@shared/sizeChart';
import type {
  Product,
  ProductBadge,
  ProductInput,
  ProductSizeStock,
  ShoeCategory,
  ShoeGender,
  ShoeLine,
} from '@shared/types';
import { api } from '@/lib/api';

const DIRECT_UPLOAD_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_DIRECT_BYTES = 5 * 1024 * 1024;
const MAX_DIMENSION_PX = 1800;

/**
 * Automatically converts oversized photos (> 5 MB) or uncommon formats (BMP, AVIF, HEIC, etc.)
 * into crisp, verified JPEG images via an offscreen canvas so uploads never fail unexpectedly.
 */
async function prepareImageForUpload(file: File): Promise<File> {
  if (DIRECT_UPLOAD_TYPES.has(file.type) && file.size > 0 && file.size <= MAX_DIRECT_BYTES) {
    return file;
  }

  try {
    const objectUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Image decode failed'));
        el.src = objectUrl;
      });

      const scale = Math.min(1, MAX_DIMENSION_PX / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
      const w = Math.max(1, Math.round(img.naturalWidth * scale));
      const h = Math.max(1, Math.round(img.naturalHeight * scale));

      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return file;

      ctx.fillStyle = '#FAF8F4';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.88),
      );
      if (!blob) return file;
      const safeBase = file.name.replace(/\.[^.]+$/, '') || 'photo';
      return new File([blob], `${safeBase}.jpg`, { type: 'image/jpeg' });
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  } catch {
    return file;
  }
}

const ORTHO_OPTIONS: Array<{ key: string; label: string }> = [
  { key: 'rigid_heel', label: 'Жёсткий задник' },
  { key: 'arch_support', label: 'Супинатор' },
  { key: 'natural_leather', label: 'Натуральная кожа' },
  { key: 'flex_sole', label: 'Гибкая подошва' },
  { key: 'velcro_fit', label: 'Липучки' },
  { key: 'anti_slip', label: 'Цепкий протектор' },
  { key: 'natural_fur', label: 'Натуральная овчина' },
];

interface ProductEditorProps {
  product: Product | null;
  onClose: () => void;
  onSaved: () => void;
}

export function ProductEditor({ product, onClose, onSaved }: ProductEditorProps) {
  const [sku, setSku] = useState(product?.sku ?? `WP-${Math.floor(600 + Math.random() * 300)}`);
  const [titleRu, setTitleRu] = useState(product?.titleRu ?? '');
  const [titleUz, setTitleUz] = useState(product?.titleUz ?? '');
  const [line, setLine] = useState<ShoeLine>(product?.line ?? 'Woopy');
  const [category, setCategory] = useState<ShoeCategory>(product?.category ?? 'sandals');
  const [gender, setGender] = useState<ShoeGender>(product?.gender ?? 'unisex');
  const initialDiscount = product
    ? getDiscountInfo(product.priceUzs, product.oldPriceUzs)
    : null;
  const [basePriceUzs, setBasePriceUzs] = useState(
    String(initialDiscount ? initialDiscount.originalPriceUzs : 450000),
  );
  const [discountType, setDiscountType] = useState<'none' | DiscountMode>(
    initialDiscount?.hasDiscount ? 'percent' : 'none',
  );
  const [discountValue, setDiscountValue] = useState(
    initialDiscount?.hasDiscount ? String(initialDiscount.percentOff) : '',
  );
  const [badge, setBadge] = useState<string>(product?.badge ?? '');
  const [isActive, setIsActive] = useState(product?.isActive ?? true);
  const [upperMaterialRu, setUpperMaterialRu] = useState(product?.upperMaterialRu ?? 'Натуральная кожа');
  const [upperMaterialUz, setUpperMaterialUz] = useState(product?.upperMaterialUz ?? 'Tabiiy charm');
  const [liningMaterialRu, setLiningMaterialRu] = useState(product?.liningMaterialRu ?? 'Натуральная кожа');
  const [liningMaterialUz, setLiningMaterialUz] = useState(product?.liningMaterialUz ?? 'Tabiiy charm');
  const [descriptionRu, setDescriptionRu] = useState(product?.descriptionRu ?? '');
  const [descriptionUz, setDescriptionUz] = useState(product?.descriptionUz ?? '');
  const [orthopedicFeatures, setOrthopedicFeatures] = useState<string[]>(
    product?.orthopedicFeatures ?? ['rigid_heel', 'arch_support', 'natural_leather'],
  );
  const [images, setImages] = useState<string[]>(product?.images ?? []);
  const [sizes, setSizes] = useState<ProductSizeStock[]>(
    product?.sizes ??
      [21, 22, 23, 24, 25].map((eu) => ({ euSize: eu, insoleCm: getInsoleForSize(eu), stockQty: 2 })),
  );
  const [newSizeEu, setNewSizeEu] = useState('26');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [urlInputOpen, setUrlInputOpen] = useState(false);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleFeature = (key: string) => {
    setOrthopedicFeatures((prev) =>
      prev.includes(key) ? prev.filter((f) => f !== key) : [...prev, key],
    );
  };

  const uploadFiles = useCallback(async (fileList: FileList | File[]) => {
    const files = Array.from(fileList).filter((f) => f.size > 0);
    if (files.length === 0) return;

    setUploading(true);
    setUploadError(null);
    const errors: string[] = [];

    for (const rawFile of files) {
      try {
        const readyFile = await prepareImageForUpload(rawFile);
        const { url } = await api.adminUploadImage(readyFile);
        setImages((prev) => [...prev, url]);
      } catch (err) {
        errors.push(err instanceof Error ? err.message : `Ошибка загрузки ${rawFile.name}`);
      }
    }

    if (errors.length > 0) {
      setUploadError(errors[0]);
    }
    setUploading(false);
  }, []);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      await uploadFiles(files);
    }
    e.target.value = '';
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      await uploadFiles(e.dataTransfer.files);
    }
  };

  // Allow Ctrl+V / Cmd+V pasting of any screenshot or image directly into the editor
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      const pastedFiles: File[] = [];
      for (const item of Array.from(items)) {
        if (item.kind === 'file' && item.type.startsWith('image/')) {
          const f = item.getAsFile();
          if (f) pastedFiles.push(f);
        }
      }
      if (pastedFiles.length > 0) {
        void uploadFiles(pastedFiles);
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [uploadFiles]);

  const handleAddUrl = () => {
    const trimmed = imageUrlInput.trim();
    if (!trimmed) return;
    if (!/^https:\/\/.+/i.test(trimmed) && !/^\/(?:demo-shoes|uploads)\/[A-Za-z0-9._-]+$/.test(trimmed)) {
      setUploadError('Введите корректную HTTPS-ссылку на фото (https://...)');
      return;
    }
    setUploadError(null);
    setImages((prev) => [...prev, trimmed]);
    setImageUrlInput('');
    setUrlInputOpen(false);
  };

  const updateSizeQty = (euSize: number, delta: number) => {
    setSizes((prev) =>
      prev.map((s) => (s.euSize === euSize ? { ...s, stockQty: Math.max(0, s.stockQty + delta) } : s)),
    );
  };

  const addSizeRow = () => {
    const eu = Number(newSizeEu);
    if (!Number.isInteger(eu) || eu < 0 || eu > 42) return;
    if (sizes.some((s) => s.euSize === eu)) return;
    setSizes((prev) =>
      [
        ...prev,
        { euSize: eu, insoleCm: eu === 0 ? 0 : getInsoleForSize(eu), stockQty: 1 },
      ].sort((a, b) => a.euSize - b.euSize),
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const parsedBase = Math.max(0, Number(basePriceUzs) || 0);
      const parsedDiscVal = Number(discountValue) || 0;
      const computedPricing =
        discountType === 'none'
          ? { priceUzs: parsedBase, oldPriceUzs: null }
          : applyDiscountToBasePrice(parsedBase, discountType, parsedDiscVal);

      const payload: ProductInput = {
        sku: sku.trim(),
        titleRu: titleRu.trim(),
        titleUz: titleUz.trim() || titleRu.trim(),
        line,
        category,
        gender,
        priceUzs: computedPricing.priceUzs,
        oldPriceUzs: computedPricing.oldPriceUzs,
        descriptionRu,
        descriptionUz,
        upperMaterialRu,
        upperMaterialUz,
        liningMaterialRu,
        liningMaterialUz,
        orthopedicFeatures,
        images,
        badge: (badge || null) as ProductBadge,
        isActive,
        sizes,
      };
      if (product) {
        await api.adminUpdateProduct(product.id, payload);
      } else {
        await api.adminCreateProduct(payload);
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка сохранения');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center md:p-6 bg-black/50 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="animate-sheet-up flex max-h-[94dvh] md:max-h-[90dvh] w-full max-w-[520px] md:max-w-[720px] flex-col rounded-t-3xl md:rounded-3xl bg-[var(--bg-canvas)] overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]">
          <h2 className="text-[16px] font-semibold">
            {product ? `Редактировать ${product.sku}` : 'Новая модель обуви'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--bg-linen)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 text-[13px]">
            {/* Photos: click, Drag & Drop, Ctrl+V paste, or HTTPS URL */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => void handleDrop(e)}
              className={`space-y-2 rounded-2xl border p-3 transition-colors ${
                dragActive
                  ? 'border-[var(--accent-gold)] bg-[var(--accent-gold-soft)]/50'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-surface)]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="font-semibold text-[var(--ink-primary)]">Фотографии</div>
                  <div className="text-[11px] text-[var(--ink-muted)]">
                    Нажмите «Фото», перетащите файл или вставьте через Ctrl+V
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setUrlInputOpen((v) => !v)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1 text-[11.5px] font-semibold text-[var(--ink-secondary)] hover:border-[var(--accent-gold)]"
                >
                  <Link2 className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
                  По ссылке
                </button>
              </div>

              <div className="flex gap-2 overflow-x-auto pb-1">
                {images.map((url, idx) => (
                  <div
                    key={url + idx}
                    className="relative h-24 w-20 shrink-0 rounded-xl overflow-hidden border border-[var(--border-hairline)] bg-[#F6F2EA]"
                  >
                    <img src={url} alt="" className="h-full w-full object-cover" />
                    {idx === 0 && (
                      <span className="absolute bottom-1 left-1 rounded bg-black/65 px-1.5 py-0.5 text-[9.5px] font-semibold text-white">
                        Главное
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label="Удалить фото"
                      className="absolute top-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/65 text-white"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}

                {/* Native full-area clickable file input (never display:none so it works in all WebViews) */}
                <div className="relative flex h-24 w-24 shrink-0 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-[var(--accent-gold)] bg-[var(--bg-canvas)] text-[11px] font-semibold text-[var(--accent-gold)] hover:bg-[var(--accent-gold-soft)]/50 transition-colors">
                  <Upload className="h-4 w-4" />
                  <span>{uploading ? 'Загрузка...' : 'Фото'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    disabled={uploading}
                    onChange={(e) => void handleUpload(e)}
                    aria-label="Загрузить фото"
                    className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                  />
                </div>
              </div>

              {urlInputOpen && (
                <div className="flex gap-1.5 pt-1">
                  <input
                    type="url"
                    value={imageUrlInput}
                    onChange={(e) => setImageUrlInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddUrl();
                      }
                    }}
                    placeholder="https://example.com/photo.jpg"
                    className="flex-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5 text-[12.5px] outline-none focus:border-[var(--ink-primary)]"
                  />
                  <button
                    type="button"
                    onClick={handleAddUrl}
                    className="rounded-xl bg-[var(--ink-primary)] px-3 py-1.5 text-[12px] font-semibold text-white"
                  >
                    Добавить
                  </button>
                </div>
              )}

              {uploadError && (
                <div className="rounded-xl bg-[var(--accent-alert-soft)] px-3 py-2 text-[12px] font-medium text-[var(--accent-alert)]">
                  {uploadError}
                </div>
              )}
            </div>

            {/* Core fields */}
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11.5px] text-[var(--ink-muted)] mb-1">Артикул (SKU) *</label>
                <input
                  required
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-[11.5px] text-[var(--ink-muted)] mb-1">Линейка</label>
                <select
                  value={line}
                  onChange={(e) => setLine(e.target.value as ShoeLine)}
                  className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2"
                >
                  <option value="Woopy">Woopy</option>
                  <option value="Papi">Papi</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[11.5px] text-[var(--ink-muted)] mb-1">Название (RU) *</label>
              <input
                required
                value={titleRu}
                onChange={(e) => setTitleRu(e.target.value)}
                placeholder="Например, Сандалии Papi Sand"
                className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2"
              />
            </div>

            <div>
              <label className="block text-[11.5px] text-[var(--ink-muted)] mb-1">Название (UZ латиница)</label>
              <input
                value={titleUz}
                onChange={(e) => setTitleUz(e.target.value)}
                placeholder="Masalan, Papi Sand sandallari"
                className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[11.5px] text-[var(--ink-muted)] mb-1">Категория</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ShoeCategory)}
                  className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-2"
                >
                  <option value="sandals">Сандалии</option>
                  <option value="sneakers">Кроссовки</option>
                  <option value="shoes">Туфли</option>
                  <option value="demi">Демисезон</option>
                  <option value="winter">Зима</option>
                  <option value="tights_socks">Колготки и носки</option>
                  <option value="accessories">Аксессуары</option>
                </select>
              </div>
              <div>
                <label className="block text-[11.5px] text-[var(--ink-muted)] mb-1">Пол</label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value as ShoeGender)}
                  className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-2"
                >
                  <option value="unisex">Унисекс</option>
                  <option value="girl">Девочки</option>
                  <option value="boy">Мальчики</option>
                </select>
              </div>
              <div>
                <label className="block text-[11.5px] text-[var(--ink-muted)] mb-1">Бейдж</label>
                <select
                  value={badge}
                  onChange={(e) => setBadge(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-2"
                >
                  <option value="">Нет</option>
                  <option value="hit">Хит</option>
                  <option value="new">Новинка</option>
                  <option value="ortho">Ортопедия</option>
                </select>
              </div>
            </div>

            {/* Price & Discount calculator (none | % | UZS) */}
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--ink-primary)]">
                  <Percent className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
                  Цена и скидка
                </span>
                <div className="inline-flex rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-0.5 text-[11px] font-semibold">
                  {(
                    [
                      ['none', 'Без скидки'],
                      ['percent', 'В %'],
                      ['amount', 'В сум'],
                    ] as const
                  ).map(([mode, label]) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => {
                        setDiscountType(mode);
                        if (mode === 'none') setDiscountValue('');
                      }}
                      className={`rounded-md px-2 py-1 transition-colors ${
                        discountType === mode
                          ? 'bg-[var(--ink-primary)] text-white'
                          : 'text-[var(--ink-muted)]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className={discountType === 'none' ? '' : 'grid grid-cols-2 gap-2.5'}>
                <div>
                  <label className="block text-[11.5px] text-[var(--ink-muted)] mb-1">
                    Цена без скидки (сум) *
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    step={1000}
                    value={basePriceUzs}
                    onChange={(e) => setBasePriceUzs(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 tabular-nums"
                  />
                </div>

                {discountType !== 'none' && (
                  <div>
                    <label className="block text-[11.5px] text-[var(--ink-muted)] mb-1">
                      {discountType === 'percent' ? 'Скидка (%)' : 'Скидка (сум)'}
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={discountType === 'percent' ? 95 : Math.max(0, (Number(basePriceUzs) || 0) - 1)}
                      step={discountType === 'percent' ? 1 : 5000}
                      value={discountValue}
                      onChange={(e) => setDiscountValue(e.target.value)}
                      placeholder={discountType === 'percent' ? '15' : '50000'}
                      className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 tabular-nums"
                    />
                  </div>
                )}
              </div>

              {discountType !== 'none' &&
                (() => {
                  const base = Math.max(0, Number(basePriceUzs) || 0);
                  const preview = applyDiscountToBasePrice(
                    base,
                    discountType,
                    Number(discountValue) || 0,
                  );
                  if (preview.savingsUzs <= 0) return null;
                  const fmt = (n: number) => `${n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} сум`;
                  return (
                    <div className="flex flex-wrap items-center justify-between gap-1 rounded-xl bg-[var(--accent-sage-soft)] px-3 py-2 text-[12px] tabular-nums">
                      <span className="text-[var(--ink-secondary)]">
                        Со скидкой:{' '}
                        <strong className="text-[var(--ink-primary)]">{fmt(preview.priceUzs)}</strong>
                      </span>
                      <span className="font-bold text-[var(--accent-sage)]">
                        Экономия {fmt(preview.savingsUzs)} (-{preview.percentOff}%)
                      </span>
                    </div>
                  );
                })()}
            </div>

            {/* Sizes stock grid */}
            <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold">Размеры и остатки</span>
                <div className="flex items-center gap-1.5">
                  <select
                    value={newSizeEu}
                    onChange={(e) => setNewSizeEu(e.target.value)}
                    className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2 py-1 text-[12px] tabular-nums"
                  >
                    <option value="0">Универсальный</option>
                    {WOOPY_SIZE_CHART.map((r) => (
                      <option key={r.euSize} value={r.euSize}>
                        {r.euSize} ({r.insoleCm} см)
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={addSizeRow}
                    className="inline-flex items-center gap-1 rounded-lg bg-[var(--ink-primary)] px-2.5 py-1 text-[12px] font-semibold text-white"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {sizes.map((s) => (
                  <div
                    key={s.euSize}
                    className="flex items-center justify-between rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] px-2.5 py-1.5 tabular-nums"
                  >
                    <div>
                      <span className="font-bold">
                        {s.euSize === 0 ? 'Универс.' : `${s.euSize} EU`}
                      </span>
                      {s.euSize > 0 && (
                        <span className="ml-1 text-[11px] text-[var(--ink-muted)]">{s.insoleCm}см</span>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => updateSizeQty(s.euSize, -1)}
                        className="h-6 w-6 rounded-md bg-[var(--bg-surface)] border border-[var(--border-hairline)] font-bold"
                      >
                        -
                      </button>
                      <span className="min-w-[20px] text-center font-semibold">{s.stockQty}</span>
                      <button
                        type="button"
                        onClick={() => updateSizeQty(s.euSize, 1)}
                        className="h-6 w-6 rounded-md bg-[var(--bg-surface)] border border-[var(--border-hairline)] font-bold"
                      >
                        +
                      </button>
                      <button
                        type="button"
                        onClick={() => setSizes((prev) => prev.filter((x) => x.euSize !== s.euSize))}
                        className="ml-0.5 text-[var(--ink-muted)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Materials & Ortho */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11.5px] text-[var(--ink-muted)] mb-1">Верх (RU)</label>
                <input
                  value={upperMaterialRu}
                  onChange={(e) => setUpperMaterialRu(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-[11.5px] text-[var(--ink-muted)] mb-1">Верх (UZ)</label>
                <input
                  value={upperMaterialUz}
                  onChange={(e) => setUpperMaterialUz(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-[11.5px] text-[var(--ink-muted)] mb-1">Подкладка (RU)</label>
                <input
                  value={liningMaterialRu}
                  onChange={(e) => setLiningMaterialRu(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-[11.5px] text-[var(--ink-muted)] mb-1">Подкладка (UZ)</label>
                <input
                  value={liningMaterialUz}
                  onChange={(e) => setLiningMaterialUz(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="font-semibold">Ортопедические свойства</div>
              <div className="flex flex-wrap gap-1.5">
                {ORTHO_OPTIONS.map((opt) => {
                  const on = orthopedicFeatures.includes(opt.key);
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => toggleFeature(opt.key)}
                      className={`rounded-full px-3 py-1 text-[12px] font-medium border ${
                        on
                          ? 'border-[var(--accent-sage)] bg-[var(--accent-sage)] text-white'
                          : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-secondary)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <div>
                <label className="block text-[11.5px] text-[var(--ink-muted)] mb-1">Описание (RU)</label>
                <textarea
                  rows={2}
                  value={descriptionRu}
                  onChange={(e) => setDescriptionRu(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-[11.5px] text-[var(--ink-muted)] mb-1">Описание (UZ)</label>
                <textarea
                  rows={2}
                  value={descriptionUz}
                  onChange={(e) => setDescriptionUz(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="h-4 w-4 accent-[var(--ink-primary)]"
              />
              Показывать модель на витрине
            </label>

            {error && (
              <div className="rounded-xl bg-[var(--accent-alert-soft)] p-3 text-[var(--accent-alert)] font-medium">
                {error}
              </div>
            )}
          </div>

          <div className="border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 pt-3 safe-bottom">
            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-2xl bg-[var(--ink-primary)] py-3.5 text-[14px] font-semibold text-white disabled:opacity-60"
            >
              {saving ? 'Сохранение...' : 'Сохранить модель'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
