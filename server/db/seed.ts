import type { DatabaseSync } from 'node:sqlite';
import { getInsoleForSize } from '../../shared/sizeChart.js';
import type { ProductInput, StoreSettings } from '../../shared/types.js';

export const DEFAULT_SETTINGS: StoreSettings = {
  storeName: 'Woopy Papi',
  instagramHandle: '@woopy.uz',
  telegramManager: '@woopypapi_manager',
  phone: '+998 90 000 00 00',
  addressRu: 'Ташкент, ул. Бутик Woopy Papi (демо-адрес)',
  addressUz: 'Toshkent, Woopy Papi butigi (demo-manzil)',
  workingHoursRu: 'Ежедневно 10:00 – 20:00',
  workingHoursUz: 'Har kuni 10:00 – 20:00',
  tashkentDeliveryUzs: 30000,
  freeDeliveryFromUzs: 600000,
  tryOnNoteRu: 'Курьер по Ташкенту может привезти соседний размер на примерку.',
  tryOnNoteUz: 'Toshkent bo‘ylab kuryer o‘lchab ko‘rish uchun qo‘shni o‘lchamni ham olib kelishi mumkin.',
};

function makeSizes(entries: Array<[number, number]>) {
  return entries.map(([euSize, stockQty]) => ({
    euSize,
    insoleCm: getInsoleForSize(euSize),
    stockQty,
  }));
}

