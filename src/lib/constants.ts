import type { GuideArticle, LegalDocKey, ReelPost } from './types';

export const APP_SHARE_URL = 'https://www.mediafire.com/folder/iwh5a978k2trt/SolveReels';
export const SUPER_ADMIN_EMAIL = 'ham.loumani@gmail.com';
export const FREE_CLICKS_LIMIT = 25;
export const USD_PER_1000_VIEWS = 1.0;
export const MAD_PER_USD = 10;

export interface CountryOption {
  code: string;
  flag: string;
  nameAr: string;
  nameEn: string;
}

export const COUNTRIES: CountryOption[] = [
  { code: 'GLOBAL', flag: '🌍', nameAr: 'عالمي (الكل)', nameEn: 'Global (All)' },
  { code: 'MA', flag: '🇲🇦', nameAr: 'المغرب', nameEn: 'Morocco' },
  { code: 'SA', flag: '🇸🇦', nameAr: 'السعودية', nameEn: 'Saudi Arabia' },
  { code: 'AE', flag: '🇦🇪', nameAr: 'الإمارات', nameEn: 'UAE' },
  { code: 'EG', flag: '🇪🇬', nameAr: 'مصر', nameEn: 'Egypt' },
  { code: 'DZ', flag: '🇩🇿', nameAr: 'الجزائر', nameEn: 'Algeria' },
  { code: 'TN', flag: '🇹🇳', nameAr: 'تونس', nameEn: 'Tunisia' },
  { code: 'LY', flag: '🇱🇾', nameAr: 'ليبيا', nameEn: 'Libya' },
  { code: 'MR', flag: '🇲🇷', nameAr: 'موريتانيا', nameEn: 'Mauritania' },
  { code: 'JO', flag: '🇯🇴', nameAr: 'الأردن', nameEn: 'Jordan' },
  { code: 'PS', flag: '🇵🇸', nameAr: 'فلسطين', nameEn: 'Palestine' },
  { code: 'LB', flag: '🇱🇧', nameAr: 'لبنان', nameEn: 'Lebanon' },
  { code: 'IQ', flag: '🇮🇶', nameAr: 'العراق', nameEn: 'Iraq' },
  { code: 'KW', flag: '🇰🇼', nameAr: 'الكويت', nameEn: 'Kuwait' },
  { code: 'QA', flag: '🇶🇦', nameAr: 'قطر', nameEn: 'Qatar' },
  { code: 'BH', flag: '🇧🇭', nameAr: 'البحرين', nameEn: 'Bahrain' },
  { code: 'OM', flag: '🇴🇲', nameAr: 'عُمان', nameEn: 'Oman' },
  { code: 'YE', flag: '🇾🇪', nameAr: 'اليمن', nameEn: 'Yemen' },
  { code: 'SD', flag: '🇸🇩', nameAr: 'السودان', nameEn: 'Sudan' },
  { code: 'SY', flag: '🇸🇾', nameAr: 'سوريا', nameEn: 'Syria' },
  { code: 'US', flag: '🇺🇸', nameAr: 'أمريكا', nameEn: 'United States' },
  { code: 'GB', flag: '🇬🇧', nameAr: 'بريطانيا', nameEn: 'United Kingdom' },
  { code: 'FR', flag: '🇫🇷', nameAr: 'فرنسا', nameEn: 'France' },
  { code: 'ES', flag: '🇪🇸', nameAr: 'إسبانيا', nameEn: 'Spain' },
  { code: 'DE', flag: '🇩🇪', nameAr: 'ألمانيا', nameEn: 'Germany' },
  { code: 'IT', flag: '🇮🇹', nameAr: 'إيطاليا', nameEn: 'Italy' },
  { code: 'NL', flag: '🇳🇱', nameAr: 'هولندا', nameEn: 'Netherlands' },
  { code: 'BE', flag: '🇧🇪', nameAr: 'بلجيكا', nameEn: 'Belgium' },
  { code: 'CA', flag: '🇨🇦', nameAr: 'كندا', nameEn: 'Canada' },
  { code: 'TR', flag: '🇹🇷', nameAr: 'تركيا', nameEn: 'Turkey' },
  { code: 'IN', flag: '🇮🇳', nameAr: 'الهند', nameEn: 'India' },
];

