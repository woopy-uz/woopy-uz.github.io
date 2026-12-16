import type {
  DeliveryType,
  Locale,
  OrderStatus,
  PaymentMethod,
  ProductBadge,
  ShoeCategory,
  ShoeGender,
  ShoeSeason,
} from '@shared/types';

export interface Translations {
  currency: string;
  brandSubtitle: string;
  heroHeading: string;
  heroSubheading: string;
  heroCtaSize: string;
  heroCtaCatalog: string;
  searchPlaceholder: string;
  clearFilters: string;
  allCategories: string;
  categories: Record<ShoeCategory, string>;
  genders: Record<'all' | ShoeGender, string>;
  badges: Record<Exclude<ProductBadge, null>, string>;
  sizeFilterLabel: string;
  allSizes: string;
  inStockLabel: string;
  lastPairLabel: string;
  outOfStockLabel: string;
  availableSizesPrefix: string;
  emptyCatalogTitle: string;
  emptyCatalogHint: string;
  navCatalog: string;
  navSizeFinder: string;
  navCart: string;
  navContact: string;
  productPassportTitle: string;
  upperMaterial: string;
  liningMaterial: string;
  selectSizePrompt: string;
  insoleLabel: string;
  addToCart: string;
  addedToCart: string;
  askInTelegram: string;
  orthoFeatures: Record<string, string>;
  sizeFinderTitle: string;
  sizeFinderSubtitle: string;
  footLengthLabel: string;
  seasonLabel: string;
  seasons: Record<ShoeSeason, string>;
  recommendedSizeLabel: string;
  insoleTargetLabel: string;
  allowanceNote: string;
  howToMeasureTitle: string;
  howToMeasureSteps: [string, string, string];
  showModelsForSize: string;
  outOfRangeSmall: string;
  outOfRangeLarge: string;
  cartTitle: string;
  cartEmptyTitle: string;
  cartEmptyHint: string;
  continueShopping: string;
  subtotalLabel: string;
  deliveryLabel: string;
  freeDeliveryLabel: string;
  totalLabel: string;
  tryOnToggleTitle: string;
  customerDetailsTitle: string;
  nameLabel: string;
  namePlaceholder: string;
  phoneLabel: string;
  telegramLabel: string;
  telegramPlaceholder: string;
  deliveryTypeLabel: string;
  deliveryOptions: Record<DeliveryType, string>;
  addressLabel: string;
  addressPlaceholder: string;
  paymentMethodLabel: string;
  paymentOptions: Record<PaymentMethod, string>;
  footLengthOptionalLabel: string;
  commentLabel: string;
  commentPlaceholder: string;
  placeOrderButton: string;
  placingOrderButton: string;
  orderSuccessTitle: string;
  orderSuccessSubtitle: string;
  orderNumberLabel: string;
  sendOrderToTelegram: string;
  copyOrderText: string;
  copiedText: string;
  backToStore: string;
  contactSheetTitle: string;
  contactSheetSubtitle: string;
  placeholderNotice: string;
  openInstagram: string;
  openTelegram: string;
  callBoutique: string;
  boutiqueAddressLabel: string;
  workingHoursLabel: string;
  managerLink: string;
  orderStatuses: Record<OrderStatus, string>;
  sizeShort: string;
  cmUnit: string;
  pcsUnit: string;
  viewPhotoTab: string;
  viewInspectTab: string;
  inspectPhotoHint: string;
  resetZoomLabel: string;
  heroBadgeLabel: string;
  hotspotHeelTitle: string;
  hotspotHeelDesc: string;
  hotspotArchTitle: string;
  hotspotArchDesc: string;
  hotspotSoleTitle: string;
  hotspotSoleDesc: string;
  rulerFootLabel: string;
  rulerAllowanceLabel: string;
  newsStripTitle: string;
  swipeHintLabel: string;
  collectionFeedTitle: string;
  viewFeedLabel: string;
  viewGridLabel: string;
  modelsCountLabel: string;
  oneSizeLabel: string;
  smartPickerCta: string;
  smartPickerTitle: string;
  smartPickerSubtitle: string;
  smartPickerStep1: string;
  smartPickerStep2: string;
  smartPickerStep3: string;
  smartPickerSkipFoot: string;
  smartPickerResultsTitle: string;
  smartPickerRestart: string;
  smartPickerOpenModel: string;
  smartPickerNoExact: string;
  heroOpenModelCta: string;
  heroInteractivePrefix: string;
  heroInteractiveWords: [string, string, string, string];
  heroInteractiveTapHint: string;
  brandTaglines: [string, string, string];
  wishlistTitle: string;
  wishlistEmptyTitle: string;
  wishlistEmptyHint: string;
  wishlistShareTelegram: string;
  wishlistCopySelection: string;
  wishlistCopied: string;
  addedToWishlist: string;
  removedFromWishlist: string;
  yourSizeInStock: string;
  childProfileBanner: string;
  childProfileClear: string;
  freeDeliveryRemaining: string;
  freeDeliveryUnlocked: string;
  upsellTitle: string;
  upsellAdd: string;
  floatingCartCheckout: string;
  inCartQtyLabel: string;
  shareModelLabel: string;
  shareModelCopied: string;
  myOrdersTitle: string;
  myOrdersEmpty: string;
  myOrdersButton: string;
  recentlyViewedTitle: string;
  backStepLabel: string;
  retryLoadLabel: string;
  loadErrorTitle: string;
  loadErrorHint: string;
  sortLabel: string;
  sortOptions: Record<'featured' | 'price_asc' | 'price_desc' | 'discount', string>;
  agePresetsLabel: string;
  agePresets: Array<{ label: string; cm: number }>;
  trustSectionTitle: string;
  trustItems: Array<{ title: string; subtitle: string }>;
  storyHoldPauseHint: string;
  buyInInstagram: string;
  orderInInstagramDirect: string;
  openInstagramDirectNow: string;
  igDirectHandoffTitle: string;
  igDirectHandoffSubtitle: string;
  igDirectMessagePreview: string;
  igDirectAutoCopyHint: string;
  igDirectCopiedToast: string;
  clearCartLabel: string;
  wishlistSendInstagram: string;
  discountLabel: string;
  withoutDiscountLabel: string;
  withDiscountLabel: string;
  youSaveLabel: string;
  tapToZoomHint: string;
  zoomOutHint: string;
  orthoPassportTapHint: string;
  orthoFeatureDescriptions: Record<string, string>;
  fitMarginLabel: string;
  fitStatusSnug: string;
  fitStatusPerfect: string;
  fitStatusRoomy: string;
  announcementStripText: string;
  onlyDiscountsLabel: string;
  onlyMySizeLabel: string;
  myChildrenLabel: string;
  addChildLabel: string;
  childNameLabel: string;
  childNamePlaceholder: string;
  defaultChildPrefix: string;
  saveAsNewChildLabel: string;
  quickAddLabel: string;
  fewPairsLeftLabel: string;
  compareButtonLabel: string;
  compareTitle: string;
  compareSubtitle: string;
  compareClearLabel: string;
  compareMaxReached: string;
  compareAddedToast: string;
  compareRemovedToast: string;
  compareEmptyHint: string;
  compareOpenModel: string;
  compareRows: {
    price: string;
    savings: string;
    ortho: string;
    upper: string;
    lining: string;
    sizes: string;
  };
  pairWithTitle: string;
  pairWithSubtitle: string;
  pairWithAddLabel: string;
  pairWithMatchSize: string;
  sizeTabCalculator: string;
  sizeTabChart: string;
  sizeChartEuCol: string;
  sizeChartInsoleCol: string;
  sizeChartAgeCol: string;
  sizeChartTapHint: string;
  sizeChartFooterBtn: string;
  capsulesHeading: string;
  capsulesSubheading: string;
  capsuleResetLabel: string;
  capsules: {
    first_steps: { badge: string; title: string; subtitle: string; cta: string };
    school_teen: { badge: string; title: string; subtitle: string; cta: string };
    tights_socks: { badge: string; title: string; subtitle: string; cta: string };
  };
  faqTitle: string;
  faqSubtitle: string;
  faqOpenSizeFinder: string;
  faqItems: Array<{ q: string; a: string; hasSizeFinderCta?: boolean }>;
  scrollToTopLabel: string;
  addToWishlistLabel: string;
  removeFromWishlistLabel: string;
  decreaseQtyLabel: string;
  increaseQtyLabel: string;
  categoriesAriaLabel: string;
  materialSpecsTitle: string;
  footSizeApproxLabel: string;
  viewLayersTab: string;
  layersTapHint: string;
  layersCurtainLabel: string;
  layersPinsLabel: string;
  layersCurtainAssembled: string;
  layersCurtainExploded: string;
  layersCurtainDragHint: string;
  layerNames: {
    upper: string;
    lining: string;
    insole: string;
    sole: string;
  };
  layerDescriptions: {
    upper: string;
    lining: string;
    insole: string;
    sole: string;
    winterSole: string;
  };
}