export const DEMO_PRODUCTS: ProductInput[] = [
  {
    sku: 'WP-101',
    slug: 'papi-sandal-sand',
    titleRu: 'Ортопедические сандалии Papi Sand',
    titleUz: 'Papi Sand ortopedik sandallari',
    line: 'Papi',
    category: 'sandals',
    gender: 'unisex',
    priceUzs: 445000,
    oldPriceUzs: 490000,
    descriptionRu:
      'Профилактические сандалии для первых шагов и активных прогулок. Умеренно жёсткий высокий задник фиксирует голеностоп, а три липучки точно подстраиваются под любой подъём.',
    descriptionUz:
      'Ilk qadamlar va faol sayrlar uchun profilaktik sandallar. Qattiq baland orqa qismi to‘piqni ishonchli ushlab turadi, uchta yopishqoq tasma esa oyoq balandligiga aniq moslashadi.',
    upperMaterialRu: 'Натуральный нубук',
    upperMaterialUz: 'Tabiiy nubuk',
    liningMaterialRu: 'Натуральная кожа (дышащая)',
    liningMaterialUz: 'Tabiiy charm (nafas oluvchi)',
    orthopedicFeatures: ['rigid_heel', 'arch_support', 'natural_leather', 'flex_sole'],
    images: ['/demo-shoes/papi-sandal-sand.jpg', '/demo-shoes/papi-sandal-sand-exploded.jpg'],
    badge: 'hit',
    isActive: true,
    sizes: makeSizes([
      [19, 2],
      [20, 4],
      [21, 3],
      [22, 5],
      [23, 2],
      [24, 1],
      [25, 3],
    ]),
  },
  {
    sku: 'WP-102',
    slug: 'papi-sandal-blush',
    titleRu: 'Сандалии Papi Blush с супинатором',
    titleUz: 'Supinatorli Papi Blush sandallari',
    line: 'Papi',
    category: 'sandals',
    gender: 'girl',
    priceUzs: 460000,
    oldPriceUzs: null,
    descriptionRu:
      'Нежные сандалии из мягкой натуральной кожи пудрового оттенка с аккуратным золотистым акцентом. Анатомическая стелька бережно поддерживает свод стопы в течение всего дня.',
    descriptionUz:
      'Yumshoq pushti tabiiy charmdan tikilgan nafis sandallar. Anatomik taglik kun davomida oyoq gumbazini ehtiyotkorlik bilan qo‘llab-quvvatlaydi.',
    upperMaterialRu: 'Натуральная кожа',
    upperMaterialUz: 'Tabiiy charm',
    liningMaterialRu: 'Натуральная кожа',
    liningMaterialUz: 'Tabiiy charm',
    orthopedicFeatures: ['rigid_heel', 'arch_support', 'natural_leather', 'flex_sole'],
    images: ['/demo-shoes/papi-sandal-blush.jpg', '/demo-shoes/papi-sandal-blush-exploded.jpg'],
    badge: 'ortho',
    isActive: true,
    sizes: makeSizes([
      [20, 3],
      [21, 2],
      [22, 4],
      [23, 3],
      [24, 2],
      [25, 1],
      [26, 2],
    ]),
  },
  {
    sku: 'WP-204',
    slug: 'woopy-sneaker-ivory',
    titleRu: 'Кожаные кроссовки Woopy Ivory',
    titleUz: 'Woopy Ivory charm krossovkalari',
    line: 'Woopy',
    category: 'sneakers',
    gender: 'unisex',
    priceUzs: 515000,
    oldPriceUzs: null,
    descriptionRu:
      'Минималистичные кроссовки в молочно-бежевой гамме. Мягкий воротничок защищает щиколотку от натирания, а лёгкая подошва сгибается точно в анатомической зоне носка.',
    descriptionUz:
      'Sut rangli minimalist charm krossovkalar. Yumshoq cheti oyoqni ishqalanishdan himoya qiladi, yengil taglik esa anatomik chiziq bo‘ylab bukiladi.',
    upperMaterialRu: 'Натуральная кожа и замша',
    upperMaterialUz: 'Tabiiy charm va zamsha',
    liningMaterialRu: 'Натуральная кожа',
    liningMaterialUz: 'Tabiiy charm',
    orthopedicFeatures: ['arch_support', 'natural_leather', 'flex_sole', 'velcro_fit'],
    images: ['/demo-shoes/woopy-sneaker-ivory.jpg', '/demo-shoes/woopy-sneaker-ivory-exploded.jpg'],
    badge: 'new',
    isActive: true,
    sizes: makeSizes([
      [22, 2],
      [23, 4],
      [24, 3],
      [25, 5],
      [26, 3],
      [27, 2],
      [28, 2],
      [29, 1],
      [34, 2],
      [36, 2],
      [37, 2],
      [38, 2],
      [39, 1],
    ]),
  },
  {
    sku: 'WP-305',
    slug: 'woopy-school-navy',
    titleRu: 'Классические туфли Woopy Midnight',
    titleUz: 'Woopy Midnight klassik tuflilari',
    line: 'Woopy',
    category: 'shoes',
    gender: 'boy',
    priceUzs: 495000,
    oldPriceUzs: 540000,
    descriptionRu:
      'Школьные и праздничные туфли из гладкой телячьей кожи глубокого тёмно-синего цвета. Удобная липучка позволяет ребёнку обуваться самостоятельно за секунды.',
    descriptionUz:
      'To‘q ko‘k rangli silliq buzoq charmidan maktab va bayram tuflilari. Qulay yopishqoq tasma bolaga o‘zi tez kiyish imkonini beradi.',
    upperMaterialRu: 'Гладкая натуральная кожа',
    upperMaterialUz: 'Silliq tabiiy charm',
    liningMaterialRu: 'Натуральная кожа',
    liningMaterialUz: 'Tabiiy charm',
    orthopedicFeatures: ['rigid_heel', 'arch_support', 'natural_leather', 'velcro_fit'],
    images: ['/demo-shoes/woopy-school-navy.jpg', '/demo-shoes/woopy-school-navy-exploded.jpg'],
    badge: 'ortho',
    isActive: true,
    sizes: makeSizes([
      [26, 2],
      [27, 3],
      [28, 4],
      [29, 3],
      [30, 2],
      [31, 2],
      [32, 1],
      [33, 2],
      [35, 2],
      [36, 2],
      [37, 2],
      [38, 2],
      [39, 2],
    ]),
  },
  {
    sku: 'WP-408',
    slug: 'woopy-demi-cognac',
    titleRu: 'Демисезонные ботинки Woopy Cognac',
    titleUz: 'Woopy Cognac mavsumiy botinkalari',
    line: 'Woopy',
    category: 'demi',
    gender: 'unisex',
    priceUzs: 590000,
    oldPriceUzs: null,
    descriptionRu:
      'Уютные осенне-весенние ботинки коньячного оттенка на мягкой флисовой байке. Боковая молния и верхняя липучка дают идеальную посадку и быстрое обувание.',
    descriptionUz:
      'Kuz va bahor uchun yumshoq flis astarli konyak rangli botinkalar. Yon zamok va yuqori yopishqoq tasma qulay o‘tirishni ta’minlaydi.',
    upperMaterialRu: 'Натуральный нубук с пропиткой',
    upperMaterialUz: 'Suv o‘tkazmaydigan tabiiy nubuk',
    liningMaterialRu: 'Утеплённая байка (флис)',
    liningMaterialUz: 'Issiq flis astar',
    orthopedicFeatures: ['rigid_heel', 'arch_support', 'natural_leather', 'anti_slip'],
    images: ['/demo-shoes/woopy-demi-cognac.jpg', '/demo-shoes/woopy-demi-cognac-exploded.jpg'],
    badge: 'new',
    isActive: true,
    sizes: makeSizes([
      [21, 2],
      [22, 3],
      [23, 3],
      [24, 4],
      [25, 2],
      [26, 3],
      [27, 1],
    ]),
  },
  {
    sku: 'WP-512',
    slug: 'woopy-winter-espresso',
    titleRu: 'Зимние ботинки Woopy Espresso Fur',
    titleUz: 'Woopy Espresso Fur qishki botinkalari',
    line: 'Woopy',
    category: 'winter',
    gender: 'unisex',
    priceUzs: 685000,
    oldPriceUzs: 740000,
    descriptionRu:
      'Тёплые зимние ботинки из водоотталкивающего нубука с густым натуральным мехом (овчина). Глубокий противоскользящий протектор уверенно держит на снегу и льду до -25°C.',
    descriptionUz:
      'Suv o‘tkazmaydigan nubuk va tabiiy qo‘y mo‘ynasidan tikilgan issiq qishki botinkalar. Chuqur sirpanmaydigan taglik qor va muzda ishonchli qadam beradi (-25°C gacha).',
    upperMaterialRu: 'Водоотталкивающий натуральный нубук',
    upperMaterialUz: 'Suv o‘tkazmaydigan tabiiy nubuk',
    liningMaterialRu: 'Натуральная овчина (мех)',
    liningMaterialUz: 'Tabiiy qo‘y mo‘ynasi',
    orthopedicFeatures: ['rigid_heel', 'arch_support', 'natural_fur', 'anti_slip'],
    images: ['/demo-shoes/woopy-winter-espresso.jpg', '/demo-shoes/woopy-winter-espresso-exploded.jpg'],
    badge: 'hit',
    isActive: true,
    sizes: makeSizes([
      [23, 2],
      [24, 3],
      [25, 4],
      [26, 3],
      [27, 2],
      [28, 3],
      [29, 2],
      [30, 1],
      [34, 2],
      [36, 2],
      [37, 2],
      [38, 1],
      [39, 1],
    ]),
  },
  {
    sku: 'WP-601',
    slug: 'woopy-insole-ortho',
    titleRu: 'Ортопедическая стелька Woopy с супинатором',
    titleUz: 'Supinatorli Woopy ortopedik patagi',
    line: 'Woopy',
    category: 'accessories',
    gender: 'unisex',
    priceUzs: 125000,
    oldPriceUzs: null,
    descriptionRu:
      'Перфорированная стелька из мягкой натуральной кожи с анатомическим супинатором и амортизирующей пяточной зоной. Подходит для профилактики плоскостопия в любой закрытой обуви.',
    descriptionUz:
      'Anatomik supinator va yumshoq tovon yostiqchali teshikli tabiiy charm patak. Har qanday yopiq poyabzalda yassioyoqlik profilaktikasi uchun mos keladi.',
    upperMaterialRu: 'Перфорированная натуральная кожа',
    upperMaterialUz: 'Teshikli tabiiy charm',
    liningMaterialRu: 'Амортизирующий латексный каркас',
    liningMaterialUz: 'Yumshoq lateks karkas',
    orthopedicFeatures: ['arch_support', 'natural_leather', 'flex_sole'],
    images: ['/demo-shoes/woopy-insole-ortho.jpg'],
    badge: 'ortho',
    isActive: true,
    sizes: makeSizes([
      [20, 4],
      [22, 5],
      [24, 6],
      [26, 5],
      [28, 4],
      [30, 3],
      [34, 3],
      [37, 3],
      [39, 2],
    ]),
  },
  {
    sku: 'WP-602',
    slug: 'papi-socks-set',
    titleRu: 'Набор хлопковых носочков Papi (3 пары)',
    titleUz: 'Papi paxtali paypoqlar to‘plami (3 juft)',
    line: 'Papi',
    category: 'tights_socks',
    gender: 'unisex',
    priceUzs: 85000,
    oldPriceUzs: 99000,
    descriptionRu:
      'Три пары дышащих носочков из гребенного органического хлопка без грубых швов на мыске. Не сдавливают щиколотку и идеально сочетаются с палитрой Woopy и Papi.',
    descriptionUz:
      'Barmoq qismida dag‘al choksiz organik paxtadan 3 juft nafas oluvchi paypoqlar. Oyoqni siqmaydi va Woopy hamda Papi ranglariga juda mos tushadi.',
    upperMaterialRu: '85% органический хлопок, 15% эластан',
    upperMaterialUz: '85% organik paxta, 15% elastan',
    liningMaterialRu: 'Мягкая бесшовная вязка',
    liningMaterialUz: 'Yumshoq choksiz to‘qima',
    orthopedicFeatures: [],
    images: ['/demo-shoes/papi-socks-set.jpg'],
    badge: 'new',
    isActive: true,
    sizes: makeSizes([
      [20, 6],
      [24, 7],
      [28, 5],
      [32, 4],
      [36, 4],
      [39, 3],
    ]),
  },
  {
    sku: 'WP-701',
    slug: 'papi-tights-cream',
    titleRu: 'Хлопковые колготки в рубчик Papi Cream',
    titleUz: 'Papi Cream paxtali kolgotkilar',
    line: 'Papi',
    category: 'tights_socks',
    gender: 'girl',
    priceUzs: 115000,
    oldPriceUzs: 130000,
    descriptionRu:
      'Мягкие детские колготки в нежный рубчик из гребенного турецкого хлопка. Широкий комфортный пояс не давит на животик, а плоские швы берегут кожу.',
    descriptionUz:
      'Turkiya paxtasidan yumshoq bolalar kolgotkilari. Keng qulay bel qismi qorinni siqmaydi, tekis choklar esa nozik terini asraydi.',
    upperMaterialRu: '82% турецкий хлопок, 15% полиамид, 3% эластан',
    upperMaterialUz: '82% Turkiya paxtasi, 15% poliamid, 3% elastan',
    liningMaterialRu: 'Эластичный рубчик, плоский шов',
    liningMaterialUz: 'Elastik to‘qima, tekis chok',
    orthopedicFeatures: [],
    images: ['/demo-shoes/papi-socks-set.jpg'],
    badge: 'hit',
    isActive: true,
    sizes: makeSizes([
      [20, 5],
      [24, 6],
      [28, 5],
      [32, 4],
      [36, 4],
      [39, 3],
    ]),
  },
  {
    sku: 'WP-702',
    slug: 'woopy-tights-warm',
    titleRu: 'Тёплые махровые колготки Woopy Warm',
    titleUz: 'Woopy Warm issiq mahra kolgotkilar',
    line: 'Woopy',
    category: 'tights_socks',
    gender: 'unisex',
    priceUzs: 135000,
    oldPriceUzs: null,
    descriptionRu:
      'Уютные утеплённые колготки с мягкой внутренней махрой для осени и зимы. Не скатываются после стирок и отлично сидят в демисезонных и зимних ботинках.',
    descriptionUz:
      'Kuz va qish uchun ichi yumshoq mahrali issiq kolgotkilar. Yuvishdan keyin tivitlanmaydi va botinkalar ichida qulay o‘tiradi.',
    upperMaterialRu: '85% плотный хлопок с махрой, 15% эластан',
    upperMaterialUz: '85% qalin mahrali paxta, 15% elastan',
    liningMaterialRu: 'Мягкая тёплая махра внутри',
    liningMaterialUz: 'Ichki yumshoq issiq mahra',
    orthopedicFeatures: [],
    images: ['/demo-shoes/papi-socks-set.jpg'],
    badge: 'new',
    isActive: true,
    sizes: makeSizes([
      [22, 4],
      [26, 5],
      [30, 5],
      [34, 4],
      [37, 3],
      [39, 3],
    ]),
  },
  {
    sku: 'WP-703',
    slug: 'papi-knee-socks',
    titleRu: 'Высокие гольфы-носки Papi Ribbed (2 пары)',
    titleUz: 'Papi Ribbed uzun paypoq-golflar (2 juft)',
    line: 'Papi',
    category: 'tights_socks',
    gender: 'unisex',
    priceUzs: 95000,
    oldPriceUzs: 110000,
    descriptionRu:
      'Две пары стильных высоких носков-гольфов в тонкий рубчик. Мягкая резинка не сползает во время прогулок и гармонично смотрится с сандалиями и туфлями.',
    descriptionUz:
      'Ingichka chiziqli 2 juft zamonaviy uzun paypoq-golflar. Yumshoq rezinkasi sirpanmaydi va sandallar hamda tuflilar bilan ajoyib yarashadi.',
    upperMaterialRu: '85% органический хлопок, 15% эластан',
    upperMaterialUz: '85% organik paxta, 15% elastan',
    liningMaterialRu: 'Дышащая вязка в рубчик',
    liningMaterialUz: 'Nafas oluvchi elastik to‘qima',
    orthopedicFeatures: [],
    images: ['/demo-shoes/papi-socks-set.jpg'],
    badge: 'new',
    isActive: true,
    sizes: makeSizes([
      [22, 5],
      [26, 5],
      [30, 5],
      [34, 4],
      [37, 4],
      [39, 3],
    ]),
  },
  {
    sku: 'WP-603',
    slug: 'woopy-care-kit',
    titleRu: 'Набор ухода за нубуком и кожей Woopy Care',
    titleUz: 'Woopy Care nubuk va charm parvarish to‘plami',
    line: 'Woopy',
    category: 'accessories',
    gender: 'unisex',
    priceUzs: 110000,
    oldPriceUzs: null,
    descriptionRu:
      'Безопасный водоотталкивающий спрей без фтора, буковая креп-щётка для бережной чистки нубука и салфетка из микрофибры. Продлевает идеальный вид детской обуви на весь сезон.',
    descriptionUz:
      'Xavfsiz suv o‘tkazmaydigan sprey, nubukni ehtiyotkorlik bilan tozalaydigan yog‘och cho‘tka va mikrofibra mato. Bolalar poyabzalining yangidek ko‘rinishini mavsum davomida saqlaydi.',
    upperMaterialRu: 'Спрей 150 мл + щётка из бука',
    upperMaterialUz: 'Sprey 150 ml + yog‘och cho‘tka',
    liningMaterialRu: 'Гипоаллергенная формула для детской обуви',
    liningMaterialUz: 'Bolalar poyabzali uchun gipoallergen tarkib',
    orthopedicFeatures: [],
    images: ['/demo-shoes/woopy-care-kit.jpg'],
    badge: 'hit',
    isActive: true,
    sizes: [{ euSize: 0, insoleCm: 0, stockQty: 12 }],
  },
];