export interface CategoryOption {
  id: string;
  labelAr: string;
  labelEn: string;
}

export const CATEGORIES: CategoryOption[] = [
  { id: 'trending', labelAr: 'الرائج', labelEn: 'Trending' },
  { id: 'following', labelAr: 'أتابعه', labelEn: 'Following' },
  { id: 'all', labelAr: 'الكل', labelEn: 'All' },
  { id: 'tech', labelAr: 'تقنية', labelEn: 'Tech' },
  { id: 'hacks', labelAr: 'حيل ذكية', labelEn: 'Smart Hacks' },
  { id: 'home', labelAr: 'المنزل', labelEn: 'Home' },
  { id: 'apps', labelAr: 'تطبيقات', labelEn: 'Apps' },
  { id: 'shopping', labelAr: 'عروض وتسوق', labelEn: 'Deals' },
  { id: 'business', labelAr: 'أرباح وأعمال', labelEn: 'Business' },
  { id: 'auto', labelAr: 'سيارات', labelEn: 'Auto' },
];

export const RECHARGE_PACKAGES = [100, 500, 1000, 2500, 5000];

export interface VerifiedLinkInfo {
  verified: boolean;
  autoVerified: boolean;
  platformName: string;
  cleanHost: string;
  type: 'store' | 'cpagrip' | 'app' | 'other';
  labelAr: string;
  labelEn: string;
}

interface PlatformRule {
  name: string;
  type: 'store' | 'cpagrip' | 'app';
  domains: string[];
  tldWildcards?: string[];
}

