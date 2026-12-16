import type { ShoeCategory } from '@shared/types';

export type NewsStoryAction =
  | { type: 'category'; category: 'all' | ShoeCategory }
  | { type: 'product'; slug: string }
  | { type: 'size_finder' };

export interface NewsStory {
  id: string;
  shortLabelRu: string;
  shortLabelUz: string;
  tagRu: string;
  tagUz: string;
  titleRu: string;
  titleUz: string;
  bodyRu: string;
  bodyUz: string;
  ctaRu: string;
  ctaUz: string;
  image: string;
  dateLabelRu: string;
  dateLabelUz: string;
  action: NewsStoryAction;
}

export const NEWS_STORIES: NewsStory[] = [
  {
    id: 'new-drop-2026',
    shortLabelRu: 'Новинки',
    shortLabelUz: 'Yangiliklar',
    tagRu: 'Новое поступление',
    tagUz: 'Yangi kelish',
    titleRu: 'Весна–Лето Papi & Woopy уже в бутике',
    titleUz: 'Papi va Woopy yangi kolleksiyasi sotuvda',
    bodyRu:
      'Свежие расцветки из мягкого натурального нубука и телячьей кожи. Все модели с анатомическим супинатором и жёстким задником.',
    bodyUz:
      'Yumshoq tabiiy nubuk va buzoq charmidan yangi ranglar. Barcha modellar anatomik supinator va qattiq orqa qism bilan.',
    ctaRu: 'Смотреть кроссовки',
    ctaUz: "Krossovkalarni ko'rish",
    image: '/demo-shoes/woopy-sneaker-ivory.jpg',
    dateLabelRu: 'Сегодня',
    dateLabelUz: 'Bugun',
    action: { type: 'category', category: 'sneakers' },
  },
  {
    id: 'winter-warmth',
    shortLabelRu: 'Зима -25°C',
    shortLabelUz: 'Qish -25°C',
    tagRu: 'Зимний хит',
    tagUz: 'Qishki xit',
    titleRu: 'Woopy Espresso Fur на натуральной овчине',
    titleUz: "Tabiiy qo'y mo'ynali Woopy Espresso Fur",
    bodyRu:
      'Водоотталкивающий нубук, густой мех и цепкий зимний протектор. Размеры до 39 EU по специальной цене.',
    bodyUz:
      "Suv o'tkazmaydigan nubuk, qalin mo'yna va sirpanmaydigan taglik. 39 EU o'lchamgacha maxsus narxda.",
    ctaRu: 'Открыть модель',
    ctaUz: 'Modelni ochish',
    image: '/demo-shoes/woopy-winter-espresso.jpg',
    dateLabelRu: 'Акция',
    dateLabelUz: 'Aksiya',
    action: { type: 'product', slug: 'woopy-winter-espresso' },
  },
  {
    id: 'try-on-tashkent',
    shortLabelRu: 'Примерка',
    shortLabelUz: "O'lchab ko'rish",
    tagRu: 'Сервис в Ташкенте',
    tagUz: 'Toshkent xizmati',
    titleRu: 'Привезём соседний размер на примерку',
    titleUz: "Qo'shni o'lchamni ham olib kelamiz",
    bodyRu:
      'Сомневаетесь между двумя размерами? Поставьте галочку при оформлении — курьер привезёт обе пары. От 600 000 сум доставка бесплатна.',
    bodyUz:
      "Ikki o'lcham o'rtasida ikkilanyapsizmi? Buyurtmada belgilang — kuryer ikkala juftni olib keladi. 600 000 so'mdan yetkazib berish bepul.",
    ctaRu: 'Подобрать размер',
    ctaUz: "O'lchamni hisoblash",
    image: '/demo-shoes/papi-sandal-sand.jpg',
    dateLabelRu: 'Доставка',
    dateLabelUz: 'Yetkazish',
    action: { type: 'size_finder' },
  },
  {
    id: 'girls-blush',
    shortLabelRu: 'Девочкам',
    shortLabelUz: 'Qiz bolalarga',
    tagRu: 'Выбор мам',
    tagUz: 'Onalar tanlovi',
    titleRu: 'Пудровые сандалии Papi Blush со звёздочкой',
    titleUz: 'Yulduzchali pushti Papi Blush sandallari',
    bodyRu:
      'Дышащая натуральная кожа внутри и снаружи, высокий задник для первых шагов и мягкий супинатор. Изучите ортопедический разбор прямо на фото.',
    bodyUz:
      "Ichki va tashqi qismi nafas oluvchi tabiiy charm, ilk qadamlar uchun qattiq orqa qism va yumshoq supinator. Ortopedik tahlilni rasmda ko'ring.",
    ctaRu: 'Открыть модель',
    ctaUz: 'Modelni ochish',
    image: '/demo-shoes/papi-sandal-blush.jpg',
    dateLabelRu: 'Ортопедия',
    dateLabelUz: 'Ortopediya',
    action: { type: 'product', slug: 'papi-sandal-blush' },
  },
  {
    id: 'demi-rain',
    shortLabelRu: 'Демисезон',
    shortLabelUz: 'Mavsumiy',
    tagRu: 'Весна / Осень',
    tagUz: 'Bahor / Kuz',
    titleRu: 'Woopy Cognac на тёплой флисовой байке',
    titleUz: 'Issiq flis astarli Woopy Cognac botinkalari',
    bodyRu:
      'Удобная боковая молния и верхняя липучка — ребёнок обувается за 10 секунд. Влагозащитная пропитка нубука.',
    bodyUz:
      "Yon zamok va yuqori yopishqoq tasma — bola 10 soniyada kiyib oladi. Namlikdan himoyalovchi nubuk qoplama.",
    ctaRu: 'Смотреть демисезон',
    ctaUz: "Mavsumiylarni ko'rish",
    image: '/demo-shoes/woopy-demi-cognac.jpg',
    dateLabelRu: 'Совет',
    dateLabelUz: 'Tavsiya',
    action: { type: 'category', category: 'demi' },
  },
  {
    id: 'tights-socks-drop',
    shortLabelRu: 'Колготки',
    shortLabelUz: 'Kolgotki',
    tagRu: 'Новый раздел',
    tagUz: "Yangi bo'lim",
    titleRu: 'Колготки и носки Papi & Woopy до 39 EU',
    titleUz: '39 EU gacha Papi & Woopy kolgotki va paypoqlari',
    bodyRu:
      'Хлопковые колготки в рубчик, тёплые махровые модели и дышащие гольфы-носки из турецкого органического хлопка.',
    bodyUz:
      'Turkiya organik paxtasidan qovurg‘ali kolgotkilar, issiq paxmoq modellar va nafas oluvchi golf-paypoqlar.',
    ctaRu: 'Открыть раздел',
    ctaUz: "Bo'limni ochish",
    image: '/demo-shoes/papi-socks-set.jpg',
    dateLabelRu: 'Новое',
    dateLabelUz: 'Yangi',
    action: { type: 'category', category: 'tights_socks' },
  },
  {
    id: 'accessories-care',
    shortLabelRu: 'Аксессуары',
    shortLabelUz: 'Aksessuar',
    tagRu: 'Новый раздел',
    tagUz: "Yangi bo'lim",
    titleRu: 'Стельки, носочки и уход Woopy Care',
    titleUz: 'Ortopedik pataklar, paypoqlar va parvarish',
    bodyRu:
      'Добавили ортопедические кожаные стельки с супинатором, органические хлопковые носочки и гипоаллергенный набор ухода за нубуком.',
    bodyUz:
      'Supinatorli charm pataklar, organik paxtali paypoqlar va nubuk parvarishi uchun xavfsiz to‘plam endi katalogda.',
    ctaRu: 'Открыть аксессуары',
    ctaUz: 'Aksessuarlarni ochish',
    image: '/demo-shoes/woopy-insole-ortho.jpg',
    dateLabelRu: 'Новое',
    dateLabelUz: 'Yangi',
    action: { type: 'category', category: 'accessories' },
  },
];
