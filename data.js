// ============================================================================
// Priceova (برايسوفا) — Structured Deals & Coupons Data Store
// ============================================================================
// ملاحظة للمطورين:
// لإضافة عرض جديد مستقبلاً، انسخ أحد الكائنات داخل DEALS_DATA والتزم بنفس الحقول.
// ============================================================================

const PRICEOVA_CONFIG = {
  regions: {
    all: { label: 'جميع المناطق', badge: 'عالمي' },
    gulf: { label: 'الخليج العربي', badge: 'الخليج' },
    europe: { label: 'أوروبا', badge: 'أوروبا' },
    usa: { label: 'أمريكا', badge: 'أمريكا' }
  },
  categories: {
    all: { label: 'الكل', icon: '✨' },
    electronics: { label: 'إلكترونيات', icon: '💻' },
    fashion: { label: 'أزياء', icon: '👟' },
    travel: { label: 'سفر', icon: '✈️' },
    software: { label: 'برمجيات واشتراكات', icon: '⚡' }
  },
  currencies: {
    USD: { symbol: '$', code: 'USD', position: 'prefix' },
    EUR: { symbol: '€', code: 'EUR', position: 'prefix' },
    SAR: { symbol: 'ر.س', code: 'SAR', position: 'suffix' }
  }
};

/**
 * صور احتياطية (SVG Data URI) حسب الفئة تُستخدم تلقائياً
 * في حال تعذر تحميل imageUrl لأي سبب (مثل انقطاع الشبكة).
 */