export function seedDatabaseIfEmpty(db: DatabaseSync): void {
  const settingsCount = db.prepare('SELECT COUNT(*) as c FROM store_settings').get() as { c: number };
  if (settingsCount.c === 0) {
    const insertSetting = db.prepare('INSERT OR REPLACE INTO store_settings (key, value) VALUES (?, ?)');
    for (const [k, v] of Object.entries(DEFAULT_SETTINGS)) {
      insertSetting.run(k, String(v));
    }
  } else {
    // Upgrade legacy placeholder handle to official @woopy.uz if still untouched
    db.prepare(
      "UPDATE store_settings SET value = '@woopy.uz' WHERE key = 'instagramHandle' AND value = '@woopypapi_uz'",
    ).run();
  }

  const productCount = db.prepare('SELECT COUNT(*) as c FROM products').get() as { c: number };
  const hasAccessories = db
    .prepare("SELECT COUNT(*) as c FROM products WHERE category = 'accessories'")
    .get() as { c: number };
  const hasTightsSocks = db
    .prepare("SELECT COUNT(*) as c FROM products WHERE category = 'tights_socks'")
    .get() as { c: number };

  if (productCount.c > 0 && hasTightsSocks.c === 0) {
    // Move existing demo socks set into dedicated tights_socks category
    db.prepare("UPDATE products SET category = 'tights_socks' WHERE slug = 'papi-socks-set'").run();
  }

  const toSeed =
    productCount.c === 0
      ? DEMO_PRODUCTS
      : [
          ...(hasAccessories.c === 0
            ? DEMO_PRODUCTS.filter((p) => p.category === 'accessories')
            : []),
          ...(hasTightsSocks.c === 0
            ? DEMO_PRODUCTS.filter((p) => p.category === 'tights_socks')
            : []),
        ];

  const insertSize = db.prepare(`
    INSERT OR IGNORE INTO product_sizes (product_id, eu_size, insole_cm, stock_qty)
    VALUES (?, ?, ?, ?)
  `);

  if (toSeed.length > 0) {
    const insertProduct = db.prepare(`
      INSERT OR IGNORE INTO products (
        sku, slug, title_ru, title_uz, line, category, gender,
        price_uzs, old_price_uzs, description_ru, description_uz,
        upper_material_ru, upper_material_uz, lining_material_ru, lining_material_uz,
        orthopedic_features_json, images_json, badge, is_active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    db.exec('BEGIN');
    try {
      for (const p of toSeed) {
        const res = insertProduct.run(
          p.sku,
          p.slug ?? p.sku.toLowerCase(),
          p.titleRu,
          p.titleUz,
          p.line,
          p.category,
          p.gender,
          p.priceUzs,
          p.oldPriceUzs ?? null,
          p.descriptionRu,
          p.descriptionUz,
          p.upperMaterialRu,
          p.upperMaterialUz,
          p.liningMaterialRu,
          p.liningMaterialUz,
          JSON.stringify(p.orthopedicFeatures),
          JSON.stringify(p.images),
          p.badge ?? null,
          p.isActive === false ? 0 : 1,
        );
        if (res.changes === 0) continue;
        const productId = Number(res.lastInsertRowid);
        for (const s of p.sizes) {
          insertSize.run(productId, s.euSize, s.insoleCm, s.stockQty);
        }
      }
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  }

  // Ensure larger seeded shoe models include teen sizes up to 39 EU on existing databases
  const extendedSlugs: Array<{ slug: string; sizes: Array<[number, number]> }> = [
    { slug: 'woopy-sneaker-ivory', sizes: [[34, 2], [36, 2], [37, 2], [38, 2], [39, 1]] },
    { slug: 'woopy-school-navy', sizes: [[35, 2], [36, 2], [37, 2], [38, 2], [39, 2]] },
    { slug: 'woopy-winter-espresso', sizes: [[34, 2], [36, 2], [37, 2], [38, 1], [39, 1]] },
    { slug: 'woopy-insole-ortho', sizes: [[34, 3], [37, 3], [39, 2]] },
    { slug: 'papi-socks-set', sizes: [[32, 4], [36, 4], [39, 3]] },
  ];

  const hasShoe39 = db
    .prepare(
      "SELECT COUNT(*) as c FROM product_sizes ps JOIN products p ON p.id = ps.product_id WHERE p.slug IN ('woopy-sneaker-ivory', 'woopy-school-navy', 'woopy-winter-espresso') AND ps.eu_size = 39",
    )
    .get() as { c: number };
  if (hasShoe39.c === 0) {
    const findBySlug = db.prepare('SELECT id FROM products WHERE slug = ?');
    for (const item of extendedSlugs) {
      const row = findBySlug.get(item.slug) as { id?: number } | undefined;
      if (!row?.id) continue;
      for (const [eu, qty] of item.sizes) {
        insertSize.run(row.id, eu, getInsoleForSize(eu), qty);
      }
    }
  }

  // Attach exploded-view layer photos as 2nd image on seeded shoe models in existing databases
  const explodedBySlug: Record<string, string> = {
    'papi-sandal-sand': '/demo-shoes/papi-sandal-sand-exploded.jpg',
    'papi-sandal-blush': '/demo-shoes/papi-sandal-blush-exploded.jpg',
    'woopy-sneaker-ivory': '/demo-shoes/woopy-sneaker-ivory-exploded.jpg',
    'woopy-school-navy': '/demo-shoes/woopy-school-navy-exploded.jpg',
    'woopy-demi-cognac': '/demo-shoes/woopy-demi-cognac-exploded.jpg',
    'woopy-winter-espresso': '/demo-shoes/woopy-winter-espresso-exploded.jpg',
  };
  const selectImages = db.prepare('SELECT id, images_json FROM products WHERE slug = ?');
  const updateImages = db.prepare('UPDATE products SET images_json = ? WHERE id = ?');
  for (const [slug, explodedUrl] of Object.entries(explodedBySlug)) {
    const row = selectImages.get(slug) as { id?: number; images_json?: string } | undefined;
    if (!row?.id || !row.images_json) continue;
    try {
      const parsed = JSON.parse(row.images_json) as string[];
      if (Array.isArray(parsed) && !parsed.includes(explodedUrl)) {
        updateImages.run(JSON.stringify([...parsed, explodedUrl]), row.id);
      }
    } catch {
      // ignore malformed JSON
    }
  }
}