const TRUSTED_PLATFORMS: PlatformRule[] = [
  // Global & Arab E-Commerce Stores
  {
    name: 'Amazon',
    type: 'store',
    domains: ['amzn.to', 'amzn.eu', 'amzn.asia', 'a.co'],
    tldWildcards: ['amazon'],
  },
  {
    name: 'AliExpress',
    type: 'store',
    domains: ['s.click.aliexpress.com', 'a.aliexpress.com', 'aliexpress.us', 'aliexpress.ru'],
    tldWildcards: ['aliexpress'],
  },
  { name: 'Alibaba', type: 'store', domains: ['alibaba.com', 'm.alibaba.com'], tldWildcards: ['alibaba'] },
  { name: 'Temu', type: 'store', domains: ['temu.com', 'temu.to', 'app.temu.com'] },
  { name: 'Shein', type: 'store', domains: ['shein.com', 'shein.top', 'onelink.shein.com'], tldWildcards: ['shein'] },
  { name: 'eBay', type: 'store', domains: ['ebay.us', 'ebay.to'], tldWildcards: ['ebay'] },
  { name: 'Walmart', type: 'store', domains: ['walmart.com', 'walmart.ca'], tldWildcards: ['walmart'] },
  { name: 'Target', type: 'store', domains: ['target.com'] },
  { name: 'BestBuy', type: 'store', domains: ['bestbuy.com', 'bestbuy.ca'], tldWildcards: ['bestbuy'] },
  { name: 'Noon', type: 'store', domains: ['noon.com', 's.noon.com'] },
  { name: 'Jumia', type: 'store', domains: [], tldWildcards: ['jumia'] },
  { name: 'Namshi', type: 'store', domains: ['namshi.com'], tldWildcards: ['namshi'] },
  { name: 'Sephora', type: 'store', domains: ['sephora.com'], tldWildcards: ['sephora'] },
  { name: 'Zara', type: 'store', domains: ['zara.com'], tldWildcards: ['zara'] },
  { name: 'Nike', type: 'store', domains: ['nike.com', 'sng.link'] },
  { name: 'Adidas', type: 'store', domains: ['adidas.com'], tldWildcards: ['adidas'] },
  { name: 'iHerb', type: 'store', domains: ['iherb.com', 'iherb.co'] },
  { name: 'Banggood', type: 'store', domains: ['banggood.com', 'ban.ggood.vip'] },
  { name: 'Gearbest', type: 'store', domains: ['gearbest.com'] },
  { name: 'Etsy', type: 'store', domains: ['etsy.com', 'etsy.me'] },
  { name: 'Shopify', type: 'store', domains: ['shopify.com', 'myshopify.com'] },
  { name: 'YouCan', type: 'store', domains: ['youcan.shop'] },
  { name: 'Trendyol', type: 'store', domains: ['trendyol.com', 'ty.gl'] },
  { name: 'MarjaneMall', type: 'store', domains: ['marjanemall.ma'] },
  { name: 'Electroplanet', type: 'store', domains: ['electroplanet.ma'] },
  { name: 'Daraz', type: 'store', domains: [], tldWildcards: ['daraz'] },

  // App Stores & Digital Services
  { name: 'Google Play', type: 'app', domains: ['play.google.com'] },
  { name: 'App Store', type: 'app', domains: ['apps.apple.com', 'itunes.apple.com'] },
  { name: 'Microsoft', type: 'app', domains: ['microsoft.com', 'aka.ms'] },
  { name: 'Steam', type: 'app', domains: ['steampowered.com', 'steamcommunity.com', 's.team'] },
  { name: 'Canva', type: 'app', domains: ['canva.com', 'partner.canva.com'] },
  { name: 'Udemy', type: 'app', domains: ['udemy.com'] },
  { name: 'Coursera', type: 'app', domains: ['coursera.org'] },
  { name: 'Hostinger', type: 'app', domains: ['hostinger.com', 'hostg.xyz'], tldWildcards: ['hostinger'] },
  { name: 'Namecheap', type: 'app', domains: ['namecheap.com'] },
  { name: 'Binance', type: 'app', domains: ['binance.com', 'binance.me', 'accounts.binance.com'] },
  { name: 'MediaFire', type: 'app', domains: ['mediafire.com'] },

  // Affiliate & CPA Networks
  {
    name: 'CPAGrip',
    type: 'cpagrip',
    domains: [
      'cpagrip.com',
      'locked4.com',
      'filetrkr.com',
      'getafilenow.com',
      'appinstallcheck.com',
      'verifyuser.org',
      'trkr.link',
    ],
  },
  { name: 'CPALead', type: 'cpagrip', domains: ['cpalead.com'] },
  { name: 'OGAds', type: 'cpagrip', domains: ['ogads.com', 'appinstalls.xyz'] },
  { name: 'AdGate', type: 'cpagrip', domains: ['adgatemedia.com', 'adgaterewards.com'] },
  { name: 'ClickBank', type: 'cpagrip', domains: ['clickbank.com', 'clickbank.net', 'hop.clickbank.net'] },
  { name: 'Digistore24', type: 'cpagrip', domains: ['digistore24.com', 'www.digistore24.com'] },
  { name: 'Impact', type: 'cpagrip', domains: ['impact.com', 'sjv.io', 'pxf.io', '7eer.net', 'evyy.net'] },
  {
    name: 'CJ',
    type: 'cpagrip',
    domains: ['cj.com', 'anrdoezrs.net', 'jdoqocy.com', 'tkqlhce.com', 'dpbolvw.net', 'kqzyfj.com'],
  },
  { name: 'Awin', type: 'cpagrip', domains: ['awin1.com', 'awin.com'] },
];

function matchesDomain(host: string, domain: string): boolean {
  return host === domain || host.endsWith(`.${domain}`);
}

function matchesWildcardTld(host: string, label: string): boolean {
  const re = new RegExp(`(^|\\.)${label}\\.[a-z]{2,}(\\.[a-z]{2,})?$`, 'i');
  return re.test(host);
}

