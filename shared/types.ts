export type Locale = 'ru' | 'uz';

export type ShoeLine = 'Woopy' | 'Papi';

export type ShoeCategory =
  | 'sandals'
  | 'sneakers'
  | 'shoes'
  | 'demi'
  | 'winter'
  | 'tights_socks'
  | 'accessories';

export type ShoeGender = 'boy' | 'girl' | 'unisex';

export type ShoeSeason = 'summer' | 'demi' | 'winter';

export type ProductBadge = 'hit' | 'new' | 'ortho' | null;

export type OrderStatus = 'new' | 'confirmed' | 'delivery' | 'completed' | 'cancelled';

export type DeliveryType = 'tashkent_courier' | 'pickup' | 'regions';

export type PaymentMethod = 'manager_transfer' | 'cash' | 'payme_click_link';

export type TrafficSource = 'instagram' | 'telegram_miniapp' | 'web';

export interface ProductSizeStock {
  euSize: number;
  insoleCm: number;
  stockQty: number;
}

export interface Product {
  id: number;
  sku: string;
  slug: string;
  titleRu: string;
  titleUz: string;
  line: ShoeLine;
  category: ShoeCategory;
  gender: ShoeGender;
  priceUzs: number;
  oldPriceUzs: number | null;
  descriptionRu: string;
  descriptionUz: string;
  upperMaterialRu: string;
  upperMaterialUz: string;
  liningMaterialRu: string;
  liningMaterialUz: string;
  orthopedicFeatures: string[];
  images: string[];
  badge: ProductBadge;
  isActive: boolean;
  sizes: ProductSizeStock[];
  createdAt: string;
  updatedAt: string;
}

export interface ProductInput {
  sku: string;
  slug?: string;
  titleRu: string;
  titleUz: string;
  line: ShoeLine;
  category: ShoeCategory;
  gender: ShoeGender;
  priceUzs: number;
  oldPriceUzs?: number | null;
  descriptionRu: string;
  descriptionUz: string;
  upperMaterialRu: string;
  upperMaterialUz: string;
  liningMaterialRu: string;
  liningMaterialUz: string;
  orthopedicFeatures: string[];
  images: string[];
  badge?: ProductBadge;
  isActive?: boolean;
  sizes: ProductSizeStock[];
}

export interface OrderItem {
  id: number;
  orderId: number;
  productId: number;
  sku: string;
  title: string;
  euSize: number;
  priceUzs: number;
  qty: number;
}

export interface UtmMeta {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_content?: string;
  ref?: string;
}

export interface Order {
  id: number;
  orderNumber: string;
  status: OrderStatus;
  locale: Locale;
  customerName: string;
  customerPhone: string;
  telegramUsername: string | null;
  deliveryType: DeliveryType;
  deliveryAddress: string;
  paymentMethod: PaymentMethod;
  tryOnExtraSize: boolean;
  footLengthCm: number | null;
  comment: string;
  source: TrafficSource;
  utm: UtmMeta;
  totalUzs: number;
  items: OrderItem[];
  createdAt: string;
}

export interface CreateOrderInput {
  locale: Locale;
  customerName: string;
  customerPhone: string;
  telegramUsername?: string;
  deliveryType: DeliveryType;
  deliveryAddress?: string;
  paymentMethod: PaymentMethod;
  tryOnExtraSize: boolean;
  footLengthCm?: number | null;
  comment?: string;
  source: TrafficSource;
  utm?: UtmMeta;
  website?: string;
  items: Array<{
    productId: number;
    euSize: number;
    qty: number;
  }>;
}

export interface StoreSettings {
  storeName: string;
  instagramHandle: string;
  telegramManager: string;
  phone: string;
  addressRu: string;
  addressUz: string;
  workingHoursRu: string;
  workingHoursUz: string;
  tashkentDeliveryUzs: number;
  freeDeliveryFromUzs: number;
  tryOnNoteRu: string;
  tryOnNoteUz: string;
}

export interface SecurityEventDto {
  id: number;
  eventType: string;
  severity: 'info' | 'warn' | 'critical';
  ip: string;
  details: string;
  createdAt: string;
}

export interface SecurityStatusDto {
  summary: {
    activeSessions: number;
    blockedLast24h: number;
    failedLoginsLast24h: number;
  };
  events: SecurityEventDto[];
  totpEnabled: boolean;
  hiddenAdminUrl: boolean;
  sessionTtlMinutes: number;
  totpSetup: { secret: string; uri: string } | null;
  protections: string[];
}