function buildCategoryFallbackDataUri(category) {
  const palettes = {
    electronics: { bg: '#EFF6FF', accent: '#0284C7', label: 'إلكترونيات' },
    fashion: { bg: '#FFF7ED', accent: '#EA580C', label: 'أزياء وموضة' },
    travel: { bg: '#FEF3C7', accent: '#D97706', label: 'سفر وفنادق' },
    software: { bg: '#ECFDF5', accent: '#059669', label: 'برمجيات واشتراكات' }
  };

  const p = palettes[category] || palettes.electronics;
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400">
      <rect width="600" height="400" fill="${p.bg}"/>
      <circle cx="300" cy="175" r="78" fill="${p.accent}" fill-opacity="0.14"/>
      <circle cx="300" cy="175" r="52" fill="${p.accent}"/>
      <text x="300" y="185" text-anchor="middle" font-family="Tahoma, Arial, sans-serif" font-size="28" font-weight="bold" fill="#FFFFFF">Priceova</text>
      <text x="300" y="295" text-anchor="middle" font-family="Tahoma, Arial, sans-serif" font-size="24" font-weight="bold" fill="#0F172A">${p.label}</text>
    </svg>
  `.trim();

  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

const FALLBACK_IMAGES = {
  electronics: buildCategoryFallbackDataUri('electronics'),
  fashion: buildCategoryFallbackDataUri('fashion'),
  travel: buildCategoryFallbackDataUri('travel'),
  software: buildCategoryFallbackDataUri('software')
};

/**
 * @typedef {Object} CompetitorComparison
 * @property {string} storeName - اسم المتجر المنافس
 * @property {number} price - سعر نفس المنتج لدى المنافس بنفس العملة
 */

/**
 * @typedef {Object} DealItem
 * @property {number} id - رقم تعريفي فريد
 * @property {string} title - اسم المنتج أو العرض بالعربية
 * @property {string} store - اسم المتجر
 * @property {'electronics'|'fashion'|'travel'|'software'} category - الفئة
 * @property {'all'|'gulf'|'europe'|'usa'} region - المنطقة المستهدفة
 * @property {number} originalPrice - السعر الأصلي
 * @property {number} discountedPrice - السعر بعد الخصم
 * @property {'USD'|'EUR'|'SAR'} currency - العملة
 * @property {number} discountPercentage - نسبة التوفير
 * @property {string|null} couponCode - كود الخصم أو null للخصم التلقائي
 * @property {string} affiliateUrl - رابط العرض (جاهز للتعديل)
 * @property {CompetitorComparison} competitorComparison - مقارنة بسعر متجر منافس
 * @property {string} imageUrl - رابط صورة المنتج
 * @property {boolean} isHotDeal - يحدد الظهور في قسم صفقات اليوم الساخنة
 * @property {string} verifiedAt - حالة وتوقيت التحقق
 * @property {string} expiresIn - المدة المتبقية لانتهاء العرض
 * @property {string[]} terms - شروط وأحكام العرض والاستثناءات
 */

/** @type {DealItem[]} */
const DEALS_DATA = [
  {
    id: 101,
    title: 'سماعات Sony WH-1000XM5 اللاسلكية العازلة للضوضاء',
    store: 'Amazon.de',
    category: 'electronics',
    region: 'europe',
    originalPrice: 399,
    discountedPrice: 269,
    currency: 'EUR',
    discountPercentage: 33,
    couponCode: 'PRIME33EU',
    affiliateUrl: 'https://www.amazon.de/dp/B09Y2MYL5C?tag=priceova-21',
    competitorComparison: {
      storeName: 'MediaMarkt',
      price: 349
    },
    imageUrl: 'https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?auto=format&fit=crop&w=800&q=80',
    isHotDeal: true,
    verifiedAt: 'تم التحقق اليوم',
    expiresIn: 'ينتهي خلال 18 ساعة',
    terms: [
      'شامل الشحن المجاني داخل ألمانيا ومعظم دول الاتحاد الأوروبي',
      'يسري العرض على اللون الأسود والفضي من البائع الرسمي Amazon',
      'كود الخصم متاح للطلبات فوق 100 EUR ولمرة واحدة لكل حساب'
    ]
  },
  {
    id: 102,
    title: 'لابتوب Apple MacBook Air 13" شريحة M3 (سعة 256GB)',
    store: 'Best Buy',
    category: 'electronics',
    region: 'usa',
    originalPrice: 1099,
    discountedPrice: 849,
    currency: 'USD',
    discountPercentage: 23,
    couponCode: null,
    affiliateUrl: 'https://www.bestbuy.com/site/macbook-air-m3?ref=priceova',
    competitorComparison: {
      storeName: 'Apple Store',
      price: 1099
    },
    imageUrl: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=800&q=80',
    isHotDeal: true,
    verifiedAt: 'تم التحقق اليوم',
    expiresIn: 'ينتهي خلال 48 ساعة',
    terms: [
      'شامل الشحن المجاني السريع أو الاستلام من الفرع في أمريكا',
      'لا يشمل أجهزة Open-Box أو النسخ المجددة',
      'ضمان Apple الرسمي لمدة سنة مشمول مع الجهاز'
    ]
  },
  {
    id: 103,
    title: 'ساعة Samsung Galaxy Watch 7 الذكية (مقاس 44mm)',
    store: 'Noon',
    category: 'electronics',
    region: 'gulf',
    originalPrice: 1299,
    discountedPrice: 849,
    currency: 'SAR',
    discountPercentage: 35,
    couponCode: 'NOONXTRA',
    affiliateUrl: 'https://www.noon.com/saudi-ar/galaxy-watch-7?utm_source=priceova',
    competitorComparison: {
      storeName: 'مكتبة جرير',
      price: 1199
    },
    imageUrl: 'https://images.unsplash.com/photo-1579586337278-3befd40fd17a?auto=format&fit=crop&w=800&q=80',
    isHotDeal: true,
    verifiedAt: 'تم التحقق اليوم',
    expiresIn: 'ينتهي خلال 24 ساعة',
    terms: [
      'يسري على الطلبات فوق 200 SAR في السعودية والإمارات',
      'كود الخصم بحد أقصى 100 SAR توفير إضافي عند الدفع الإلكتروني',
      'شامل التوصيل السريع في نفس اليوم للمدن الرئيسية'
    ]
  },
  {
    id: 104,
    title: 'اشتراك NordVPN خطة السنتين + 3 أشهر إضافية مجاناً',
    store: 'NordVPN',
    category: 'software',
    region: 'all',
    originalPrice: 180,
    discountedPrice: 69,
    currency: 'USD',
    discountPercentage: 62,
    couponCode: 'PRICENORD',
    affiliateUrl: 'https://nordvpn.com/special/?ref=priceova',
    competitorComparison: {
      storeName: 'ExpressVPN',
      price: 159
    },
    imageUrl: 'https://images.unsplash.com/photo-1563986768609-322da13575f3?auto=format&fit=crop&w=800&q=80',
    isHotDeal: true,
    verifiedAt: 'تم التحقق منذ ساعتين',
    expiresIn: 'ينتهي خلال 3 أيام',
    terms: [
      'متاح للمشتركين الجدد فقط عند اختيار خطة السنتين',
      'يشمل ضمان استرجاع الأموال خلال 30 يوماً',
      'يعمل حتى 10 أجهزة في وقت واحد على نفس الحساب'
    ]
  },
  {
    id: 105,
    title: 'حذاء الجري الرياضي Adidas Ultraboost Light',
    store: 'Zalando',
    category: 'fashion',
    region: 'europe',
    originalPrice: 190,
    discountedPrice: 114,
    currency: 'EUR',
    discountPercentage: 40,
    couponCode: 'ZALANDO40',
    affiliateUrl: 'https://www.zalando.de/adidas-ultraboost?ref=priceova',
    competitorComparison: {
      storeName: 'Foot Locker EU',
      price: 175
    },
    imageUrl: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80',
    isHotDeal: false,
    verifiedAt: 'تم التحقق اليوم',
    expiresIn: 'ينتهي خلال 4 أيام',
    terms: [
      'يسري على الطلبات فوق 75 EUR من تشكيلة أديداس المختارة',
      'شامل الشحن والإرجاع المجاني خلال 30 يوماً داخل أوروبا',
      'لا يدمج مع قسائم الخصم الأخرى'
    ]
  },
  {
    id: 106,
    title: 'باقة شريحة Airalo eSIM الدولية للسفر (10 جيجابايت)',
    store: 'Airalo',
    category: 'travel',
    region: 'all',
    originalPrice: 32,
    discountedPrice: 22,
    currency: 'USD',
    discountPercentage: 31,
    couponCode: 'AIRALO30',
    affiliateUrl: 'https://www.airalo.com/?ref=priceova',
    competitorComparison: {
      storeName: 'Holafly',
      price: 34
    },
    imageUrl: 'https://images.unsplash.com/photo-1436491865332-7a61a109cc05?auto=format&fit=crop&w=800&q=80',
    isHotDeal: false,
    verifiedAt: 'تم التحقق اليوم',
    expiresIn: 'ساري طوال الشهر',
    terms: [
      'متاح لباقات البيانات الإقليمية والدولية بسعة 5GB فأكثر',
      'يتطلب هاتفاً يدعم تقنية eSIM ومفتوح الشبكة',
      'الكوبون صالح للمستخدمين الجدد على أول عملية شراء'
    ]
  },
  {
    id: 107,
    title: 'معطف شتوي مقاوم للماء The North Face ThermoBall',
    store: 'Macy’s',
    category: 'fashion',
    region: 'usa',
    originalPrice: 230,
    discountedPrice: 149,
    currency: 'USD',
    discountPercentage: 35,
    couponCode: 'WINTER35',
    affiliateUrl: 'https://www.macys.com/shop/the-north-face?ref=priceova',
    competitorComparison: {
      storeName: 'REI Co-op',
      price: 215
    },
    imageUrl: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=800&q=80',
    isHotDeal: false,
    verifiedAt: 'تم التحقق أمس',
    expiresIn: 'ينتهي خلال 5 أيام',
    terms: [
      'يسري على الطلبات فوق 50 USD داخل الولايات المتحدة',
      'شامل الشحن المجاني عند تجاوز 49 USD',
      'تخفيض متاح حتى نفاد المقاسات المتوفرة'
    ]
  },
  {
    id: 108,
    title: 'حجز فنادق مختارة في دبي والرياض والدوحة بخصم موسمي',
    store: 'Booking.com',
    category: 'travel',
    region: 'gulf',
    originalPrice: 1450,
    discountedPrice: 990,
    currency: 'SAR',
    discountPercentage: 32,
    couponCode: null,
    affiliateUrl: 'https://www.booking.com/deals/gulf.html?aid=priceova',
    competitorComparison: {
      storeName: 'Agoda',
      price: 1280
    },
    imageUrl: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80',
    isHotDeal: false,
    verifiedAt: 'تم التحقق اليوم',
    expiresIn: 'ينتهي خلال 6 أيام',
    terms: [
      'الخصم يطبق تلقائياً على الفنادق المشاركة بعروض نهاية العام',
      'يشمل خيار الإلغاء المجاني في معظم الغرف المختارة',
      'قد تختلف الأسعار حسب تواريخ الإقامة والضرائب المحلية'
    ]
  },
  {
    id: 109,
    title: 'شاشة ألعاب LG UltraGear 27" QHD بسرعة 165Hz',
    store: 'MediaMarkt',
    category: 'electronics',
    region: 'europe',
    originalPrice: 349,
    discountedPrice: 239,
    currency: 'EUR',
    discountPercentage: 32,
    couponCode: null,
    affiliateUrl: 'https://www.mediamarkt.de/lg-ultragear-27?ref=priceova',
    competitorComparison: {
      storeName: 'Saturn',
      price: 319
    },
    imageUrl: 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=800&q=80',
    isHotDeal: false,
    verifiedAt: 'تم التحقق اليوم',
    expiresIn: 'ينتهي خلال 48 ساعة',
    terms: [
      'شامل التوصيل المجاني أو الاستلام من المعرض خلال ساعة',
      'السعر شامل ضريبة القيمة المضافة في ألمانيا (MwSt)',
      'بحد أقصى قطعتين لكل عميل'
    ]
  },
  {
    id: 110,
    title: 'اشتراك Adobe Creative Cloud السنوي (جميع التطبيقات)',
    store: 'Adobe',
    category: 'software',
    region: 'all',
    originalPrice: 599,
    discountedPrice: 359,
    currency: 'USD',
    discountPercentage: 40,
    couponCode: null,
    affiliateUrl: 'https://www.adobe.com/creativecloud/plans.html?ref=priceova',
    competitorComparison: {
      storeName: 'التجديد الشهري المعتاد',
      price: 659
    },
    imageUrl: 'https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?auto=format&fit=crop&w=800&q=80',
    isHotDeal: false,
    verifiedAt: 'تم التحقق اليوم',
    expiresIn: 'ينتهي خلال 7 أيام',
    terms: [
      'متاح للمشتركين الجدد في الخطة السنوية للسنة الأولى',
      'يشمل جميع تطبيقات التصميم والمونتاج مع 100GB سحابة',
      'يتجدد بالسعر القياسي بعد انتهاء الـ 12 شهراً ما لم يُلغَ مسبقاً'
    ]
  }
];