export function detectVerifiedLink(url?: string, adminVerified = false): VerifiedLinkInfo {
  if (!url || !url.trim()) {
    return {
      verified: Boolean(adminVerified),
      autoVerified: false,
      platformName: '',
      cleanHost: '',
      type: 'other',
      labelAr: 'رابط خارجي',
      labelEn: 'External Link',
    };
  }

  let host = '';
  try {
    const parsed = new URL(/^https?:\/\//i.test(url.trim()) ? url.trim() : `https://${url.trim()}`);
    host = parsed.hostname.toLowerCase();
  } catch {
    return {
      verified: false,
      autoVerified: false,
      platformName: '',
      cleanHost: '',
      type: 'other',
      labelAr: 'رابط غير صالح',
      labelEn: 'Invalid URL',
    };
  }

  const cleanHost = host.replace(/^(www|m|mobile)\./i, '');

  for (const rule of TRUSTED_PLATFORMS) {
    const exactMatch = rule.domains.some((d) => matchesDomain(host, d));
    const wildcardMatch = rule.tldWildcards?.some((w) => matchesWildcardTld(host, w)) ?? false;
    if (exactMatch || wildcardMatch) {
      return {
        verified: true,
        autoVerified: true,
        platformName: rule.name,
        cleanHost,
        type: rule.type,
        labelAr: `${rule.name} · موثق`,
        labelEn: `${rule.name} · Verified`,
      };
    }
  }

  if (adminVerified) {
    return {
      verified: true,
      autoVerified: false,
      platformName: cleanHost,
      cleanHost,
      type: 'other',
      labelAr: `${cleanHost} · موثق`,
      labelEn: `${cleanHost} · Verified`,
    };
  }

  return {
    verified: false,
    autoVerified: false,
    platformName: cleanHost,
    cleanHost,
    type: 'other',
    labelAr: `${cleanHost} · رابط خارجي`,
    labelEn: `${cleanHost} · External Link`,
  };
}

export function normalizeExternalUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function getCountryLabel(code: string, lang: 'ar' | 'en'): string {
  const found = COUNTRIES.find((c) => c.code === code);
  if (!found) return code;
  return `${found.flag} ${lang === 'ar' ? found.nameAr : found.nameEn}`;
}

export function getCategoryLabel(id: string, lang: 'ar' | 'en'): string {
  const found = CATEGORIES.find((c) => c.id === id);
  if (!found) return id;
  return lang === 'ar' ? found.labelAr : found.labelEn;
}

export function formatCompactNumber(num: number): string {
  if (!Number.isFinite(num)) return '0';
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(num);
}

export function toMillis(val: number | { toMillis: () => number } | undefined | null): number {
  if (!val) return 0;
  if (typeof val === 'number') return val;
  if (typeof val.toMillis === 'function') return val.toMillis();
  return 0;
}

// Initial showcase reels rendered immediately for Guest experience
export const SEED_REELS: ReelPost[] = [
  {
    id: 'seed-tech-desk',
    authorId: 'seed-creator-sara',
    authorName: 'سارة التازي',
    authorUsername: 'sara_tech',
    authorAvatar: '/src/assets/images/creator_avatar_1797700875868.jpg',
    mediaUrl: '/src/assets/images/reel_tech_desk_1797700873592.jpg',
    mediaType: 'image',
    posterUrl: '/src/assets/images/reel_tech_desk_1797700873592.jpg',
    title: 'أفضل حامل شحن لاسلكي مغناطيسي لمكتب أنيق بدون فوضى أسلاك',
    caption: 'حوّل مكتبك اليومي إلى مساحة عمل منظمة بشاحن سريع MagSafe وقاعدة ألمنيوم متينة. جرب كود الخصم الحصري بالأسفل.',
    category: 'tech',
    country: 'MA',
    likes: 2840,
    commentsCount: 42,
    saves: 615,
    views: 18400,
    createdAt: Date.now() - 1000 * 60 * 60 * 4,
    promoEnabled: true,
    promoTitle: 'سماعات لاسلكية MagPro + قاعدة شحن',
    promoImage: '/src/assets/images/product_earbuds_1797700874515.jpg',
    promoCode: 'SOLVE20',
    promoLink: 'https://www.amazon.com/',
    promoVerified: true,
    promoType: 'store',
    promoClicks: 9,
    freeClickLimit: 25,
    creditClicks: 0,
    isSeed: true,
  },
  {
    id: 'seed-kitchen-hack',
    authorId: 'seed-creator-sara',
    authorName: 'سارة التازي',
    authorUsername: 'sara_tech',
    authorAvatar: '/src/assets/images/creator_avatar_1797700875868.jpg',
    mediaUrl: '/src/assets/images/reel_kitchen_hack_1797700874588.jpg',
    mediaType: 'image',
    posterUrl: '/src/assets/images/reel_kitchen_hack_1797700874588.jpg',
    title: 'حيلة تنظيم المطبخ في 30 ثانية باستخدام رف التوابل المزدوج',
    caption: 'وفّر 60% من مساحة سطح المطبخ واجعل كل التوابل أمامك بوضوح تام وسهولة تنظيف.',
    category: 'home',
    country: 'GLOBAL',
    likes: 4120,
    commentsCount: 89,
    saves: 1290,
    views: 32500,
    createdAt: Date.now() - 1000 * 60 * 60 * 12,
    promoEnabled: true,
    promoTitle: 'منظم توابل ستانلس ستيل مزدوج',
    promoImage: '/src/assets/images/reel_kitchen_hack_1797700874588.jpg',
    promoCode: 'HOME15',
    promoLink: 'https://www.noon.com/',
    promoVerified: true,
    promoType: 'store',
    promoClicks: 14,
    freeClickLimit: 25,
    creditClicks: 0,
    isSeed: true,
  },
  {
    id: 'seed-mobile-app',
    authorId: 'seed-creator-sara',
    authorName: 'SolveReels Hub',
    authorUsername: 'solvereels',
    authorAvatar: '/src/assets/images/creator_avatar_1797700875868.jpg',
    mediaUrl: '/src/assets/images/reel_mobile_app_1797700875141.jpg',
    mediaType: 'image',
    posterUrl: '/src/assets/images/reel_mobile_app_1797700875141.jpg',
    title: 'كيف تضاعف إنتاجيتك اليومية وتربح من مشاركة الحلول القصيرة',
    caption: 'ابدأ بنشر مقاطعك العملية اليوم مع 25 نقرة مجانية للبانر التسويقي في كل منشور وأرباح $1 لكل 1000 مشاهدة.',
    category: 'apps',
    country: 'GLOBAL',
    likes: 1930,
    commentsCount: 31,
    saves: 480,
    views: 12900,
    createdAt: Date.now() - 1000 * 60 * 60 * 26,
    promoEnabled: true,
    promoTitle: 'تطبيق SolveReels للأندرويد والويب',
    promoImage: '/src/assets/images/product_earbuds_1797700874515.jpg',
    promoCode: 'STARTFREE',
    promoLink: 'https://www.mediafire.com/folder/iwh5a978k2trt/SolveReels',
    promoVerified: true,
    promoType: 'app',
    promoClicks: 4,
    freeClickLimit: 25,
    creditClicks: 0,
    isSeed: true,
  },
];

export const SEED_GUIDES: GuideArticle[] = [
  {
    id: 'guide-earnings',
    slug: 'earn-from-short-reels-solvereels',
    titleAr: 'دليل الربح من الفيديوهات القصيرة: كيف تصل إلى أول 100 دولار على SolveReels',
    titleEn: 'Complete Guide to Earning on SolveReels: Reach Your First $100',
    excerptAr: 'تعرف على استراتيجيات تصوير ريلز تقنية عالية التفاعل وكيفية الاستفادة من الـ 25 نقرة مجانية لكل منشور.',
    excerptEn: 'Learn high-retention short video strategies and how to turn your 25 free promo clicks per post into steady revenue.',
    contentAr: `تحقيق دخل مستقر من المحتوى القصير يعتمد على عنصرين أساسيين: تقديم حل حقيقي وسريع للمشاهد، واختيار رابط عرض أو منتج موثّق يطابق مشكلة الفيديو.\n\n1. ابدأ بخطاف بصري في أول ثانيتين\nاعرض النتيجة النهائية أو المشكلة التي ستحلها مباشرة حتى يواصل المشاهد المتابعة حتى النهاية.\n\n2. استفد من نظام الـ 25 نقرة مجانية\nكل منشور جديد يحصل تلقائياً على 25 نقرة مجانية على البانر التسويقي. استخدم كود خصم واضح وعنواناً مختصراً للمنتج لرفع معدل التحويل.\n\n3. اربح من المشاهدات ($1 لكل 1000 مشاهدة)\nتُحتسب الأرباح تلقائياً في محفظتك داخل صفحة الحساب، ويمكنك طلب السحب بالدرهم المغربي (MAD) أو عبر عملة USDT بسهولة مع متابعة إثباتات الدفع مباشرة.\n\n4. اختر الاستهداف الجغرافي الذكي\nحدد الدولة المناسبة للعرض أو اختر "عالمي" للوصول لأكبر شريحة ممكنة من المشاهدين المهتمين.`,
    contentEn: `Building sustainable income from short-form video comes down to two principles: solving a real problem quickly, and pairing the reel with a verified offer link that matches viewer intent.\n\n1. Lead with a visual hook in the first two seconds\nShow the outcome or exact problem immediately so viewers watch to completion.\n\n2. Maximize your 25 free clicks per post\nEvery published reel automatically receives 25 free promo banner clicks. Use a clear discount code and concise product title to boost click-through rates.\n\n3. Earn from organic views ($1 per 1,000 views)\nYour earnings accumulate inside your Profile wallet. Request payouts in Moroccan Dirham (MAD) or USDT (TRC20) with full payment proof tracking.\n\n4. Use smart country targeting\nPick a specific Arab or international country for local offers, or choose Global to reach the widest audience.`,
    category: 'business',
    coverImage: '/src/assets/images/guide_seo_cover_1797700874720.jpg',
    views: 1420,
    readMinutes: 4,
    authorName: 'فريق SolveReels',
    createdAt: Date.now() - 1000 * 60 * 60 * 48,
    isSeed: true,
  },
  {
    id: 'guide-verified-links',
    slug: 'verified-affiliate-cpagrip-links',
    titleAr: 'كيف تحصل على شارة التوثيق الخضراء لروابط المتاجر وCPAGrip والتطبيقات',
    titleEn: 'How to Get the Green Verified Badge for Store, CPAGrip & App Links',
    excerptAr: 'الشارة الخضراء ترفع ثقة الزوار وتزيد نسبة النقر على أكواد الخصم بنسبة كبيرة. تعرف على النطاقات المعتمدة.',
    excerptEn: 'The emerald verification badge builds viewer trust and boosts promo banner conversions. See supported trusted domains.',
    contentAr: `صُممت شارة التوثيق الخضراء في SolveReels لحماية المشاهدين ومساعدة الناشرين الملتزمين على تحقيق أفضل نتائج.\n\nالنطاقات التي تحصل تلقائياً على التوثيق:\n• المتاجر الكبرى: Amazon, Noon, AliExpress, Jumia, Shein, Shopify, YouCan, Temu, eBay, Trendyol.\n• منصات العروض: CPAGrip ونطاقات التتبع الرسمية الخاصة بها.\n• التطبيقات والملفات: Google Play Store, Apple App Store, MediaFire.\n\nعند إضافة رابط من أحد هذه النطاقات أثناء النشر، يظهر لك مباشرة تأكيد التوثيق الأخضر قبل نشر الفيديو، مما يضمن تجربة آمنة وشفافة للجميع.`,
    contentEn: `SolveReels' emerald verified badge protects viewers and helps trusted publishers convert more clicks.\n\nDomains automatically verified:\n• Major Stores: Amazon, Noon, AliExpress, Jumia, Shein, Shopify, YouCan, Temu, eBay, Trendyol.\n• Offer Networks: CPAGrip and its official locker domains.\n• App Stores & Downloads: Google Play, Apple App Store, MediaFire.\n\nWhen you paste a supported link during publishing, a live green verification indicator appears immediately so viewers know the link is safe.`,
    category: 'tech',
    coverImage: '/src/assets/images/product_earbuds_1797700874515.jpg',
    views: 980,
    readMinutes: 3,
    authorName: 'فريق SolveReels',
    createdAt: Date.now() - 1000 * 60 * 60 * 96,
    isSeed: true,
  },
  {
    id: 'guide-filming-hacks',
    slug: 'mobile-vertical-filming-tips',
    titleAr: 'أسرار تصوير فيديوهات ريلز احترافية بالهاتف وإضاءة بسيطة',
    titleEn: 'Smartphone Vertical Video Tips: Crisp Lighting & Clean Framing',
    excerptAr: 'نصائح عملية لضبط الكادر العمودي 9:16 وجودة الصوت قبل رفع فيديوهاتك عبر Cloudinary.',
    excerptEn: 'Practical tips for 9:16 framing, natural lighting, and crisp audio before uploading your videos.',
    contentAr: `لا تحتاج إلى كاميرا باهظة لإنتاج ريلز ناجح على SolveReels. إليك الخطوات الأساسية:\n\n1. استخدم الوضع العمودي 9:16 دائماً وتأكد من ترك مساحة فارغة أسفل الإطار لبطاقة المنتج.\n2. اعتمد على ضوء نافذة طبيعي أو إضاءة جانبية دافئة لتقليل الظلال الحادة.\n3. حافظ على مدة الفيديو بين 15 إلى 45 ثانية مركّزة على الحل المباشر.\n4. أضف صورة واضحة للمنتج في البطاقة التسويقية لزيادة النقر والتفاعل.`,
    contentEn: `You do not need expensive cinema gear to stand out on SolveReels:\n\n1. Shoot vertically in 9:16 and leave breathing room in the lower third for the promo product card.\n2. Use soft side window light or a warm desk lamp to create clean depth.\n3. Keep videos focused between 15 and 45 seconds around one clear takeaway.\n4. Upload a crisp square product image for the floating promo card to maximize clicks.`,
    category: 'hacks',
    coverImage: '/src/assets/images/reel_tech_desk_1797700873592.jpg',
    views: 760,
    readMinutes: 3,
    authorName: 'سارة التازي',
    createdAt: Date.now() - 1000 * 60 * 60 * 140,
    isSeed: true,
  },
];

export const LEGAL_DOCS: Record<
  LegalDocKey,
  { titleAr: string; titleEn: string; bodyAr: string; bodyEn: string }
> = {
  privacy: {
    titleAr: 'سياسة الخصوصية',
    titleEn: 'Privacy Policy',
    bodyAr: `تحترم منصة SolveReels خصوصيتك بالكامل. نستخدم تسجيل الدخول عبر Google (Firebase Authentication) للتحقق من هويتك وتأمين حسابك ومنشوراتك ومحفظة أرباحك.\n\nالبيانات التي نخزنها:\n• الاسم الظاهر، اسم المستخدم، البريد الإلكتروني، وصورة الملف الشخصي.\n• الفيديوهات والصور التي تقوم برفعها طوعاً عبر خدمة Cloudinary الآمنة.\n• إحصاءات المشاهدات والإعجابات ونقرات الروابط لحساب أرباحك وتطبيق نظام الـ 25 نقرة مجانية.\n\nلا نبيع بياناتك الشخصية لأي طرف ثالث. يمكنك طلب تعديل أو حذف منشوراتك وبياناتك في أي وقت عبر حسابك أو مراسلة الإدارة.`,
    bodyEn: `SolveReels respects your privacy. We use Google Sign-In via Firebase Authentication strictly to verify your identity, protect your content, and manage your creator wallet.\n\nInformation we store:\n• Display name, username, email address, and profile photo.\n• Videos and images you voluntarily upload via Cloudinary.\n• View counts, likes, and promo click counters used to calculate earnings and enforce the 25 free clicks quota.\n\nWe never sell personal data to third parties. You can edit or delete your posts at any time directly from your profile.`,
  },
  terms: {
    titleAr: 'شروط الاستخدام',
    titleEn: 'Terms of Use',
    bodyAr: `باستخدامك لتطبيق SolveReels، فإنك توافق على الالتزام بالشروط التالية:\n\n1. المحتوى المسموح به: يجب أن تكون الفيديوهات والصور أصلية أو مرخصة، ومفيدة للجمهور (تقنية، حيل، مراجعات منتجات، شروحات). يُمنع نشر أي محتوى مسيء أو مضلل أو مخالف للقانون.\n2. نظام الـ 25 نقرة مجانية: يحصل كل منشور على 25 نقرة مجانية على البانر التسويقي، ويتوقف البانر تلقائياً بعدها حتى يتم شحن الرصيد عبر الإدارة.\n3. الروابط الموثّقة: محاولة التحايل أو استخدام روابط ضارة يعرض الحساب للإيقاف الفوري.\n4. الأرباح والسحب: تُحتسب الأرباح على أساس $1 لكل 1000 مشاهدة حقيقية، وتُراجع طلبات السحب بعملة MAD أو USDT يدوياً من الإدارة مع إرفاق إثبات التحويل.`,
    bodyEn: `By using SolveReels, you agree to the following terms:\n\n1. Content Standards: Uploaded videos and images must be original or properly licensed and helpful (tech, smart hacks, reviews, tutorials). Abusive, misleading, or illegal content is prohibited.\n2. 25 Free Clicks System: Each post receives 25 free promo banner clicks, after which the promo card automatically pauses until credits are recharged.\n3. Verified Links: Submitting malicious or deceptive links may result in immediate account suspension.\n4. Earnings & Payouts: Views earn $1 per 1,000 valid views. MAD and USDT withdrawal requests are reviewed by the administrator with payment proof attached.`,
  },
  disclaimer: {
    titleAr: 'إخلاء المسؤولية',
    titleEn: 'Disclaimer',
    bodyAr: `تعمل SolveReels كمنصة وسيطة لعرض الفيديوهات القصيرة والشروحات وروابط المنتجات والأفلييت المقدمة من المستخدمين والناشرين.\n\n• قد تحتوي بعض البطاقات التسويقية على روابط إحالة (Affiliate) أو عروض CPAGrip، ولا تتحمل المنصة مسؤولية سياسات المواقع الخارجية أو جودة المنتجات المباعة خارجها.\n• نوصي دائماً بالتحقق من وجود شارة التوثيق الخضراء قبل متابعة أي عرض أو إدخال بيانات شخصية في مواقع طرف ثالث.\n• المقالات والشروحات المنشورة هي لأغراض تعليمية ومعلوماتية عامة.`,
    bodyEn: `SolveReels operates as a platform hosting short-form videos, guides, and promotional links submitted by independent creators.\n\n• Some promotional cards contain affiliate or CPAGrip links. SolveReels is not responsible for external websites' terms, fulfillment, or product quality.\n• Viewers are encouraged to look for the emerald verified badge before visiting external links.\n• Guides and articles are provided for educational and informational purposes.`,
  },
};