export const TRANSLATIONS: Record<Locale, Translations> = {
  ru: {
    currency: 'сум',
    brandSubtitle: 'Турецкая ортопедическая обувь',
    heroHeading: 'Здоровый шаг с первых прогулок',
    heroSubheading:
      'Анатомическая колодка, натуральная кожа и супинатор в каждой паре Woopy и Papi.',
    heroCtaSize: 'Подобрать по длине стопы',
    heroCtaCatalog: 'Смотреть коллекцию',
    searchPlaceholder: 'Поиск модели или SKU...',
    clearFilters: 'Сбросить',
    allCategories: 'Все',
    categories: {
      sandals: 'Сандалии',
      sneakers: 'Кроссовки',
      shoes: 'Туфли',
      demi: 'Демисезон',
      winter: 'Зима',
      tights_socks: 'Колготки и носки',
      accessories: 'Аксессуары',
    },
    genders: {
      all: 'Все',
      boy: 'Мальчикам',
      girl: 'Девочкам',
      unisex: 'Унисекс',
    },
    badges: {
      hit: 'Хит',
      new: 'Новинка',
      ortho: 'Ортопедия',
    },
    sizeFilterLabel: 'Размер в наличии',
    allSizes: 'Любой',
    inStockLabel: 'В наличии',
    lastPairLabel: 'Осталась 1 пара',
    outOfStockLabel: 'Нет в наличии',
    availableSizesPrefix: 'Размеры',
    emptyCatalogTitle: 'Подходящих пар пока нет',
    emptyCatalogHint: 'Попробуйте снять один из фильтров или выбрать соседний размер.',
    navCatalog: 'Каталог',
    navSizeFinder: 'Размер',
    navCart: 'Корзина',
    navContact: 'Связь',
    productPassportTitle: 'Ортопедический паспорт',
    upperMaterial: 'Верх',
    liningMaterial: 'Подкладка',
    selectSizePrompt: 'Выберите размер',
    insoleLabel: 'Стелька',
    addToCart: 'Добавить в корзину',
    addedToCart: 'Добавлено в корзину',
    askInTelegram: 'Спросить в Telegram',
    orthoFeatures: {
      rigid_heel: 'Жёсткий задник',
      arch_support: 'Анатомический супинатор',
      natural_leather: 'Натуральная кожа',
      flex_sole: 'Гибкая подошва',
      velcro_fit: 'Удобная фиксация',
      anti_slip: 'Цепкий протектор',
      natural_fur: 'Натуральная овчина',
    },
    sizeFinderTitle: 'Подбор размера по стопе',
    sizeFinderSubtitle: 'Мы автоматически добавим правильный ортопедический запас под сезон.',
    footLengthLabel: 'Длина стопы ребёнка',
    seasonLabel: 'Сезон обуви',
    seasons: {
      summer: 'Лето (+0.6 см)',
      demi: 'Весна / Осень (+0.8 см)',
      winter: 'Зима (+1.0 см)',
    },
    recommendedSizeLabel: 'Рекомендуемый размер',
    insoleTargetLabel: 'Стелька пары',
    allowanceNote: 'Запас учтён',
    howToMeasureTitle: 'Как точно измерить стопу за 1 минуту',
    howToMeasureSteps: [
      'Поставьте ребёнка босиком на лист бумаги так, чтобы пятка слегка касалась стены.',
      'Отметьте карандашом край самого длинного пальца на обеих стопах.',
      'Измерьте расстояние линейкой и выберите большее значение в сантиметрах.',
    ],
    showModelsForSize: 'Показать модели размера',
    outOfRangeSmall: 'Стопа меньше 18 размера — уточните наличие у менеджера.',
    outOfRangeLarge: 'Стопа больше 39 размера — уточните наличие у менеджера.',
    cartTitle: 'Корзина',
    cartEmptyTitle: 'В корзине пока пусто',
    cartEmptyHint: 'Выберите модель из каталога или подберите размер по длине стопы.',
    continueShopping: 'Перейти в каталог',
    subtotalLabel: 'Товары',
    deliveryLabel: 'Доставка',
    freeDeliveryLabel: 'Бесплатно',
    totalLabel: 'Итого',
    tryOnToggleTitle: 'Привезти соседний размер на примерку',
    customerDetailsTitle: 'Контакты и доставка',
    nameLabel: 'Имя',
    namePlaceholder: 'Например, Мадина',
    phoneLabel: 'Телефон',
    telegramLabel: 'Telegram (необязательно)',
    telegramPlaceholder: '@username',
    deliveryTypeLabel: 'Способ получения',
    deliveryOptions: {
      tashkent_courier: 'Курьер по Ташкенту',
      pickup: 'Самовывоз из бутика',
      regions: 'Доставка по регионам',
    },
    addressLabel: 'Адрес или ориентир',
    addressPlaceholder: 'Район, улица, ориентир',
    paymentMethodLabel: 'Оплата через менеджера',
    paymentOptions: {
      payme_click_link: 'Payme / Click (ссылка от менеджера)',
      manager_transfer: 'Перевод на карту',
      cash: 'Наличными при получении',
    },
    footLengthOptionalLabel: 'Длина стопы ребёнка (см, если знаете)',
    commentLabel: 'Комментарий к заказу',
    commentPlaceholder: 'Удобное время доставки или пожелания по примерке',
    placeOrderButton: 'Оформить заказ',
    placingOrderButton: 'Оформляем...',
    orderSuccessTitle: 'Заказ принят',
    orderSuccessSubtitle:
      'Менеджер проверит наличие и свяжется с вами для подтверждения доставки и оплаты.',
    orderNumberLabel: 'Номер заказа',
    sendOrderToTelegram: 'Отправить заказ в Telegram',
    copyOrderText: 'Скопировать для Instagram Direct',
    copiedText: 'Текст заказа скопирован',
    backToStore: 'Вернуться в каталог',
    contactSheetTitle: 'Бутик Woopy Papi',
    contactSheetSubtitle: 'Поможем с выбором размера, фото вживую и доставкой с примеркой.',
    placeholderNotice:
      'Контакты Instagram и Telegram сейчас стоят как демо-заглушки и меняются в /admin → Настройки.',
    openInstagram: 'Перейти в Instagram',
    openTelegram: 'Написать в Telegram',
    callBoutique: 'Позвонить',
    boutiqueAddressLabel: 'Адрес',
    workingHoursLabel: 'Режим работы',
    managerLink: 'Вход для менеджера',
    orderStatuses: {
      new: 'Новый',
      confirmed: 'Подтверждён',
      delivery: 'В доставке',
      completed: 'Выполнен',
      cancelled: 'Отменён',
    },
    sizeShort: 'р.',
    cmUnit: 'см',
    pcsUnit: 'пар',
    viewPhotoTab: 'Фото',
    viewInspectTab: 'Орто-разбор',
    inspectPhotoHint: 'Нажмите на точки на фото',
    resetZoomLabel: 'Сбросить',
    heroBadgeLabel: 'Подбор пары',
    hotspotHeelTitle: 'Жёсткий задник',
    hotspotHeelDesc: 'Фиксирует пяточную кость и голеностоп, предотвращая заваливание стопы.',
    hotspotArchTitle: 'Супинатор',
    hotspotArchDesc: 'Анатомическая кожаная стелька мягко поддерживает правильный свод стопы.',
    hotspotSoleTitle: 'Гибкая подошва',
    hotspotSoleDesc: 'Сгибается в зоне носка и равномерно распределяет нагрузку при ходьбе.',
    rulerFootLabel: 'Стопа',
    rulerAllowanceLabel: 'Запас',
    newsStripTitle: 'Новости и акции',
    swipeHintLabel: 'Листайте →',
    collectionFeedTitle: 'Лента коллекции',
    viewFeedLabel: 'Лента',
    viewGridLabel: 'Сетка',
    modelsCountLabel: 'мод.',
    oneSizeLabel: 'Универсальный',
    smartPickerCta: 'Подобрать пару',
    smartPickerTitle: 'Умный подбор за 15 сек',
    smartPickerSubtitle: 'Ответьте на 3 вопроса — покажем идеальные пары в наличии',
    smartPickerStep1: '1. Для кого подбираем?',
    smartPickerStep2: '2. Какой сезон или раздел?',
    smartPickerStep3: '3. Знаете длину стопы?',
    smartPickerSkipFoot: 'Показать без учёта стопы',
    smartPickerResultsTitle: 'Подобрали для вас',
    smartPickerRestart: 'Подобрать заново',
    smartPickerOpenModel: 'Открыть пару',
    smartPickerNoExact: 'Точных совпадений по размеру нет — показываем лучшие похожие модели:',
    heroOpenModelCta: 'Смотреть пару',
    heroInteractivePrefix: 'Шаг, в котором живёт',
    heroInteractiveWords: ['забота', 'лёгкость', 'тепло', 'комфорт'],
    heroInteractiveTapHint: 'Нажмите на слово',
    brandTaglines: [
      'Турецкая ортопедия · 18–39 EU',
      'Здоровый шаг с первых прогулок',
      'Натуральная кожа и супинатор',
    ],
    wishlistTitle: 'Избранное',
    wishlistEmptyTitle: 'Вы пока ничего не сохранили',
    wishlistEmptyHint: 'Нажмите на сердечко у понравившихся пар, чтобы сравнить их и показать близким.',
    wishlistShareTelegram: 'Отправить подборку в Telegram',
    wishlistCopySelection: 'Скопировать список',
    wishlistCopied: 'Подборка скопирована',
    addedToWishlist: 'Сохранено в избранное',
    removedFromWishlist: 'Убрано из избранного',
    yourSizeInStock: 'Есть ваш',
    childProfileBanner: 'Размер ребёнка',
    childProfileClear: 'Сбросить',
    freeDeliveryRemaining: 'До бесплатной доставки:',
    freeDeliveryUnlocked: 'Бесплатная доставка по Ташкенту активирована',
    upsellTitle: 'Полезно добавить к паре',
    upsellAdd: 'Добавить',
    floatingCartCheckout: 'В Instagram',
    inCartQtyLabel: 'В корзине',
    shareModelLabel: 'Поделиться',
    shareModelCopied: 'Ссылка скопирована',
    myOrdersTitle: 'Мои заказы',
    myOrdersEmpty: 'Оформленные на этом телефоне заказы появятся здесь.',
    myOrdersButton: 'Мои заказы',
    recentlyViewedTitle: 'Вы недавно смотрели',
    backStepLabel: 'Назад',
    retryLoadLabel: 'Обновить каталог',
    loadErrorTitle: 'Не удалось загрузить каталог',
    loadErrorHint: 'Проверьте соединение и попробуйте ещё раз.',
    sortLabel: 'Сортировка',
    sortOptions: {
      featured: 'Популярные',
      price_asc: 'Сначала дешевле',
      price_desc: 'Сначала дороже',
      discount: 'Со скидкой',
    },
    agePresetsLabel: 'Быстро по возрасту',
    agePresets: [
      { label: '1–2 г.', cm: 12.6 },
      { label: '3–4 г.', cm: 15.0 },
      { label: '6–8 л.', cm: 19.2 },
      { label: '10–13 л.', cm: 23.4 },
    ],
    trustSectionTitle: 'Стандарты бутика Woopy Papi',
    trustItems: [
      { title: '100% натуральная кожа', subtitle: 'Дышащий верх, подкладка и стелька' },
      { title: 'Примерка 2 размеров', subtitle: 'Курьер привезёт соседний размер по Ташкенту' },
      { title: 'Турецкая ортопедия', subtitle: 'Жёсткий задник и супинатор в каждой паре' },
      { title: 'Обмен 14 дней', subtitle: 'Если размер не подошёл — быстро обменяем' },
    ],
    storyHoldPauseHint: 'Удерживайте для паузы',
    buyInInstagram: 'Купить в Instagram',
    orderInInstagramDirect: 'Заказать в ЛС Instagram',
    openInstagramDirectNow: 'Открыть ЛС Instagram',
    igDirectHandoffTitle: 'Переходим в ЛС Instagram',
    igDirectHandoffSubtitle:
      'Текст с выбранными моделями и размерами скопирован — просто нажмите «Вставить» в чате Instagram и отправьте менеджеру.',
    igDirectMessagePreview: 'Готовое сообщение для ЛС Instagram',
    igDirectAutoCopyHint: 'Заказ не оформляется на сайте: текст скопируется и сразу откроется ЛС',
    igDirectCopiedToast: 'Скопировано — вставьте в ЛС Instagram',
    clearCartLabel: 'Очистить корзину',
    wishlistSendInstagram: 'Отправить подборку в ЛС Instagram',
    discountLabel: 'Скидка',
    withoutDiscountLabel: 'Без скидки',
    withDiscountLabel: 'Итого со скидкой',
    youSaveLabel: 'Вы экономите',
    tapToZoomHint: 'Нажмите для зума 2×',
    zoomOutHint: 'Сбросить зум',
    orthoPassportTapHint: 'Нажмите на свойство, чтобы изучить',
    orthoFeatureDescriptions: {
      rigid_heel: 'Высокий жёсткий задник бережно фиксирует пятку и голеностоп в правильном положении.',
      arch_support: 'Анатомический супинатор поддерживает свод стопы и служит профилактикой плоскостопия.',
      natural_leather: '100% натуральная дышащая кожа мягко повторяет форму стопы и отводит влагу.',
      flex_sole: 'Подошва легко сгибается в зоне носка для естественного переката при каждом шаге.',
      velcro_fit: 'Надёжные липучки позволяют идеально отрегулировать посадку под любой подъём стопы.',
      anti_slip: 'Рельефный термоэластопластовый протектор защищает от скольжения на мокрой плитке и улице.',
      natural_fur: 'Густая натуральная овчина сохраняет тепло при морозах и позволяет ножкам дышать.',
    },
    fitMarginLabel: 'Запас к стопе',
    fitStatusSnug: 'Впритык — советуем размер побольше',
    fitStatusPerfect: 'Идеальный ортопедический запас',
    fitStatusRoomy: 'Большой запас (на вырост / тёплый носок)',
    announcementStripText: 'Оригинал из Турции · Размеры 18–39 EU · Примерка 2 размеров в Ташкенте · @woopy.uz',
    onlyDiscountsLabel: 'Скидки',
    onlyMySizeLabel: 'Мой размер',
    myChildrenLabel: 'Мои дети',
    addChildLabel: 'Ещё ребёнок',
    childNameLabel: 'Имя или метка ребёнка (необязательно)',
    childNamePlaceholder: 'Например: Али, Малика или Старший',
    defaultChildPrefix: 'Ребёнок',
    saveAsNewChildLabel: 'Сохранить как новый профиль',
    quickAddLabel: 'В корзину',
    fewPairsLeftLabel: 'Осталось мало',
    compareButtonLabel: 'Сравнить',
    compareTitle: 'Сравнение моделей',
    compareSubtitle: 'Сравните ортопедию, материалы, размеры и выгоду рядом.',
    compareClearLabel: 'Очистить',
    compareMaxReached: 'Можно сравнить до 3 моделей одновременно',
    compareAddedToast: 'Добавлено к сравнению',
    compareRemovedToast: 'Убрано из сравнения',
    compareEmptyHint: 'Нажмите значок весов на 2–3 карточках, чтобы сравнить пары рядом.',
    compareOpenModel: 'Открыть пару',
    compareRows: {
      price: 'Цена',
      savings: 'Скидка',
      ortho: 'Ортопедия',
      upper: 'Верх',
      lining: 'Подкладка',
      sizes: 'Размеры в наличии',
    },
    pairWithTitle: 'Идеально в пару',
    pairWithSubtitle: 'Колготки, носочки и уход к этой модели в один клик',
    pairWithAddLabel: 'Добавить',
    pairWithMatchSize: 'В ваш размер',
    sizeTabCalculator: 'Калькулятор',
    sizeTabChart: 'Таблица 18–39 EU',
    sizeChartEuCol: 'EU',
    sizeChartInsoleCol: 'Стелька',
    sizeChartAgeCol: 'Возраст',
    sizeChartTapHint: 'Нажмите на строку, чтобы сразу показать модели этого размера',
    sizeChartFooterBtn: 'Таблица 18–39 EU',
    capsulesHeading: 'Капсулы Woopy Papi',
    capsulesSubheading: 'Быстрый вход по возрасту и сезону',
    capsuleResetLabel: 'Показать всю коллекцию',
    capsules: {
      first_steps: {
        badge: '18–25 EU',
        title: 'Первые шаги',
        subtitle: 'Высокий жёсткий задник и мягкий супинатор для уверенной опоры',
        cta: 'Смотреть малышовые',
      },
      school_teen: {
        badge: '31–39 EU',
        title: 'Школа и подростки',
        subtitle: 'Лёгкие кожаные кроссовки, туфли и тёплые ботинки до 39 размера',
        cta: 'Открыть старшие',
      },
      tights_socks: {
        badge: 'Хлопок и махра',
        title: 'Колготки и носки',
        subtitle: 'Турецкий хлопок в рубчик и тёплая махра до 39 EU',
        cta: 'Перейти в раздел',
      },
    },
    faqTitle: 'Частые вопросы родителей',
    faqSubtitle: 'Коротко о подборе размера, примерке и оригинальности',
    faqOpenSizeFinder: 'Открыть калькулятор стопы',
    faqItems: [
      {
        q: 'Какой запас по стельке брать на лето, весну и зиму?',
        a: 'Ортопеды рекомендуют +0.6 см для летних сандалий, +0.8 см для демисезонных кроссовок и туфель, и +1.0 см для зимней обуви на меху. Наш калькулятор считает этот запас автоматически.',
        hasSizeFinderCta: true,
      },
      {
        q: 'Можно ли примерить 2 соседних размера при доставке по Ташкенту?',
        a: 'Да! Напишите в Instagram Direct @woopy.uz выбранную модель и два соседних размера — курьер привезёт обе пары, а вы оплатите только ту, что идеально села.',
      },
      {
        q: 'Это оригинальная турецкая обувь Woopy и Papi?',
        a: 'Да, мы работаем напрямую с оригинальными турецкими фабриками Woopy и Papi. Вся обувь из 100% натуральной кожи и нубука, с анатомическим супинатором и жёстким задником.',
      },
      {
        q: 'Как ухаживать за нубуком и светлой натуральной кожей?',
        a: 'Перед первой прогулкой обработайте пару влагозащитным спреем без фтора, а пыль снимайте мягкой креп-щёткой. В разделе «Аксессуары» есть готовый детский набор Woopy Care.',
      },
    ],
    scrollToTopLabel: 'Наверх',
    addToWishlistLabel: 'Добавить в избранное',
    removeFromWishlistLabel: 'Удалить из избранного',
    decreaseQtyLabel: 'Уменьшить количество',
    increaseQtyLabel: 'Увеличить количество',
    categoriesAriaLabel: 'Категории каталога',
    materialSpecsTitle: 'Состав и характеристики',
    footSizeApproxLabel: 'Ориентир по стопе',
    viewLayersTab: 'По слоям',
    layersTapHint: 'Нажмите слой, чтобы приблизить',
    layersCurtainLabel: 'Сравнить',
    layersPinsLabel: '4 слоя',
    layersCurtainAssembled: 'Собрано',
    layersCurtainExploded: 'По слоям',
    layersCurtainDragHint: 'Потяните шторку влево или вправо',
    layerNames: {
      upper: 'Верх и задник',
      lining: 'Подкладка',
      insole: 'Стелька-супинатор',
      sole: 'Гибкая подошва',
    },
    layerDescriptions: {
      upper: 'Формованный верх с жёстким задником бережно фиксирует пятку и голеностоп.',
      lining: 'Мягкая дышащая внутренняя отделка бережёт кожу и отводит лишнюю влагу.',
      insole: 'Перфорированная анатомическая стелька с супинатором поддерживает свод стопы.',
      sole: 'Лёгкая противоскользящая подошва ТЭП сгибается в зоне носка для естественного шага.',
      winterSole: 'Глубокий зимний протектор ТЭП защищает от скольжения на снегу и льду.',
    },
  },
  uz: {
    currency: "so'm",
    brandSubtitle: 'Turkiya ortopedik bolalar poyabzali',
    heroHeading: "Ilk qadamlardan sog'lom rivojlanish",
    heroSubheading:
      'Har bir Woopy va Papi juftida anatomik qolip, tabiiy charm va supinator mavjud.',
    heroCtaSize: "Oyoq uzunligi bo'yicha o'lcham",
    heroCtaCatalog: "Kolleksiyani ko'rish",
    searchPlaceholder: 'Model yoki SKU qidirish...',
    clearFilters: 'Tozalash',
    allCategories: 'Barchasi',
    categories: {
      sandals: 'Sandallar',
      sneakers: 'Krossovkalar',
      shoes: 'Tuflilar',
      demi: 'Mavsumiy',
      winter: 'Qishki',
      tights_socks: 'Kolgotki va paypoqlar',
      accessories: 'Aksessuarlar',
    },
    genders: {
      all: 'Barchasi',
      boy: "O'g'il bolalar",
      girl: 'Qiz bolalar',
      unisex: 'Uniseks',
    },
    badges: {
      hit: 'Xit',
      new: 'Yangi',
      ortho: 'Ortopediya',
    },
    sizeFilterLabel: "Mavjud o'lcham",
    allSizes: 'Istalgan',
    inStockLabel: 'Sotuvda bor',
    lastPairLabel: '1 juft qoldi',
    outOfStockLabel: 'Tugagan',
    availableSizesPrefix: "O'lchamlar",
    emptyCatalogTitle: 'Mos juftlar topilmadi',
    emptyCatalogHint: "Filtrlardan birini olib tashlang yoki qo'shni o'lchamni tanlang.",
    navCatalog: 'Katalog',
    navSizeFinder: "O'lcham",
    navCart: 'Savat',
    navContact: 'Aloqa',
    productPassportTitle: 'Ortopedik pasport',
    upperMaterial: 'Ustki qismi',
    liningMaterial: 'Ichki astari',
    selectSizePrompt: "O'lchamni tanlang",
    insoleLabel: 'Taglik',
    addToCart: "Savatga qo'shish",
    addedToCart: "Savatga qo'shildi",
    askInTelegram: "Telegramda so'rash",
    orthoFeatures: {
      rigid_heel: 'Qattiq orqa qism',
      arch_support: 'Anatomik supinator',
      natural_leather: 'Tabiiy charm',
      flex_sole: 'Moslashuvchan taglik',
      velcro_fit: 'Qulay mahkamlash',
      anti_slip: 'Sirpanmaydigan taglik',
      natural_fur: "Tabiiy qo'y mo'ynasi",
    },
    sizeFinderTitle: "Oyoq uzunligi bo'yicha tanlash",
    sizeFinderSubtitle: "Mavsumga mos ortopedik zaxirani avtomatik qo'shib hisoblaymiz.",
    footLengthLabel: 'Bola oyog‘i uzunligi',
    seasonLabel: 'Poyabzal mavsumi',
    seasons: {
      summer: 'Yoz (+0.6 sm)',
      demi: 'Bahor / Kuz (+0.8 sm)',
      winter: 'Qish (+1.0 sm)',
    },
    recommendedSizeLabel: "Tavsiya etilgan o'lcham",
    insoleTargetLabel: 'Ichki taglik',
    allowanceNote: 'Zaxira hisoblangan',
    howToMeasureTitle: "1 daqiqada oyoqni to'g'ri o'lchash",
    howToMeasureSteps: [
      "Bolani yalangoyoq qog'oz ustiga qo'ying, tovon devorga yengil tegib tursin.",
      "Ikkala oyoqning eng uzun barmog'i uchini qalam bilan belgilang.",
      "Chizg'ich bilan o'lchab, kattaroq natijani santimetrda tanlang.",
    ],
    showModelsForSize: "O'lchamdagi modellarni ko'rish:",
    outOfRangeSmall: "Oyoq 18 o'lchamdan kichik — menejerdan aniqlashtiring.",
    outOfRangeLarge: "Oyoq 39 o'lchamdan katta — mavjudligini menejerdan aniqlashtiring.",
    cartTitle: 'Savat',
    cartEmptyTitle: "Savat hozircha bo'sh",
    cartEmptyHint: "Katalogdan model tanlang yoki oyoq uzunligi bo'yicha o'lcham hisoblang.",
    continueShopping: "Katalogga o'tish",
    subtotalLabel: 'Mahsulotlar',
    deliveryLabel: 'Yetkazib berish',
    freeDeliveryLabel: 'Bepul',
    totalLabel: 'Jami',
    tryOnToggleTitle: "O'lchab ko'rish uchun qo'shni o'lchamni ham olib kelish",
    customerDetailsTitle: 'Aloqa va yetkazib berish',
    nameLabel: 'Ismingiz',
    namePlaceholder: 'Masalan, Madina',
    phoneLabel: 'Telefon raqam',
    telegramLabel: 'Telegram (ixtiyoriy)',
    telegramPlaceholder: '@username',
    deliveryTypeLabel: 'Olish usuli',
    deliveryOptions: {
      tashkent_courier: "Toshkent bo'ylab kuryer",
      pickup: 'Butikdan olib ketish',
      regions: 'Viloyatlarga yetkazib berish',
    },
    addressLabel: "Manzil yoki mo'ljal",
    addressPlaceholder: "Tuman, ko'cha, mo'ljal",
    paymentMethodLabel: "Menejer orqali to'lov",
    paymentOptions: {
      payme_click_link: "Payme / Click (menejer havolasi)",
      manager_transfer: "Kartaga o'tkazma",
      cash: 'Qabul qilishda naqd',
    },
    footLengthOptionalLabel: 'Bola oyog‘i uzunligi (sm, bilsangiz)',
    commentLabel: 'Buyurtma uchun izoh',
    commentPlaceholder: "Qulay yetkazish vaqti yoki o'lchab ko'rish bo'yicha istaklar",
    placeOrderButton: 'Buyurtma berish',
    placingOrderButton: 'Rasmiylashtirilmoqda...',
    orderSuccessTitle: 'Buyurtma qabul qilindi',
    orderSuccessSubtitle:
      "Menejer mavjudligini tekshirib, yetkazish va to'lovni tasdiqlash uchun bog'lanadi.",
    orderNumberLabel: 'Buyurtma raqami',
    sendOrderToTelegram: 'Buyurtmani Telegramga yuborish',
    copyOrderText: 'Instagram Direct uchun nusxalash',
    copiedText: 'Buyurtma matni nusxalandi',
    backToStore: 'Katalogga qaytish',
    contactSheetTitle: 'Woopy Papi butigi',
    contactSheetSubtitle: "O'lcham tanlash, jonli suratlar va o'lchab ko'rish bilan yetkazib berishda yordam beramiz.",
    placeholderNotice:
      'Instagram va Telegram kontaktlari hozircha demo-namuna sifatida turibdi, ularni /admin → Настройки bo‘limida o‘zgartirish mumkin.',
    openInstagram: "Instagramga o'tish",
    openTelegram: 'Telegramda yozish',
    callBoutique: "Qo'ng'iroq qilish",
    boutiqueAddressLabel: 'Manzil',
    workingHoursLabel: 'Ish vaqti',
    managerLink: 'Menejer paneli',
    orderStatuses: {
      new: 'Yangi',
      confirmed: 'Tasdiqlangan',
      delivery: 'Yetkazilmoqda',
      completed: 'Yakunlangan',
      cancelled: 'Bekor qilingan',
    },
    sizeShort: "o'lch.",
    cmUnit: 'sm',
    pcsUnit: 'juft',
    viewPhotoTab: 'Foto',
    viewInspectTab: 'Orto-tahlil',
    inspectPhotoHint: 'Rasmdagi nuqtalarga bosing',
    resetZoomLabel: 'Tiklash',
    heroBadgeLabel: 'Juft tanlash',
    hotspotHeelTitle: 'Qattiq orqa qism',
    hotspotHeelDesc: "Tovon va to'piqni ishonchli ushlab, oyoq qiyshayishining oldini oladi.",
    hotspotArchTitle: 'Supinator',
    hotspotArchDesc: "Anatomik charm taglik oyoq gumbazini yumshoq qo'llab-quvvatlaydi.",
    hotspotSoleTitle: 'Moslashuvchan taglik',
    hotspotSoleDesc: "Oyoq uchida yengil bukilib, yurishda yuklamani teng taqsimlaydi.",
    rulerFootLabel: 'Oyoq',
    rulerAllowanceLabel: 'Zaxira',
    newsStripTitle: 'Yangiliklar va aksiyalar',
    swipeHintLabel: "Surib ko'ring →",
    collectionFeedTitle: 'Kolleksiya lentasi',
    viewFeedLabel: 'Lenta',
    viewGridLabel: 'Setka',
    modelsCountLabel: 'ta',
    oneSizeLabel: 'Universal',
    smartPickerCta: 'Juft tanlash',
    smartPickerTitle: '15 soniyada aqlli tanlov',
    smartPickerSubtitle: "3 ta savolga javob bering — mavjud mos modellarni ko'rsatamiz",
    smartPickerStep1: '1. Kim uchun qidiramiz?',
    smartPickerStep2: "2. Qaysi mavsum yoki bo'lim?",
    smartPickerStep3: '3. Oyoq uzunligini bilasizmi?',
    smartPickerSkipFoot: "Oyoq uzunligisiz ko'rsatish",
    smartPickerResultsTitle: 'Siz uchun tanladik',
    smartPickerRestart: 'Qaytadan tanlash',
    smartPickerOpenModel: 'Modelni ochish',
    smartPickerNoExact: "Aniq o'lcham topilmadi — eng yaqin mos modellarni ko'rsatamiz:",
    heroOpenModelCta: "Modelni ko'rish",
    heroInteractivePrefix: 'Har qadamda',
    heroInteractiveWords: ["g'amxo'rlik", 'yengillik', 'issiqlik', 'qulaylik'],
    heroInteractiveTapHint: "So'zga bosing",
    brandTaglines: [
      'Turkiya ortopediyasi · 18–39 EU',
      "Ilk qadamlardan sog'lom rivojlanish",
      'Tabiiy charm va supinator',
    ],
    wishlistTitle: 'Saralanganlar',
    wishlistEmptyTitle: 'Hozircha saralangan juftlar yo‘q',
    wishlistEmptyHint: 'Yoqqan modellarni yurakcha bilan saqlang va oilangiz bilan ulashing.',
    wishlistShareTelegram: 'Tanlovni Telegramga yuborish',
    wishlistCopySelection: "Ro'yxatni nusxalash",
    wishlistCopied: 'Tanlov nusxalandi',
    addedToWishlist: 'Saralanganlarga saqlandi',
    removedFromWishlist: 'Saralanganlardan olindi',
    yourSizeInStock: "O'lchamingiz bor:",
    childProfileBanner: "Bola o'lchami",
    childProfileClear: 'Tozalash',
    freeDeliveryRemaining: 'Bepul yetkazishgacha:',
    freeDeliveryUnlocked: "Toshkent bo'ylab bepul yetkazib berish faollashdi",
    upsellTitle: "Juft bilan birga olish foydali",
    upsellAdd: "Qo'shish",
    floatingCartCheckout: 'Instagramga',
    inCartQtyLabel: 'Savatda',
    shareModelLabel: 'Ulashish',
    shareModelCopied: 'Havola nusxalandi',
    myOrdersTitle: 'Buyurtmalarim',
    myOrdersEmpty: 'Ushbu telefonda berilgan buyurtmalar shu yerda saqlanadi.',
    myOrdersButton: 'Buyurtmalarim',
    recentlyViewedTitle: "Yaqinda ko'rilganlar",
    backStepLabel: 'Orqaga',
    retryLoadLabel: 'Katalogni yangilash',
    loadErrorTitle: 'Katalog yuklanmadi',
    loadErrorHint: "Internet aloqasini tekshirib, qayta urinib ko'ring.",
    sortLabel: 'Saralash',
    sortOptions: {
      featured: 'Ommabop',
      price_asc: 'Avval arzonlari',
      price_desc: 'Avval qimmatlari',
      discount: 'Chegirmali',
    },
    agePresetsLabel: "Yosh bo'yicha tez tanlash",
    agePresets: [
      { label: '1–2 yosh', cm: 12.6 },
      { label: '3–4 yosh', cm: 15.0 },
      { label: '6–8 yosh', cm: 19.2 },
      { label: '10–13 yosh', cm: 23.4 },
    ],
    trustSectionTitle: 'Woopy Papi butik standartlari',
    trustItems: [
      { title: '100% tabiiy charm', subtitle: 'Nafas oluvchi ustki qism va ichki patak' },
      { title: "2 o'lchamni o'lchab ko'rish", subtitle: "Kuryer qo'shni o'lchamni ham olib keladi" },
      { title: 'Turkiya ortopediyasi', subtitle: 'Har bir juftda qattiq orqa qism va supinator' },
      { title: '14 kunlik almashtirish', subtitle: "O'lcham to'g'ri kelmasa tez almashtiramiz" },
    ],
    storyHoldPauseHint: "To'xtatib turish uchun bosing",
    buyInInstagram: 'Instagramda sotib olish',
    orderInInstagramDirect: "Instagram Direct'da buyurtma",
    openInstagramDirectNow: "Instagram Direct'ni ochish",
    igDirectHandoffTitle: "Instagram Direct'ga o'tamiz",
    igDirectHandoffSubtitle:
      "Tanlangan modellar va o'lchamlar matni nusxalandi — Instagram chatida «Qo'yish» tugmasini bosib menejerga yuboring.",
    igDirectMessagePreview: 'Instagram Direct uchun tayyor xabar',
    igDirectAutoCopyHint: "Buyurtma saytda rasmiylashtirilmaydi: matn nusxalanib, Direct ochiladi",
    igDirectCopiedToast: "Nusxalandi — Instagram Direct'ga qo'ying",
    clearCartLabel: 'Savatni tozalash',
    wishlistSendInstagram: "Tanlovni Instagram Direct'ga yuborish",
    discountLabel: 'Chegirma',
    withoutDiscountLabel: 'Chegirmasiz',
    withDiscountLabel: 'Chegirma bilan jami',
    youSaveLabel: 'Tejovingiz',
    tapToZoomHint: '2× kattalashtirish uchun bosing',
    zoomOutHint: 'Asl holatga qaytarish',
    orthoPassportTapHint: "Batafsil ko'rish uchun xususiyatni bosing",
    orthoFeatureDescriptions: {
      rigid_heel: "Qattiq orqa qism tovon va to'piqni to'g'ri holatda ishonchli ushlab turadi.",
      arch_support: "Anatomik supinator oyoq gumbazini qo'llab-quvvatlab, yassioyoqlikning oldini oladi.",
      natural_leather: "100% tabiiy nafas oluvchi charm oyoq shakliga yumshoq moslashadi va namlikni chiqaradi.",
      flex_sole: "Moslashuvchan taglik oyoq uchida yengil bukilib, tabiiy qadam tashlashni ta'minlaydi.",
      velcro_fit: "Qulay lipuchkalar har qanday oyoq balandligiga aniq moslashish imkonini beradi.",
      anti_slip: "Sirpanmaydigan protektor nam plitka va ko'chada xavfsiz yurishni kafolatlaydi.",
      natural_fur: "Tabiiy qo'y mo'ynasi sovuqda issiqlikni saqlaydi va oyoqlarni terlatmaydi.",
    },
    fitMarginLabel: 'Oyoqqa zaxira',
    fitStatusSnug: "Torroq — 1 o'lcham katta olishni tavsiya qilamiz",
    fitStatusPerfect: 'Ideal ortopedik zaxira',
    fitStatusRoomy: "Katta zaxira bilan (qishki paypoq uchun)",
    announcementStripText: "Turkiya originali · 18–39 EU o'lchamlar · Toshkentda 2 o'lchamni o'lchab ko'rish · @woopy.uz",
    onlyDiscountsLabel: 'Chegirmalar',
    onlyMySizeLabel: "Mening o'lchamim",
    myChildrenLabel: 'Farzandlarim',
    addChildLabel: 'Yana farzand',
    childNameLabel: 'Farzand ismi yoki belgisi (ixtiyoriy)',
    childNamePlaceholder: 'Masalan: Ali, Malika yoki Katta',
    defaultChildPrefix: 'Farzand',
    saveAsNewChildLabel: 'Yangi profil sifatida saqlash',
    quickAddLabel: 'Savatga',
    fewPairsLeftLabel: 'Kam qoldi',
    compareButtonLabel: 'Solishtirish',
    compareTitle: 'Modellarni solishtirish',
    compareSubtitle: "Ortopediya, materiallar, o'lchamlar va chegirmalarni yonma-yon ko'ring.",
    compareClearLabel: 'Tozalash',
    compareMaxReached: 'Bir vaqtda 3 tagacha modelni solishtirish mumkin',
    compareAddedToast: "Solishtirishga qo'shildi",
    compareRemovedToast: 'Solishtirishdan olib tashlandi',
    compareEmptyHint: "Juftlarni yonma-yon solishtirish uchun 2–3 ta kartochkada tarozi belgisini bosing.",
    compareOpenModel: 'Modelni ochish',
    compareRows: {
      price: 'Narx',
      savings: 'Chegirma',
      ortho: 'Ortopediya',
      upper: 'Ustki qism',
      lining: 'Ichki astar',
      sizes: "Mavjud o'lchamlar",
    },
    pairWithTitle: 'Juftlikka ideal',
    pairWithSubtitle: "Ushbu modelga mos kolgotki, paypoq va parvarish 1 bosishda",
    pairWithAddLabel: "Qo'shish",
    pairWithMatchSize: "O'lchamingizda",
    sizeTabCalculator: 'Kalkulyator',
    sizeTabChart: "Jadval 18–39 EU",
    sizeChartEuCol: 'EU',
    sizeChartInsoleCol: 'Patak',
    sizeChartAgeCol: 'Yosh',
    sizeChartTapHint: "Shu o'lchamdagi modellarni ko'rish uchun qatorni bosing",
    sizeChartFooterBtn: "Jadval 18–39 EU",
    capsulesHeading: 'Woopy Papi kapsulalari',
    capsulesSubheading: "Yosh va mavsum bo'yicha tezkor tanlov",
    capsuleResetLabel: "Barcha kolleksiyani ko'rish",
    capsules: {
      first_steps: {
        badge: '18–25 EU',
        title: 'Ilk qadamlar',
        subtitle: "Ishonchli qadam uchun qattiq orqa qism va yumshoq supinator",
        cta: "Kichik o'lchamlar",
      },
      school_teen: {
        badge: '31–39 EU',
        title: "Maktab va o'smirlar",
        subtitle: "39 o'lchamgacha yengil charm krossovka, tufli va issiq botinkalar",
        cta: "Katta o'lchamlar",
      },
      tights_socks: {
        badge: 'Paxta va paxmoq',
        title: 'Kolgotki va paypoqlar',
        subtitle: 'Turkiya paxta trikotaji va issiq modellar 39 EU gacha',
        cta: "Bo'limga o'tish",
      },
    },
    faqTitle: "Ota-onalarning ko'p beriladigan savollari",
    faqSubtitle: "O'lcham tanlash, kiyib ko'rish va sifat haqida qisqacha",
    faqOpenSizeFinder: "O'lcham kalkulyatorini ochish",
    faqItems: [
      {
        q: "Yoz, bahor va qish uchun patakka qancha zaxira olish kerak?",
        a: "Ortopedlar yozgi sandallar uchun +0.6 sm, bahor-kuz krossovka va tuflilar uchun +0.8 sm, qishki mo'ynali poyabzal uchun +1.0 sm zaxira tavsiya qiladi. Kalkulyatorimiz buni avtomatik hisoblaydi.",
        hasSizeFinderCta: true,
      },
      {
        q: "Toshkent bo'ylab yetkazishda 2 ta qo'shni o'lchamni kiyib ko'rish mumkinmi?",
        a: "Ha! Instagram Direct @woopy.uz ga model va 2 ta qo'shni o'lchamni yozing — kuryer ikkala juftni olib keladi, siz faqat mos kelganini xarid qilasiz.",
      },
      {
        q: "Bu original Turkiya Woopy va Papi poyabzalimi?",
        a: "Ha, biz bevosita original Turkiya Woopy va Papi fabrikalari bilan ishlaymiz. Barcha modellar 100% tabiiy charm va nubukdan, anatomik supinator va qattiq orqa qism bilan ishlab chiqarilgan.",
      },
      {
        q: "Nubuk va och rangli tabiiy charmni qanday parvarish qilish kerak?",
        a: "Birinchi kiyishdan oldin ftor-siz suv o'tkazmaydigan sprey seping, changni esa yumshoq cho'tka bilan tozalang. «Aksessuarlar» bo'limida tayyor Woopy Care to'plami mavjud.",
      },
    ],
    scrollToTopLabel: 'Yuqoriga',
    addToWishlistLabel: "Sevimlilarga qo'shish",
    removeFromWishlistLabel: "Sevimlilardan o'chirish",
    decreaseQtyLabel: 'Soni kamaytirish',
    increaseQtyLabel: 'Soni oshirish',
    categoriesAriaLabel: 'Katalog toifalari',
    materialSpecsTitle: 'Tarkibi va xususiyatlari',
    footSizeApproxLabel: 'Oyoq uzunligi',
    viewLayersTab: 'Qatlamlar',
    layersTapHint: "Yaqinlashtirish uchun qatlamni bosing",
    layersCurtainLabel: 'Solishtirish',
    layersPinsLabel: '4 qatlam',
    layersCurtainAssembled: "Yig'ilgan",
    layersCurtainExploded: 'Qatlamlar',
    layersCurtainDragHint: 'Pardani chapga yoki o‘ngga suring',
    layerNames: {
      upper: 'Ustki qism va orqa',
      lining: 'Ichki astar',
      insole: 'Supinatorli patak',
      sole: 'Moslashuvchan taglik',
    },
    layerDescriptions: {
      upper: "Qattiq orqa qismli ustki qatlam tovon va to'piqni to'g'ri holatda ushlab turadi.",
      lining: 'Yumshoq nafas oluvchi ichki qatlam nozik terini asraydi va namlikni chiqaradi.',
      insole: 'Teshikli anatomik supinatorli patak oyoq gumbazini qo‘llab-quvvatlaydi.',
      sole: 'Yengil sirpanmaydigan TEP taglik tabiiy qadam tashlash uchun oyoq uchida bukiladi.',
      winterSole: 'Chuqur qishki protektor qor va muzda ishonchli qadam beradi.',
    },
  },
};
