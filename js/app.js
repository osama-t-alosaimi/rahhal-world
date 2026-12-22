/* رحّال العالم | Rahhal World — واجهة مستقلة، تحميل كسول لحزم الدول */
(function () {
"use strict";
var CFG = window.RAHHAL_CONFIG || {};
var AUTH_ON = !!(window.RahhalAuth && window.RahhalAuth.enabled);
var $ = function (s, r) { return (r || document).querySelector(s); };
var esc = function (v) {
  return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
};
/* أخطاء غير قاتلة لا تُبتلع صامتة: تُسجَّل بسياقها في وحدة التحكم */
function logWarn(ctx, e) {
  if (window.console && console.warn) console.warn("[rahhal-world] " + ctx, e || "");
}
var store = {
  get: function (k, d) { try { var v = localStorage.getItem("rahhal-world:" + k); return v == null ? d : JSON.parse(v); } catch (e) { logWarn("store.get " + k, e); return d; } },
  set: function (k, v) { try { localStorage.setItem("rahhal-world:" + k, JSON.stringify(v)); return true; } catch (e) { logWarn("store.set " + k + " (quota/private mode?)", e); return false; } },
  del: function (k) { try { localStorage.removeItem("rahhal-world:" + k); } catch (e) { logWarn("store.del " + k, e); } }
};
/* الزائر يرى المنشور فقط: لا تجاوزات محلية ولا أي أثر إداري في هذا التطبيق */
/* داخل دولة: لا تظهر أماكن/صور دول أخرى في الأخيرة والمفضلة والقوائم */
function currentCountryKeys(keys) {
  if (!state.country) return keys || [];
  return (keys || []).filter(function (k) { return String(k).split(":")[0] === state.country; });
}
/* ---------- اللغة ---------- */
var T = {
  ar: {
    app: "رحّال العالم", loading: "جارٍ التحميل…", countries: "اختر دولتك", comingSoon: "قادمة قريباً",
    landmarks: "المعالم", hotels: "الفنادق", restaurants: "المطاعم", offers: "العروض والخصومات", offersBtn: "العروض", featuredBadge: "مميز", noRestaurants: "لا مطاعم مضافة في هذه الدولة بعد.", noOffers: "لا عروض فعالة في هذه الدولة حالياً.", offerUntil: "حتى", branchLink: "رابط الفرع", offersSub: "عروض الدولة المفتوحة أمامك فقط، بتذكير غير مزعج", smartDay: "✨ خطة يوم ذكية من موقعي", smartDayNote: "تحتاج موقعك في دولتك نفسها؛ معالم ومطعم وفندق ضمن 75 كم، والمسافات خط مستقيم تقريبي", sharePlan: "مشاركة الخطة", copied: "نُسخت الخطة", advertise: "أعلن معنا", adLabel: "إعلان · مموّل", regions: "المناطق", photos: "صورة",
    search: "ابحث عن معلم…", allRegions: "كل المناطق", allCats: "كل التصنيفات",
    sortFeatured: "الأبرز", sortNearest: "الأقرب إليّ", sortName: "الاسم",
    locate: "حدد موقعي", locAskShort: "قريب منك؟", locDeniedShort: "الموقع غير مفعّل", located: "تم تحديد موقعك — تُعرض المسافات الآن",
    locateFail: "تعذّر تحديد الموقع", results: "نتيجة", noResults: "لا نتائج مطابقة — جرّب كلمة أخرى أو غيّر الفلاتر.",
    aboutCountry: "عن الدولة", heritage: "التراث والحضارات", regionsCities: "المناطق والمدن",
    explore: "استكشف", capital: "العاصمة", priceOnContact: "السعر عند التواصل", perNight: "/ ليلة",
    directions: "الاتجاهات", openMap: "في خرائط جوجل", listen: "استمع", stop: "إيقاف",
    favorite: "المفضلة", visited: "زرتها", addPlan: "أضف لخطة", share: "مشاركة",
    description: "عن المكان", history: "التاريخ", importance: "الأهمية", facts: "حقائق سريعة",
    location: "الموقع", rooms: "الغرف والأجنحة", amenities: "المرافق", contact: "التواصل",
    officialSite: "الموقع الرسمي", bookWhats: "طلب حجز عبر واتساب", capacity: "ضيوف",
    rate: "قيّم تجربتك", comments: "التعليقات", yourName: "اسمك", yourComment: "اكتب تعليقك…",
    publish: "نشر", localNote: "التقييمات والتعليقات مشتركة بين الزوار؛ سجّل دخولك للمشاركة.",
    sources: "المصادر", photoBy: "تصوير", license: "الترخيص",
    menu: "القائمة", login: "تسجيل الدخول", loginSub: "برمز يصلك على بريدك", videos: "فيديوهات", culture: "الزي الشعبي والأكلات", clothing: "الزي الشعبي", food: "الأكلات الشعبية", founded: "التأسيس/النشأة", narration: "التعليق الصوتي", play: "تشغيل", pause: "إيقاف مؤقت", visits: "زيارة", heartsShared: "قلب", report: "إبلاغ", deleteMine: "حذف تعليقي", logout: "تسجيل الخروج", deleteAccount: "حذف حسابي ومحتواي نهائياً", yourDisplayName: "اسمك الظاهر", save: "حفظ", codeSent: "أُرسل رمز من 6 أرقام إلى بريدك، صالح 15 دقيقة. تحقق من Spam إن لم يصلك.", needLogin: "سجّل دخولك أولاً للمشاركة", sharedNote: "التعليقات والتقييمات مشتركة بين الزوار", avgRating: "متوسط التقييم", profile: "عن المنطقة", social: "منشورات وفيديوهات المصورين",
    changeCountry: "تغيير الدولة", notifications: "الإشعارات", notifSub: "تنبيهات محلية على هذا الجهاز",
    myFavorites: "المفضلة", myVisited: "زرتها", myPlans: "خطط رحلاتي", language: "اللغة",
    appearance: "المظهر", light: "فاتح", dark: "داكن", settings: "الإعدادات", support: "الدعم",
    emptyFav: "لا أماكن في المفضلة بعد — اضغط قلب أي مكان لإضافته هنا.",
    emptyVisited: "لم تعلّم أي مكان كـ«زرتها» بعد.",
    emptyPlans: "لا خطط بعد — من صفحة أي مكان اضغط «أضف لخطة».",
    newPlan: "خطة جديدة", planName: "اسم الخطة (مثال: رحلة الشتاء)", create: "إنشاء",
    remove: "حذف", addedFav: "أُضيف للمفضلة", removedFav: "أُزيل من المفضلة",
    addedVisited: "عُلّم كـ«زرتها»", removedVisited: "أُزيل من «زرتها»",
    addedPlan: "أُضيف إلى الخطة", linkCopied: "نُسخ الرابط",
    email: "البريد الإلكتروني", code: "رمز الدخول", sendCode: "إرسال الرمز", confirm: "تأكيد الدخول", byEmail: "بالبريد", byWhatsApp: "بواتساب", phone: "رقم الجوال", waSoon: "دخول واتساب قيد التفعيل قريباً — دخول البريد يعمل الآن.", waCodeSent: "أُرسل رمز من 6 أرقام إلى واتسابك، صالح 10 دقائق.",
    loginOff: "الدخول متوقف مؤقتاً — تصفحك ومفضلتك وخططك تعمل كالمعتاد دون حساب.",
    clearData: "مسح البيانات المحلية", cleared: "مُسحت البيانات المحلية",
    version: "الإصدار", privacy: "سياسة الخصوصية",
    supportText: "رحّال العالم تطبيق مستقل لاستكشاف معالم وتراث وفنادق الدول. للملاحظات أو تصحيح معلومة أو صورة، تواصل مع مطوّر التطبيق عبر قنواته الرسمية عند إتاحتها.",
    settingsText: "تفضيلاتك (الدولة، اللغة، المظهر، المفضلة، الخطط) محفوظة على جهازك فقط.",
    notifOn: "الإشعارات المحلية مفعّلة", notifOff: "الإشعارات متوقفة",
    notifDenied: "لم يُسمح بالإشعارات من المتصفح",
    loadError: "تعذّر تحميل البيانات — تحقق من الاتصال ثم أعد المحاولة.",
    retry: "إعادة المحاولة", km: "كم", m: "م", googleRating: "تقييم Google",
    countryGallery: "من صور الدولة", regionGallery: "من صور المنطقة",
    viewCountry: "صفحة الدولة", placesInRegion: "أماكن المنطقة",
    choosePlan: "اختر خطة", orNew: "أو أنشئ خطة جديدة",
    prevPhoto: "الصورة السابقة", nextPhoto: "الصورة التالية", close: "إغلاق",
    tapPhoto: "اضغط الصورة لتكبيرها",
    searchCountry: "ابحث عن دولة بالعربية أو الإنجليزية…", availableCountries: "دول متاحة الآن",
    comingCountries: "دول قادمة", currentCountry: "الدولة الحالية", flagOf: "علم", showMoreCountries: "عرض المزيد من الدول", allWorldCountries: "دولة حول العالم"
  },
  en: {
    app: "Rahhal World", loading: "Loading…", countries: "Choose your country", comingSoon: "Coming soon",
    landmarks: "Landmarks", hotels: "Hotels", restaurants: "Restaurants", offers: "Offers & discounts", offersBtn: "Offers", featuredBadge: "Featured", noRestaurants: "No restaurants added in this country yet.", noOffers: "No active offers in this country right now.", offerUntil: "until", branchLink: "Branch link", offersSub: "Offers for the country you have open only, with gentle reminders", smartDay: "✨ Smart day plan from my location", smartDayNote: "Needs your location in that country; places within 75 km, straight-line approximate distances", sharePlan: "Share plan", copied: "Plan copied", advertise: "Advertise with us", adLabel: "Ad · Sponsored", regions: "Regions", photos: "photos",
    search: "Search a place or city…", allRegions: "All regions", allCats: "All categories",
    sortFeatured: "Featured", sortNearest: "Nearest", sortName: "Name",
    locate: "My location", locAskShort: "Near you?", locDeniedShort: "Location off", located: "Location set — distances are shown now",
    locateFail: "Could not get your location", results: "results", noResults: "No matches — try another word or filter.",
    aboutCountry: "About the country", heritage: "Heritage & civilizations", regionsCities: "Regions & cities",
    explore: "Explore", capital: "Capital", priceOnContact: "Price on request", perNight: "/ night",
    directions: "Directions", openMap: "In Google Maps", listen: "Listen", stop: "Stop",
    favorite: "Favorite", visited: "Visited", addPlan: "Add to plan", share: "Share",
    description: "About this place", history: "History", importance: "Why it matters", facts: "Quick facts",
    location: "Location", rooms: "Rooms & suites", amenities: "Amenities", contact: "Contact",
    officialSite: "Official site", bookWhats: "Booking request via WhatsApp", capacity: "guests",
    rate: "Rate your visit", comments: "Comments", yourName: "Your name", yourComment: "Write a comment…",
    publish: "Post", localNote: "Ratings and comments are shared with all visitors; sign in to join in.",
    sources: "Sources", photoBy: "Photo", license: "License",
    menu: "Menu", login: "Sign in", loginSub: "With a code sent to your email", videos: "Videos", culture: "Traditional dress & food", clothing: "Traditional dress", food: "Local food", founded: "Founded", narration: "Narration", play: "Play", pause: "Pause", visits: "visits", heartsShared: "hearts", report: "Report", deleteMine: "Delete my comment", logout: "Sign out", deleteAccount: "Delete my account and content", yourDisplayName: "Your display name", save: "Save", codeSent: "A 6-digit code was sent to your email, valid for 15 minutes. Check Spam if it does not arrive.", needLogin: "Sign in first to join in", sharedNote: "Comments and ratings are shared with all visitors", avgRating: "Average rating", profile: "About the region", social: "Photographers' posts & videos",
    changeCountry: "Change country", notifications: "Notifications", notifSub: "Local alerts on this device",
    myFavorites: "Favorites", myVisited: "Visited", myPlans: "My trip plans", language: "Language",
    appearance: "Appearance", light: "Light", dark: "Dark", settings: "Settings", support: "Support",
    emptyFav: "No favorites yet — tap the heart on any place.",
    emptyVisited: "You have not marked any place as visited yet.",
    emptyPlans: "No plans yet — use “Add to plan” on any place page.",
    newPlan: "New plan", planName: "Plan name (e.g. Winter trip)", create: "Create",
    remove: "Remove", addedFav: "Added to favorites", removedFav: "Removed from favorites",
    addedVisited: "Marked as visited", removedVisited: "Removed from visited",
    addedPlan: "Added to plan", linkCopied: "Link copied",
    email: "Email", code: "Sign-in code", sendCode: "Send code", confirm: "Confirm sign-in", byEmail: "By email", byWhatsApp: "By WhatsApp", phone: "Mobile number", waSoon: "WhatsApp sign-in is coming soon — email sign-in works now.", waCodeSent: "A 6-digit code was sent to your WhatsApp, valid for 10 minutes.",
    loginOff: "Sign-in is temporarily paused — browsing, favorites and plans keep working as usual without an account.",
    clearData: "Clear local data", cleared: "Local data cleared",
    version: "Version", privacy: "Privacy policy",
    supportText: "Rahhal World is an independent app for exploring countries' landmarks, heritage and hotels. For corrections or feedback, contact the developer through official channels once available.",
    settingsText: "Your preferences (country, language, appearance, favorites, plans) are stored on this device only.",
    notifOn: "Local notifications on", notifOff: "Notifications off",
    notifDenied: "Notifications were not allowed by the browser",
    loadError: "Could not load data — check your connection and retry.",
    retry: "Retry", km: "km", m: "m", googleRating: "Google rating",
    countryGallery: "Country gallery", regionGallery: "Region gallery",
    viewCountry: "Country page", placesInRegion: "Places in this region",
    choosePlan: "Choose a plan", orNew: "or create a new plan",
    prevPhoto: "Previous photo", nextPhoto: "Next photo", close: "Close",
    tapPhoto: "Tap photo to enlarge",
    searchCountry: "Search countries in Arabic or English…", availableCountries: "Available now",
    comingCountries: "Coming countries", currentCountry: "Current country", flagOf: "Flag of", showMoreCountries: "Show more countries", allWorldCountries: "countries worldwide"
  }
};

/* دمج ترجمات js/i18n.js (fr/es/ur/zh + مفاتيح الميزات) */
var LANGS = (window.RAHHAL_I18N && window.RAHHAL_I18N.langs) || [
  { code: "ar", label: "العربية", dir: "rtl", locale: "ar-SA", voice: "ar-SA" },
  { code: "en", label: "English", dir: "ltr", locale: "en-US", voice: "en-US" }];
if (window.RAHHAL_I18N && window.RAHHAL_I18N.extra) {
  Object.keys(window.RAHHAL_I18N.extra).forEach(function (code) {
    T[code] = Object.assign(T[code] || {}, window.RAHHAL_I18N.extra[code]);
  });
}
function langMeta(code) {
  return LANGS.filter(function (l) { return l.code === (code || state.lang); })[0] || LANGS[0];
}
function isRTL() { return langMeta().dir === "rtl"; }
var state = {
  lang: LANGS.some(function (l) { return l.code === store.get("lang", "ar"); }) ? store.get("lang", "ar") : "ar",
  theme: store.get("theme", "light"), wallpaper: store.get("wallpaper", "sand"),
  index: null, packs: {}, country: store.get("country", null),
  tab: "landmarks", section: null, query: "", region: "", category: "", sort: "featured",
  pos: null, geoCountry: null, locDenied: false, heroTimer: null, speaking: false
};
function t(k) { return (T[state.lang] && T[state.lang][k]) || T.ar[k] || k; }
function nameOf(o) { return state.lang !== "ar" && o && o.nameEn ? o.nameEn : (o && o.name) || ""; }
function capitalOf(o) { return state.lang !== "ar" && o && o.capitalEn ? o.capitalEn : (o && o.capital) || ""; }
var CAT_EN = { "أثري": "Archaeological", "ثقافي": "Cultural", "ديني": "Religious",
  "ساحلي": "Coastal", "سواحل وشواطئ": "Coasts & beaches", "طبيعة": "Nature",
  "طبيعي": "Natural", "فندق": "Hotel", "مدن تاريخية": "Historic cities",
  "معالم أثرية": "Archaeological sites", "منتزهات وحدائق": "Parks & gardens" };
function catOf(c) {
  if (state.lang === "ar" || !c) return c || "";
  var cats = window.RAHHAL_I18N && window.RAHHAL_I18N.categories;
  if (cats && cats[c] && cats[c][state.lang]) return cats[c][state.lang];
  return CAT_EN[c] || c;
}
var TAGLINE_EN = { sa: "From the Two Holy Mosques to AlUla and the Edge of the World",
  ye: "Old Sanaa, green Ibb and Socotra" };
function taglineOf(c) {
  if (state.lang !== "ar") return c.taglineEn || TAGLINE_EN[c.code] || c.tagline || "";
  return c.tagline || "";
}
var AMEN_EN = { "إطلالة على جبل بعدان": "View of Mount Ba'dan", "استقبال 24 ساعة": "24-hour reception",
  "بوفيه إفطار": "Breakfast buffet", "تجهيزات عرسان": "Honeymoon setup", "توصيل مطار": "Airport shuttle",
  "جاكوزي": "Jacuzzi", "جاكوزي خاص": "Private jacuzzi", "جاكوزي وساونا": "Jacuzzi & sauna",
  "حدائق": "Gardens", "حدائق وشلالات": "Gardens & waterfalls", "خدمات توصيل": "Delivery services",
  "خدمة 24 ساعة": "24-hour service", "خدمة غرف": "Room service", "خيم مقيل": "Maqyal tents",
  "ساونا": "Sauna", "سبا": "Spa", "سوبر ماركت": "Supermarket", "صالة أعراس": "Wedding hall",
  "صالة رياضية": "Gym", "صالة مناسبات": "Events hall", "طيرمانات": "Tayraman terraces",
  "طيرمانات بحرية": "Seaside tayraman terraces", "طيرمانات وخيم": "Tayraman terraces & tents",
  "غرف صلاة خاصة": "Private prayer rooms", "فطور": "Breakfast", "فلل سكنية": "Residential villas",
  "قاعات اجتماعات": "Meeting rooms", "قاعات اجتماعات ومناسبات": "Meeting & event halls",
  "قاعات احتفالات": "Celebration halls", "قاعات فعاليات": "Event halls", "قاعات مؤتمرات": "Conference halls",
  "قاعة مؤتمرات": "Conference hall", "قاعة مناسبات": "Events hall", "كافيه": "Café", "كوفي شوب": "Coffee shop",
  "مجالس مقيل": "Maqyal sitting rooms", "مرافق اجتماعات": "Meeting facilities", "مرافق عافية": "Wellness facilities",
  "مركز أعمال": "Business center", "مركز لياقة": "Fitness center", "مسابح": "Swimming pools",
  "مسبح": "Swimming pool", "مسبح خارجي": "Outdoor pool", "مسبح داخلي": "Indoor pool",
  "مسبح علاجي": "Therapy pool", "مسبحان خارجيان": "Two outdoor pools", "مصعد": "Elevator",
  "مصليات خاصة": "Private prayer rooms", "مطاعم": "Restaurants", "مطعم": "Restaurant",
  "مطعم وكافيه": "Restaurant & café", "مطعمان": "Two restaurants", "مغسلة": "Laundry",
  "ملاعب تنس": "Tennis courts", "مواقف تحت الأرض": "Underground parking", "مواقف خاصة": "Private parking",
  "مواقف سيارات": "Parking", "مواقف مجانية": "Free parking", "نادي صحي": "Health club",
  "واي فاي": "Wi-Fi", "واي فاي ألياف ضوئية": "Fiber Wi-Fi", "واي فاي مجاني": "Free Wi-Fi" };
function amenOf(a) { return state.lang !== "ar" && AMEN_EN[a] ? AMEN_EN[a] : (a || ""); }
function regionTaglineOf(r) {
  if (state.lang !== "ar") return (r && r.taglineEn) || "";
  return (r && r.tagline) || "";
}
function resultsLabel(n) {
  if (state.lang === "ar") return n + " نتيجة";
  if (state.lang === "en") return n + (n === 1 ? " result" : " results");
  if (state.lang === "zh") return n + " " + t("results");
  return n + " " + t("results");
}
function regionNameOf(pack, regionName) {
  if (state.lang === "ar" || !pack) return regionName || "";
  var r = (pack.regions || []).filter(function (x) { return x.name === regionName; })[0];
  return (r && r.nameEn) || regionName || "";
}
function whereOf(p, pack) {
  var parts = [];
  /* المدينة باسم منطقتها تُترجم معها؛ مدينة عربية بلا ترجمة تُحذف في غير العربية بدل الحشو */
  if (p.city && (state.lang === "ar" || p.city === p.region)) parts.push(regionNameOf(pack, p.city));
  if (p.region && p.region !== p.city) parts.push(regionNameOf(pack, p.region));
  else if (p.region && !parts.length) parts.push(regionNameOf(pack, p.region));
  return parts.join(" · ");
}
function toast(msg) {
  var el = $("#toast"); el.textContent = msg; el.hidden = false;
  clearTimeout(toast._t); toast._t = setTimeout(function () { el.hidden = true; }, 2600);
}

/* ---------- أيقونات SVG صغيرة ---------- */
var ICON = {
  heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20.5C6 16.5 3 13.3 3 9.6 3 6.8 5.2 4.5 8 4.5c1.7 0 3.2.9 4 2.2.8-1.3 2.3-2.2 4-2.2 2.8 0 5 2.3 5 5.1 0 3.7-3 6.9-9 10.9z"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M8.5 12.5l2.5 2.5 4.5-5.5"/></svg>',
  plan: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M8 3v4M16 3v4M12 13v5M9.5 15.5h5"/></svg>',
  share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="6" cy="12" r="2.6"/><circle cx="17.5" cy="5.5" r="2.6"/><circle cx="17.5" cy="18.5" r="2.6"/><path d="M8.4 10.8l6.7-4M8.4 13.2l6.7 4"/></svg>',
  pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 21s-6.5-5.6-6.5-10.4A6.5 6.5 0 0 1 12 4a6.5 6.5 0 0 1 6.5 6.6C18.5 15.4 12 21 12 21z"/><circle cx="12" cy="10.4" r="2.4"/></svg>',
  sound: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 10v4h3.5L12 18V6L7.5 10H4z" fill="currentColor" stroke="none"/><path d="M15.5 9.5a4 4 0 0 1 0 5M18 7a7.4 7.4 0 0 1 0 10"/></svg>',
  user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4.5 20c1.4-3.4 4.2-5 7.5-5s6.1 1.6 7.5 5"/></svg>',
  globe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4.2" ry="9"/><path d="M3.2 9h17.6M3.2 15h17.6"/></svg>',
  bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 16v-5a6 6 0 0 1 12 0v5l1.6 3H4.4L6 16z"/><path d="M10 21a2.2 2.2 0 0 0 4 0"/></svg>',
  lang: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h9M8.5 4v2c0 4-2.4 7.4-5 9.4M6 9.5c1.6 3 4.4 5.6 7.5 7M13 20l4.5-10L22 20M14.8 16.4h5.4"/></svg>',
  sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.8 1.8M16.7 16.7l1.8 1.8M18.5 5.5l-1.8 1.8M7.3 16.7l-1.8 1.8"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h9M17.5 7H20M4 12h3.5M12 12h8M4 17h11M19.5 17H20"/><circle cx="15.2" cy="7" r="2.3"/><circle cx="9.7" cy="12" r="2.3"/><circle cx="17.2" cy="17" r="2.3"/></svg>',
  help: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M9.6 9.4A2.6 2.6 0 1 1 12 12.4V14"/><circle cx="12" cy="17.4" r=".6" fill="currentColor"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21"/></svg>',
  bookmark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M6 3.5h12V21l-6-4.2L6 21z"/></svg>',
  qr: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><path d="M13.5 13.5h3v3h-3zM20.5 13.5v.01M13.5 20.5v.01M17.5 17.5h3v3h-3z" stroke-linecap="round"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/></svg>',
  target: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.4" fill="currentColor" stroke="none"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3" stroke-linecap="round"/></svg>',
  landmark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 21h18M5 21v-9M9.5 21v-9M14.5 21v-9M19 21v-9M2.5 12L12 4l9.5 8z"/></svg>',
  hotel: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16M2.5 21h19M16 9h3a1.5 1.5 0 0 1 1.5 1.5V21M8 7h.01M11 7h.01M8 11h.01M11 11h.01"/></svg>',
  food: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 3v7M3.5 3v4a2.5 2.5 0 0 0 5 0V3M6 13v8M17.5 3c-1.8 1.6-2.6 4-2.6 6.4 0 2 .9 3.1 2.6 3.1V21M17.5 3v18"/></svg>',
  region: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M9 4L3.5 6v14L9 18l6 2 5.5-2V4L15 6 9 4zM9 4v14M15 6v14"/></svg>',
  gift: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3.5" y="8" width="17" height="4" rx="1"/><path d="M5.5 12v8.5h13V12M12 8v12.5"/></svg>',
  chev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M14.5 5L8 12l6.5 7"/></svg>'
};

/* ---------- تحميل البيانات (كسول + كاش محلي) ---------- */
function fetchJSON(url) {
  return fetch(url, { cache: "no-cache" }).then(function (r) {
    if (!r.ok) throw new Error(r.status);
    return r.json();
  });
}
function loadIndex() {
  return fetchJSON("data/index.json").then(function (idx) {
    state.index = idx; store.set("cache:index", idx); return idx;
  }).catch(function (e) {
    logWarn("loadIndex: network failed, trying local cache", e);
    var cached = store.get("cache:index", null);
    if (cached) { state.index = cached; return cached; }
    throw e;
  });
}
function loadPack(code) {
  if (state.packs[code]) return Promise.resolve(state.packs[code]);
  var meta = (state.index.countries || []).filter(function (c) { return c.code === code; })[0];
  var url = (meta && meta.pack) || ("data/countries/" + code + ".json");
  return fetchJSON(url).then(function (pack) {
    state.packs[code] = pack; store.set("cache:pack:" + code, pack); return pack;
  }).catch(function (e) {
    logWarn("loadPack " + code + ": network failed, trying local cache", e);
    var cached = store.get("cache:pack:" + code, null);
    if (cached) { state.packs[code] = cached; return cached; }
    throw e;
  });
}
function countryMeta(code) {
  return ((state.index && state.index.countries) || []).filter(function (c) { return c.code === code; })[0] || null;
}
function allPlaces(pack) { return (pack.landmarks || []).concat(pack.hotels || [], pack.restaurants || []); }
function findPlace(code, id) {
  var pack = state.packs[code]; if (!pack) return null;
  return allPlaces(pack).filter(function (p) { return String(p.id) === String(id); })[0] || null;
}

/* صور: تعامل رشيق مع غياب الحقول */
function normImages(list) {
  return (Array.isArray(list) ? list : []).filter(function (i) { return i && i.url; });
}
function placeImages(p) { return normImages(p && p.images); }
function countryGallery(pack) {
  var g = normImages(pack && pack.gallery);
  if (g.length) return g;
  var meta = countryMeta(pack.code);
  if (meta && meta.hero && meta.hero.url) g = [meta.hero];
  (pack.landmarks || []).forEach(function (p) {
    var im = placeImages(p)[0];
    if (im && g.length < 10) g.push({ url: im.url, author: im.author, license: im.license, sourcePage: im.sourcePage, caption: nameOf(p) });
  });
  return g;
}
function regionImages(pack, region) {
  var g = normImages(region && region.images);
  if (g.length) return g;
  allPlaces(pack).filter(function (p) { return p.region === region.name; }).forEach(function (p) {
    var im = placeImages(p)[0];
    if (im && g.length < 8) g.push({ url: im.url, author: im.author, license: im.license, sourcePage: im.sourcePage, caption: nameOf(p) });
  });
  return g;
}

/* المصادر آخر شيء دائماً، بخط صغير نحيف غير بارز */
function sourcesHTML(list) {
  if (!list || !list.length) return "";
  return '<div class="sources"><span class="lbl">' + t("sources") + ":</span>" +
    list.map(function (x) {
      return x.url ? '<a href="' + esc(x.url) + '" target="_blank" rel="noopener">' + esc(x.name || x.url) + "</a>"
                   : "<span>" + esc(x.name || "") + "</span>";
    }).join("") + "</div>";
}
function creditHTML(img) {
  if (!img) return "";
  var bits = [];
  if (img.caption) bits.push(esc(img.caption));
  if (img.author) bits.push(t("photoBy") + ": " + esc(img.author));
  if (img.license) bits.push(t("license") + ": " + esc(img.license));
  var txt = bits.join(" · ");
  if (img.sourcePage) txt += (txt ? " · " : "") + '<a href="' + esc(img.sourcePage) + '" target="_blank" rel="noopener">' + t("sources") + "</a>";
  return txt;
}
function galleryHTML(images, label) {
  if (!images.length) return "";
  var figs = images.map(function (im, i) {
    return '<figure><img src="' + esc(im.url) + '" alt="' + esc(im.caption || label || "") + '" loading="' + (i ? "lazy" : "eager") + '" onerror="this.remove()">' +
      (creditHTML(im) ? "<figcaption>" + creditHTML(im) + "</figcaption>" : "") + "</figure>";
  }).join("");
  var dots = images.length > 1 && images.length <= 10 ? '<div class="dots">' + images.map(function (_, i) { return '<i class="' + (i ? "" : "on") + '"></i>'; }).join("") + "</div>" : "";
  var nav = images.length > 1 ?
    '<button type="button" class="gal-btn gal-prev" data-gal-prev aria-label="' + esc(t("prevPhoto")) + '">‹</button>' +
    '<button type="button" class="gal-btn gal-next" data-gal-next aria-label="' + esc(t("nextPhoto")) + '">›</button>' +
    '<span class="gal-count" data-gal-count>1 / ' + images.length + "</span>" : "";
  return '<div class="gallery-wrap"><div class="gallery" data-gallery>' + figs + "</div>" + nav + "</div>" + dots +
    (images.length > 1 ? '<p class="credit" style="text-align:center">' + images.length + " " + t("photos") + " · " + t("tapPhoto") + "</p>" : "");
}
function galleryIndex(g) {
  var figs = g.querySelectorAll("figure");
  var best = 0, bestDist = 1e18, gr = g.getBoundingClientRect();
  figs.forEach(function (f, i) {
    var d = Math.abs(f.getBoundingClientRect().left - gr.left);
    if (d < bestDist) { bestDist = d; best = i; }
  });
  return best;
}
function galleryGoTo(g, i) {
  var figs = g.querySelectorAll("figure");
  i = Math.max(0, Math.min(figs.length - 1, i));
  var f = figs[i]; if (!f) return;
  g.scrollBy({ left: f.getBoundingClientRect().left - g.getBoundingClientRect().left, behavior: "smooth" });
}
function wireGalleries(root) {
  root.querySelectorAll("[data-gallery]").forEach(function (g) {
    var wrap = g.parentElement;
    var dots = wrap.nextElementSibling;
    if (!dots || !dots.classList.contains("dots")) dots = null;
    var count = wrap.querySelector("[data-gal-count]");
    var total = g.querySelectorAll("figure").length;
    function sync() {
      var i = galleryIndex(g);
      if (dots) dots.querySelectorAll("i").forEach(function (d, j) { d.classList.toggle("on", i === j); });
      if (count) count.textContent = (i + 1) + " / " + total;
    }
    g.addEventListener("scroll", sync, { passive: true });
    var prev = wrap.querySelector("[data-gal-prev]"), next = wrap.querySelector("[data-gal-next]");
    if (prev) prev.addEventListener("click", function () { galleryGoTo(g, galleryIndex(g) - 1); });
    if (next) next.addEventListener("click", function () { galleryGoTo(g, galleryIndex(g) + 1); });
    g.querySelectorAll("figure img").forEach(function (img, i) {
      img.style.cursor = "zoom-in";
      img.addEventListener("click", function () { openLightbox(g, img); });
    });
  });
}

/* ---------- Lightbox ---------- */
var lightbox = null;
function openLightbox(gallery, startImg) {
  closeLightbox();
  var figs = Array.prototype.slice.call(gallery.querySelectorAll("figure"));
  var items = figs.map(function (f) {
    var img = f.querySelector("img"), cap = f.querySelector("figcaption");
    return { fig: f, src: img ? img.src : "", alt: img ? img.alt : "", credit: cap ? cap.innerHTML : "" };
  }).filter(function (x) { return x.src; });
  if (!items.length) return;
  var idx = 0;
  items.forEach(function (x, i) { if (startImg && x.fig === startImg.closest("figure")) idx = i; });
  var el = document.createElement("div");
  el.className = "lightbox"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true");
  el.innerHTML =
    '<button type="button" class="lb-btn lb-close" aria-label="' + esc(t("close")) + '">✕</button>' +
    (items.length > 1 ? '<button type="button" class="lb-btn lb-prev" aria-label="' + esc(t("prevPhoto")) + '">‹</button>' +
      '<button type="button" class="lb-btn lb-next" aria-label="' + esc(t("nextPhoto")) + '">›</button>' : "") +
    '<figure class="lb-fig"><img alt=""><figcaption></figcaption></figure>' +
    (items.length > 1 ? '<span class="lb-count"></span>' : "");
  document.body.appendChild(el);
  lightbox = el;
  function show(i) {
    idx = (i + items.length) % items.length;
    var img = el.querySelector("img"), cap = el.querySelector("figcaption"), cnt = el.querySelector(".lb-count");
    img.src = items[idx].src; img.alt = items[idx].alt;
    cap.innerHTML = items[idx].credit; cap.hidden = !items[idx].credit;
    if (cnt) cnt.textContent = (idx + 1) + " / " + items.length;
  }
  show(idx);
  el.querySelector(".lb-close").addEventListener("click", requestCloseLightbox);
  var pv = el.querySelector(".lb-prev"), nx = el.querySelector(".lb-next");
  if (pv) pv.addEventListener("click", function () { show(idx - 1); });
  if (nx) nx.addEventListener("click", function () { show(idx + 1); });
  el.addEventListener("click", function (e) { if (e.target === el) requestCloseLightbox(); });
  pushHist({ depth: stack.length, lightbox: true });
  lightboxHist = true;
}
var lightboxHist = false;
function closeLightbox() { /* إزالة فعلية فقط؛ تُستدعى من popstate أو إعادة الفتح */
  if (lightbox) { lightbox.remove(); lightbox = null; }
  lightboxHist = false;
}
function requestCloseLightbox() {
  /* إغلاق بالواجهة يستهلك إدخال السجل نفسه، فلا يبقى رجوع شبحي بعده */
  if (lightbox && lightboxHist && histEntries > 0) { lightboxHist = false; history.back(); }
  else closeLightbox();
}
function isLightboxOpen() { return !!lightbox; }

/* ---------- تنقّل خطوة بخطوة ----------
   مصدر واحد للحقيقة: كل خطوة (صفحة/قسم مفتوح/Lightbox) إدخال سجل واحد،
   وزر الرجوع العلوي ورجوع الهاتف/المتصفح يمران بالمسار نفسه (history.back
   ثم popstate) فلا رجوع مزدوج ولا خطوة شبحية. */
var stack = [{ view: "home" }];
var histEntries = 0;
function current() { return stack[stack.length - 1]; }
function pushHist(st) {
  try { history.pushState(st || { depth: stack.length }, "", location.pathname + location.search); histEntries++; }
  catch (e) { logWarn("history.pushState", e); }
}
function replaceHist(st) {
  try { history.replaceState(st || { depth: stack.length }, "", location.pathname + location.search); }
  catch (e) { logWarn("history.replaceState", e); }
}
function nav(route, replace) {
  if (replace) { stack[stack.length - 1] = route; replaceHist(); }
  else { stack.push(route); pushHist(); }
  render();
}
/* فتح قسم من الرئيسية خطوة رجوع حقيقية؛ التنقل بين تبويباته ليس خطوات */
var pendingSectionScroll = false, forceTopScroll = false, lastRouteKey = null;
function openSection(id) {
  pendingSectionScroll = true; /* فتح القسم يمرّر إلى عنوانه، لا يبقى أعلى الصفحة */
  var wasOpen = !!state.section;
  state.section = id;
  if (id !== "regions") state.tab = id;
  if (wasOpen) replaceHist({ depth: stack.length, section: id });
  else pushHist({ depth: stack.length, section: id });
  render();
}
function backStep() { /* خطوة واحدة فقط: قسم مفتوح أولاً، ثم صفحة */
  if (current().view === "home" && state.section) { state.section = null; render(); return true; }
  if (stack.length > 1) { stack.pop(); render(); return true; }
  if (state.section) { state.section = null; render(); return true; }
  return false;
}
function goBack() {
  if (isLightboxOpen()) { requestCloseLightbox(); return; }
  if (!$("#offersWrap").hidden) { closeOffers(); return; }
  if (isDrawerOpen() || !$("#sheetWrap").hidden) { closeDrawer(); closeSheet(); return; }
  if (stack.length <= 1 && !state.section) return; /* من الرئيسية لا خروج */
  if (histEntries > 0) history.back(); /* popstate ينفّذ backStep مرة واحدة */
  else backStep();
}
/* عقد أندرويد: true إن استهلكت الواجهة زر رجوع الهاتف، false من الرئيسية فقط */
window.__rahhalBack = function () {
  if (isLightboxOpen() || !$("#offersWrap").hidden || isDrawerOpen() ||
      !$("#sheetWrap").hidden || stack.length > 1 || state.section) { goBack(); return true; }
  return false;
};
window.addEventListener("popstate", function () {
  if (histEntries > 0) histEntries--;
  if (isLightboxOpen()) { closeLightbox(); return; }
  if (!$("#offersWrap").hidden) { closeOffers(); pushHist(); return; }
  if (isDrawerOpen() || !$("#sheetWrap").hidden) { closeDrawer(); closeSheet(); pushHist(); return; }
  if (!backStep()) pushHist({ depth: 1 }); /* الرئيسية: لا خروج بضغطة رجوع */
});
function applyChrome() {
  document.documentElement.lang = state.lang;
  document.documentElement.dir = langMeta().dir;
  document.documentElement.dataset.theme = state.theme === "auto" ? (window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light") : state.theme;
  document.documentElement.dataset.wallpaper = state.wallpaper || "sand";
  $("#brandName").textContent = t("app");
  document.title = state.lang === "ar" ? t("app") + " | Rahhal World" : "Rahhal World";
  $("#btnBack").hidden = stack.length <= 1 && !state.section;
  var meta = state.country && countryMeta(state.country);
  $("#globeLabel").textContent = meta ? nameOf(meta) : "";
  /* زر الشريط العلوي هو «تغيير الدولة» صراحة لقارئ الشاشة والتلميح؛
     الظاهر منه علم/اسم الدولة الحالية فقط، والقائمة لا تفتح إلا بالضغط */
  var globeBtn = $("#btnGlobe");
  if (globeBtn) {
    var globeName = t("changeCountry") + (meta ? " — " + t("currentCountry") + ": " + nameOf(meta) : "");
    globeBtn.setAttribute("aria-label", globeName);
    globeBtn.title = globeName;
  }
  var gf = $("#globeFlag");
  if (gf) {
    if (meta && meta.code) { gf.src = meta.flag || ("flags/" + meta.code + ".svg"); gf.alt = t("flagOf") + " " + nameOf(meta); gf.hidden = false; }
    else gf.hidden = true;
  }
  $("#loadingText") && ($("#loadingText").textContent = t("loading"));
  /* التذييل يتبع لغة الواجهة كلها، لا يبقى عربياً في غير العربية */
  var fs = $("#footerLinksSummary"); if (fs) fs.textContent = t("footerLinks");
  var fb = $("#footerLinksBody");
  if (fb) fb.innerHTML = esc(t("footerAbout")) + ' <a href="privacy.html">' + esc(t("privacy")) + "</a> · " + esc(t("footerAds"));
  document.querySelectorAll("[data-store-soon]").forEach(function (el) { el.textContent = t("comingSoon"); });
  var oc = $("#offersClose"); if (oc) oc.setAttribute("aria-label", t("close"));
}

/* ---------- القائمة الجانبية ---------- */
function isDrawerOpen() { return $("#drawer").classList.contains("open"); }
function openDrawer() {
  renderDrawer();
  $("#drawer").classList.add("open"); $("#drawer").setAttribute("aria-hidden", "false");
  $("#scrim").hidden = false;
}
function closeDrawer() {
  $("#drawer").classList.remove("open"); $("#drawer").setAttribute("aria-hidden", "true");
  $("#scrim").hidden = true;
}
/* رسائل أخطاء الدخول/التفاعل بلغة الواجهة، لا نصوص خادم خام */
function authErr(err) {
  var m = String((err && err.message) || err || "");
  var code = err && err.code;
  var ar = state.lang === "ar";
  if (m === "invalid-phone") return ar ? "أدخل رقم جوال صحيحاً بمفتاح الدولة." : "Enter a valid mobile number with country code.";
    if (m === "whatsapp-not-active") return t("waSoon");
    if (m === "whatsapp-send-failed") return ar ? "تعذر إرسال رمز واتساب، حاول لاحقاً أو استخدم البريد." : "Could not send the WhatsApp code; try later or use email.";
    if (m === "invalid-email") return ar ? "أدخل بريداً إلكترونياً صحيحاً." : "Enter a valid email address.";
  if (m === "invalid-code") return ar ? "الرمز 6 أرقام — تحقق منه وحاول مجدداً." : "The code is 6 digits — check it and try again.";
  if (m === "no-pending-code") return ar ? "اطلب رمزاً أولاً ثم أدخله هنا." : "Request a code first, then enter it here.";
  if (m === "code-expired") return ar ? "انتهت صلاحية الرمز (15 دقيقة) — اطلب رمزاً جديداً." : "The code expired (15 minutes) — request a new one.";
  if (m === "login-required") return t("needLogin");
  if (m === "empty-comment") return ar ? "اكتب تعليقك أولاً." : "Write your comment first.";
  if (m === "invalid-name") return ar ? "أدخل اسماً ظاهراً." : "Enter a display name.";
  if (code === 401) return ar ? "الرمز غير صحيح أو انتهت الجلسة — اطلب رمزاً جديداً." : "Wrong code or session ended — request a new code.";
  if (/paused/i.test(m)) return t("loginOff");
  if (code === 403) return ar ? "لا صلاحية لهذا الإجراء على هذا المحتوى." : "You do not have permission for this content.";
  if (code === 404) return ar ? "المحتوى غير موجود — ربما حُذف." : "Content not found — it may have been deleted.";
  if (code === 409) return ar ? "موجود مسبقاً — حدّث الصفحة." : "Already exists — refresh the page.";
  if (code === 429) return ar ? "محاولات كثيرة — انتظر قليلاً ثم حاول مجدداً." : "Too many attempts — wait a little and retry.";
  if (!code) return ar ? "تعذّر الاتصال بالخادم — تحقق من الإنترنت وحاول مجدداً. التصفح يعمل دون دخول." : "Could not reach the server — check your connection and retry. Browsing works without signing in.";
  return ar ? "حدث خطأ غير متوقع (" + code + ") — حاول مجدداً." : "Unexpected error (" + code + ") — please retry.";
}
function drawerItem(icon, label, sub, action, extra) {
  /* العدّاد الرقمي شارة واضحة في نهاية السطر، لا نص باهت تحت العنوان */
  var isCount = sub != null && /^\d+$/.test(String(sub));
  return '<button class="drawer-item" data-action="' + action + '"><span class="drawer-ico">' + icon + '</span>' +
    '<span class="grow"><b class="drawer-label">' + esc(label) + "</b>" + (sub && !isCount ? "<small>" + esc(sub) + "</small>" : "") + "</span>" +
    (isCount ? '<span class="drawer-count" aria-label="' + esc(sub) + '">' + esc(sub) + "</span>" : "") +
    (extra || "") + '<span class="drawer-chev" aria-hidden="true">' + ICON.chev + "</span></button>";
}

function wallpaperLabel(){var m={sand:["رمال ذهبية","Golden sand"],sea:["بحر فيروزي","Turquoise sea"],night:["ليل النجوم","Starry night"],palm:["واحة خضراء","Green oasis"]};return (m[state.wallpaper]||m.sand)[state.lang==="ar"?0:1];}
function drawerAchievementsHTML(){
  var visited=store.get("visited",[]),fav=store.get("favorites",[]),plans=store.get("plans",[]);
  var countries={}; visited.concat(fav).forEach(function(k){countries[String(k).split(":")[0]]=1;});
  var nc=Object.keys(countries).length, score=visited.length*10+fav.length*3+plans.length*15+nc*20;
  var lvl=score>=300?["رحّال أسطوري","Legendary traveller"]:score>=150?["رحّال خبير","Expert traveller"]:score>=60?["مستكشف نشط","Active explorer"]:score>0?["بداية الرحلة","Journey begun"]:["رحلتك تبدأ هنا","Your journey starts here"];
  var pct=Math.min(100,score/3);
  var recent=store.get("recentPlaces",[]).filter(function(r){return !state.country||r.code===state.country;}).slice(0,4);
  return '<div class="ach-card"><div class="ach-top"><span class="ach-badge">🏅</span><span class="grow"><b>'+esc(lvl[state.lang==="ar"?0:1])+'</b><small>'+score+' '+(state.lang==="ar"?"نقطة سفر":"travel points")+'</small></span></div>'+
  '<div class="ach-bar"><i style="width:'+pct+'%"></i></div>'+
  '<div class="ach-stats"><span>🌍 '+nc+'<small>'+(state.lang==="ar"?"دولة":"countries")+'</small></span><span>📍 '+visited.length+'<small>'+(state.lang==="ar"?"معلم زاره":"visited")+'</small></span><span>🧭 '+plans.length+'<small>'+(state.lang==="ar"?"خطة":"plans")+'</small></span></div>'+
  (recent.length?'<div class="ach-recent">'+recent.map(function(r){return '<button data-recent="'+esc(r.code)+':'+esc(r.id)+'">'+(r.img?'<img src="'+esc(r.img)+'" alt="" loading="lazy">':'')+'<small>'+esc(r.name)+'</small></button>';}).join("")+'</div>':"")+'</div>';
}
function renderDrawer() {
  var notif = store.get("notifications", false);
  var cur = state.country && countryMeta(state.country);
  $("#drawer").innerHTML =
    '<div class="drawer-head"><img src="icons/icon.svg" alt="" width="46" height="46"><span class="grow"><b>' + t("app") + "</b><small>" +
      esc(cur ? nameOf(cur) + (cur.nameEn && state.lang === "ar" ? " · " + cur.nameEn : "") : "") + "</small></span>" +
      (cur ? flagHTML(cur, "flag-drawer") : "") + "</div>" +
    drawerItem(ICON.user, AUTH_ON && RahhalAuth.user() ? RahhalAuth.displayName() : t("login"), AUTH_ON ? (RahhalAuth.user() ? RahhalAuth.user().email : t("loginSub")) : t("loginSub"), "login") +
    drawerItem(ICON.globe, t("changeCountry"), cur ? t("currentCountry") + ": " + nameOf(cur) : "", "country", cur ? flagHTML(cur, "flag-mini") : "") +
    '<div class="drawer-group">' + esc(state.lang === "ar" ? "أقسام " + (cur ? nameOf(cur) : "") : "Sections") + "</div>" +
    drawerItem(ICON.landmark, t("landmarks"), cur && cur.counts && cur.counts.landmarks != null ? String(cur.counts.landmarks) : "", "section:landmarks") +
    drawerItem(ICON.hotel, t("hotels"), cur && cur.counts && cur.counts.hotels != null ? String(cur.counts.hotels) : "", "section:hotels") +
    drawerItem(ICON.food, t("restaurants"), cur && cur.counts && cur.counts.restaurants != null ? String(cur.counts.restaurants) : "", "section:restaurants") +
    drawerItem(ICON.region, t("regions"), cur && cur.counts && cur.counts.regions != null ? String(cur.counts.regions) : "", "section:regions") +
    drawerItem(ICON.gift, t("offersBtn"), t("offersSub"), "offers") +
    '<div class="drawer-sep"></div>' +
    /* موقع الزائر يبقى، لكن اسم دولة أخرى لا يظهر في القائمة؛ يُسمّى فقط
       إن كان هو الدولة الحالية المعروضة أصلاً */
    '<div class="drawer-item"><span class="drawer-ico">' + ICON.bell + '</span><span class="grow"><b class="drawer-label">' + t("notifications") + "</b><small>" + t("notifSub") + '</small></span>' +
      '<label class="switch"><input type="checkbox" id="notifToggle"' + (notif ? " checked" : "") + '><i></i></label></div>' +
    drawerAchievementsHTML() +
    '<div class="drawer-sep"></div>' +
    drawerItem(ICON.plan, t("myPlans"), String(store.get("plans", []).length), "plans") +
    drawerItem(ICON.bookmark, t("myFavorites"), String(currentCountryKeys(store.get("favorites", [])).length), "favorites") +
    drawerItem(ICON.heart, t("myLikes"), String(store.get("likes", []).length), "likes") +
    drawerItem(ICON.plus, t("mySuggestions"), String(store.get("suggestions", []).length), "suggestions") +
    drawerItem(ICON.check, t("myVisited"), String(store.get("visited", []).length), "visited") +
    drawerItem(ICON.help, state.lang === "ar" ? "تعليقاتي" : "My comments", String(Object.keys(store.get("comments", {})).length), "mycomments") +
    '<div class="drawer-sep"></div>' +
    drawerItem(ICON.lang, t("language"), langMeta().label, "language") +
    drawerItem(ICON.sun, t("appearance"), state.theme === "dark" ? t("dark") : state.theme === "auto" ? (state.lang === "ar" ? "تلقائي" : "Auto") : t("light"), "theme") +
    drawerItem(ICON.globe, state.lang === "ar" ? "الخلفية والرسومات" : "Background & art", wallpaperLabel(), "wallpaper") +
    drawerItem(ICON.gear, t("settings"), "", "settings") +
    drawerItem(ICON.bell, t("advertise"), "", "advertise") +
    drawerItem(ICON.help, state.lang==="ar"?"مساعدة 🤖":"Help 🤖", state.lang==="ar"?"مساعد ذكي + مراسلة الإدارة":"AI assistant + contact admin", "support");
  $("#drawer").querySelectorAll("[data-action]").forEach(function (b) {
    b.addEventListener("click", function () { drawerAction(b.dataset.action); });
  });
  $("#drawer").querySelectorAll("[data-recent]").forEach(function(b){b.addEventListener("click",function(){var p=b.dataset.recent.split(":");closeDrawer();nav({view:"place",code:p[0],id:p.slice(1).join(":")});});});
  $("#notifToggle").addEventListener("change", function (e) { setNotifications(e.target.checked, e.target); });
}
function drawerAction(a) {
  if (a === "locate") { closeDrawer(); locate(false); return; }
  if (a === "country") { closeDrawer(); openSheet(); return; }
  if (a === "language") { closeDrawer(); openLangSheet(); return; }
  if (a === "wallpaper") {
    var ws=["sand","sea","night","palm"]; state.wallpaper=ws[(ws.indexOf(state.wallpaper)+1)%ws.length];
    store.set("wallpaper", state.wallpaper); applyChrome(); renderDrawer(); toast(wallpaperLabel()); return;
  }
  if (a === "theme") {
    state.theme = state.theme === "light" ? "dark" : state.theme === "dark" ? "auto" : "light";
    store.set("theme", state.theme); applyChrome(); renderDrawer(); return;
  }
  closeDrawer();
  if (a.indexOf("section:") === 0) { openSection(a.slice(8)); return; }
  if (a === "offers") { openOffers(); return; }
  nav({ view: a });
}
/* ملف المشترك الخاص: يُزامَن لحسابه فقط (دولة/منطقة بلا إحداثيات،
   موافقة إشعارات، آخر دخول) ليظهر لاسامه وحده في خانة «المشتركين».
   المنطقة = أقرب منطقة موثقة لموقعه داخل دولته إن حُمّلت حزمتها. */
function nearestRegionName(){
 if(!state.pos||!state.geoCountry)return "";
 var pack=state.packs[state.geoCountry]; if(!pack)return state.country===state.geoCountry?(state.region||""):"";
 var best="",bd=1e9;
 (pack.regions||[]).forEach(function(r){
   if(typeof r.lat!=="number"||typeof r.lng!=="number")return;
   var d=Math.hypot(r.lat-state.pos.lat,r.lng-state.pos.lng);
   if(d<bd){bd=d;best=r.name||"";}
 });
 return best;
}
function syncMyProfile(){
 if(!AUTH_ON||!RahhalAuth.user()||!RahhalAuth.syncProfile)return;
 RahhalAuth.syncProfile({
   country:state.geoCountry||"",
   region:nearestRegionName(),
   notifConsent:!!store.get("notifications",false)
 }).catch(function(e){logWarn("syncProfile",e);});
}
/* رسائل تسويقية وصلت حسابي أنا فقط: تظهر عند فتح التطبيق،
   وبإشعار جهاز فقط إن وافقت على الإشعارات. لا رسائل لغيري عندي. */
var inboxShown=false;
function checkMyInbox(){
 if(inboxShown||!AUTH_ON||!RahhalAuth.user()||!RahhalAuth.fetchInbox)return;
 inboxShown=true;
 RahhalAuth.fetchInbox().then(function(msgs){
   var fresh=msgs.filter(function(m){return !m.read;});
   if(!fresh.length)return;
   var m=fresh[0];
   toast("🎁 "+m.title+(m.body?" — "+m.body:""));
   if(store.get("notifications",false)&&"Notification" in window&&Notification.permission==="granted"){
     try{new Notification(m.title,{body:m.body||"",icon:"icons/icon-192.png"});}catch(e){logWarn("Notification (inbox)",e);}
   }
   fresh.forEach(function(x){RahhalAuth.markInboxRead(x.id);});
 }).catch(function(e){logWarn("fetchInbox",e);});
}
function setNotifications(on, input) {
  if (!on) { store.set("notifications", false); toast(t("notifOff")); syncMyProfile(); return; }
  if (!("Notification" in window)) { store.set("notifications", true); toast(t("notifOn")); syncMyProfile(); syncMyProfile(); return; }
  Notification.requestPermission().then(function (perm) {
    if (perm === "granted") {
      store.set("notifications", true); toast(t("notifOn"));
      try { new Notification(t("app"), { body: t("notifOn"), icon: "icons/icon-192.png" }); } catch (e) { logWarn("Notification (enable)", e); }
    } else {
      store.set("notifications", false); if (input) input.checked = false; toast(t("notifDenied"));
    }
  });
}

/* ---------- ورقة الدولة/اللغة ---------- */
function flagHTML(c, cls) {
  var code = c && c.code ? String(c.code).toLowerCase() : "";
  var src = (c && c.flag) || (code ? "flags/" + code + ".svg" : "");
  var alt = c ? t("flagOf") + " " + (c.name || "") + (c.nameEn ? " / " + c.nameEn : "") : "";
  if (src) return '<span class="flag-wrap" dir="ltr"><img class="flag ' + (cls || "") + '" src="' + esc(src) +
    '" alt="' + esc(alt) + '" loading="lazy" onerror="this.outerHTML=\'<span class=&quot;flag flag-fallback ' +
    esc(cls || "") + '&quot;>' + esc(code.toUpperCase()) + '</span>\'"></span>';
  return '<span class="flag flag-fallback ' + (cls || "") + '">' + esc(code.toUpperCase()) + "</span>";
}
function countryNamesHTML(c) {
  var primary = nameOf(c);
  var secondary = state.lang === "ar" ? c.nameEn : c.name;
  return "<b>" + esc(primary) + "</b>" +
    (secondary && secondary !== primary ? '<span class="country-alt">' + esc(secondary) + "</span>" : "");
}
function openSheet(filter, limit) {
  /* ترتيب الفهرس كما هو دائماً (السعودية، اليمن، تشاد ثالثة…)؛
     الدولة الحالية تُعلَّم بعلامة ولا تُقدَّم على غيرها */
  var countries = ((state.index && state.index.countries) || []).slice();
  var soon = (state.index && state.index.comingSoon) || [];
  if (typeof filter !== "string") filter = "";
  var q = normSearch(filter);
  function match(c) {
    if (!q) return true;
    return normSearch([c.name, c.nameEn, c.code, c.region, c.regionEn, c.continent, c.continentEn, c.capital, c.capitalEn].filter(Boolean).join(" ")).indexOf(q) !== -1;
  }
  countries = countries.filter(match); soon = soon.filter(match);
  var soonTotal = soon.length;
  var shownSoon = q ? soon : soon.slice(0, limit || 48);
  var cur = state.country && countryMeta(state.country);
  $("#sheet").innerHTML = '<div class="grab"></div>' +
    '<div class="sheet-head">' + (cur ? flagHTML(cur, "flag-sheet") : "") +
    '<span class="grow"><h2>' + t("countries") + "</h2>" +
    (cur ? "<small>" + t("currentCountry") + ": <b>" + esc(nameOf(cur)) + "</b></small>" : "") + "</span>" +
    '<button class="action-btn sheet-lang-btn" id="sheetLangBtn" aria-haspopup="dialog">' + ICON.lang + esc(t("language")) + " · " + esc(langMeta().label) + "</button></div>" +
    '<label class="search-box country-search">' + ICON.search +
    '<input id="countrySearch" type="search" placeholder="' + esc(t("searchCountry")) + '" value="' + esc(filter || "") + '"></label>' +
    (countries.length ? '<h3 class="sheet-section">' + t("availableCountries") + " · " + countries.length + "</h3>" : "") +
    countries.map(function (c) {
      var counts = c.counts || {};
      return '<button class="country-row' + (state.country === c.code ? " selected" : "") + '" data-country="' + esc(c.code) + '"' + (c.available === false ? " disabled" : "") + ">" +
        flagHTML(c, "flag-row") + '<span class="grow">' + countryNamesHTML(c) + "<small>" +
        esc(taglineOf(c) || (c.capital ? t("capital") + ": " + capitalOf(c) : "")) +
        (counts.landmarks != null ? " · " + counts.landmarks + " " + t("landmarks") : "") + "</small></span>" +
        (state.country === c.code ? '<span class="check-badge" aria-label="' + esc(t("currentCountry")) + '">' + ICON.check + "</span>" : "") + "</button>";
    }).join("") +
    (soon.length ? '<h3 class="sheet-section">' + t("comingCountries") + " · " + soonTotal + " · " +
      (countries.length + soonTotal) + " " + t("allWorldCountries") + "</h3>" : "") +
    shownSoon.map(function (c, i) {
      var head = (!i || shownSoon[i - 1].continentEn !== c.continentEn)
        ? '<h4 class="continent-head">' + esc(state.lang === "ar" ? (c.continent || c.region) : (c.continentEn || c.regionEn)) + "</h4>" : "";
      return head + '<button class="country-row soon-row" disabled>' + flagHTML(c, "flag-row") +
        '<span class="grow">' + countryNamesHTML(c) +
        (c.region ? "<small>" + esc(state.lang !== "ar" && c.regionEn ? c.regionEn : c.region) + "</small>" : "") +
        '</span><span class="soon">' + t("comingSoon") + "</span></button>";
    }).join("") +
    (!q && shownSoon.length < soonTotal
      ? '<p style="text-align:center;margin:6px 0 2px"><button class="action-btn" id="moreCountries">' +
        t("showMoreCountries") + " (" + shownSoon.length + "/" + soonTotal + ")</button></p>" : "") +
    (!countries.length && !soon.length ? '<div class="empty">' + t("noResults") + "</div>" : "");
  $("#sheet").setAttribute("aria-label", t("countries"));
  $("#sheetWrap").hidden = false;
  var slb = $("#sheetLangBtn", $("#sheet"));
  if (slb) slb.addEventListener("click", openLangSheet);
  var input = $("#countrySearch", $("#sheet"));
  if (input) input.addEventListener("input", function () {
    var v = input.value, pos = input.selectionStart;
    openSheet(v);
    var again = $("#countrySearch", $("#sheet"));
    if (again) { again.focus(); try { again.setSelectionRange(pos, pos); } catch (e) { logWarn("country search caret restore", e); } }
  });
  $("#sheet").querySelectorAll("[data-country]").forEach(function (b) {
    b.addEventListener("click", function () { selectCountry(b.dataset.country); closeSheet(); });
  });
  var more = $("#moreCountries", $("#sheet"));
  if (more) more.addEventListener("click", function () { openSheet(filter, (limit || 48) + 72); });
}
/* ورقة لغة مستقلة قصيرة: تفتح وحدها وتغلق فور الاختيار */
function openLangSheet() {
  $("#sheet").innerHTML = '<div class="grab"></div><h2>' + t("language") + '</h2>' +
    '<div class="lang-row lang-grid">' +
    LANGS.map(function (l) {
      return '<button data-lang="' + l.code + '" class="' + (state.lang === l.code ? "selected" : "") +
        '" aria-pressed="' + (state.lang === l.code) + '">' + esc(l.label) + "</button>";
    }).join("") + "</div>";
  $("#sheet").setAttribute("aria-label", t("language"));
  $("#sheetWrap").hidden = false;
  $("#sheet").querySelectorAll("[data-lang]").forEach(function (b) {
    b.addEventListener("click", function () { setLang(b.dataset.lang); closeSheet(); });
  });
}
function closeSheet() { $("#sheetWrap").hidden = true; }
function setLang(lang) {
  state.lang = LANGS.some(function (l) { return l.code === lang; }) ? lang : "ar";
  store.set("lang", state.lang); applyChrome(); render();
}
function selectCountry(code) {
  state.country = code; store.set("country", code);
  state.region = ""; state.category = ""; state.query = ""; state.section = null;
  applyChrome();
  if (current().view !== "home") stack = [{ view: "home" }];
  forceTopScroll = true;
  render();
}
/* دخول صفحة دولة/منطقة/مكان يجعلها الدولة الحالية، فلا يبقى في الشريط
   العلوي أو القائمة علم/اسم دولة مختلفة عن المعروضة (مثال: مكان من المفضلة) */
function enterCountry(code) {
  if (code && countryMeta(code) && state.country !== code) {
    state.country = code; store.set("country", code);
    state.region = ""; state.category = ""; state.query = ""; state.section = null;
  }
  applyChrome();
}
/* الزر الواضح الوحيد لفتح قائمة الدول: الحوار لا يظهر إلا بضغطه */
function changeCountryBtnHTML(cls) {
  return '<button class="btn' + (cls ? " " + cls : "") + '" data-change-country aria-haspopup="dialog">' + ICON.globe + esc(t("changeCountry")) + "</button>";
}
function wireChangeCountry(root) {
  root.querySelectorAll("[data-change-country]").forEach(function (b) {
    b.addEventListener("click", function () { openSheet(); });
  });
}

/* ---------- مسافات ---------- */
function haversine(a, b, c, d) {
  var R = 6371, p = Math.PI / 180;
  var h = Math.sin((c - a) * p / 2) ** 2 + Math.cos(a * p) * Math.cos(c * p) * Math.sin((d - b) * p / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
/* إحداثيات صالحة فقط: أرقام منتهية داخل النطاق، وليست (0,0) الافتراضية */
function validCoords(p) {
  if (!p || p.lat == null || p.lng == null || p.lat === "" || p.lng === "") return false;
  var la = +p.lat, ln = +p.lng;
  return isFinite(la) && isFinite(ln) && la >= -90 && la <= 90 && ln >= -180 && ln <= 180 && !(la === 0 && ln === 0);
}
function geoText(k) {
  var m = {
    straightNote: ["المسافات تقريبية بخط مستقيم، لا مسار قيادة.", "Distances are approximate straight lines, not driving routes."],
    nearCap: ["تُعرض فقط الأماكن ضمن 100 كم منك.", "Only places within 100 km of you are shown."],
    nearNone: ["لا أماكن موثقة ضمن 100 كم من موقعك في الدولة المعروضة.", "No documented places within 100 km of you in the country shown."],
    nearRestaurants: ["أقرب المطاعم", "Nearest restaurants"],
    offersNeedLoc: ["افتح دولة أولاً لعرض عروضها وباقاتها.", "Open a country first to see its offers and packages."],
    smartNeedLoc: ["خطة اليوم من موقعك تحتاج تحديد الموقع أولاً، وفي دولتك نفسها.", "A day plan from your location needs your location first, in that same country."],
    smartFar: ["لا معالم كافية ضمن 75 كم من موقعك لبناء خطة يوم صادقة.", "Not enough landmarks within 75 km of you for an honest day plan."],
    locApprox: ["دقة الموقع منخفضة — لم نبدّل الدولة تلقائياً.", "Location accuracy is low — country was not switched automatically."],
    locTimeout: ["انتهت مهلة تحديد الموقع — حاول مجدداً في مكان مفتوح.", "Location timed out — try again outdoors."],
    locUnavailable: ["الموقع غير متاح حالياً على هذا الجهاز.", "Location is currently unavailable on this device."],
    coarseCoords: ["إحداثيات تقريبية (نقطة منطقة/مدينة، لا مدخل المكان)", "Approximate coordinates (area/city point, not the entrance)"],
    samePoint: ["نفس النقطة التقريبية", "same approximate point"],
    dirGoogle: ["الاتجاهات في خرائط جوجل", "Directions in Google Maps"]
  };
  var v = m[k] || [k, k];
  return state.lang === "ar" ? v[0] : v[1];
}
function kmLabel(km) {
  return "≈ " + (km < 1 ? Math.round(km * 1000) + " " + t("m") : (km < 10 ? km.toFixed(1) : Math.round(km)) + " " + t("km"));
}
function distLabel(p) {
  if (!state.pos || !validCoords(p)) return "";
  return kmLabel(haversine(state.pos.lat, state.pos.lng, +p.lat, +p.lng));
}
/* زر جوجل واحد: اتجاهات لوجهة بالإحداثيات (روابط mapUrl البحثية/المختصرة في
   البيانات، ومنها 12 رابطاً يمنياً، لا تُستخدم وجهةً)، والبحث بالاسم احتياط فقط */
function coordDecimals(v) {
  var str = String(v), dot = str.indexOf(".");
  return dot === -1 ? 0 : str.length - dot - 1;
}
function coarseCoords(p) { return coordDecimals(p.lat) <= 2 && coordDecimals(p.lng) <= 2; }
function fmtCoord(v) { return (+v).toFixed(Math.min(5, Math.max(2, coordDecimals(v)))); }
function directionsUrl(p, query) {
  var dest = validCoords(p) ? (+p.lat) + "," + (+p.lng) : (query || "");
  return "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(dest);
}
function starsHTML(n) {
  if (!n) return "";
  var s = ""; for (var i = 0; i < 5; i++) s += i < Math.round(n) ? "★" : "☆";
  return '<span class="stars" aria-label="' + esc(n) + '">' + s + "</span>";
}
function priceHTML(p) {
  if (p.pricePerNight == null) return '<span class="price">' + t("priceOnContact") + "</span>";
  return '<span class="price">' + esc(p.pricePerNight) + " " + esc(p.currency || "") + " <small>" + t("perNight") + "</small></span>";
}

/* ---------- بطاقة مكان ---------- */
function cardHTML(p, code) {
  var im = placeImages(p)[0];
  var dist = distLabel(p);
  return '<button class="card" data-place="' + esc(p.id) + '" data-code="' + esc(code) + '">' +
    '<span class="card-media">' +
    (im ? '<img src="' + esc(im.url) + '" alt="" loading="lazy" onerror="this.remove()">' : '<span class="ph">' + esc(nameOf(p)) + "</span>") +
    (p.placement && p.placement !== "normal" ? '<span class="badge featured">★ ' + t("featuredBadge") + "</span>" : p.category ? '<span class="badge">' + esc(catOf(p.category)) + "</span>" : "") +
    (dist ? '<span class="dist">' + esc(dist) + "</span>" : "") + "</span>" +
    '<span class="card-body"><b>' + esc(nameOf(p)) + "</b>" +
    '<span class="where">' + esc(whereOf(p, state.packs[code])) + "</span>" +
    (p.summary && state.lang === "ar" ? '<span class="sum">' + esc(p.summary) + "</span>" : "") +
    '<span class="card-foot">' + starsHTML(p.stars || p.googleRating) +
    (p.type === "hotel" ? priceHTML(p) : "") +
    (placeImages(p).length > 1 ? '<span class="muted">' + placeImages(p).length + " " + t("photos") + "</span>" : "") + (im && im.author ? '<span class="muted card-credit">' + esc(t('photoBy') + ': ' + im.author) + '</span>' : '') +
    "</span></span></button>";
}
function wireCards(root) {
  root.querySelectorAll("[data-place]").forEach(function (b) {
    b.addEventListener("click", function () {
      nav({ view: "place", code: b.dataset.code, id: b.dataset.place });
    });
  });
}

/* ---------- الرئيسية ---------- */
function heroSlides(pack) {
  var slides = [];
  (pack.landmarks || []).forEach(function (p) {
    var im = placeImages(p)[0];
    if (im && slides.length < 8) slides.push({ url: im.url, title: nameOf(p), sub: whereOf(p, pack), credit: im.author ? (t('photoBy') + ': ' + im.author + (im.license ? ' · ' + im.license : '')) : '' });
  });
  if (!slides.length) {
    countryGallery(pack).slice(0, 8).forEach(function (im) {
      slides.push({ url: im.url, title: im.caption || nameOf(pack), sub: '', credit: im.author ? (t('photoBy') + ': ' + im.author + (im.license ? ' · ' + im.license : '')) : '' });
    });
  }
  return slides;
}
/* صورة الهيرو بمصغرة ~960 بدل الأصل الكامل: ويكيميديا ترفض عروضاً غير قياسية
   (800 يعيد 400)، والمقاسات المسموحة حولها 500/960/1280 فالأقرب لهدف ~800 هو 960 */
function heroUrl(url) {
  var u = String(url || "");
  if (/[?&]width=\d+/.test(u)) return u.replace(/([?&]width=)\d+/, "$1960");
  if (/\/\d+px-/.test(u)) return u.replace(/\/\d+px-/, "/960px-");
  var m = u.match(/^(https:\/\/upload\.wikimedia\.org\/wikipedia\/commons)\/([0-9a-f]\/[0-9a-f]{2})\/([^?#]+)$/);
  if (m && !/\.svg$/i.test(m[3])) return m[1] + "/thumb/" + m[2] + "/" + m[3] + "/960px-" + m[3];
  return u;
}
/* شريحة أولى فقط في HTML (فورية)، والبقية تُبنى كسولاً واحدة تلو الأخرى
   عند الحاجة، وعنوانها اسم المكان لا اسم الدولة */
function heroHTML(slides) {
  if (!slides.length) return "";
  var first = slides[0];
  return '<section class="hero"><div class="hero-media">' +
    '<img src="' + esc(heroUrl(first.url)) + '" data-fallback="' + esc(first.url) + '" alt="' + esc(first.title) +
    '" class="show" fetchpriority="high" decoding="async" ' +
    'onerror="if(this.dataset.fallback&&this.src!==this.dataset.fallback){this.src=this.dataset.fallback}else{this.remove()}">' +
    '<div class="hero-caption">' + esc(first.title) +
    (first.sub ? "<small>" + esc(first.sub) + "</small>" : "") + (first.credit ? '<small class="hero-credit">' + esc(first.credit) + '</small>' : '') + "</div></div></section>";
}
function startHero(slides) {
  clearInterval(state.heroTimer);
  if (slides.length < 2) return;
  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var media = $(".hero-media"), cap = $(".hero-caption");
  if (!media || !cap) return;
  var imgs = [media.querySelector("img")], i = 0;
  function ensure(idx) {
    if (imgs[idx]) return imgs[idx];
    var img = document.createElement("img");
    img.alt = slides[idx].title; img.loading = "lazy"; img.decoding = "async";
    img.onerror = function () {
      if (img.src !== slides[idx].url) { img.src = slides[idx].url; return; }
      img.dataset.failed = "1"; img.remove();
    };
    img.src = heroUrl(slides[idx].url);
    media.insertBefore(img, cap);
    imgs[idx] = img;
    return img;
  }
  function show(idx) {
    imgs.forEach(function (im, j) { if (im) im.classList.toggle("show", j === idx); });
    cap.innerHTML = esc(slides[idx].title) + (slides[idx].sub ? "<small>" + esc(slides[idx].sub) + "</small>" : "") +
      (slides[idx].credit ? '<small class="hero-credit">' + esc(slides[idx].credit) + "</small>" : "");
    i = idx;
  }
  /* تجهيز الشريحة التالية فقط بعد أول رسم، لا الثماني دفعة واحدة */
  setTimeout(function () { if (document.contains(media)) ensure(1); }, 2500);
  state.heroTimer = setInterval(function () {
    if (!document.contains(media)) { clearInterval(state.heroTimer); return; }
    if (document.hidden) return;
    var next = (i + 1) % slides.length, guard = 0;
    while (imgs[next] && imgs[next].dataset.failed && guard++ < slides.length) next = (next + 1) % slides.length;
    var img = ensure(next);
    if (img.complete && img.naturalWidth) show(next);
    else img.onload = function () { if (document.contains(media)) show(next); };
  }, 6000);
}
/* ---------- بحث ذكي: تطبيع عربي + مرادفات متعددة اللغات ---------- */
function normSearch(str) {
  return String(str || "").toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[ً-ٰٟ]/g, "").replace(/ـ/g, "")
    .replace(/[إأآا]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/ؤ/g, "و").replace(/ئ/g, "ي")
    .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}
var SEARCH_SYNONYMS = {
  "بحر": "ساحل شاطئ كورنيش جزيره beach coast sea", "شاطئ": "ساحل بحر beach", "جبل": "جبال قمه mountain",
  "قلعه": "حصن تراث castle fort", "حصن": "قلعه castle fort", "قصر": "تراث palace", "مسجد": "جامع ديني mosque",
  "جامع": "مسجد mosque", "جزيره": "ساحل بحر island", "شلال": "وادي طبيعه waterfall", "وادي": "طبيعه valley wadi",
  "صحراء": "كثبان رمال desert dunes", "واحه": "نخيل عيون oasis palm", "فندق": "فنادق اقامه hotel",
  "منتجع": "فندق resort hotel", "متحف": "تراث museum", "تراث": "اثري تاريخ قلعه قصر heritage",
  "طبيعه": "طبيعي وادي جبل شلال nature", "مدينه": "حي سوق تاريخيه city", "سوق": "مدينه market",
  "beach": "ساحل شاطئ بحر كورنيش جزيره coast", "plage": "ساحل شاطئ بحر beach coast",
  "playa": "ساحل شاطئ بحر beach coast", "coast": "ساحل شاطئ بحر", "sea": "بحر ساحل شاطئ",
  "island": "جزيره island", "desert": "صحراء كثبان رمال dunes", "mountain": "جبل جبال قمه",
  "mountains": "جبل جبال", "montagne": "جبل جبال mountain", "montana": "جبل جبال mountain",
  "oasis": "واحه نخيل palm", "heritage": "تراث اثري تاريخ قلعه قصر",
  "patrimoine": "تراث اثري heritage", "patrimonio": "تراث اثري heritage",
  "hotel": "فندق فنادق اقامه", "hotels": "فندق فنادق", "resort": "منتجع فندق",
  "mosque": "مسجد جامع ديني", "mosquee": "مسجد mosque", "mezquita": "مسجد mosque",
  "castle": "قلعه حصن fort", "fort": "قلعه حصن castle", "palace": "قصر palace",
  "palais": "قصر palace", "palacio": "قصر palace", "waterfall": "شلال waterfall",
  "valley": "وادي valley", "vallee": "وادي valley", "valle": "وادي valley",
  "park": "منتزه حديقه", "garden": "حديقه منتزه", "museum": "متحف museum",
  "musee": "متحف museum", "museo": "متحف museum", "history": "تاريخ تراث اثري",
  "histoire": "تاريخ history", "historia": "تاريخ history", "old": "قديمه تاريخيه مدن",
  "海滩": "ساحل شاطئ بحر beach", "沙漠": "صحراء كثبان desert", "山": "جبل جبال mountain",
  "绿洲": "واحه نخيل oasis", "遗产": "تراث اثري heritage", "酒店": "فندق hotel",
  "清真寺": "مسجد mosque", "城堡": "قلعه castle", "宫殿": "قصر palace", "瀑布": "شلال waterfall",
  "ساحل": "ساحل شاطئ بحر beach", "پہاڑ": "جبل جبال mountain", "صحرا": "صحراء كثبان desert",
  "ورثہ": "تراث heritage", "ہوٹل": "فندق hotel", "قلعہ": "قلعه حصن castle"
};
function placeHaystack(p, pack) {
  var region = pack && (pack.regions || []).filter(function (r) { return r.name === p.region; })[0];
  return normSearch([p.name, p.nameEn, p.city, p.region, region && region.nameEn, p.category,
    catOf(p.category), p.summary, p.type === "hotel" ? "فندق hotel hôtel" : "معلم landmark site",
    (p.amenities || []).join(" ")].filter(Boolean).join(" "));
}
function matchesQuery(p, pack, query) {
  var terms = normSearch(query).split(" ").filter(Boolean);
  if (!terms.length) return true;
  var hay = placeHaystack(p, pack);
  return terms.every(function (term) {
    if (hay.indexOf(term) !== -1) return true;
    var syn = SEARCH_SYNONYMS[term];
    return !!syn && normSearch(syn).split(" ").some(function (w) { return w && hay.indexOf(w) !== -1; });
  });
}
function searchPack(pack, query, limit) {
  return allPlaces(pack).filter(function (p) { return matchesQuery(p, pack, query); }).slice(0, limit || 12);
}
/* ---------- فلاتر التصنيف والمنطقة ----------
   القاعدة: التصنيفات من القسم الحالي فقط (لا فنادق/مطاعم داخل المعالم)،
   والمنطقة تُصفّي القسم الحالي وتبقى فعالة عند التنقل بين الأقسام،
   وأي فلتر لا يعود صالحاً في الدولة/القسم الحاليين يُصفَّر وحده. */
function sectionPlaces(pack, tab) {
  return ((tab || state.tab) === "hotels" ? pack.hotels
    : (tab || state.tab) === "restaurants" ? pack.restaurants : pack.landmarks) || [];
}
/* تصنيفات المطاعم الخام 175 تصنيفاً ل225 مطعماً (كل مطعم تصنيفه الخاص تقريباً)
   فلا تصلح فلتراً؛ تُجمَّع في مجموعات واسعة، والتصنيف الخام يبقى على البطاقة */
var REST_GROUPS = [
  { id: "grp:seafood", ar: "مأكولات بحرية", en: "Seafood", re: /بحري|مأكولات بحرية|سمك/ },
  { id: "grp:grill", ar: "مشويات ولحوم", en: "Grill & meat", re: /مشويات|ستيك|لحوم|كباب/ },
  { id: "grp:cafe", ar: "مقهى وحلويات", en: "Café & desserts", re: /مقهى|بيت شاي|حلويات|قهوة/ },
  { id: "grp:asian", ar: "مطبخ آسيوي", en: "Asian", re: /ياباني|صيني|هندي|كوري|تايلاندي|فيتنامي|آسيوي|نيبالي|سريلانكي|خميري|لاوسي|بورمي|ماليزي|إندونيسي|بروناوي|تيموري|بوتاني|منغولي|رامن|روباتا|نيكي|شان/ },
  { id: "grp:european", ar: "مطبخ أوروبي", en: "European", re: /فرنسي|إيطالي|نوردي|دنماركي|فنلندي|نرويجي|هولندي|ألماني|نمساوي|فلمنكي|أيرلندي|برتغالي|إسباني|باسكي|أوروبي|مالطي|قبرصي|يوناني/ },
  { id: "grp:regional", ar: "مطابخ إقليمية", en: "Regional", re: /شرق أوسطي|لبناني|شامي|متوسطي|مغربي|فلسطيني|يمني|صومالي|تركي|أناضولي|أذربيجاني|فارسي|أرميني|آسيا الوسطى|أوزباكي|قيرغيزي|طاجيكي|جورجي|تركماني|أفغاني|مغولي|باكستاني|عراقي|كردي|كويتي|بحريني|سعودي|مصري|تونسي|جزائري|ليبي|قمري|جيبوتي/ },
  { id: "grp:local", ar: "محلي وتقليدي", en: "Local & traditional", re: /تقليدي|محلي|شعبي|بيتي|تراثي|تاريخي|حمص|طعام شارع/ },
  { id: "grp:modern", ar: "عالمي ومعاصر", en: "Global & modern", re: /معاصر|حديث|إبداعي|مبتكر|عالمي|راقٍ|فاخر|تجريبي|تقدمي|مدمج|جديد/ },
  { id: "grp:other", ar: "مطابخ أخرى", en: "Other cuisines", re: /./ }
];
function categoryGroupOf(pl, tab) {
  if ((tab || state.tab) !== "restaurants" || !pl.category) return pl.category || "";
  for (var i = 0; i < REST_GROUPS.length; i++)
    if (REST_GROUPS[i].re.test(pl.category)) return REST_GROUPS[i].id;
  return "grp:other";
}
function categoryLabel(c) {
  if (c && c.indexOf("grp:") === 0) {
    var g = REST_GROUPS.filter(function (x) { return x.id === c; })[0];
    if (g) return state.lang === "ar" ? g.ar : g.en;
  }
  return catOf(c);
}
function sectionCategories(pack, tab) {
  var cats = [];
  sectionPlaces(pack, tab).forEach(function (pl) {
    var c = categoryGroupOf(pl, tab);
    if (c && cats.indexOf(c) === -1) cats.push(c);
  });
  if ((tab || state.tab) === "restaurants")
    cats.sort(function (a, b) {
      var ia = REST_GROUPS.findIndex(function (g) { return g.id === a; });
      var ib = REST_GROUPS.findIndex(function (g) { return g.id === b; });
      return ia - ib;
    });
  return cats;
}
function hasActiveFilters() {
  return !!(state.region || state.category || state.query.trim());
}
function clearFilters() { state.region = ""; state.category = ""; state.query = ""; }
function validateFilters(pack) {
  if (state.region &&
      !(pack.regions || []).some(function (r) { return r.name === state.region; }) &&
      !allPlaces(pack).some(function (pl) { return pl.region === state.region; })) state.region = "";
  if (state.category && sectionCategories(pack).indexOf(state.category) === -1) state.category = "";
}
function clearFiltersLabel() {
  var m = { ar: "إلغاء الفلاتر", en: "Clear filters", fr: "Effacer les filtres",
    es: "Borrar filtros", ur: "فلٹرز صاف کریں", zh: "清除筛选" };
  return m[state.lang] || m.en;
}
function filteredPlaces(pack) {
  var list = sectionPlaces(pack);
  list = list.filter(function (p) {
    if (state.region && p.region !== state.region) return false;
    if (state.category && categoryGroupOf(p) !== state.category) return false;
    return matchesQuery(p, pack, state.query);
  });
  if (state.sort === "featured" && (state.tab === "hotels" || state.tab === "restaurants")) {
    var rank = { first: 0, middle: 1, normal: 2 };
    list = list.slice().sort(function (a, b) { return (rank[a.placement] == null ? 2 : rank[a.placement]) - (rank[b.placement] == null ? 2 : rank[b.placement]); });
  }
  else if (state.sort === "name") list = list.slice().sort(function (a, b) { return nameOf(a).localeCompare(nameOf(b), state.lang); });
  else if (state.sort === "nearest" && state.pos) {
    list = list.slice().sort(function (a, b) {
      var da = validCoords(a) ? haversine(state.pos.lat, state.pos.lng, +a.lat, +a.lng) : 1e9;
      var db = validCoords(b) ? haversine(state.pos.lat, state.pos.lng, +b.lat, +b.lng) : 1e9;
      return da - db;
    });
  }
  return list;
}

/* ---------- قريب منك ---------- */
function locBannerVisible() {
  return !state.pos && (state.locDenied || !store.get("locAsked", false));
}
function locBannerHTML() {
  if (state.pos) return "";
  /* شريط صغير مختصر: نص قصير وزر تحديد واضح */
  if (state.locDenied) {
    return '<section class="loc-banner"><span class="loc-txt">📍 ' + esc(t("locDeniedShort")) +
      '</span><div class="loc-actions"><button class="btn loc-btn" id="locAskBtn">' + ICON.target + esc(t("locate")) +
      '</button><button class="btn secondary loc-btn" id="locManualBtn">' + esc(t("chooseManually")) + "</button></div></section>";
  }
  if (store.get("locAsked", false)) return "";
  return '<section class="loc-banner"><span class="loc-txt">📍 ' + esc(t("locAskShort")) +
    '</span><div class="loc-actions"><button class="btn loc-btn" id="locAskBtn">' + ICON.target + esc(t("locate")) +
    '</button><button class="btn secondary loc-btn" id="locLaterBtn">' + esc(t("locLater")) + "</button></div></section>";
}
var NEAR_MAX_KM = 100;
function nearSorted(list) {
  return (list || []).filter(validCoords)
    .map(function (p) { return { p: p, km: haversine(state.pos.lat, state.pos.lng, +p.lat, +p.lng) }; })
    .filter(function (it) { return it.km <= NEAR_MAX_KM; })
    .sort(function (a, b) { return a.km - b.km; });
}
function nearRowHTML(item, code) {
  var p = item.p, im = placeImages(p)[0];
  return '<div class="near-row">' +
    (im ? '<img src="' + esc(im.url) + '" alt="" loading="lazy" onerror="this.remove()">' : '<span class="near-ph">' + esc(nameOf(p).slice(0, 1)) + "</span>") +
    '<button class="grow near-main" data-near-place="' + esc(p.id) + '" data-near-code="' + esc(code) + '"><b>' + esc(nameOf(p)) +
    '</b><small>' + esc(whereOf(p, state.packs[code])) + " · " + esc(distLabel(p)) + "</small></button>" +
    '<a class="near-dir" target="_blank" rel="noopener" href="' + esc(directionsUrl(p)) + '">' + esc(t("directions")) + "</a></div>";
}
function nearGroupHTML(title, items, code) {
  if (!items.length) return "";
  return "<h3 class=\"near-title\">" + esc(title) + '</h3><div class="near-rows">' +
    items.map(function (it) { return nearRowHTML(it, code); }).join("") + "</div>";
}
function nearSectionHTML(pack) {
  if (!state.pos) return "";
  /* «قريب منك» داخل الدولة الحالية فقط: لا اسم/علم دولة أخرى ولا أماكنها،
     حتى إن كان موقع الزائر في دولة قادمة أو اختار دولة غير دولته يدوياً */
  var geoIsCurrent = state.geoCountry && state.geoCountry === pack.code;
  var head = '<section class="section near-you"><h2>' + ICON.target + " " + esc(t("nearYou")) +
    (geoIsCurrent ? ' <span class="muted">· ' + esc(t("youAreIn")) + " " + esc(nameOf(pack)) + "</span>" : "") + "</h2>" +
    (state.geoCountry && !countryMeta(state.geoCountry)
      ? '<p class="muted">' + esc(t("locComing")) + "</p>" : "");
  var hotels = nearSorted(pack.hotels).slice(0, 4);
  var landmarks = nearSorted(pack.landmarks).slice(0, 4);
  var restaurants = nearSorted(pack.restaurants).slice(0, 4);
  /* أقرب المناطق: مناطق فيها أماكن فعلاً فقط (11 منطقة فارغة في البيانات تُستبعد) */
  var filled = {};
  allPlaces(pack).forEach(function (pl) { if (pl.region) filled[pl.region] = true; });
  var regions = nearSorted((pack.regions || []).filter(function (r) { return filled[r.name]; })).slice(0, 3);
  var anyNear = hotels.length || landmarks.length || restaurants.length || regions.length;
  var acc = state.posAccuracy && state.posAccuracy > 1000
    ? " · ±" + kmLabel(state.posAccuracy / 1000).replace("≈ ", "") : "";
  return head +
    '<p class="muted small">' + esc(geoText("straightNote") + " " + geoText("nearCap") + acc) + "</p>" +
    (anyNear ? "" : '<p class="muted">' + esc(geoText("nearNone")) + "</p>") +
    nearGroupHTML(t("nearLandmarks"), landmarks, pack.code) +
    nearGroupHTML(t("nearHotels"), hotels, pack.code) +
    nearGroupHTML(geoText("nearRestaurants"), restaurants, pack.code) +
    (regions.length ? "<h3 class=\"near-title\">" + esc(t("nearRegions")) + '</h3><div class="near-rows">' +
      regions.map(function (it) {
        return '<div class="near-row"><button class="grow near-main" data-near-region="' + esc(it.p.name) +
          '" data-near-code="' + esc(pack.code) + '"><b>' + esc(nameOf(it.p)) + '</b><small>' +
          esc(regionTaglineOf(it.p) || capitalOf(it.p)) + " · " + esc(distLabel(it.p)) + "</small></button>" +
          '<a class="near-dir" target="_blank" rel="noopener" href="' + esc(directionsUrl(it.p)) + '">' + esc(t("directions")) + "</a></div>";
      }).join("") + "</div>" : "") + "</section>";
}
function wireNear(root) {
  root.querySelectorAll("[data-near-place]").forEach(function (b) {
    b.addEventListener("click", function () { nav({ view: "place", code: b.dataset.nearCode, id: b.dataset.nearPlace }); });
  });
  root.querySelectorAll("[data-near-region]").forEach(function (b) {
    b.addEventListener("click", function () { nav({ view: "region", code: b.dataset.nearCode, region: b.dataset.nearRegion }); });
  });
}

var offersCache=null;
function loadOffers(){
 if(offersCache)return Promise.resolve(offersCache);
 return fetchJSON("data/offers.json").then(function(d){
   offersCache=(d&&d.offers)||[]; return offersCache;
 }).catch(function(e){logWarn("loadOffers: published offers unavailable",e);
   offersCache=[]; return offersCache;});
}
function activeOffers(list,code){
 var today=new Date().toISOString().slice(0,10);
 return (list||[]).filter(function(o){var oc=String(o.country||"").toLowerCase();var cc=String(code||"").toLowerCase();return o.active!==false&&!!cc&&oc===cc /* حرفياً دولة موقع الزائر فقط، بلا عروض global */&&(!o.starts||o.starts<=today)&&(!o.ends||o.ends>=today);});
}
function offersHTML(list,code){
 var offers=activeOffers(list,code);
 if(!offers.length)return "";
 return '<div class="offers-list">'+offers.map(function(o){
  return '<article class="offer-card"><span class="offer-disc">'+esc(o.discount||"")+'</span><b>'+esc(o.title)+'</b>'+
  (o.branch?'<small>'+esc(o.branch)+'</small>':"")+(o.note?'<p>'+esc(o.note)+'</p>':"")+
  (o.ends?'<small>'+esc(t("offerUntil"))+' '+esc(o.ends)+'</small>':"")+
  (o.branchUrl?'<a class="action-btn" target="_blank" rel="noopener" href="'+esc(o.branchUrl)+'">'+esc(t("branchLink"))+'</a>':"")+'</article>';
 }).join("")+'</div>';
}
/* العروض والباقات لدولة الصفحة المفتوحة: من في اليمن لا يرى عروض
   السعودية، وحين يدخل موقع اليمن تظهر له باقات اليمن وخصوماته.
   أما التذكير بالإشعار فلا يكون إلا لعروض دولة موقع الزائر نفسه. */
function visitorOffersCode(){
 var open=state.country && countryMeta(state.country) ? state.country : null;
 return open || (state.geoCountry && countryMeta(state.geoCountry) ? state.geoCountry : null);
}
function geoOffersCode(){
 return state.geoCountry && countryMeta(state.geoCountry) ? state.geoCountry : null;
}
/* العروض نافذة مخفية لا تظهر إلا بضغط زر العروض أو من القائمة */
function openOffers(){
 var wrap=$("#offersWrap"), body=$("#offersBody");
 var code=visitorOffersCode();
 var meta=code&&countryMeta(code); $("#offersTitle").textContent="🎁 "+t("offers")+(meta?" · "+nameOf(meta):"");
 wrap.hidden=false;
 if(!code){
   body.innerHTML='<div class="empty"><p>'+esc(geoText("offersNeedLoc"))+'</p>'+
     '<p style="margin-top:12px"><button class="btn" id="offersLocateBtn">'+ICON.target+esc(t("locate"))+'</button></p></div>';
   var lb=$("#offersLocateBtn",body);
   if(lb)lb.addEventListener("click",function(){closeOffers();locate(false);});
 }else{
   body.innerHTML='<p class="muted">'+esc(t("loading"))+'</p>';
   loadOffers().then(function(all){
     body.innerHTML=offersHTML(all,code)||'<div class="empty"><p>'+esc(t("noOffers"))+'</p></div>';
   });
 }
 var c=$("#offersClose"); if(c)c.focus();
}
function closeOffers(){ $("#offersWrap").hidden=true; }
function maybeOfferReminder(list,code){
 if(!store.get("notifications",false)||code!==geoOffersCode())return;
 var offers=activeOffers(list,code); if(!offers.length)return;
 var now=Date.now(), log=store.get("offerNotifLog",[]).filter(function(x){return now-x<7*864e5;});
 var seen=store.get("offerNotifSeen",[]);
 var fresh=offers.filter(function(o){return seen.indexOf(o.id)===-1;});
 if(!fresh.length||log.length>=2)return;
 log.push(now); seen.push(fresh[0].id);
 store.set("offerNotifLog",log); store.set("offerNotifSeen",seen.slice(-50));
 toast("🎁 "+fresh[0].title+(fresh[0].discount?" · "+fresh[0].discount:""));
 if("Notification" in window&&Notification.permission==="granted"){
   try{new Notification(t("offers"),{body:fresh[0].title,icon:"icons/icon-192.png"});}catch(e){logWarn("Notification (offers)",e);}
 }
}

var adsCache=null;
function loadAds(){
 if(adsCache)return Promise.resolve(adsCache);
 return fetchJSON("data/ads.json").then(function(d){
  adsCache={packages:(d&&d.packages)||[],ads:(d&&d.ads)||[]};return adsCache;
 }).catch(function(e){logWarn("loadAds: published ads unavailable",e);
  adsCache={packages:[],ads:[]};return adsCache;});
}
function liveAds(list,code,slot){
 var today=new Date().toISOString().slice(0,10);
 return (list||[]).filter(function(a){
  if(a.status!=="approved"||a.payStatus!=="paid")return false;
  if(!a.country||String(a.country).toLowerCase()!==String(code||"").toLowerCase())return false;
  if(slot&&a.slot!==slot)return false;
  if(a.starts&&a.starts>today)return false;
  if(a.ends&&a.ends<today)return false;
  var key="adFreq:"+a.id+":"+today; if(store.get(key,0)>=(a.freqCap||3))return false;
  return true;
 }).sort(function(a,b){return (b.priority||1)-(a.priority||1);});
}
function adHTML(ad){
 return '<article class="ad-card" data-ad="'+esc(ad.id)+'"><span class="ad-label">'+esc(t("adLabel"))+'</span>'+
 (ad.image?'<img src="'+esc(ad.image)+'" alt="" loading="lazy" onerror="this.remove()">':"")+
 '<b>'+esc(ad.title)+'</b>'+(ad.text?'<p>'+esc(ad.text)+'</p>':"")+
 (ad.url?'<a class="action-btn" data-ad-click="'+esc(ad.id)+'" target="_blank" rel="noopener sponsored" href="'+esc(ad.url)+'">'+esc(ad.cta||t("branchLink"))+'</a>':"")+'</article>';
}
function wireAds(root,ads){
 root.querySelectorAll("[data-ad]").forEach(function(el){
  var id=el.dataset.ad; var key="adFreq:"+id+":"+new Date().toISOString().slice(0,10);
  store.set(key,store.get(key,0)+1);
  var st=store.get("adStats:"+id,{imp:0,click:0});st.imp++;store.set("adStats:"+id,st);
  if(window.RahhalAuth&&RahhalAuth.recordVisit)RahhalAuth.recordVisit("__ad_imp__:"+id).catch(function(e){logWarn("ad impression record",e);});
 });
 root.querySelectorAll("[data-ad-click]").forEach(function(a){a.addEventListener("click",function(){
  var id=a.dataset.adClick;var st=store.get("adStats:"+id,{imp:0,click:0,dir:0});st.click++;st.dir=(st.dir||0)+1;store.set("adStats:"+id,st);
  if(window.RahhalAuth&&RahhalAuth.recordVisit)RahhalAuth.recordVisit("__ad_dir__:"+id).catch(function(e){logWarn("ad click record",e);});
 });});
}
function renderAdvertise(app){
 app.innerHTML='<div class="page-head"><h1>'+t("advertise")+'</h1></div><section class="panel" id="advPanel"><p class="muted">جارٍ التحميل…</p></section>';
 loadAds().then(function(data){
  var packs=data.packages.length?data.packages:[{id:"starter",name:"الأساسية",price:299,currency:"SAR",days:30}];
  var base=packs[0];
  var mine=store.get("myAdRequest",null);
  /* حالة طلب المعلن نفسه على هذا الجهاز تنعكس هنا فور قرارها */
  if(mine&&mine.id){
   var rec=store.get("admin:ads",[]).filter(function(a){return a.id===mine.id;})[0];
   if(rec){["status","payStatus","price","currency","days","receiptImage","payRequestedAt","paidAt"].forEach(function(k){
     if(rec[k]!==undefined)mine[k]=rec[k];});
    store.set("myAdRequest",mine);}
  }
  function chips(name,opts,sel){return '<div class="choice-row" data-choice="'+name+'">'+opts.map(function(o){
   return '<button type="button" class="choice'+(String(o[0])===String(sel)?' selected':'')+'" data-val="'+esc(o[0])+'">'+esc(o[1])+'</button>';}).join("")+'</div>';}
  function priceFor(days){return Math.round(base.price*days/base.days);}
  function curLabel(v){return (!v||v==="SAR"||v==="ر.س")?"ر.س":v;}
  function slotLabel(v){return {"home-banner":"الرئيسية","sponsored-card":"بطاقة مموّلة","country":"صفحة الدولة","offers":"العروض"}[v]||"الرئيسية";}
  function amountOf(req){return +req.price>0?+req.price:priceFor(+req.days||30);}
  function persistMine(){
   var all=store.get("admin:ads",[]);
   var i=all.findIndex(function(a){return a.id===mine.id;});
   if(i===-1)all.unshift(mine);else all[i]=Object.assign({},all[i],mine);
   store.set("admin:ads",all);store.set("myAdRequest",mine);
  }
  function previewHTML(req){
   return '<div class="ad-preview"><span class="ad-label">'+esc(t("adLabel"))+'</span>'+
   (req.image?'<img class="ad-img" src="'+esc(req.image)+'" alt="" onerror="this.remove()">':"")+
   '<b>'+esc(req.title||"")+'</b><p>'+esc(req.company||"")+'</p>'+
   '<p class="muted small">'+esc(req.days||30)+' يوم · '+esc(amountOf(req))+' '+esc(curLabel(req.currency||base.currency))+
   ' · '+slotLabel(req.slot)+' · واتساب <span dir="ltr">'+esc(req.whatsapp||"")+'</span></p></div>';
  }
  function honestyHTML(){
   return '<p class="muted small ad-honesty">تنبيه صغير: حالة طلبك وصورة الحوالة تُحفظ على هذا الجهاز نفسه، فتابع طلبك من الجهاز نفسه.</p>';
  }
  function uploadHTML(label){
   return '<label class="receipt-upload"><span>'+label+'</span>'+
   '<input type="file" id="receiptFile" accept="image/*"></label>';
  }
  function statusHTML(req){
   var st=req.status||"pending", pay=req.payStatus||"pending";
   var badge, body="";
   if(st==="rejected"){
    badge='<span class="ad-status-badge bad">✕ رُفض الطلب</span>';
    body='<p class="notice">نعتذر، لم يُعتمد طلبك هذه المرة. يمكنك إرسال طلب جديد ببيانات أو صورة أوضح.</p>';
   }else if(st==="stopped"){
    badge='<span class="ad-status-badge bad">⏸ إعلانك موقوف</span>';
    body='<p class="notice">أوقف المسؤول إعلانك مؤقتاً. تواصل معنا عبر واتساب للاستفسار.</p>';
   }else if(st==="approved"&&pay==="paid"){
    badge='<span class="ad-status-badge good">✅ مدفوع — إعلانك فعال</span>';
    body='<p class="notice">تم تأكيد استلام الحوالة، وإعلانك فعال الآن. شكراً لثقتك 🌹</p>'+
     (req.receiptImage?'<img class="receipt-thumb" src="'+esc(req.receiptImage)+'" alt="صورة الحوالة">':"");
   }else if(st==="approved"&&pay==="receipt_sent"){
    badge='<span class="ad-status-badge wait">🧾 أُرسلت الحوالة — بانتظار تأكيد المسؤول</span>';
    body='<p class="notice">وصلت صورة حوالتك. يراجعها المسؤول ويؤكد الاستلام، ثم يصبح إعلانك فعالاً.</p>'+
     (req.receiptImage?'<img class="receipt-thumb" src="'+esc(req.receiptImage)+'" alt="صورة الحوالة المرسلة">':"")+
     uploadHTML("📷 استبدال صورة الحوالة");
   }else if(st==="approved"&&pay==="requested"){
    badge='<span class="ad-status-badge pay">✓ اعتُمد إعلانك — خطوة الدفع 💳</span>';
    body='<div class="pay-step"><h3>💳 خطوة الدفع</h3>'+
     '<p class="pay-amount">'+esc(amountOf(req))+' <small>'+esc(curLabel(req.currency||base.currency))+'</small></p>'+
     '<p class="muted">المدة: <b>'+esc(req.days||30)+' يوم</b> · الموضع: <b>'+slotLabel(req.slot)+'</b></p>'+
     '<ol class="pay-steps"><li>حوّل المبلغ إلى الحساب الذي أرسله لك المسؤول عبر واتساب.</li>'+
     '<li>صوّر إيصال/شاشة الحوالة.</li><li>ارفع الصورة هنا، وسنفعّل إعلانك فور تأكيد الاستلام.</li></ol>'+
     uploadHTML("📷 ارفع صورة الحوالة")+'</div>';
   }else if(st==="approved"){
    badge='<span class="ad-status-badge wait">✓ اعتُمد إعلانك — بانتظار طلب الدفع</span>';
    body='<p class="notice">اعتُمد طلبك. سيطلب المسؤول الدفع ('+esc(amountOf(req))+' '+esc(curLabel(req.currency||base.currency))+
     ' لمدة '+esc(req.days||30)+' يوم) عبر واتساب، وستظهر هنا خطوة رفع صورة الحوالة.</p>';
   }else{
    badge='<span class="ad-status-badge wait">⏳ قيد مراجعة الطلب</span>';
    body='<p class="notice">وصل طلبك للمسؤول جاهزاً. نراجعه ونتواصل معك، ولا يظهر الإعلان إلا بعد الاعتماد وتأكيد الدفع.</p>';
   }
   return '<div class="ad-status">'+badge+
   (st==="pending"?'<button class="btn secondary ad-edit-btn" type="button" id="adEditBtn">✏️ تعديل</button>':"")+'</div>'+
   previewHTML(req)+body+honestyHTML()+
   '<button class="btn secondary" type="button" id="adNewBtn">طلب جديد</button>';
  }
  function formHTML(req){
   req=req||{};
   return '<ol class="ad-steps"><li>المدة</li><li>الموضع</li><li>المتطلبات</li><li>إرسال</li></ol>'+
   '<h3>١ · مدة الاشتراك</h3>'+
   chips("days",[["7","أسبوع · "+priceFor(7)],["30","شهر · "+priceFor(30)],["90","٣ أشهر · "+priceFor(90)],["365","سنة · "+priceFor(365)]],req.days||"30")+
   '<p class="muted small">الأسعار بـ'+esc(curLabel(base.currency))+' تجريبية، والدفع بعد الاعتماد.</p>'+
   '<h3>٢ · موضع الإعلان</h3>'+
   chips("slot",[["home-banner","الرئيسية"],["sponsored-card","بطاقة مموّلة"],["country","صفحة الدولة"],["offers","العروض"]],req.slot||"home-banner")+
   '<form id="adRequestForm" class="comment-form"><h3>٣ · المتطلبات</h3>'+
   '<ul class="ad-reqs"><li>اسم المتجر/الشركة *</li><li>رقم واتساب للتواصل *</li>'+
   '<li>عنوان الإعلان *</li><li>صورة أو شعار (اختياري)</li><li>رابط المتجر (اختياري)</li></ul>'+
   '<input name="company" placeholder="اسم المتجر/الشركة *" required value="'+esc(req.company||"")+'">'+
   '<input name="whatsapp" placeholder="جوال واتساب *" type="tel" required value="'+esc(req.whatsapp||"")+'">'+
   '<input name="title" placeholder="عنوان الإعلان *" required value="'+esc(req.title||"")+'">'+
   '<input name="image" placeholder="رابط صورة/شعار (اختياري)" type="url" value="'+esc(req.image||"")+'">'+
   '<input name="url" placeholder="رابط المتجر (اختياري)" type="url" value="'+esc(req.url||"")+'">'+
   '<details class="ad-more"><summary>إضافي (اختياري)</summary>'+
   '<input name="city" placeholder="المدينة" value="'+esc(req.city||"")+'">'+
   '<textarea name="text" placeholder="نص الإعلان" rows="2">'+esc(req.text||"")+'</textarea></details>'+
   '<div class="ad-preview"><span class="ad-label">'+esc(t("adLabel"))+'</span><b id="adPrevTitle">'+esc(req.title||"عنوان إعلانك")+'</b><p id="adPrevCompany">'+esc(req.company||"اسم متجرك")+'</p><span class="action-btn">اعرف أكثر</span></div>'+
   '<button class="btn ad-submit" type="submit">'+(req.id?"حفظ التعديل وإعادة الإرسال":"٤ · إرسال الطلب")+'</button>'+
   '<p class="notice">يصل طلبك إلينا جاهزاً، ولا يظهر إلا بعد الاعتماد وتأكيد الدفع.</p>'+honestyHTML()+'</form>';
  }
  function saveReceipt(file){
   if(!file)return;
   if(!/^image\//.test(file.type||"")){toast("اختر صورة الحوالة (صورة فقط).");return;}
   var url=URL.createObjectURL(file), img=new Image();
   img.onload=function(){
    try{
     var max=900, sc=Math.min(1,max/Math.max(img.width,img.height));
     var cv=document.createElement("canvas");
     cv.width=Math.max(1,Math.round(img.width*sc));cv.height=Math.max(1,Math.round(img.height*sc));
     cv.getContext("2d").drawImage(img,0,0,cv.width,cv.height);
     mine.receiptImage=cv.toDataURL("image/jpeg",0.82);
     mine.payStatus="receipt_sent";mine.receiptAt=new Date().toISOString();
     persistMine();
     toast("🧾 أُرسلت الحوالة — بانتظار تأكيد المسؤول.");
     showStatus();
    }catch(e){toast("تعذّر حفظ الصورة على هذا الجهاز — جرّب صورة أصغر.");}
    URL.revokeObjectURL(url);
   };
   img.onerror=function(){URL.revokeObjectURL(url);toast("تعذّرت قراءة الصورة — جرّب صورة أخرى.");};
   img.src=url;
  }
  function showStatus(){
   $("#advPanel").innerHTML=statusHTML(mine);
   var eb=$("#adEditBtn"); if(eb)eb.addEventListener("click",function(){showForm(mine);});
   $("#adNewBtn").addEventListener("click",function(){showForm(null);});
   var rf=$("#receiptFile");
   if(rf)rf.addEventListener("change",function(){saveReceipt(rf.files&&rf.files[0]);});
  }
  function showForm(req){
   $("#advPanel").innerHTML=formHTML(req);
   var chosen={days:String((req&&req.days)||"30"),slot:(req&&req.slot)||"home-banner"};
   document.querySelectorAll("[data-choice]").forEach(function(row){
    row.querySelectorAll(".choice").forEach(function(b){b.addEventListener("click",function(){
     row.querySelectorAll(".choice").forEach(function(x){x.classList.remove("selected");});
     b.classList.add("selected");chosen[row.dataset.choice]=b.dataset.val;});});
   });
   var form=$("#adRequestForm");
   form.addEventListener("input",function(){
    $("#adPrevTitle").textContent=form.title.value||"عنوان إعلانك";
    $("#adPrevCompany").textContent=form.company.value||"اسم متجرك";});
   form.addEventListener("submit",function(e){e.preventDefault();
    var fd=new FormData(form);var out={};
    fd.forEach(function(v,k){out[k]=String(v).trim();});
    if(!out.company||!out.whatsapp||!out.title){toast("أكمل المتطلبات الأساسية: الاسم والواتساب والعنوان.");return;}
    Object.assign(out,chosen);
    out.package=base.id;out.price=priceFor(+chosen.days);out.currency=base.currency||"SAR";
    out.country=state.country||"";out.id=(req&&req.id)||("ad-req-"+Date.now());
    out.status="pending";out.payStatus="pending";out.date=new Date().toISOString();
    delete out.receiptImage;
    mine=out;persistMine();
    toast("وصل طلبك للمسؤول — قيد مراجعة الطلب.");
    showStatus();});
  }
  if(mine&&mine.id)showStatus();else showForm(null);
 });
}
function renderHome(app) {
  var countries = (state.index && state.index.countries) || [];
  if (!state.country || !countryMeta(state.country)) {
    var first = countries.filter(function (c) { return c.available !== false; })[0] || countries[0];
    state.country = first ? first.code : null;
    if (state.country) store.set("country", state.country);
  }
  applyChrome();
  app.innerHTML = '<div class="loading"><img src="icons/icon.svg" alt="" width="64" height="64"><p>' + t("loading") + "</p></div>";
  if (!state.country) { app.innerHTML = '<div class="empty">' + t("loadError") + "</div>"; return; }
  loadPack(state.country).then(function (pack) {
    if (current().view !== "home") return;
    var slides = heroSlides(pack);
    if (state.section && state.section !== "regions") validateFilters(pack);
    var cats = sectionCategories(pack);
    if (state.tab === "offers") state.tab = "landmarks";

    var meta0 = countryMeta(state.country) || pack;
    if (!state.section) {
      var counts0 = meta0.counts || {};
      /* لوحة الأقسام المعتمدة: أربعة أزرار دائرية كبيرة بأيقونات خطية،
         الاسم أسفل كل أيقونة، باتجاه عربي من اليمين */
      var SEC_ICON = {
        landmarks: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10a8 6.5 0 0 1 16 0"/><path d="M12 3.5v.01M3 10h18M5 10v8M9 10v8M15 10v8M19 10v8M3.5 18h17M3 21h18"/></svg>',
        hotels: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 21V5.5A1.5 1.5 0 0 1 6.5 4h7A1.5 1.5 0 0 1 15 5.5V21M3 21h18M15 10h2.5A1.5 1.5 0 0 1 19 11.5V21"/><path d="M8 7.5h.01M11.5 7.5h.01M8 11h.01M11.5 11h.01M10 21v-3.5h3V21"/></svg>',
        restaurants: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 7.5a8 8 0 0 1 8 8H4a8 8 0 0 1 8-8z"/><path d="M12 7.5V6M10.8 5h2.4M2.5 19.5h19M5 21.5h14"/></svg>',
        offers: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12.6 3.5H5a1.5 1.5 0 0 0-1.5 1.5v7.6a2 2 0 0 0 .6 1.4l7.5 7.5a2 2 0 0 0 2.8 0l6-6a2 2 0 0 0 0-2.8l-7.5-7.5a2 2 0 0 0-1.3-.7z"/><path d="M8 8h.01M9.5 15.5l5-5M10 11h.01M14.5 15.5h.01"/></svg>'
      };
      function secCard(id, label) {
        return '<button class="sec-card sec-' + id + '" data-section="' + id + '" aria-label="' + esc(label) + '">' +
          '<span class="sec-ico" aria-hidden="true">' + SEC_ICON[id] + '</span><b>' + esc(label) + '</b></button>';
      }
      app.innerHTML =
        heroHTML(slides) +
        locBannerHTML() + '<div id="adSlot"></div>' + nearSectionHTML(pack) +
        '<section class="current-country">' + flagHTML(meta0, "flag-card") +
        '<div class="grow">' + countryNamesHTML(meta0) + '</div>' +
        '<div class="current-country-actions"><button class="action-btn" data-view-country>' + t("viewCountry") + '</button>' +
        changeCountryBtnHTML() + '</div></section>' +
        '<div class="search-row"><label class="search-box">' + ICON.search +
        '<input id="quickSearch" type="search" placeholder="' + esc(t("search")) + '"></label>' +
        /* «حدد موقعي» مرة واحدة في الشاشة: إن ظهرت بطاقة الموقع فهي صاحبة الزر */
        (locBannerVisible() ? "" : '<button id="locateBtn" class="locate-btn' + (state.pos ? " on" : "") + '">' + ICON.target + t("locate") + "</button>") + "</div>" +
        '<div id="homeSearchResults" aria-live="polite"></div>' +
        '<nav class="sec-grid" aria-label="' + esc(t("menu")) + '">' +
        secCard("landmarks", t("landmarks")) +
        secCard("hotels", t("hotels")) +
        secCard("restaurants", t("restaurants")) +
        secCard("offers", t("offersBtn")) +
        '</nav>' +
        '<p class="footer-note">' + t("app") + " · " + t("version") + " " + esc(CFG.version || "") +
        ' · <a href="privacy.html">' + t("privacy") + "</a></p>";
      startHero(slides);
      loadAds().then(function (data) {
        var slot = $("#adSlot", app);
        var ads = liveAds(data.ads, pack.code, "home-banner").slice(0, 1);
        if (slot && ads.length) { slot.innerHTML = '<section class="section">' + ads.map(adHTML).join("") + "</section>"; wireAds(slot, ads); }
      });
      loadOffers().then(function (all) {
        var n = visitorOffersCode() ? activeOffers(all, visitorOffersCode()).length : 0;
        if (geoOffersCode()) maybeOfferReminder(all, geoOffersCode());
        var card = $('[data-section="offers"]', app);
        if (card && n) card.insertAdjacentHTML("beforeend", '<small class="sec-badge">' + n + "</small>");
      });
      wireChangeCountry(app);
      wireNear(app);
      $("[data-view-country]", app).addEventListener("click", function () { nav({ view: "country", code: state.country }); });
      app.querySelectorAll("[data-section]").forEach(function (b) {
        b.addEventListener("click", function () {
          var id = b.dataset.section;
          if (id === "offers") { openOffers(); return; }
          if (id === "plans") { nav({ view: "plans" }); return; }
          openSection(id);
        });
      });
      /* بحث الرئيسية حيّ أثناء الكتابة: نتائج فورية من كل أقسام الدولة الحالية */
      var qs = $("#quickSearch", app), qsTimer = null;
      function runHomeSearch() {
        var box = $("#homeSearchResults", app); if (!box) return;
        var q = qs.value.trim();
        if (q.length < 2) { box.innerHTML = ""; return; }
        var hits = searchPack(pack, q, 12);
        box.innerHTML = '<div class="section-head"><h2>' + esc(resultsLabel(hits.length)) + " · " + esc(nameOf(meta0)) + "</h2></div>" +
          (hits.length ? '<div class="grid">' + hits.map(function (pl) { return cardHTML(pl, pack.code); }).join("") + "</div>"
                       : '<div class="empty"><p>' + t("noResults") + "</p></div>");
        wireCards(box);
      }
      qs.addEventListener("input", function () { clearTimeout(qsTimer); qsTimer = setTimeout(runHomeSearch, 160); });
      qs.addEventListener("keydown", function (e) {
        if (e.key !== "Enter") return;
        e.preventDefault(); clearTimeout(qsTimer); runHomeSearch();
        var box = $("#homeSearchResults", app);
        if (box && box.innerHTML) box.scrollIntoView({ behavior: "smooth", block: "start" });
      });
      var homeLocate = $("#locateBtn", app);
      if (homeLocate) homeLocate.addEventListener("click", function () { locate(false); });
      var la = $("#locAskBtn", app); if (la) la.addEventListener("click", function () { locate(false); });
      var ll = $("#locLaterBtn", app); if (ll) ll.addEventListener("click", function () { store.set("locAsked", true); render(); });
      var lm = $("#locManualBtn", app); if (lm) lm.addEventListener("click", function () { openSheet(); });
      return;
    }

    var list = filteredPlaces(pack);
    var meta = countryMeta(state.country) || pack;
    var counts = meta.counts || {};
    app.innerHTML =
      heroHTML(slides) +
      locBannerHTML() + '<div id="adSlot"></div>' + nearSectionHTML(pack) +
      /* داخل الدولة: علم/اسم الدولة الحالية فقط، بلا بطاقات دول أخرى؛
         قائمة الدول لا تظهر إلا بضغط «تغيير الدولة» */
      '<section class="current-country" aria-label="' + esc(t("currentCountry") + ": " + nameOf(meta)) + '">' +
      flagHTML(meta, "flag-card") +
      '<div class="grow">' + countryNamesHTML(meta) +
      (taglineOf(meta) ? '<span class="tag">' + esc(taglineOf(meta)) + "</span>" : "") +
      '<span class="counts">' +
      (counts.landmarks != null ? "<span>" + counts.landmarks + " " + t("landmarks") + "</span>" : "") +
      (counts.hotels != null ? "<span>" + counts.hotels + " " + t("hotels") + "</span>" : "") +
      (counts.regions != null ? "<span>" + counts.regions + " " + t("regions") + "</span>" : "") +
      "</span></div>" +
      '<div class="current-country-actions">' +
      '<button class="action-btn" data-view-country>' + t("viewCountry") + "</button>" +
      '<button class="action-btn offers-open-btn" data-open-offers aria-haspopup="dialog">🎁 ' + t("offersBtn") + ' <span class="offers-count" id="offersCount"></span></button>' +
      changeCountryBtnHTML() + "</div></section>" +
      '<div class="section-head"><h2>' +
      esc(state.section === "regions" ? t("regions") : t(state.tab)) + ' · ' + esc(nameOf(meta)) + '</h2></div>' +
      (state.section === "regions" ?
        '<div class="grid">' + (pack.regions || []).map(function (r) {
          var inRegion = function (tab) {
            return sectionPlaces(pack, tab).filter(function (pl) { return pl.region === r.name; }).length;
          };
          var parts = [["landmarks", inRegion("landmarks")], ["hotels", inRegion("hotels")],
            ["restaurants", inRegion("restaurants")]]
            .filter(function (x) { return x[1]; })
            .map(function (x) { return x[1] + " " + t(x[0]); });
          return '<button class="region-card" data-region="' + esc(r.name) + '"><b>' + esc(nameOf(r)) + '</b>' +
            (r.capital ? '<small>' + esc(capitalOf(r)) + '</small>' : '') +
            '<small>' + esc(parts.join(" · ") || resultsLabel(0)) + '</small></button>';
        }).join("") + '</div>' :
      '<section class="tools"><div class="tabs" role="tablist">' +
      '<button data-tab="landmarks" class="' + (state.tab === "landmarks" ? "selected" : "") + '">' + t("landmarks") + "</button>" +
      '<button data-tab="hotels" class="' + (state.tab === "hotels" ? "selected" : "") + '">' + t("hotels") + "</button>" +
      '<button data-tab="restaurants" class="' + (state.tab === "restaurants" ? "selected" : "") + '">' + t("restaurants") + "</button>" +
      "</div>" +
      '<div class="search-row"><label class="search-box">' + ICON.search +
      '<input id="searchInput" type="search" placeholder="' + esc(t("search")) + '" value="' + esc(state.query) + '"></label>' +
      (locBannerVisible() ? "" : '<button id="locateBtn" class="locate-btn' + (state.pos ? " on" : "") + '">' + ICON.target + t("locate") + "</button>") + "</div>" +
      '<div class="filter-row">' +
      '<select id="regionSel" aria-label="' + esc(t("allRegions")) + '"><option value="">' + t("allRegions") + "</option>" +
      (pack.regions || []).map(function (r) {
        var n = sectionPlaces(pack).filter(function (pl) {
          return pl.region === r.name && (!state.category || pl.category === state.category);
        }).length;
        return '<option' + (state.region === r.name ? " selected" : "") + (n ? "" : " disabled") + ' value="' + esc(r.name) + '">' +
          esc(nameOf(r)) + " (" + n + ")</option>";
      }).join("") + "</select>" +
      '<select id="catSel" aria-label="' + esc(t("allCats")) + '"><option value="">' + t("allCats") + "</option>" +
      cats.map(function (c) {
        var n = sectionPlaces(pack).filter(function (pl) {
          return categoryGroupOf(pl) === c && (!state.region || pl.region === state.region);
        }).length;
        return '<option' + (state.category === c ? " selected" : "") + ' value="' + esc(c) + '">' +
          esc(categoryLabel(c)) + " (" + n + ")</option>";
      }).join("") + "</select>" +
      '<select id="sortSel">' +
      '<option value="featured"' + (state.sort === "featured" ? " selected" : "") + ">" + t("sortFeatured") + "</option>" +
      '<option value="nearest"' + (state.sort === "nearest" ? " selected" : "") + ">" + t("sortNearest") + "</option>" +
      '<option value="name"' + (state.sort === "name" ? " selected" : "") + ">" + t("sortName") + "</option></select></div>" +
      '<p class="result-line"><b>' + resultsLabel(list.length) + " / " + sectionPlaces(pack).length + "</b> · " +
      esc(t(state.tab)) + " · " + esc(nameOf(pack)) +
      (state.region ? " · " + esc(regionNameOf(pack, state.region)) : "") +
      (state.category ? " · " + esc(categoryLabel(state.category)) : "") +
      (state.query.trim() ? " · «" + esc(state.query.trim()) + "»" : "") +
      (hasActiveFilters() ? ' <button type="button" class="clear-filters-btn" data-clear-filters>✕ ' +
        esc(clearFiltersLabel()) + "</button>" : "") + "</p></section>" +
      (list.length ? '<div class="grid">' + list.map(function (p) { return cardHTML(p, pack.code); }).join("") + "</div>"
                   : '<div class="empty"><p>' + (state.tab === "restaurants" && !(pack.restaurants || []).length && !hasActiveFilters() ? t("noRestaurants") : t("noResults")) + "</p>" +
                     (hasActiveFilters() ? '<p style="margin-top:12px"><button type="button" class="btn" data-clear-filters>' +
                       esc(clearFiltersLabel()) + "</button></p>" : "") + "</div>") +
      (state.query.trim() ? '<p style="margin-top:14px;text-align:center"><button class="action-btn" id="suggestBtn">' + ICON.plus + t("suggestPlace") + "</button></p>" : "")) +
      '<p class="footer-note">' + t("app") + " · " + t("version") + " " + esc(CFG.version || "1.0.0") +
      ' · <a href="privacy.html">' + t("privacy") + "</a></p>";
    startHero(slides);
    loadAds().then(function (data) {
      var slot = $("#adSlot", app);
      var ads = liveAds(data.ads, pack.code, "home-banner").slice(0, 1);
      if (slot && ads.length) { slot.innerHTML = '<section class="section">' + ads.map(adHTML).join("") + "</section>"; wireAds(slot, ads); }
    });
    wireChangeCountry(app);
    var ob=$("[data-open-offers]", app); if(ob) ob.addEventListener("click", openOffers);
    loadOffers().then(function(all){var n=visitorOffersCode()?activeOffers(all,visitorOffersCode()).length:0;var el=$("#offersCount",app);if(el)el.textContent=n?("("+n+")"):"";});
    $("[data-view-country]", app).addEventListener("click", function () { nav({ view: "country", code: state.country }); });
    app.querySelectorAll("[data-region]").forEach(function (b) {
      b.addEventListener("click", function () { nav({ view: "region", code: state.country, region: b.dataset.region }); });
    });
    app.querySelectorAll("[data-tab]").forEach(function (b) {
      b.addEventListener("click", function () { openSection(b.dataset.tab); });
    });
    var si = $("#searchInput", app);
    if (si) si.addEventListener("input", function () {
      state.query = si.value;
      var pos = si.selectionStart;
      renderHomeKeepFocus(pos);
    });
    var _rs=$("#regionSel", app); if(_rs) _rs.addEventListener("change", function (e) { state.region = e.target.value; render(); });
    var _cs=$("#catSel", app); if(_cs) _cs.addEventListener("change", function (e) { state.category = e.target.value; render(); });
    app.querySelectorAll("[data-clear-filters]").forEach(function (b) {
      b.addEventListener("click", function () { clearFilters(); render(); });
    });
    var _ss=$("#sortSel", app); if(_ss) _ss.addEventListener("change", function (e) {
      state.sort = e.target.value;
      if (state.sort === "nearest" && !state.pos) locate(true); else render();
    });
    var _lb=$("#locateBtn", app); if(_lb) _lb.addEventListener("click", function () { locate(false); });
    var locAskBtn = $("#locAskBtn", app);
    if (locAskBtn) locAskBtn.addEventListener("click", function () { locate(false); });
    var locLaterBtn = $("#locLaterBtn", app);
    if (locLaterBtn) locLaterBtn.addEventListener("click", function () { store.set("locAsked", true); render(); });
    var locManualBtn = $("#locManualBtn", app);
    if (locManualBtn) locManualBtn.addEventListener("click", function () { openSheet(); });
    wireNear(app);
    wireCards(app);
    if (pendingSectionScroll) {
      pendingSectionScroll = false;
      var head = $(".section-head", app);
      if (head) requestAnimationFrame(function () { head.scrollIntoView({ behavior: "smooth", block: "start" }); });
    }
    var suggestBtn = $("#suggestBtn", app);
    if (suggestBtn) suggestBtn.addEventListener("click", function () { openSuggestSheet(); });
  }).catch(function () {
    app.innerHTML = '<div class="empty"><p>' + t("loadError") + '</p><p style="margin-top:12px"><button class="btn" id="retryBtn">' + t("retry") + "</button></p></div>";
    $("#retryBtn").addEventListener("click", render);
  });
}
function openSuggestSheet() {
  /* الاقتراح للدولة الحالية فقط: علمها واسمها، بلا قائمة دول أخرى */
  var cur = state.country && countryMeta(state.country);
  $("#sheet").innerHTML = '<div class="grab"></div><h2>' + t("suggestTitle") + "</h2>" +
    '<form id="suggestForm" class="comment-form">' +
    '<input name="name" placeholder="' + esc(t("suggestName")) + '" maxlength="80" required value="' + esc(state.query.trim()) + '">' +
    '<input name="city" placeholder="' + esc(t("suggestCity")) + '" maxlength="80">' +
    (cur ? '<p class="suggest-country">' + flagHTML(cur, "flag-mini") + "<span>" +
      esc(t("currentCountry")) + ": <b>" + esc(nameOf(cur)) + "</b></span></p>" : "") +
    '<input type="hidden" name="country" value="' + esc(state.country || "") + '">' +
    '<textarea name="note" rows="3" placeholder="' + esc(t("suggestNote")) + '" maxlength="500"></textarea>' +
    '<button class="btn" type="submit">' + t("suggestSend") + "</button>" +
    '<p class="notice">' + t("pendingReview") + " — " + t("localNote") + "</p></form>";
  $("#sheetWrap").hidden = false;
  $("#suggestForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var fd = new FormData(e.target);
    var all = store.get("suggestions", []);
    all.unshift({
      name: String(fd.get("name") || "").trim(), city: String(fd.get("city") || "").trim(),
      country: String(fd.get("country") || state.country || ""), note: String(fd.get("note") || "").trim(),
      status: "pending", date: new Date().toISOString().slice(0, 10)
    });
    store.set("suggestions", all); closeSheet(); toast(t("suggestSaved"));
  });
}
function downloadJSON(filename, data) {
  var blob = new Blob([JSON.stringify(data, null, 1)], { type: "application/json" });
  var a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = filename;
  document.body.appendChild(a); a.click();
  setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 400);
}
function renderSuggestions(app) {
  var all = store.get("suggestions", []);
  app.innerHTML = '<div class="page-head"><h1>' + t("mySuggestions") + "</h1></div>" +
    (all.length ? '<div class="list-rows">' + all.map(function (sg, i) {
      var meta = countryMeta(sg.country);
      return '<div class="plan-card"><b>' + esc(sg.name) + '</b> <span class="soon">' + t("pendingReview") + "</span>" +
        '<p class="muted small">' + esc([sg.city, meta ? nameOf(meta) : sg.country, sg.date].filter(Boolean).join(" · ")) + "</p>" +
        (sg.note ? "<p>" + esc(sg.note) + "</p>" : "") +
        '<button class="mini-btn" data-del-suggest="' + i + '">' + t("remove") + "</button></div>";
    }).join("") + "</div>" : '<div class="empty">' + t("emptySuggest") + "</div>") +
    '<p style="margin-top:16px;display:flex;gap:8px;flex-wrap:wrap">' +
    '<button class="btn" id="suggestNewBtn">' + ICON.plus + t("suggestPlace") + "</button>" +
    (all.length ? '<button class="btn secondary" id="suggestExportBtn">' + t("exportJson") + "</button>" : "") + "</p>";
  $("#suggestNewBtn").addEventListener("click", openSuggestSheet);
  var ex = $("#suggestExportBtn");
  if (ex) ex.addEventListener("click", function () { downloadJSON("rahhal-suggestions.json", store.get("suggestions", [])); });
  app.querySelectorAll("[data-del-suggest]").forEach(function (b) {
    b.addEventListener("click", function () {
      var list = store.get("suggestions", []); list.splice(+b.dataset.delSuggest, 1);
      store.set("suggestions", list); render();
    });
  });
}
var searchTimer = null;
function renderHomeKeepFocus(pos) {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(function () {
    render();
    var si = $("#searchInput");
    if (si) { si.focus(); try { si.setSelectionRange(pos, pos); } catch (e) { logWarn("search caret restore", e); } }
  }, 220);
}
/* ---------- موقع الزائر: تحديد الدولة على الجهاز فقط ----------
   المضلعات المبسطة في data/country-geo.json (Natural Earth) تُحمّل كسولاً
   عند أول تحديد موقع؛ الإحداثيات لا تغادر الجهاز ولا تُرسل لأي خادم. */
var geoDataPromise = null;
function loadGeo() {
  if (!geoDataPromise) {
    geoDataPromise = fetch("data/country-geo.json").then(function (r) {
      if (!r.ok) throw new Error("geo " + r.status);
      return r.json();
    }).catch(function (e) { logWarn("loadGeo failed; country detection off", e); geoDataPromise = null; return { polys: {}, points: {} }; });
  }
  return geoDataPromise;
}
function countryAny(code) {
  var all = ((state.index && state.index.countries) || []).concat((state.index && state.index.comingSoon) || []);
  return all.filter(function (c) { return c.code === code; })[0] || null;
}
function pointInRing(lat, lng, ring) {
  var inside = false;
  for (var i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    var xi = ring[i][0], yi = ring[i][1], xj = ring[j][0], yj = ring[j][1];
    if (((yi > lat) !== (yj > lat)) && (lng < (xj - xi) * (lat - yi) / (yj - yi) + xi)) inside = !inside;
  }
  return inside;
}
/* فك ترميز الحدود: v2 حلقات مسطحة بدلتا سنتيدرجة [lng,lat,dlng,dlat...]،
   والصيغة القديمة [[lng,lat],...] مدعومة. points: [[lat,lng,نصف قطر كم]].
   تُحسب صناديق الإحاطة مرة واحدة لفرز الجيوب الصغيرة وتسريع البحث. */
function decodeGeo(geo) {
  if (!geo || geo._dec) return geo && geo._dec;
  var polys = {}, bbox = {};
  Object.keys(geo.polys || {}).forEach(function (code) {
    var rings = (geo.polys[code] || []).map(function (ring) {
      if (!ring.length || typeof ring[0] !== "number") return ring;
      var pts = [], x = 0, y = 0;
      for (var i = 0; i + 1 < ring.length; i += 2) {
        x += ring[i]; y += ring[i + 1];
        pts.push([x / 100, y / 100]);
      }
      return pts;
    }).filter(function (r) { return r.length >= 4; });
    if (!rings.length) return;
    polys[code] = rings;
    var x0 = 999, y0 = 999, x1 = -999, y1 = -999;
    rings.forEach(function (r) { r.forEach(function (pt) {
      if (pt[0] < x0) x0 = pt[0]; if (pt[0] > x1) x1 = pt[0];
      if (pt[1] < y0) y0 = pt[1]; if (pt[1] > y1) y1 = pt[1];
    }); });
    bbox[code] = [x0, y0, x1, y1];
  });
  var points = {};
  Object.keys(geo.points || {}).forEach(function (code) {
    var v = geo.points[code];
    points[code] = (v && typeof v[0] === "number") ? [v] : (v || []);
  });
  var order = Object.keys(polys).sort(function (a, b) {
    return (bbox[a][2] - bbox[a][0]) * (bbox[a][3] - bbox[a][1]) -
           (bbox[b][2] - bbox[b][0]) * (bbox[b][3] - bbox[b][1]);
  });
  geo._dec = { polys: polys, points: points, bbox: bbox, order: order };
  return geo._dec;
}
function segKm(lat, lng, a, b) {
  var kx = 111.32 * Math.cos(lat * Math.PI / 180);
  function xy(pt) {
    var dl = ((pt[0] - lng + 540) % 360) - 180;
    return [dl * kx, (pt[1] - lat) * 110.57];
  }
  var A = xy(a), B = xy(b), dx = B[0] - A[0], dy = B[1] - A[1];
  var tt = (dx * dx + dy * dy) === 0 ? 0 :
    Math.max(0, Math.min(1, -(A[0] * dx + A[1] * dy) / (dx * dx + dy * dy)));
  return Math.hypot(A[0] + tt * dx, A[1] + tt * dy);
}
function edgeKm(lat, lng, rings) {
  var best = 1e9;
  rings.forEach(function (r) {
    for (var i = 0; i + 1 < r.length; i++) {
      var d = segKm(lat, lng, r[i], r[i + 1]);
      if (d < best) best = d;
    }
  });
  return best;
}
/* كشف الدولة: ١) مناطق نقطية للدول الصغيرة/الجزر المفقودة أولاً (الفاتيكان
   وموناكو وسان مارينو داخل مضلعات جيرانها)، ٢) احتواء المضلع (جيب صغير
   يسبق الكبير، وعند تداخل حدودي متقارب الأعمق داخلاً)، ٣) أقرب حد ضمن
   25 كم للسواحل والجزر التي تقصّها المضلعات المبسطة. فلسطين تشمل القدس
   ولا وجود لـil في البيانات. */
function detectCountry(lat, lng, geo) {
  if (!validCoords({ lat: lat, lng: lng })) return null;
  var dec = decodeGeo(geo || {});
  if (!dec) return null;
  var best = null, bestRatio = 9;
  Object.keys(dec.points).forEach(function (code) {
    dec.points[code].forEach(function (z) {
      var km = haversine(lat, lng, z[0], z[1]);
      if (km <= z[2] && km / z[2] < bestRatio) { best = code; bestRatio = km / z[2]; }
    });
  });
  if (best) return best;
  var hits = dec.order.filter(function (code) {
    var b = dec.bbox[code];
    return lng >= b[0] && lng <= b[2] && lat >= b[1] && lat <= b[3] &&
      dec.polys[code].some(function (r) { return pointInRing(lat, lng, r); });
  });
  if (hits.length === 1) return hits[0];
  if (hits.length > 1) {
    function area(c) { var b = dec.bbox[c]; return (b[2] - b[0]) * (b[3] - b[1]); }
    if (area(hits[0]) * 20 < area(hits[1])) return hits[0];
    return hits.reduce(function (a, c) {
      return edgeKm(lat, lng, dec.polys[c]) > edgeKm(lat, lng, dec.polys[a]) ? c : a;
    });
  }
  var near = null, nearKm = 25;
  dec.order.forEach(function (code) {
    var b = dec.bbox[code];
    if (lng < b[0] - 0.35 || lng > b[2] + 0.35 || lat < b[1] - 0.3 || lat > b[3] + 0.3) return;
    var d = edgeKm(lat, lng, dec.polys[code]);
    if (d < nearKm) { nearKm = d; near = code; }
  });
  return near;
}
function applyPosition(lat, lng, accuracy) {
  if (!validCoords({ lat: lat, lng: lng })) { toast(t("locUnknown")); return Promise.resolve(null); }
  state.pos = { lat: lat, lng: lng };
  state.posAccuracy = (accuracy != null && isFinite(accuracy) && accuracy > 0) ? accuracy : null;
  state.posAt = Date.now();
  state.locDenied = false;
  store.set("locAsked", true);
  return loadGeo().then(function (geo) {
    var code = detectCountry(lat, lng, geo);
    var lowAcc = state.posAccuracy && state.posAccuracy > 25000;
    /* دقة أضعف من 25 كم: لا تبديل دولة ولا عروض على تخمين */
    state.geoCountry = lowAcc ? null : code;
    var meta = code && countryAny(code);
    if (lowAcc) {
      toast(geoText("locApprox"));
    } else if (code && countryMeta(code)) {
      if (state.country !== code) {
        state.country = code; store.set("country", code);
        state.region = ""; state.category = ""; state.query = ""; state.section = null;
      }
      toast(t("youAreIn") + " " + nameOf(meta));
    } else if (code) {
      /* دولة الزائر قادمة: رسالة عامة بلا اسمها، وتبقى الدولة الحالية معروضة */
      toast(t("locComing"));
    } else {
      toast(t("locUnknown"));
    }
    applyChrome();
    syncMyProfile();
    if (current().view !== "home") stack = [{ view: "home" }];
    render();
    return state.geoCountry;
  });
}
window.__rahhalSetPos = applyPosition; /* خطاف اختبار بمحاكاة المواقع */
function locate(thenRender) {
  if (!navigator.geolocation) {
    state.locDenied = true; store.set("locAsked", true);
    toast(geoText("locUnavailable")); render(); return;
  }
  navigator.geolocation.getCurrentPosition(function (pos) {
    applyPosition(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy);
  }, function (err) {
    store.set("locAsked", true);
    if (err && err.code === 1) { state.locDenied = true; toast(t("locDenied")); }
    else if (err && err.code === 3) toast(geoText("locTimeout"));
    else toast(geoText("locUnavailable"));
    render();
  }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
}

/* ---------- صفحة دولة ---------- */
function renderCountry(app, code) {
  enterCountry(code);
  app.innerHTML = '<div class="loading"><p>' + t("loading") + "</p></div>";
  loadPack(code).then(function (pack) {
    var meta = countryMeta(code) || {};
    var gallery = countryGallery(pack);
    var counts = meta.counts || {};
    app.innerHTML =
      '<div class="page-head country-head">' + flagHTML(meta.code ? meta : pack, "flag-page") +
      '<span class="grow"><h1>' + esc(nameOf(pack)) + "</h1>" +
      (pack.nameEn && state.lang === "ar" ? '<p class="country-alt">' + esc(pack.nameEn) + "</p>" : "") +
      (pack.capital ? '<p class="muted">' + t("capital") + ": " + esc(capitalOf(pack)) + "</p>" : "") + "</span></div>" +
      '<div class="page-head" style="margin-top:0">' +
      '<div class="chips">' +
      "<span>" + (counts.landmarks != null ? counts.landmarks : (pack.landmarks || []).length) + " " + t("landmarks") + "</span>" +
      "<span>" + (counts.hotels != null ? counts.hotels : (pack.hotels || []).length) + " " + t("hotels") + "</span>" +
      "<span>" + (counts.regions != null ? counts.regions : (pack.regions || []).length) + " " + t("regions") + "</span>" +
      (counts.photos != null ? "<span>" + counts.photos + " " + t("photos") + "</span>" : "") + "</div></div>" +
      (pack.lettersImage ? '<section class="section"><img class="letters-art" src="' + esc(pack.lettersImage) + '" alt="' + esc(nameOf(pack)) + '" loading="lazy" onerror="this.remove()"></section>' : "") +
      (gallery.length ? '<section class="section"><h2>' + t("countryGallery") + "</h2>" + galleryHTML(gallery, nameOf(pack)) + "</section>" : "") +
      (pack.about ? '<section class="panel"><h2>' + t("aboutCountry") + "</h2><p>" + esc(pack.about) + "</p></section>" : "") +
      ((pack.heritage || []).length ?
        '<section class="panel"><h2>' + t("heritage") + "</h2>" +
        pack.heritage.map(function (h) { return "<h3 style=\"margin-top:10px\">" + esc(h.title || "") + "</h3><p>" + esc(h.text || "") + "</p>"; }).join("") + "</section>" : "") +
      '<section class="section"><h2>' + t("regionsCities") + '</h2><div class="region-grid">' +
      (pack.regions || []).map(function (r) {
        var imgs = regionImages(pack, r);
        var n = allPlaces(pack).filter(function (p) { return p.region === r.name; }).length;
        return '<button class="region-card" data-region="' + esc(r.name) + '">' +
          (imgs[0] ? '<img src="' + esc(imgs[0].url) + '" alt="" loading="lazy" style="width:100%;height:86px;object-fit:cover;border-radius:10px;margin-bottom:8px" onerror="this.remove()">' : "") +
          "<b>" + esc(nameOf(r)) + "</b><small>" + esc(regionTaglineOf(r) || capitalOf(r)) +
          (n ? " · " + resultsLabel(n) : "") +
          (imgs.length > 1 ? " · " + imgs.length + " " + t("photos") : "") + "</small></button>";
      }).join("") + "</div></section>" +
      '<div class="actions" style="margin-top:18px"><button class="action-btn" id="countryListenBtn">' + ICON.sound + t("listen") + "</button>" + '<button class="btn" data-explore>' + t("explore") + " " + esc(nameOf(pack)) + "</button>" +
      changeCountryBtnHTML("secondary") + "</div>" +
      sourcesHTML(pack.sources);
    wireGalleries(app); wireChangeCountry(app);
    var clb = $("#countryListenBtn", app);
    if (clb) {
      var countryText = state.lang === "ar" ? [pack.name, pack.about].filter(Boolean).join(". ") : [pack.nameEn || pack.name].join(". ");
      if (pack.audio && pack.audio.ar) {
        warmAudioObj(pack.audio.ar);
        clb.addEventListener("pointerdown", function () { warmAudioObj(pack.audio.ar); }, { passive: true });
      }
      clb.addEventListener("click", function () {
        if (pack.audio && pack.audio.ar) playFileAudio(pack.audio.ar.file, clb, pack.audio.ar, countryText);
        else speak(countryText);
      });
    }
    app.querySelectorAll("[data-region]").forEach(function (b) {
      b.addEventListener("click", function () { nav({ view: "region", code: code, region: b.dataset.region }); });
    });
    $("[data-explore]", app).addEventListener("click", function () {
      state.country = code; store.set("country", code);
      clearFilters(); state.section = null;
      stack = [{ view: "home" }]; render();
    });
  }).catch(function () { app.innerHTML = '<div class="empty">' + t("loadError") + "</div>"; });
}

/* ---------- صفحة منطقة ---------- */
function renderRegion(app, code, regionName) {
  enterCountry(code);
  app.innerHTML = '<div class="loading"><p>' + t("loading") + "</p></div>";
  loadPack(code).then(function (pack) {
    var region = (pack.regions || []).filter(function (r) { return r.name === regionName; })[0] || { name: regionName };
    var gallery = regionImages(pack, region);
    var places = allPlaces(pack).filter(function (p) { return p.region === regionName; });
    var regionGroups = ["landmarks", "hotels", "restaurants"].map(function (tab) {
      return { tab: tab, items: sectionPlaces(pack, tab).filter(function (p) { return p.region === regionName; }) };
    }).filter(function (g) { return g.items.length; });
    app.innerHTML =
      '<div class="page-head"><h1>' + esc(nameOf(region)) + "</h1>" +
      (regionTaglineOf(region) ? '<p class="muted">' + esc(regionTaglineOf(region)) + "</p>" : "") +
      (region.capital ? '<p class="muted">' + t("capital") + ": " + esc(capitalOf(region)) + "</p>" : "") + "</div>" +
      (gallery.length ? '<section class="section"><h2>' + t("regionGallery") + "</h2>" + galleryHTML(gallery, nameOf(region)) + "</section>" : "") +
      (region.about ? '<section class="panel"><p>' + esc(region.about) + "</p></section>" : "") +
      (region.profile ? '<section class="panel"><h2>' + t("profile") + "</h2>" +
        (region.profile.summary ? "<p><b>" + esc(region.profile.summary) + "</b></p>" : "") +
        ["location","climate","terrain","history","economy","aboutEn"].map(function (k) {
          return region.profile[k] && !(k === "aboutEn" && state.lang === "ar") ? "<p>" + esc(region.profile[k]) + "</p>" : "";
        }).join("") +
        ((region.profile.facts || []).length ? '<ul class="facts">' + region.profile.facts.map(function (f) { return "<li>" + esc(f) + "</li>"; }).join("") + "</ul>" : "") +
        ((region.profile.highlights || []).length ? '<div class="chips">' + region.profile.highlights.map(function (h) { return "<span>" + esc(h) + "</span>"; }).join("") + "</div>" : "") +
        "</section>" : "") +
      (region.culture ? '<section class="panel"><h2>' + t("culture") + "</h2>" +
        ["clothing","food"].map(function (k) {
          var c = region.culture[k]; if (!c) return "";
          return "<h3 style=\"margin-top:10px\">" + t(k) + (c.title ? " — " + esc(c.title) : "") + "</h3>" +
            (c.text ? "<p>" + esc(c.text) + "</p>" : "") +
            (c.photo && c.photo.url ? '<img src="' + esc(c.photo.url) + '" alt="" loading="lazy" style="width:100%;max-height:280px;object-fit:cover;border-radius:12px;margin-top:8px" onerror="this.remove()">' +
              (c.photo.author ? '<p class="muted small">' + t("photoBy") + ": " + esc(c.photo.author) + (c.photo.license ? " · " + esc(c.photo.license) : "") + "</p>" : "") : "");
        }).join("") + "</section>" : "") +
      '<section class="section"><h2>' + t("placesInRegion") + " (" + places.length + ")</h2>" +
      (places.length ? regionGroups.map(function (g) {
          return '<h3 class="near-title">' + esc(t(g.tab)) + " (" + g.items.length + ')</h3>' +
            '<div class="grid">' + g.items.map(function (p) { return cardHTML(p, code); }).join("") + "</div>";
        }).join("")
                     : '<div class="empty">' + t("noResults") + "</div>") + "</section>" +
      '<p style="margin-top:16px"><button class="action-btn" id="regionListenBtn">' + ICON.sound + t("listen") + "</button> " + '<button class="action-btn" data-filter-home>' + t("explore") + "</button></p>" +
      sourcesHTML(region.sources && region.sources.length ? region.sources : pack.sources);
    wireGalleries(app); wireCards(app);
    var rlb = $("#regionListenBtn", app);
    if (rlb) {
      var prof = region.profile || {};
      var regionText = state.lang === "ar" ? [region.name, region.about, prof.summary, prof.history].filter(Boolean).join(". ")
                                : [region.nameEn || region.name, prof.aboutEn].filter(Boolean).join(". ");
      if (region.audio && region.audio.ar) {
        warmAudioObj(region.audio.ar);
        rlb.addEventListener("pointerdown", function () { warmAudioObj(region.audio.ar); }, { passive: true });
      }
      rlb.addEventListener("click", function () {
        if (region.audio && region.audio.ar) { playFileAudio(region.audio.ar.file, rlb, region.audio.ar, regionText); return; }
        speak(regionText);
      });
    }
    $("[data-filter-home]", app).addEventListener("click", function () {
      state.country = code; store.set("country", code);
      state.region = regionName; state.category = ""; state.query = "";
      state.section = null; stack = [{ view: "home" }]; openSection("landmarks");
    });
  }).catch(function () { app.innerHTML = '<div class="empty">' + t("loadError") + "</div>"; });
}

/* ---------- صفحة مكان ---------- */
function keyOf(code, id) { return code + ":" + id; }
function toggleList(listName, key) {
  var list = store.get(listName, []);
  var i = list.indexOf(key);
  if (i === -1) list.push(key); else list.splice(i, 1);
  store.set(listName, list);
  return i === -1;
}
/* قلب واحد موحّد: زر «إعجاب» العلوي وزر القلب في لوحة التفاعل المشتركة
   يبدّلان الحالة نفسها (قائمة «أعجبني» المحلية)، وتُزامَن مع القلب المشترك
   عند تسجيل الدخول؛ فلا يبقى عدّاد القلوب صفراً والقائمة تقول 1. */
function setLike(key, on) {
  var list = store.get("likes", []);
  var i = list.indexOf(key);
  if (on && i === -1) list.push(key);
  if (!on && i !== -1) list.splice(i, 1);
  store.set("likes", list);
}
function toggleLike(key) {
  if (AUTH_ON && RahhalAuth.user()) {
    var localOn = store.get("likes", []).indexOf(key) !== -1;
    RahhalAuth.getPlaceSocial(key).then(function (soc) {
      var target = !(localOn || soc.myHeart);
      setLike(key, target);
      toast(target ? t("addedLike") : t("removedLike"));
      if (!!soc.myHeart !== target) return RahhalAuth.toggleHeart(key);
    }).then(render).catch(function (e) { toast(authErr(e)); render(); });
    return;
  }
  toast(toggleList("likes", key) ? t("addedLike") : t("removedLike"));
  render();
}
/* تشكيل أسماء صعبة لنطق TTS فقط، دون تشويه النص المعروض */
var PRONOUNCE = [
  ["جبلة", "جَبَلَة"], ["بعدان", "بَعْدان"], ["التعكر", "التَّعَكُّر"], ["سقطرى", "سُقُطْرى"],
  ["حضرموت", "حَضْرَمَوْت"], ["مأرب", "مَأْرِب"], ["شبوة", "شَبْوَة"], ["أبين", "أَبْيَن"],
  ["ذمار", "ذَمار"], ["المحويت", "المَحْوِيت"], ["زبيد", "زَبِيد"], ["المخا", "المُخا"],
  ["الحديدة", "الحُدَيْدَة"], ["المكلا", "المُكَلَّا"], ["سيئون", "سَيْئُون"], ["تريم", "تَرِيم"],
  ["الغيظة", "الغَيْضَة"], ["رداع", "رَداع"], ["يافع", "يافِع"], ["صنعاء", "صَنْعاء"],
  ["العلا", "العُلا"], ["الدرعية", "الدِّرْعِيَّة"], ["عسير", "عَسِير"], ["أبها", "أَبْها"],
  ["رجال ألمع", "رِجال أَلْمَع"], ["الأحساء", "الأَحْساء"], ["ينبع", "يَنْبُع"], ["خيبر", "خَيْبَر"],
  ["تيماء", "تَيْماء"], ["سكاكا", "سَكاكا"], ["نجران", "نَجْران"], ["جازان", "جازان"],
  ["الباحة", "الباحَة"], ["الطائف", "الطّائِف"], ["فرسان", "فَرَسان"], ["تاروت", "تارُوت"],
  ["نجامينا", "نْجامِينا"], ["إنيدي", "إِنِيدِي"], ["تيبستي", "تِيبِسْتِي"], ["أونيانغا", "أُونْيانْغا"],
  ["إيمي كوسي", "إِيمِي كُوسِي"], ["زاكوما", "زاكُوما"], ["واداي", "واداي"], ["أبيشي", "أَبِيشِي"],
  ["موسورو", "مُوسُورُو"], ["الجيزة", "الجِيزَة"], ["الأقصر", "الأُقْصُر"], ["أسوان", "أَسْوان"],
  ["شرم الشيخ", "شَرْم الشَّيْخ"], ["الغردقة", "الغَرْدَقَة"], ["سيوة", "سِيوَة"],
  ["أبوظبي", "أَبُوظَبِي"], ["الشارقة", "الشّارِقَة"], ["عجمان", "عَجْمان"], ["الفجيرة", "الفُجَيْرَة"],
  ["الزبارة", "الزُّبارَة"], ["الوكرة", "الوَكْرَة"], ["الخور", "الخَوْر"], ["لوسيل", "لُوسِيل"],
  ["مسقط", "مَسْقَط"], ["صلالة", "صَلالَة"], ["نزوى", "نَزْوى"], ["بهلاء", "بَهْلاء"],
  ["مسندم", "مُسَنْدَم"], ["ظفار", "ظُفار"], ["صور", "صُور"], ["الجهراء", "الجَهْراء"],
  ["فيلكا", "فَيْلَكا"], ["المحرق", "المُحَرَّق"], ["الرفاع", "الرِّفاع"], ["سترة", "سِتْرَة"],
  ["البتراء", "البَتْراء"], ["جرش", "جَرَش"], ["عجلون", "عَجْلُون"], ["مادبا", "مادَبا"],
  ["العقبة", "العَقَبَة"], ["الكرك", "الكَرَك"], ["الشوبك", "الشَّوْبَك"], ["أم قيس", "أُمّ قَيْس"],
  ["بعلبك", "بَعْلَبَك"], ["جبيل", "جُبَيْل"], ["صيدا", "صَيْدا"], ["صور", "صُور"],
  ["تدمر", "تَدْمُر"], ["أفاميا", "أَفامِيا"], ["أوغاريت", "أُوغارِيت"], ["بصرى", "بُصْرى"],
  ["معلولا", "مَعْلُولا"], ["صيدنايا", "صَيْدْنايا"], ["بابل", "بابِل"], ["الحضر", "الحَضَر"],
  ["أربيل", "أَرْبِيل"], ["البصرة", "البَصْرَة"], ["كربلاء", "كَرْبَلاء"], ["النجف", "النَّجَف"],
  ["الخليل", "الخَلِيل"], ["نابلس", "نابُلُس"], ["أريحا", "أَرِيحا"], ["رام الله", "رام الله"],
  ["مراكش", "مَرّاكُش"], ["فاس", "فاس"], ["مكناس", "مِكْناس"], ["أكادير", "أَكادِير"],
  ["طنجة", "طَنْجَة"], ["شفشاون", "شَفْشاوُن"], ["ورزازات", "وَرْزازات"], ["الصويرة", "الصُّوَيْرَة"],
  ["قرطاج", "قَرْطاج"], ["القيروان", "القَيْرَوان"], ["سيدي بوسعيد", "سِيدِي بُوسَعِيد"],
  ["الجزائر", "الجَزائِر"], ["وهران", "وَهْران"], ["قسنطينة", "قَسَنْطِينَة"], ["تلمسان", "تِلِمْسان"],
  ["طرابلس", "طَرابُلُس"], ["بنغازي", "بَنْغازِي"], ["لبدة", "لَبْدَة"], ["شحات", "شَحّات"],
  ["الخرطوم", "الخُرْطُوم"], ["مروي", "مَرَوِي"], ["سواكن", "سَواكِن"], ["كسلا", "كَسَلا"],
  ["نواكشوط", "نَواكْشُوط"], ["شنقيط", "شَنْقِيط"], ["وادان", "وادان"], ["أطار", "أَطار"],
  ["إسطنبول", "إِسْطَنْبُول"], ["كابادوكيا", "كابادُوكْيا"], ["أنطاليا", "أَنْطالْيا"], ["أنقرة", "أَنْقَرَة"],
  ["طهران", "طَهْران"], ["أصفهان", "أَصْفَهان"], ["شيراز", "شِيراز"], ["مشهد", "مَشْهَد"], ["تبريز", "تَبْرِيز"],
  ["إسلام آباد", "إِسْلام آباد"], ["لاهور", "لاهُور"], ["كراتشي", "كَرادْشِي"], ["بيشاور", "بِيشاوَر"],
  ["دلهي", "دِلْهِي"], ["مومباي", "مُومْباي"], ["أغرا", "أَغْرا"], ["جايبور", "جايْبُور"], ["كيرالا", "كِيرالا"],
  ["كوالالمبور", "كُوالالَمْبُور"], ["بينانغ", "بِنانْغ"], ["ملقا", "مَلَقا"], ["لنغكاوي", "لَنْغْكاوِي"],
  ["جاكرتا", "جاكَرْتَا"], ["بالي", "بالِي"], ["يوغياكارتا", "يُوغْياكَرْتَا"], ["سورابايا", "سُورابايا"],
  ["بانكوك", "بانْكُوك"], ["تشيانغ ماي", "تْشِيانْغ ماي"], ["بوكيت", "بُوكِيت"], ["أيوتثايا", "أَيُوتَّايا"],
  ["طوكيو", "طُوكْيُو"], ["كيوتو", "كْيُوتُو"], ["أوساكا", "أُوساكا"], ["هيروشيما", "هِيرُوشِيما"], ["هوكايدو", "هُوكايْدُو"],
  ["بكين", "بَكِين"], ["شنغهاي", "شَنْغَهاي"], ["سيتشوان", "سِيتْشُوان"], ["يونان", "يُونّان"],
  ["باريس", "بارِيس"], ["مرسيليا", "مَرْسِيلْيا"], ["ليون", "لِيُون"], ["نورماندي", "نُورْمانْدِي"], ["بروفانس", "بْرُوفانْس"]
];
function pronounce(text) {
  var out = String(text || "");
  PRONOUNCE.forEach(function (pair) { out = out.split(pair[0]).join(pair[1]); });
  return out;
}
var speakTimer = null;
function stopSpeak() {
  if (speakTimer) { clearInterval(speakTimer); speakTimer = null; }
  if ("speechSynthesis" in window) speechSynthesis.cancel();
  state.speaking = false;
  var b = $("#listenBtn"); if (b) b.innerHTML = ICON.sound + t("listen");
  var al = $("#audioBtnLabel"); if (al) al.textContent = t("listen");
}
function speak(text) {
  if (!("speechSynthesis" in window)) { toast(t("listen")); return; }
  if (state.speaking) { stopSpeak(); return; }
  text = String(text || "").replace(/\s+/g, " ").trim();
  if (!text) return;
  if (state.lang === "ar") text = pronounce(text);
  /* تقطيع النص الطويل إلى جمل قصيرة: نطق الجهاز يصمت أو ينقطع مع
     النصوص الطويلة في جملة واحدة، فتُقرأ الجمل متتابعة. */
  var chunks = [];
  text.split(/(?<=[.!؟?؛])\s+/).forEach(function (sent) {
    while (sent.length > 180) {
      var cut = sent.lastIndexOf("،", 180);
      if (cut < 60) cut = sent.lastIndexOf(" ", 180);
      if (cut < 60) cut = 180;
      chunks.push(sent.slice(0, cut + 1)); sent = sent.slice(cut + 1).trim();
    }
    if (sent) chunks.push(sent);
  });
  var voiceLang = langMeta().voice;
  function pickVoice() {
    var vs = speechSynthesis.getVoices() || [];
    var pre = voiceLang.split("-")[0];
    return vs.filter(function (v) { return v.lang && v.lang.toLowerCase().indexOf(pre) === 0; })[0] || null;
  }
  var idx = 0, failed = 0;
  state.speaking = true;
  var b = $("#listenBtn"); if (b) b.innerHTML = ICON.sound + t("stop");
  var al = $("#audioBtnLabel"); if (al) al.textContent = t("stop");
  /* إبقاء النطق حياً: بعض المتصفحات توقفه صامتاً بعد ثوانٍ */
  speakTimer = setInterval(function () {
    if (state.speaking && speechSynthesis.speaking && speechSynthesis.paused) speechSynthesis.resume();
  }, 5000);
  function next() {
    if (!state.speaking) return;
    if (idx >= chunks.length) { stopSpeak(); return; }
    var u = new SpeechSynthesisUtterance(chunks[idx++]);
    u.lang = voiceLang; u.rate = 0.95;
    var v = pickVoice(); if (v) u.voice = v;
    u.onend = next;
    u.onerror = function (e) {
      if (e && (e.error === "canceled" || e.error === "interrupted")) return;
      failed++;
      if (failed >= 3 && idx <= 3) { stopSpeak(); toast(state.lang === "ar" ? "تعذر تشغيل الصوت على هذا الجهاز" : "Audio could not play on this device"); return; }
      next();
    };
    speechSynthesis.speak(u);
  }
  speechSynthesis.cancel();
  /* الأصوات قد لا تكون جاهزة عند أول ضغطة */
  if (!(speechSynthesis.getVoices() || []).length) {
    var started = false;
    speechSynthesis.onvoiceschanged = function () { if (!started) { started = true; next(); } };
    setTimeout(function () { if (!started) { started = true; next(); } }, 600);
  } else next();
}
function speakPlace(p) {
  if (state.lang === "ar") speak([p.name, p.summary, p.description, p.history].filter(Boolean).join(". "));
  else speak([p.nameEn || p.name, p.summaryEn || p.summary].filter(Boolean).join(". "));
}
function nearestHTML(pack, p, code) {
  if (!validCoords(p)) return "";
  var near = allPlaces(pack).filter(function (x) { return x.id !== p.id && validCoords(x); })
    .map(function (x) { return { p: x, km: haversine(+p.lat, +p.lng, +x.lat, +x.lng) }; })
    .filter(function (n) { return n.km <= NEAR_MAX_KM; })
    .sort(function (a, b) { return a.km - b.km; }).slice(0, 3);
  if (!near.length) return "";
  return '<h2 style="margin-top:16px">' + t("nearestPlaces") + '</h2>' +
    '<p class="muted small">' + esc(geoText("straightNote")) + '</p><div class="near-list">' +
    near.map(function (n) {
      var d = n.km < 0.05 ? geoText("samePoint") : kmLabel(n.km);
      return '<button data-place="' + esc(n.p.id) + '" data-code="' + esc(code) + '"><span>' + esc(nameOf(n.p)) +
        '</span><b>' + esc(d) + "</b></button>";
    }).join("") + "</div>";
}
function placeUrl(code, id) {
  return location.origin + location.pathname + "?c=" + encodeURIComponent(code) + "&p=" + encodeURIComponent(id);
}
function openShareSheet(code, p) {
  var url = placeUrl(code, p.id);
  var qr = window.RahhalQR ? window.RahhalQR.toSVG(url, 220) : "";
  $("#sheet").innerHTML = '<div class="grab"></div><h2>' + t("share") + ": " + esc(nameOf(p)) + "</h2>" +
    (qr ? '<div class="qr-box">' + qr + '<p class="muted small">' + t("scanQr") + "</p></div>" : "") +
    '<p class="share-url" dir="ltr">' + esc(url) + "</p>" +
    '<div class="actions" style="justify-content:center">' +
    (navigator.share ? '<button class="btn" id="shareNativeBtn">' + ICON.share + t("share") + "</button>" : "") +
    '<button class="btn secondary" id="shareCopyBtn">' + t("copyLink") + "</button></div>";
  $("#sheetWrap").hidden = false;
  var nb = $("#shareNativeBtn");
  if (nb) nb.addEventListener("click", function () {
    navigator.share({ title: nameOf(p), text: nameOf(p) + " — " + t("app"), url: url })
      .catch(function (e) { if (!e || e.name !== "AbortError") { logWarn("navigator.share place", e); toast(url); } });
  });
  $("#shareCopyBtn").addEventListener("click", function () {
    if (navigator.clipboard) navigator.clipboard.writeText(url).then(function () { toast(t("linkCopied")); })
      .catch(function (e) { logWarn("clipboard copy place link", e); toast(url); });
    else toast(url);
  });
}


/* ---------- مشغل الصوت: sprite مضغوط base64 يُفك مرة ويُكاش بإصدار التطبيق ----------
   مفتاح الكاش يحمل إصدار التطبيق، فاستبدال sprite مع إصدار جديد لا يقدّم
   الصوت القديم، وsw.js يحفظ كاش الـsprites الحالي عند تحديث الهيكل. */
var spriteCache = {};
var SPRITE_CACHE = "rahhal-sprites-v" + (CFG.version || "1");
function inAppShell() {
  return location.protocol === "file:" || location.hostname === "appassets.androidplatform.net";
}
function resolveAudioSrc(src) {
  if (!/\.b64($|\?)/.test(src)) return Promise.resolve(src);
  if (spriteCache[src]) return spriteCache[src];
  var versioned = src + (src.indexOf("?") === -1 ? "?" : "&") + "v=" + encodeURIComponent(CFG.version || "1");
  /* داخل التطبيق المثبّت (file:) الاستعلام قد يكسر قراءة الأصل، فيُجلب بلا استعلام
     ويبقى مفتاح كاش المتصفح (حيث يوجد) مُصدَّراً */
  var fetchUrl = inAppShell() ? src : versioned;
  var promise = (window.caches
    ? caches.open(SPRITE_CACHE).then(function (c) {
        return c.match(versioned).then(function (hit) {
          if (hit) return hit;
          return fetch(fetchUrl).then(function (r) { if (r.ok) c.put(versioned, r.clone()); return r; });
        });
      }).catch(function (e) { logWarn("sprite cache unavailable, direct fetch", e); return fetch(fetchUrl); })
    : fetch(fetchUrl)
  ).then(function (r) {
    if (!r.ok) throw new Error("sprite " + r.status + " " + src);
    return r.text();
  }).then(function (txt) {
    var bin = atob(txt.trim()), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return URL.createObjectURL(new Blob([bytes], { type: "audio/ogg; codecs=opus" }));
  });
  spriteCache[src] = promise;
  /* وعد فاشل لا يبقى مخزّناً طوال الجلسة: إعادة المحاولة تجلب من جديد */
  promise.catch(function () { if (spriteCache[src] === promise) delete spriteCache[src]; });
  return promise;
}
/* تسخين مسبق عند عرض الصفحة (خاملاً) حتى لا تنتظر أول ضغطة جلباً وفكاً؛
   يُتخطى مع توفير البيانات أو اتصال بطيء جداً */
function warmAudioSrc(src) {
  if (!src || !/\.b64($|\?)/.test(src)) return;
  var conn = navigator.connection;
  if (conn && (conn.saveData || /(^|-)2g$/.test(conn.effectiveType || ""))) return;
  var go = function () { resolveAudioSrc(src).catch(function (e) { logWarn("sprite warm failed (retry on tap)", e); }); };
  if (window.requestIdleCallback) requestIdleCallback(go, { timeout: 2500 });
  else setTimeout(go, 700);
}
function warmAudioObj(audioObj) {
  var w = audioObj && audioObj.web;
  if (w && w.spriteUrl && w.spritePublishedInRepo !== false) warmAudioSrc(w.spriteUrl);
}
/* تفعيل عنصر الصوت داخل إيماءة المستخدم نفسها بصوت صامت قصير، حتى يقبل
   المتصفح (خصوصاً iOS) التشغيل بعد اكتمال الجلب غير المتزامن */
var SILENT_SRC = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";
function unlockAudio(audio) {
  if (!audio || audio.dataset.unlocked) return;
  audio.dataset.unlocked = "1";
  try {
    if (!audio.src) audio.src = SILENT_SRC;
    var pr = audio.play();
    if (pr && pr.catch) pr.catch(function (e) { logWarn("audio unlock", e); });
  } catch (e) { logWarn("audio unlock", e); }
}
function audioTapAgainMsg() {
  return state.lang === "ar" ? "اضغط تشغيل مرة أخرى لبدء الصوت" : "Tap play again to start the audio";
}
/* صوت الدولة/المنطقة: sprite ثم الملف الفردي ثم نطق الجهاز، والتسمية من
   أحداث التشغيل الفعلية لا من وعد play() */
var fileAudio = null, fileAudioBtn = null;
function playFileAudio(src, btn, audioObj, fallbackText) {
  if (fileAudio && fileAudioBtn === btn && !fileAudio.paused && fileAudio.dataset.real) {
    fileAudio.pause(); return;
  }
  if (fileAudio && fileAudioBtn === btn && fileAudio.paused && fileAudio.dataset.real) {
    fileAudio.play().catch(function (e) {
      logWarn("fileAudio resume", e);
      if (e && e.name === "NotAllowedError") toast(audioTapAgainMsg());
    });
    return;
  }
  stopAudio(); if (fileAudio) fileAudio.pause();
  var web = (audioObj && audioObj.web) || {};
  var sources = [];
  var spriteSrc = (web.spriteUrl && web.spritePublishedInRepo !== false)
    ? { src: web.spriteUrl, start: Math.max(0, (web.spriteStartSec || 0) - 0.25), end: web.spriteEndSec || 0 } : null;
  var fileSrc = (audioObj && audioObj.file) ? { src: audioObj.file, start: 0, end: 0 }
    : (src && src !== (spriteSrc && spriteSrc.src) ? { src: src, start: 0, end: 0 } : null);
  /* داخل التطبيق الملف الفردي في الأصول والـsprite قد لا يكون، وعلى الويب العكس */
  if (inAppShell()) { if (fileSrc) sources.push(fileSrc); if (spriteSrc) sources.push(spriteSrc); }
  else { if (spriteSrc) sources.push(spriteSrc); if (fileSrc) sources.push(fileSrc); }
  if (web.url) sources.push({ src: web.url, start: 0, end: 0 });
  if (!sources.length) { if (fallbackText) speak(fallbackText); return; }

  var audio = new Audio(); audio.preload = "auto";
  fileAudio = audio; fileAudioBtn = btn;
  var idx = -1, cur = null, wantPlay = true;
  function setBtn(key) { btn.innerHTML = ICON.sound + t(key); }
  audio.addEventListener("play", function () { if (audio.dataset.real) setBtn("stop"); });
  audio.addEventListener("pause", function () { if (audio.dataset.real) setBtn("listen"); });
  audio.addEventListener("ended", function () { setBtn("listen"); });
  audio.addEventListener("loadedmetadata", function () {
    if (cur && cur.start && audio.currentTime < cur.start) { try { audio.currentTime = cur.start; } catch (e) { logWarn("fileAudio seek", e); } }
  });
  audio.addEventListener("timeupdate", function () {
    if (cur && cur.end && audio.currentTime >= cur.end) { wantPlay = false; audio.pause(); setBtn("listen"); }
  });
  audio.addEventListener("error", function () {
    if (!audio.dataset.real) return; /* خطأ صوت التفعيل الصامت لا يقدّم المصادر */
    logWarn("fileAudio source failed", cur && cur.src);
    next();
  });
  function tryPlay() {
    if (cur && cur.start && audio.currentTime < cur.start) { try { audio.currentTime = cur.start; } catch (e) { logWarn("fileAudio seek", e); } }
    audio.play().catch(function (e) {
      if (e && e.name === "NotAllowedError") {
        /* لا ابتلاع صامت: التسمية تعود والزائر يعرف أن ضغطة أخرى تشغّل */
        wantPlay = false; setBtn("listen"); toast(audioTapAgainMsg()); logWarn("fileAudio NotAllowedError", e);
      } else if (e && e.name !== "AbortError") logWarn("fileAudio play", e);
    });
  }
  function next() {
    idx++;
    if (idx >= sources.length) {
      setBtn("listen");
      if (fallbackText) speak(fallbackText);
      else toast(state.lang === "ar" ? "تعذر تحميل الصوت، تحقق من الاتصال" : "Audio failed to load");
      return;
    }
    cur = sources[idx];
    resolveAudioSrc(cur.src).then(function (u) {
      if (fileAudio !== audio) return;
      audio.dataset.real = "1"; audio.src = u;
      if (wantPlay) tryPlay();
    }).catch(function (e) { logWarn("fileAudio resolve failed", e); if (fileAudio === audio) next(); });
  }
  unlockAudio(audio); /* داخل الضغطة نفسها قبل أي جلب */
  next();
}
var currentAudio = null;
function fmtTime(sec) { sec = Math.max(0, Math.floor(sec || 0)); return Math.floor(sec / 60) + ":" + ("0" + (sec % 60)).slice(-2); }
function stopAudio() { if (currentAudio) { try { currentAudio.pause(); } catch (e) {} currentAudio = null; } }
function wireAudio(p, pack) {
  var btn = $("#audioBtn"); if (!btn || !p.audio) return;
  var label = $("#audioBtnLabel", btn);
  var seek = $("#audioSeek"), timeEl = $("#audioTime");
  var lang = state.lang === "en" && p.audio.en ? "en" : "ar";
  var a = p.audio[lang] || p.audio.ar; if (!a) return;
  var audio = new Audio(); audio.preload = "metadata"; currentAudio = audio;
  /* مصادر بالترتيب: داخل التطبيق المثبّت الملف المحلي أولاً؛ على الويب
     الـsprite المنشور مباشرة (الملف المحلي غير منشور هناك، فلا ضغطة أولى
     تضيع في 404 ثم تشغيل صامت بتسمية «تشغيل»). */
  var web = a.web || {};
  var inApp = inAppShell();
  /* duration فارغة (null) في بيانات الدول لكل المقاطع، فتُشتق المدة دون
     اختراعها: للـsprite من نهاية المقطع ناقص بدايته — النهاية صريحة إن
     وُجدت (spriteEndSec)، وإلا بداية المقطع التالي في الـsprite نفسه
     (المقاطع متجاورة بلا فجوات)، والمقطع الأخير تُكمل مدته من metadata
     ملف الـsprite (طول الملف ناقص البداية). وللملف المحلي من metadata
     عنصر الصوت عند تحميلها. */
  function spriteDuration() {
    var start = web.spriteStartSec || 0;
    if (web.spriteEndSec != null) return Math.max(0, web.spriteEndSec - start);
    if (web.spriteDurationSec) return web.spriteDurationSec;
    if (!pack || !web.spriteUrl) return 0;
    var next = null;
    allPlaces(pack).forEach(function (x) {
      var xa = x.audio && (x.audio[lang] || x.audio.ar);
      var xw = xa && xa.web;
      if (xw && xw.spriteUrl === web.spriteUrl && xw.spriteStartSec != null &&
          xw.spriteStartSec > start && (next === null || xw.spriteStartSec < next)) next = xw.spriteStartSec;
    });
    return next === null ? 0 : next - start;
  }
  var sources = [];
  /* sprite أولاً دائماً: الملف الفردي غير منشور على الويب (404) */
  if (web.spriteUrl && web.spritePublishedInRepo) {
    var knownDur = a.duration || spriteDuration();
    sources.push({ src: web.spriteUrl, offset: Math.max(0, (web.spriteStartSec || 0) - 0.25), dur: knownDur ? knownDur + 0.25 : 0 });
  }
  /* الملف الفردي بديل عند فشل الـsprite (داخل التطبيق دائماً، وعلى الويب إن كان منشوراً) */
  if (a.file && (inApp || a.webFile)) sources.push({ src: a.file, offset: 0, dur: a.duration || 0 });
  if (web.url) sources.push({ src: web.url, offset: 0, dur: a.duration || 0 });
  var srcIdx = -1, offset = 0, dur = sources.length ? sources[0].dur : 0, wantPlay = false, ttsMode = !sources.length;
  function showTime(cur) {
    if (seek && dur) seek.value = Math.min(100, Math.max(0, cur / dur * 100));
    if (timeEl) timeEl.textContent = fmtTime(cur) + (dur ? " / " + fmtTime(dur) : "");
  }
  /* التسمية من حالة الصوت الفعلية (أحداث play/pause) لا من وعد play() وحده */
  function setLabel(key, pressed) {
    if (label) label.textContent = t(key);
    btn.setAttribute("aria-pressed", pressed ? "true" : "false");
  }
  function loadSource(i) {
    srcIdx = i; offset = sources[i].offset || 0; dur = sources[i].dur || 0;
    if (seek) seek.value = 0;
    showTime(0);
    resolveAudioSrc(sources[i].src).then(function(u){audio.src=u;if(wantPlay)tryPlay();}).catch(function(){audio.dispatchEvent(new Event("error"));});
  }
  function tryPlay() {
    if (!audio.src || audio.src.indexOf("data:") === 0) return; /* المصدر الحقيقي لم يصل بعد */
    if (offset && audio.currentTime < offset) { try { audio.currentTime = offset; } catch (e) { logWarn("audio seek", e); } }
    audio.play().catch(function (e) {
      if (e && e.name === "NotAllowedError") {
        /* انتهى تفعيل المستخدم أثناء الجلب: لا صمت ولا تسمية كاذبة */
        wantPlay = false; setLabel("play", false); toast(audioTapAgainMsg());
        logWarn("audio NotAllowedError", e);
      } else if (e && e.name !== "AbortError") logWarn("audio play", e);
    });
  }
  function onMetadata() {
    /* مدة الملف المحلي، أو المقطع الأخير في الـsprite: طول الملف ناقص البداية */
    if (!dur && isFinite(audio.duration) && audio.duration > offset) {
      dur = audio.duration - offset;
      showTime(Math.max(0, audio.currentTime - offset));
    }
    if (offset && audio.currentTime < offset) { try { audio.currentTime = offset; } catch (e) {} }
    if (wantPlay && audio.paused) tryPlay();
  }
  audio.addEventListener("loadedmetadata", onMetadata);
  audio.addEventListener("durationchange", onMetadata);
  audio.addEventListener("error", function () {
    if (srcIdx === -1) return; /* صوت التفعيل الصامت */
    if (srcIdx + 1 < sources.length) {
      loadSource(srcIdx + 1);
      if (wantPlay) tryPlay();
    } else if (wantPlay) {
      wantPlay = false; ttsMode = true;
      setLabel("listen", false);
      speakPlace(p);
    }
  });
  audio.addEventListener("play", function () { setLabel("pause", true); });
  audio.addEventListener("pause", function () { if (!ttsMode) setLabel("play", false); });
  audio.addEventListener("timeupdate", function () {
    var cur = Math.max(0, audio.currentTime - offset);
    if (dur && cur >= dur) {
      /* نهاية مقطع الـsprite: إيقاف عند حده لا الاستمرار في المقطع التالي */
      wantPlay = false; audio.pause();
      showTime(dur); setLabel("play", false);
      return;
    }
    showTime(cur);
  });
  audio.addEventListener("ended", function () { wantPlay = false; if (dur) showTime(dur); setLabel("play", false); });
  if (seek) seek.addEventListener("input", function () {
    if (dur) { try { audio.currentTime = offset + dur * seek.value / 100; } catch (e) {} }
  });
  btn.addEventListener("click", function () {
    if (ttsMode) { speakPlace(p); return; }
    if (audio.paused) {
      wantPlay = true;
      unlockAudio(audio); /* تفعيل داخل الضغطة قبل الجلب */
      if (srcIdx === -1) loadSource(0);
      else if (audio.ended || (dur && audio.currentTime - offset >= dur)) {
        /* إعادة من بداية المقطع بعد بلوغ نهايته */
        try { audio.currentTime = offset; } catch (e) {}
        showTime(0);
      }
      tryPlay();
    } else { wantPlay = false; audio.pause(); }
  });
  /* تسخين الـsprite عند عرض الصفحة وعند أول لمس للزر، لا بعد الضغط فقط */
  if (sources.length) {
    warmAudioSrc(sources[0].src);
    btn.addEventListener("pointerdown", function () { warmAudioSrc(sources[0].src); }, { passive: true });
  }
  showTime(0);
}
/* قسم ثانوي مطوي في صفحة المكان: عنوان يفتح عند الضغط، لا تكديس لوحات */
function detailsPanel(title, inner) {
  return '<details class="panel place-details"><summary><h2>' + title +
    '</h2></summary><div class="place-details-body">' + inner + "</div></details>";
}
function wirePlaceDetails(root) {
  root.querySelectorAll(".place-details").forEach(function (d) {
    d.addEventListener("toggle", function () {
      if (!d.open) return;
      d.querySelectorAll("iframe[data-src]").forEach(function (f) {
        if (!f.getAttribute("src")) f.setAttribute("src", f.getAttribute("data-src"));
      });
    });
  });
}
function renderPlace(app, code, id) {
  enterCountry(code);
  app.innerHTML = '<div class="loading"><p>' + t("loading") + "</p></div>";
  loadPack(code).then(function (pack) {
    var p = findPlace(code, id);
    if (!p) { app.innerHTML = '<div class="empty">' + t("noResults") + "</div>"; return; }
    var key = keyOf(code, id);
    (function(){var rec=store.get("recentPlaces",[]).filter(function(r){return !(r.code===code&&r.id===id);});
      rec.unshift({code:code,id:id,name:p.name,img:(placeImages(p)[0]||{}).url||""});
      store.set("recentPlaces",rec.slice(0,8));})();
    var fav = store.get("favorites", []).indexOf(key) !== -1;
    var liked = store.get("likes", []).indexOf(key) !== -1;
    var vis = store.get("visited", []).indexOf(key) !== -1;
    var images = placeImages(p);
    var isHotel = p.type === "hotel";
    var gQuery = [p.nameEn || p.name, p.cityEn || p.city, pack.nameEn || pack.name].filter(Boolean).join(" ");
    var dirUrl = directionsUrl(p, gQuery);
    var phone = String(p.contact || "").replace(/[^\d+]/g, "");
    var waNum = phone.replace(/\D/g, "");
    var waOk = p.whatsappUrl || /^(9677|9665)\d{8}$/.test(waNum);
    var wa = waOk ? "https://wa.me/" + waNum + "?text=" + encodeURIComponent((state.lang === "ar" ? "مرحباً، أرغب بالحجز في " : "Hello, I would like to book at ") + p.name) : "";
    var ratings = store.get("ratings", {}); var myRate = ratings[key] || 0;
    var comments = (store.get("comments", {})[key]) || [];
    var osm = validCoords(p)
      ? "https://www.openstreetmap.org/export/embed.html?bbox=" + (+p.lng - 0.03) + "," + (+p.lat - 0.02) + "," + (+p.lng + 0.03) + "," + (+p.lat + 0.02) + "&layer=mapnik&marker=" + p.lat + "," + p.lng : "";
    app.innerHTML =
      galleryHTML(images, nameOf(p)) +
      '<div class="page-head"><h1>' + esc(nameOf(p)) + "</h1>" +
      '<p class="muted">' + esc([whereOf(p, pack), nameOf(pack)].filter(Boolean).join(" · ")) + "</p>" +
      '<div class="chips">' +
      (p.category ? "<span>" + esc(catOf(p.category)) + "</span>" : "") +
      (distLabel(p) ? "<span>" + esc(distLabel(p)) + "</span>" : "") +
      (isHotel ? "<span>" + (p.pricePerNight == null ? t("priceOnContact") : esc(p.pricePerNight) + " " + esc(p.currency || "") + " " + t("perNight")) + "</span>" : "") +
      "</div>" +
      (p.stars || p.googleRating ? '<p style="margin-top:8px">' + starsHTML(p.stars || p.googleRating) +
        (p.googleRating ? ' <span class="muted small">' + t("googleRating") + ": " + esc(p.googleRating) + "</span>" : "") + "</p>" : "") +
      "</div>" +
      '<div class="actions">' +
      /* زر الخريطة/الاتجاهات الوحيد الظاهر أعلى صفحة المكان */
      '<a class="action-btn primary" id="placeDirBtn" href="' + esc(dirUrl) + '" target="_blank" rel="noopener">' + ICON.pin + esc(geoText("dirGoogle")) + "</a>" +
      '<button class="action-btn' + (fav ? " on" : "") + '" id="favBtn">' + ICON.bookmark + t("favorite") + "</button>" +
      '<button class="action-btn like-btn' + (liked ? " on" : "") + '" id="likeBtn">' + ICON.heart + t("like") + "</button>" +
      '<button class="action-btn' + (vis ? " on" : "") + '" id="visBtn">' + ICON.check + t("visited") + "</button>" +
      '<button class="action-btn" id="planBtn">' + ICON.plan + t("addPlan") + "</button>" +
      '<button class="action-btn" id="shareBtn">' + ICON.share + t("share") + "</button>" +
      '<button class="action-btn" id="listenBtn">' + ICON.sound + t("listen") + "</button>" +
      (isHotel && wa ? '<a class="action-btn gold" href="' + esc(wa) + '" target="_blank" rel="noopener">' + t("bookWhats") + "</a>" : "") +
      "</div>" +
      (state.lang !== "ar" && t("contentArabicNote") ? '<p class="notice">' + esc(t("contentArabicNote")) + "</p>" : "") +
      (p.summary || p.description ? '<section class="panel"><h2>' + t("description") + "</h2>" +
        (state.lang !== "ar" && p.summaryEn ? "<p><b>" + esc(p.summaryEn) + "</b></p>" : (p.summary ? "<p><b>" + esc(p.summary) + "</b></p>" : "")) +
        (p.founded ? "<p><b>" + t("founded") + ":</b> " + esc(p.founded) + "</p>" : "") +
        (p.description ? "<p>" + esc(p.description) + "</p>" : "") + "</section>" : "") +
      (p.audio ? '<section class="panel"><h2>' + t("narration") + '</h2><div class="audio-player">' +
        '<button class="btn" id="audioBtn" aria-pressed="false">' + ICON.sound + '<span id="audioBtnLabel">' + t("play") + "</span></button>" +
        '<input type="range" id="audioSeek" min="0" max="100" step="0.1" value="0" aria-label="seek">' +
        '<span class="muted small" id="audioTime" dir="ltr">0:00</span></div></section>' : "") +
      ((p.videos || []).length ? detailsPanel(t("videos"), '<div class="video-list">' +
        p.videos.map(function (v) {
          var m = String(v.url || "").match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]+)/);
          return m ? '<div class="video-embed"><iframe loading="lazy" allowfullscreen title="' + esc(v.title || "") + '" data-src="https://www.youtube-nocookie.com/embed/' + m[1] + '"></iframe><p class="muted small">' + esc(v.title || "") + (v.source ? " · " + esc(v.source) : "") + "</p></div>"
                   : '<p><a class="action-btn" href="' + esc(v.url) + '" target="_blank" rel="noopener">' + esc(v.title || v.url) + (v.source ? " · " + esc(v.source) : "") + "</a></p>";
        }).join("") + "</div>") : "") +
      ((p.socialLinks || []).length ? detailsPanel(t("social"), '<div class="actions">' +
        p.socialLinks.slice(0, 12).map(function (l) {
          return '<a class="action-btn" href="' + esc(l.url) + '" target="_blank" rel="noopener">' + esc((l.platform || "") + (l.author ? " · " + l.author : "")) + "</a>";
        }).join("") + "</div>") : "") +
      (p.history ? detailsPanel(t("history"), "<p>" + esc(p.history) + "</p>") : "") +
      (p.importance ? detailsPanel(t("importance"), "<p>" + esc(p.importance) + "</p>") : "") +
      ((p.facts || []).length ? detailsPanel(t("facts"), '<ul class="facts">' +
        p.facts.map(function (f) { return "<li>" + esc(f) + "</li>"; }).join("") + "</ul>") : "") +
      (isHotel && (p.amenities || []).length ? detailsPanel(t("amenities"), '<div class="amenities">' +
        p.amenities.map(function (a) { return "<span>" + esc(amenOf(a)) + "</span>"; }).join("") + "</div>") : "") +
      (isHotel && (p.rooms || []).length ? detailsPanel(t("rooms"), '<div class="rooms">' +
        p.rooms.map(function (r) {
          return '<div class="room"><span><b>' + esc(r.name || "") + "</b>" +
            (r.capacity ? ' <span class="muted small">· ' + esc(r.capacity) + " " + t("capacity") + "</span>" : "") + "</span>" +
            (r.price == null ? '<span class="price">' + t("priceOnContact") + "</span>"
                             : '<span class="price">' + esc(r.price) + " " + esc(p.currency || "") + "</span>") + "</div>";
        }).join("") + "</div>") : "") +
      (isHotel ? detailsPanel(t("bookTitle"), "" +
        (wa ? '<form id="bookForm" class="book-form">' +
          '<label>' + t("guestName") + '<input name="gname" required maxlength="60" autocomplete="name"></label>' +
          '<label>' + t("phone") + '<input name="gphone" required maxlength="20" inputmode="tel" autocomplete="tel"></label>' +
          '<label>' + t("arrival") + '<input name="arrival" type="date"></label>' +
          '<label>' + t("nights") + '<input name="nights" type="number" min="1" max="60" value="1"></label>' +
          '<label>' + t("guests") + '<input name="guests" type="number" min="1" max="20" value="2"></label>' +
          '<button class="btn gold-btn" type="submit">' + t("bookSend") + "</button></form>" +
          '<p class="notice">' + t("bookNote") + "</p>"
        : '<p class="notice">' + t("bookNoWhats") + "</p>" +
          '<div class="actions">' +
          (p.officialUrl ? '<a class="action-btn primary" href="' + esc(p.officialUrl) + '" target="_blank" rel="noopener">' + t("contactHotel") + " · " + t("officialSite") + "</a>" : "") +
          "</div>") +
        ((p.contact || p.officialUrl) ? '<h2 style="margin-top:16px">' + t("contact") + "</h2>" +
          (p.contact ? '<p dir="ltr" style="text-align:start">' + esc(p.contact) + "</p>" : "") +
          "" : "") +
        "") : "") +
      (osm || dirUrl ? detailsPanel(t("location"), "" +
        (state.pos && distLabel(p) ? '<p class="muted">' + esc(distLabel(p)) + " " + t("awayFromYou") + "</p>"
          : '<p style="margin-bottom:10px"><button class="action-btn" id="placeLocateBtn">' + ICON.target + t("locateMe") + "</button></p>") +
        (osm ? '<iframe class="map-frame" id="osmFrame" loading="lazy" title="' + esc(t("location")) + '" data-src="' + esc(osm) + '"></iframe>' +
          '<div class="map-fallback" id="mapFallback" hidden><p>' + t("mapFail") + "</p></div>" : "") +
        (validCoords(p) ? '<p class="coords" dir="ltr">' + t("coords") + ": " + fmtCoord(p.lat) + ", " + fmtCoord(p.lng) + "</p>" +
          (coarseCoords(p) ? '<p class="muted small">' + esc(geoText("coarseCoords")) + "</p>" : "") : "") +
        '<div class="actions">' +
        (validCoords(p) ? '<button class="action-btn" id="copyCoordsBtn">' + t("copyCoords") + "</button>" : "") +
        (osm ? '<button class="action-btn" id="mapFailBtn">' + t("mapFailBtn") + "</button>" : "") +
        "</div>" +
        (nearestHTML(pack, p, code)) +
        "") : "") +
      detailsPanel(t("rate"), '<div class="rate-row" id="rateRow">' +
      [1, 2, 3, 4, 5].map(function (n) { return '<button data-rate="' + n + '" class="' + (n <= myRate ? "on" : "") + '" aria-label="' + n + '">★</button>'; }).join("") +
      '</div><h2 style="margin-top:16px">' + t("comments") + " (" + comments.length + ")</h2>" +
      '<div id="commentList">' + comments.map(function (c) {
        return '<div class="comment"><b>' + esc(c.name || "") + "</b> <small>" + esc(c.date || "") + "</small><p>" + esc(c.text || "") + "</p></div>";
      }).join("") + "</div>" +
      '<form class="comment-form" id="commentForm"><input name="name" placeholder="' + esc(t("yourName")) + '" maxlength="60">' +
      '<textarea name="text" rows="3" placeholder="' + esc(t("yourComment")) + '" maxlength="600" required></textarea>' +
      '<button class="btn" type="submit">' + t("publish") + "</button></form>" +
      '<p class="notice">' + t("localNote") + "</p>") +
      sourcesHTML(p.sources);
    wireGalleries(app); wirePlaceDetails(app);
    $("#favBtn").addEventListener("click", function () { toast(toggleList("favorites", key) ? t("addedFav") : t("removedFav")); render(); });
    $("#likeBtn").addEventListener("click", function () { toggleLike(key); });
    wireCards(app);
    var bookForm = $("#bookForm");
    if (bookForm) bookForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var fd = new FormData(bookForm);
      var lines = [
        (state.lang === "ar" ? "مرحباً، أرغب بطلب حجز في " : "Hello, I would like to book at ") + p.name,
        t("guestName").replace(" *", "") + ": " + String(fd.get("gname") || "").trim(),
        t("phone").replace(" *", "") + ": " + String(fd.get("gphone") || "").trim()
      ];
      if (fd.get("arrival")) lines.push(t("arrival") + ": " + fd.get("arrival"));
      lines.push(t("nights") + ": " + (fd.get("nights") || 1));
      lines.push(t("guests") + ": " + (fd.get("guests") || 2));
      window.open("https://wa.me/" + phone.replace(/\D/g, "") + "?text=" + encodeURIComponent(lines.join("\n")), "_blank", "noopener");
    });
    var mapFailBtn = $("#mapFailBtn");
    if (mapFailBtn) mapFailBtn.addEventListener("click", function () {
      var frame = $("#osmFrame"), fb = $("#mapFallback");
      if (frame) frame.hidden = true;
      if (fb) fb.hidden = false;
      mapFailBtn.hidden = true;
    });
    var copyCoordsBtn = $("#copyCoordsBtn");
    if (copyCoordsBtn) copyCoordsBtn.addEventListener("click", function () {
      var txt = fmtCoord(p.lat) + ", " + fmtCoord(p.lng);
      if (navigator.clipboard) navigator.clipboard.writeText(txt).then(function () { toast(t("linkCopied")); })
        .catch(function (e) { logWarn("clipboard copy coords", e); toast(txt); });
      else toast(txt);
    });
    var placeLocateBtn = $("#placeLocateBtn");
    if (placeLocateBtn) placeLocateBtn.addEventListener("click", function () { locate(false); });
    $("#visBtn").addEventListener("click", function () { toast(toggleList("visited", key) ? t("addedVisited") : t("removedVisited")); render(); });
    $("#planBtn").addEventListener("click", function () { openPlanSheet(code, p); });
    $("#shareBtn").addEventListener("click", function () { openShareSheet(code, p); });
    $("#listenBtn").addEventListener("click", function () {
      var ab = $("#audioBtn");
      if (ab) { ab.click(); ab.scrollIntoView({ behavior: "smooth", block: "center" }); }
      else speakPlace(p);
    });
    wireAudio(p, pack);
    if (AUTH_ON) {
      RahhalAuth.recordVisit(key).catch(function (e) { logWarn("recordVisit place", e); });
      RahhalAuth.getPlaceSocial(key).then(function (soc) {
        /* قلب هذا الجهاز يُحسب في العدّاد حتى قبل مزامنته مشتركاً (دخول/شبكة) */
        var likedNow = store.get("likes", []).indexOf(key) !== -1;
        var heartsShown = soc.hearts + (likedNow && !soc.myHeart ? 1 : 0);
        var sec = document.createElement("section"); sec.className = "panel";
        sec.innerHTML = "<h2>" + t("sharedNote") + "</h2>" +
          '<p class="muted">' + t("avgRating") + ": " + (soc.ratingCount ? soc.ratingAverage + " (" + soc.ratingCount + ")" : "—") +
          " · " + heartsShown + " " + t("heartsShared") + " · " + soc.visits + " " + t("visits") + "</p>" +
          '<div class="actions"><button class="action-btn' + (soc.myHeart || likedNow ? " on" : "") + '" id="sharedHeartBtn">' + ICON.heart + t("like") + "</button></div>" +
          soc.comments.map(function (c) {
            return '<div class="comment"><b>' + esc(c.name || "") + "</b> <small>" + esc(String(c.date || "").slice(0, 10)) + "</small><p>" + esc(c.text || "") + "</p>" +
              (c.mine ? '<button class="action-btn" data-del-comment="' + esc(c.id) + '">' + t("deleteMine") + "</button>"
                      : '<button class="action-btn" data-report-comment="' + esc(c.id) + '">' + t("report") + "</button>") + "</div>";
          }).join("");
        var ratePanel = $("#rateRow"); if (ratePanel) ratePanel.closest("details,section").after(sec);
        var hb = $("#sharedHeartBtn", sec);
        if (hb) hb.addEventListener("click", function () { toggleLike(key); });
        sec.querySelectorAll("[data-del-comment]").forEach(function (b) {
          b.addEventListener("click", function () { RahhalAuth.deleteComment(b.dataset.delComment).then(render).catch(function (e) { toast(authErr(e)); }); });
        });
        sec.querySelectorAll("[data-report-comment]").forEach(function (b) {
          b.addEventListener("click", function () {
            if (!RahhalAuth.user()) { toast(t("needLogin")); nav({ view: "login" }); return; }
            RahhalAuth.reportComment(key, b.dataset.reportComment, "").then(function () { toast(t("report")); }).catch(function (e) { toast(authErr(e)); });
          });
        });
      }).catch(function (e) { logWarn("getPlaceSocial (shared ratings/comments unavailable)", e); });
    }

    app.querySelectorAll("[data-rate]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (AUTH_ON) {
          if (!RahhalAuth.user()) { toast(t("needLogin")); nav({ view: "login" }); return; }
          RahhalAuth.setRating(key, +b.dataset.rate).then(render).catch(function (e) { toast(authErr(e)); });
          return;
        }
        var r = store.get("ratings", {}); r[key] = +b.dataset.rate; store.set("ratings", r); render();
      });
    });
    $("#commentForm").addEventListener("submit", function (e) {
      e.preventDefault();
      var fd = new FormData(e.target);
      if (AUTH_ON) {
        if (!RahhalAuth.user()) { toast(t("needLogin")); nav({ view: "login" }); return; }
        RahhalAuth.postComment(key, String(fd.get("text") || "")).then(render).catch(function (err) { toast(authErr(err)); });
        return;
      }
      var all = store.get("comments", {});
      all[key] = all[key] || [];
      all[key].unshift({ name: String(fd.get("name") || "").trim() || "—", text: String(fd.get("text") || "").trim(), date: new Date().toLocaleDateString(langMeta().locale) });
      store.set("comments", all); render();
    });
  }).catch(function () { app.innerHTML = '<div class="empty">' + t("loadError") + "</div>"; });
}
function openPlanSheet(code, p) {
  var plans = store.get("plans", []);
  $("#sheet").innerHTML = '<div class="grab"></div><h2>' + t("addPlan") + ": " + esc(nameOf(p)) + "</h2>" +
    (plans.length ? "<p class=\"muted small\">" + t("choosePlan") + "</p>" + plans.map(function (pl, i) {
      return '<button class="country-row" data-plan="' + i + '"><span class="grow"><b>' + esc(pl.name) + "</b><small>" + resultsLabel((pl.items || []).length) + "</small></span></button>";
    }).join("") : "") +
    '<p class="muted small" style="margin-top:10px">' + t("orNew") + '</p><form id="newPlanForm" class="comment-form">' +
    '<input name="name" placeholder="' + esc(t("planName")) + '" maxlength="60" required>' +
    '<button class="btn" type="submit">' + t("create") + "</button></form>";
  $("#sheetWrap").hidden = false;
  function addTo(i) {
    var all = store.get("plans", []);
    all[i].items = all[i].items || [];
    var key = keyOf(code, p.id);
    if (all[i].items.indexOf(key) === -1) all[i].items.push(key);
    store.set("plans", all); closeSheet(); toast(t("addedPlan"));
  }
  $("#sheet").querySelectorAll("[data-plan]").forEach(function (b) {
    b.addEventListener("click", function () { addTo(+b.dataset.plan); });
  });
  $("#newPlanForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var all = store.get("plans", []);
    all.push({ name: String(new FormData(e.target).get("name") || "").trim(), items: [] });
    store.set("plans", all); addTo(all.length - 1);
  });
}

/* ---------- صفحات القائمة ---------- */
function resolveKeys(keys) {
  var codes = {};
  keys.forEach(function (k) { codes[k.split(":")[0]] = true; });
  return Promise.all(Object.keys(codes).map(function (c) { return loadPack(c).catch(function (e) { logWarn("resolveKeys loadPack " + c, e); return null; }); }))
    .then(function () {
      return keys.map(function (k) {
        var parts = k.split(":"); var code = parts[0], id = parts.slice(1).join(":");
        var p = findPlace(code, id);
        return p ? { p: p, code: code } : null;
      }).filter(Boolean);
    });
}
function renderListPage(app, listName, title, emptyText) {
  var meta = state.country && countryMeta(state.country);
  var head = '<div class="page-head"><h1>' + esc(title) + "</h1>" +
    (meta ? '<p class="muted">' + esc(nameOf(meta)) + "</p>" : "") + "</div>";
  app.innerHTML = head + '<div class="loading"><p>' + t("loading") + "</p></div>";
  resolveKeys(currentCountryKeys(store.get(listName, []))).then(function (items) {
    app.innerHTML = head +
      (items.length ? '<div class="grid">' + items.map(function (it) { return cardHTML(it.p, it.code); }).join("") + "</div>"
                    : '<div class="empty">' + esc(emptyText) + "</div>");
    wireCards(app);
  });
}
function planDayItems(pl, day) {
  pl.assign = pl.assign || {};
  return (pl.items || []).filter(function (k) { return (pl.assign[k] || 1) === day; });
}
function dayDistanceKm(items, byKey) {
  var total = 0, prev = null;
  items.forEach(function (k) {
    var it = byKey[k];
    if (it && validCoords(it.p)) {
      if (prev) total += haversine(prev.lat, prev.lng, +it.p.lat, +it.p.lng);
      prev = { lat: +it.p.lat, lng: +it.p.lng };
    }
  });
  return total;
}

function smartDayPlan(){
 var code=state.country; if(!code)return;
 /* بلا موقع، أو موقع في دولة أخرى: لا خطة «من موقعي» مخترعة */
 if(!state.pos||state.geoCountry!==code){toast(geoText("smartNeedLoc"));locate(false);return;}
 loadPack(code).then(function(pack){
  var origin=state.pos, MAX=75;
  function near(list){return (list||[]).filter(validCoords)
   .map(function(p){return {p:p,km:haversine(origin.lat,origin.lng,+p.lat,+p.lng)};})
   .filter(function(x){return x.km<=MAX;})
   .sort(function(a,b){return a.km-b.km;});}
  var lm=near(pack.landmarks), rs=near(pack.restaurants), ht=near(pack.hotels);
  if(lm.length<2){toast(geoText("smartFar"));return;}
  /* مرشحون: ٣ معالم + مطعم + فندق، مرتبة بأقرب جار من موقع الزائر،
     بلا تكرار نفس النقطة التقريبية، وكل تنقل ضمن 60 كم خطاً مستقيماً */
  var cand=lm.slice(0,3).concat(rs.slice(0,1),ht.slice(0,1));
  var seq=[],seenPt={},cur={lat:origin.lat,lng:origin.lng};
  while(cand.length){
   cand.sort(function(a,b){
     return haversine(cur.lat,cur.lng,+a.p.lat,+a.p.lng)-haversine(cur.lat,cur.lng,+b.p.lat,+b.p.lng);});
   var nxt=cand.shift();
   var pt=(+nxt.p.lat).toFixed(4)+","+(+nxt.p.lng).toFixed(4);
   if(seenPt[pt])continue;
   if(seq.length&&haversine(cur.lat,cur.lng,+nxt.p.lat,+nxt.p.lng)>60)continue;
   seenPt[pt]=true;seq.push(nxt);cur={lat:+nxt.p.lat,lng:+nxt.p.lng};
  }
  if(seq.length<2){toast(geoText("smartFar"));return;}
  var times=["09:00","11:00","13:00","15:30","18:00"];
  var meta=countryMeta(code);
  var plan={name:t("smartDay")+" · "+(meta?nameOf(meta):code),days:1,assign:{},times:{},
    items:seq.map(function(x){return keyOf(code,x.p.id);})};
  seq.forEach(function(x,i){plan.times[keyOf(code,x.p.id)]=times[i]||"";});
  var all=store.get("plans",[]); all.unshift(plan); store.set("plans",all);
  toast(t("addedPlan")+" · "+geoText("straightNote")); render();
 });
}
function sharePlanText(pl,byKey){
 var lines=[pl.name];
 (pl.items||[]).forEach(function(k){var it=byKey[k];if(!it)return;
  lines.push(((pl.times&&pl.times[k])?pl.times[k]+" · ":"")+nameOf(it.p)+(it.p.city?" · "+it.p.city:""));});
 lines.push(t("app")+" · "+location.origin+location.pathname);
 return lines.join("\n");
}
function renderMyComments(app){
  var all=store.get("comments",{}), keys=Object.keys(all);
  app.innerHTML='<div class="page-head"><h1>'+(state.lang==="ar"?"تعليقاتي":"My comments")+'</h1></div>'+
   (keys.length?'<div class="list-rows">'+keys.map(function(k){var p=k.split(":");return '<button class="list-row" data-cplace="'+esc(k)+'"><span class="grow"><b>'+esc(p.slice(1).join(":"))+'</b><small>'+esc((all[k][0]||{}).text||"")+'</small></span></button>';}).join("")+'</div>'
   :'<div class="empty">'+(state.lang==="ar"?"لا تعليقات بعد":"No comments yet")+'</div>');
  app.querySelectorAll("[data-cplace]").forEach(function(b){b.addEventListener("click",function(){var p=b.dataset.cplace.split(":");nav({view:"place",code:p[0],id:p.slice(1).join(":")});});});
}
function renderPlans(app) {
  var plans = store.get("plans", []);
  var keys = [];
  plans.forEach(function (pl) { (pl.items || []).forEach(function (k) { if (keys.indexOf(k) === -1) keys.push(k); }); });
  resolveKeys(keys).then(function (items) {
    var byKey = {};
    items.forEach(function (it) { byKey[keyOf(it.code, it.p.id)] = it; });
    function savePlans(all) { store.set("plans", all); render(); }
    app.innerHTML = '<div class="page-head"><h1>' + t("myPlans") + "</h1></div>" +
      '<p class="muted small">' + t("plannerNote") + "</p>" +
      '<p style="margin-top:12px"><button class="btn" id="smartDayBtn">' + t("smartDay") + "</button>" +
      '<span class="muted small"> ' + t("smartDayNote") + "</span></p>" +
      (store.get("favorites", []).length ?
        '<p style="margin-top:12px"><button class="btn secondary" id="planFromFav">' + ICON.bookmark + t("fromFavorites") + "</button></p>" : "") +
      (plans.length ? '<div class="list-rows">' + plans.map(function (pl, i) {
        var days = Math.max(1, Math.min(14, pl.days || 1));
        var dayBlocks = "";
        for (var d = 1; d <= days; d++) {
          var dayItems = planDayItems(pl, d);
          var dist = dayDistanceKm(dayItems, byKey);
          dayBlocks += '<div class="plan-day"><h3>' + (state.lang === "zh" ? t("day") + d + "天" : t("day") + " " + d) +
            (dayItems.length > 1 ? ' <span class="muted small">· ' + t("approxTotal") + ": " +
              "≈ " + (dist < 10 ? dist.toFixed(1) : Math.round(dist)) + " " + t("km") + "</span>" : "") + "</h3>" +
            (dayItems.length ? "<ol>" + dayItems.map(function (k, j) {
              var it = byKey[k];
              var leg = "";
              if (j > 0) {
                var prevIt = byKey[dayItems[j - 1]];
                if (it && prevIt && validCoords(it.p) && validCoords(prevIt.p)) {
                  var km = haversine(+prevIt.p.lat, +prevIt.p.lng, +it.p.lat, +it.p.lng);
                  leg = ' <span class="muted small">(≈ ' + (km < 10 ? km.toFixed(1) : Math.round(km)) + " " + t("km") + ")</span>";
                }
              }
              return "<li>" + ((pl.times&&pl.times[k])?'<b class="plan-time">'+esc(pl.times[k])+'</b> ':"") + (it ? '<button data-place="' + esc(it.p.id) + '" data-code="' + esc(it.code) + '" class="plan-place">' + esc(nameOf(it.p)) + "</button>" : esc(k)) + leg +
                ' <span class="plan-ops">' +
                (j > 0 ? '<button class="mini-btn" data-move="' + i + ":" + d + ":" + j + ':-1" aria-label="' + esc(t("moveUp")) + '">↑</button>' : "") +
                (j < dayItems.length - 1 ? '<button class="mini-btn" data-move="' + i + ":" + d + ":" + j + ':1" aria-label="' + esc(t("moveDown")) + '">↓</button>' : "") +
                (d < days ? '<button class="mini-btn" data-nextday="' + i + ":" + esc(k) + '">' + t("nextDay") + "</button>" : "") +
                '<button class="mini-btn" data-del-item="' + i + ":" + esc(k) + '">' + t("remove") + "</button></span></li>";
            }).join("") + "</ol>" : '<p class="muted small">—</p>') + "</div>";
        }
        return '<div class="plan-card"><div class="plan-head"><b>' + esc(pl.name) + "</b>" +
          '<span><button class="mini-btn" data-share-plan="' + i + '">' + t("sharePlan") + "</button>" +
          '<button class="mini-btn" data-del-plan="' + i + '">' + t("remove") + "</button></span></div>" +
          ((pl.items || []).length ? "" : '<p class="muted small">' + t("planEmptyItems") + "</p>") +
          '<div class="plan-tools"><label>' + t("daysCount") +
          ' <input type="number" min="1" max="14" value="' + days + '" data-plan-days="' + i + '"></label>' +
          ((pl.items || []).length > 1 ? '<button class="action-btn" data-auto="' + i + '">' + t("autoDistribute") + "</button>" : "") +
          "</div>" + dayBlocks + "</div>";
      }).join("") + "</div>" : '<div class="empty">' + t("emptyPlans") + "</div>") +
      '<form id="planForm" class="comment-form" style="margin-top:16px"><input name="name" placeholder="' + esc(t("planName")) + '" maxlength="60" required>' +
      '<button class="btn" type="submit">' + t("newPlan") + "</button></form>";
    wireCards(app);
    var sd=$("#smartDayBtn"); if(sd)sd.addEventListener("click",smartDayPlan);
    app.querySelectorAll("[data-share-plan]").forEach(function(b){b.addEventListener("click",function(){
      var txt=sharePlanText(plans[+b.dataset.sharePlan],byKey);
      if(navigator.share)navigator.share({title:plans[+b.dataset.sharePlan].name,text:txt}).catch(function(e){if(!e||e.name!=="AbortError")logWarn("navigator.share plan",e);});
      else if(navigator.clipboard)navigator.clipboard.writeText(txt).then(function(){toast(t("copied"));}).catch(function(e){logWarn("clipboard copy plan",e);});
    });});
    var fromFav = $("#planFromFav");
    if (fromFav) fromFav.addEventListener("click", function () {
      var all = store.get("plans", []);
      var favs = store.get("favorites", []).slice();
      all.push({ name: t("fromFavorites"), items: favs, days: Math.max(1, Math.ceil(favs.length / 3)), assign: {} });
      savePlans(all);
    });
    app.querySelectorAll("[data-del-plan]").forEach(function (b) {
      b.addEventListener("click", function () {
        var all = store.get("plans", []); all.splice(+b.dataset.delPlan, 1); savePlans(all);
      });
    });
    app.querySelectorAll("[data-del-item]").forEach(function (b) {
      b.addEventListener("click", function () {
        var cut = b.dataset.delItem.indexOf(":");
        var pi = +b.dataset.delItem.slice(0, cut), key = b.dataset.delItem.slice(cut + 1);
        var all = store.get("plans", []);
        all[pi].items = (all[pi].items || []).filter(function (k) { return k !== key; });
        if (all[pi].assign) delete all[pi].assign[key];
        savePlans(all);
      });
    });
    app.querySelectorAll("[data-plan-days]").forEach(function (inp) {
      inp.addEventListener("change", function () {
        var all = store.get("plans", []);
        var days = Math.max(1, Math.min(14, +inp.value || 1));
        all[+inp.dataset.planDays].days = days;
        var assign = all[+inp.dataset.planDays].assign || {};
        Object.keys(assign).forEach(function (k) { if (assign[k] > days) assign[k] = days; });
        all[+inp.dataset.planDays].assign = assign;
        savePlans(all);
      });
    });
    app.querySelectorAll("[data-auto]").forEach(function (b) {
      b.addEventListener("click", function () {
        var all = store.get("plans", []), pl = all[+b.dataset.auto];
        var days = Math.max(1, Math.min(14, pl.days || 1));
        /* تجميع حسب الدولة أولاً (لا يوم يخلط دولتين إن أمكن)، وداخل كل دولة ترتيب أقرب جار */
        var groups = {}, groupOrder = [];
        (pl.items || []).forEach(function (k) {
          var cc = k.split(":")[0];
          if (!groups[cc]) { groups[cc] = []; groupOrder.push(cc); }
          groups[cc].push(k);
        });
        var ordered = [];
        groupOrder.forEach(function (cc) {
          var remaining = groups[cc].slice();
          var cur = remaining.shift();
          if (cur) ordered.push(cur);
          while (remaining.length) {
            var curIt = byKey[cur], bestIdx = 0, bestKm = Infinity;
            remaining.forEach(function (k, idx) {
              var it = byKey[k];
              var km = (curIt && it && validCoords(curIt.p) && validCoords(it.p))
                ? haversine(+curIt.p.lat, +curIt.p.lng, +it.p.lat, +it.p.lng) : idx;
              if (km < bestKm) { bestKm = km; bestIdx = idx; }
            });
            cur = remaining.splice(bestIdx, 1)[0];
            ordered.push(cur);
          }
        });
        pl.items = ordered;
        pl.assign = {};
        var perDay = Math.ceil(ordered.length / days);
        ordered.forEach(function (k, idx) { pl.assign[k] = Math.min(days, Math.floor(idx / perDay) + 1); });
        savePlans(all);
      });
    });
    app.querySelectorAll("[data-move]").forEach(function (b) {
      b.addEventListener("click", function () {
        var parts = b.dataset.move.split(":");
        var all = store.get("plans", []), pl = all[+parts[0]];
        var dayItems = planDayItems(pl, +parts[1]);
        var j = +parts[2], dir = +parts[3];
        var a = dayItems[j], other = dayItems[j + dir];
        if (!a || !other) return;
        var ia = pl.items.indexOf(a), ib = pl.items.indexOf(other);
        pl.items[ia] = other; pl.items[ib] = a;
        savePlans(all);
      });
    });
    app.querySelectorAll("[data-nextday]").forEach(function (b) {
      b.addEventListener("click", function () {
        var cut = b.dataset.nextday.indexOf(":");
        var pi = +b.dataset.nextday.slice(0, cut), key = b.dataset.nextday.slice(cut + 1);
        var all = store.get("plans", []), pl = all[pi];
        pl.assign = pl.assign || {};
        pl.assign[key] = Math.min(pl.days || 1, (pl.assign[key] || 1) + 1);
        savePlans(all);
      });
    });
    $("#planForm").addEventListener("submit", function (e) {
      e.preventDefault();
      var all = store.get("plans", []);
      all.push({ name: String(new FormData(e.target).get("name") || "").trim(), items: [], days: 1, assign: {} });
      savePlans(all);
    });
  });
}
function renderLogin(app) {
  var user = AUTH_ON ? RahhalAuth.user() : null;
  if (!AUTH_ON) {
    app.innerHTML = '<div class="page-head"><h1>' + t("login") + "</h1></div>" +
      '<form class="panel" id="loginFormOff"><div class="field"><label for="loginEmailOff">' + t("email") + '</label>' +
      '<input id="loginEmailOff" type="email" autocomplete="email" placeholder="name@example.com" required></div>' +
      '<p style="margin-top:14px"><button class="btn" type="submit">' + t("sendCode") + "</button></p></form>";
    $("#loginFormOff").addEventListener("submit", function (e) {
      e.preventDefault(); toast(t("loginOff"));
    });
    return;
  }
  if (user) {
    app.innerHTML = '<div class="page-head"><h1>' + esc(RahhalAuth.displayName()) + '</h1><p class="muted" dir="ltr">' + esc(user.email) + "</p></div>" +
      '<form class="panel" id="nameForm"><div class="field"><label>' + t("yourDisplayName") + '</label>' +
      '<input name="name" maxlength="60" value="' + esc(user.name || "") + '"></div>' +
      '<p style="margin-top:14px"><button class="btn" type="submit">' + t("save") + "</button></p></form>" +
      '<section class="panel"><p><button class="btn secondary" id="logoutBtn">' + t("logout") + "</button></p>" +
      '<p style="margin-top:18px"><button class="btn secondary" id="deleteAcctBtn">' + t("deleteAccount") + "</button></p></section>";
    $("#nameForm").addEventListener("submit", function (e) {
      e.preventDefault();
      RahhalAuth.setName(new FormData(e.target).get("name")).then(function () { toast(t("save")); render(); })
        .catch(function (err) { toast(authErr(err)); });
    });
    $("#logoutBtn").addEventListener("click", function () { RahhalAuth.logout().then(render); });
    $("#deleteAcctBtn").addEventListener("click", function () {
      if (!confirm(t("deleteAccount") + "?")) return;
      RahhalAuth.deleteAccount().then(render).catch(function (err) { toast(authErr(err)); });
    });
    return;
  }
  var DIAL = [["+966","السعودية"],["+967","اليمن"],["+235","تشاد"],["+20","مصر"],["+971","الإمارات"],["+974","قطر"],["+968","عُمان"],["+965","الكويت"],["+973","البحرين"],["+962","الأردن"],["+961","لبنان"],["+963","سوريا"],["+964","العراق"],["+970","فلسطين"],["+212","المغرب"],["+216","تونس"],["+213","الجزائر"],["+218","ليبيا"],["+249","السودان"],["+222","موريتانيا"],["+90","تركيا"],["+98","إيران"],["+92","باكستان"],["+91","الهند"],["+60","ماليزيا"],["+62","إندونيسيا"],["+66","تايلاند"],["+81","اليابان"],["+86","الصين"],["+33","فرنسا"]];
  var waOn = RahhalAuth.whatsappEnabled && RahhalAuth.whatsappEnabled();
  app.innerHTML = '<div class="page-head"><h1>' + t("login") + "</h1></div>" +
    '<div class="login-tabs" role="tablist">' +
    '<button type="button" class="login-tab selected" id="tabEmail" role="tab">' + t("byEmail") + "</button>" +
    '<button type="button" class="login-tab" id="tabWa" role="tab">' + t("byWhatsApp") + "</button></div>" +
    '<form class="panel" id="loginForm" novalidate><div class="field"><label for="loginEmail">' + t("email") + '</label>' +
    '<input id="loginEmail" type="email" autocomplete="email" placeholder="name@example.com" required></div>' +
    '<p style="margin-top:14px"><button class="btn" type="submit" id="sendCodeBtn">' + t("sendCode") + "</button></p>" +
    '<p class="notice" id="codeSentNote" hidden>' + t("codeSent") + "</p>" +
    '<div class="field"><label for="loginCode">' + t("code") + '</label>' +
    '<input id="loginCode" inputmode="numeric" autocomplete="one-time-code" maxlength="6"></div>' +
    '<p style="margin-top:14px"><button class="btn secondary" type="button" id="confirmBtn">' + t("confirm") + "</button></p></form>" +
    '<form class="panel" id="waForm" novalidate hidden>' +
    (waOn ? "" : '<p class="notice">' + t("waSoon") + "</p>") +
    '<div class="field"><label for="waPhone">' + t("phone") + '</label>' +
    '<div class="phone-row"><select id="waDial" aria-label="مفتاح الدولة">' +
    DIAL.map(function (d) { return '<option value="' + d[0] + '">' + esc(d[1]) + " " + d[0] + "</option>"; }).join("") +
    '</select><input id="waPhone" type="tel" inputmode="tel" autocomplete="tel-national" placeholder="5xxxxxxxx"></div></div>' +
    '<p style="margin-top:14px"><button class="btn" type="submit" id="waSendBtn">' + t("sendCode") + "</button></p>" +
    '<p class="notice" id="waSentNote" hidden>' + t("waCodeSent") + "</p>" +
    '<div class="field"><label for="waCode">' + t("code") + '</label>' +
    '<input id="waCode" inputmode="numeric" autocomplete="one-time-code" maxlength="6"></div>' +
    '<p style="margin-top:14px"><button class="btn secondary" type="button" id="waConfirmBtn">' + t("confirm") + "</button></p></form>";
  function showTab(wa) {
    $("#loginForm").hidden = wa; $("#waForm").hidden = !wa;
    $("#tabEmail").classList.toggle("selected", !wa);
    $("#tabWa").classList.toggle("selected", wa);
  }
  $("#tabEmail").addEventListener("click", function () { showTab(false); });
  $("#tabWa").addEventListener("click", function () { showTab(true); });
  $("#waForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var num = String($("#waPhone").value || "").replace(/\D/g, "").replace(/^0+/, "");
    var btn = $("#waSendBtn"); btn.disabled = true;
    RahhalAuth.sendWhatsAppCode($("#waDial").value + num).then(function () {
      $("#waSentNote").hidden = false; $("#waCode").focus();
      setTimeout(function () { btn.disabled = false; }, 60000);
    }).catch(function (err) { btn.disabled = false; toast(authErr(err)); });
  });
  $("#waConfirmBtn").addEventListener("click", function () {
    RahhalAuth.verifyWhatsAppCode($("#waCode").value).then(function () { toast(t("login")); render(); })
      .catch(function (err) { toast(authErr(err)); });
  });
  $("#loginForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var btn = $("#sendCodeBtn"); btn.disabled = true;
    RahhalAuth.sendCode($("#loginEmail").value).then(function () {
      $("#codeSentNote").hidden = false; $("#loginCode").focus();
      setTimeout(function () { btn.disabled = false; }, 60000);
    }).catch(function (err) { btn.disabled = false;
      toast(err && (err.code === 403 || /paused/i.test(String(err.message || ""))) ? t("loginOff") : authErr(err)); });
  });
  $("#confirmBtn").addEventListener("click", function () {
    RahhalAuth.verifyCode($("#loginCode").value).then(function () { toast(t("login")); render(); })
      .catch(function (err) { toast(authErr(err)); });
  });
}
function renderSettings(app) {
  app.innerHTML = '<div class="page-head"><h1>' + t("settings") + "</h1></div>" +
    '<section class="panel"><p>' + t("settingsText") + "</p>" +
    '<div class="field"><label>' + t("language") + '</label><div class="lang-row lang-grid">' +
    LANGS.map(function (l) {
      return '<button data-set-lang="' + l.code + '" class="' + (state.lang === l.code ? "selected" : "") + '">' + esc(l.label) + "</button>";
    }).join("") + "</div></div>" +
    '<div class="field"><label>' + t("appearance") + '</label><div class="lang-row">' +
    '<button data-set-theme="light" class="' + (state.theme === "light" ? "selected" : "") + '">' + t("light") + "</button>" +
    '<button data-set-theme="dark" class="' + (state.theme === "dark" ? "selected" : "") + '">' + t("dark") + "</button></div></div>" +
    '<p style="margin-top:18px"><button class="btn secondary" id="clearBtn">' + t("clearData") + "</button></p>" +
    '<p class="muted small" style="margin-top:14px">' + t("app") + " · " + t("version") + " " + esc(CFG.version || "1.0.0") +
    ' · <a href="privacy.html">' + t("privacy") + "</a></p></section>";
  app.querySelectorAll("[data-set-lang]").forEach(function (b) {
    b.addEventListener("click", function () { setLang(b.dataset.setLang); });
  });
  app.querySelectorAll("[data-set-theme]").forEach(function (b) {
    b.addEventListener("click", function () {
      state.theme = b.dataset.setTheme; store.set("theme", state.theme); applyChrome(); render();
    });
  });
  $("#clearBtn").addEventListener("click", function () {
    ["favorites", "likes", "visited", "plans", "ratings", "comments", "notifications", "suggestions", "cache:index"].forEach(function (k) { store.del(k); });
    ((state.index && state.index.countries) || []).forEach(function (c) { store.del("cache:pack:" + c.code); }); state.packs = {};
    toast(t("cleared")); render();
  });
}
/* ---------- مساعدة: مساعد محلي من بيانات التطبيق + مراسلة الإدارة ----------
   بصدق: هذا مساعد محلي يبحث في بيانات التطبيق نفسها (دول/معالم/فنادق/
   مطاعم/عروض) ويجيب فوراً بلا خادم. نموذج AI خارجي (محادثة حرة) يحتاج
   خدمة مدفوعة ومفتاحاً خادمياً لاحقاً، ولا يُدّعى وجوده الآن. */
function helpNorm(x){return String(x||"").toLowerCase()
 .replace(/[\u064B-\u0652]/g,"").replace(/ة/g,"ه").replace(/ى/g,"ي")
 .replace(/[إأآ]/g,"ا").replace(/[^a-z0-9\u0600-\u06FF ]/g," ").replace(/\s+/g," ").trim();}
function helpPlaceBtn(p,code){
 return '<button class="help-place" type="button" data-help-place="'+esc(code)+":"+esc(p.id)+'">📍 '+
  esc(p.name)+(p.city?" · "+esc(p.city):"")+'</button>';
}
/* مساعد ذكي من بيانات التطبيق نفسه: يصمم خطط رحلات فعلية من معالم
   الدولة الحالية ومطاعمها وفنادقها. بصدق: ليس نموذجاً خارجياً ولا
   يحتاج خادماً — ذكاؤه من بيانات رحّال العالم على جهازك. */
var lastHelpPlan="";
var PLAN_INTERESTS={
 history:{label:"🏛️ تاريخ وآثار",keys:["أثري","تاريخ","ثقافي","ديني","قصر","قلعة","متحف","حصن","قديم"],
  tip:"ركّزنا على الأثري والتاريخي — خذ وقتك في كل موقع واقرأ قصته من صفحته."},
 nature:{label:"🌿 طبيعة",keys:["طبيع","ساحل","جبلي","وادي","شلال","جزيرة","بحر","جبل","غابة","صحراء","بحيرة"],
  tip:"ركّزنا على الطبيعة — ابدأ مبكراً لتفادي الحر واستمتع بالإطلالات."},
 family:{label:"👨‍👩‍👧 عائلة وأطفال",keys:["حديقة","منتزه","شاطئ","بحري","ترفيه","أكواريوم","ملاهي","ساحل","طبيع"],
  tip:"اخترنا أماكن مريحة للعائلة والأطفال، بإيقاع هادئ وفواصل راحة."},
 romantic:{label:"💑 رومانسي",keys:["ساحل","طبيع","شاطئ","جزيرة","بحر","إطلالة","غروب","وادي"],
  tip:"أجواء هادئة وإطلالات جميلة — المساء عند الغروب هو ذروة اليوم."},
 budget:{label:"💰 ميزانية خفيفة",keys:["طبيع","ساحل","ثقافي","سوق","حديقة","منتزه"],
  tip:"اخترنا معالم عامة ومفتوحة غالباً؛ الأسعار غير المؤكدة لا نعرضها — «السعر عند التواصل»."},
 general:{label:"✨ الأبرز",keys:[],tip:"جمعنا لك أبرز ما في الدولة بإيقاع متوازن."}
};
function planParseDays(nq){
 if(/يومين|يومان|ليلتين/.test(nq))return 2;
 if(/اسبوع|أسبوع/.test(nq))return 7;
 var m=/([0-9٠-٩]+)\s*(ايام|يوم|ليال|ليالي)/.exec(nq);
 if(m){var d=parseInt(m[1].replace(/[٠-٩]/g,function(c){return "٠١٢٣٤٥٦٧٨٩".indexOf(c);}),10);
  if(d>=1&&d<=14)return d;}
 if(/ثلاث|٣/.test(nq)&&/ايام/.test(nq))return 3;
 if(/خمس|٥/.test(nq)&&/ايام/.test(nq))return 5;
 if(/يوم واحد|خطه يوم|خطة يوم/.test(nq))return 1;
 return 0;
}
function planParseInterest(nq){
 if(/عائله|عائلة|اطفال|أطفال|اسره|أسرة/.test(nq))return "family";
 if(/رومانسي|شهر عسل|زوج/.test(nq))return "romantic";
 if(/ميزانيه|ميزانية|رخيص|اقتصادي|توفير/.test(nq))return "budget";
 if(/تاريخ|اثار|آثار|اثري|أثري|تراث/.test(nq))return "history";
 if(/طبيعه|طبيعة|جبال|شواطئ|بحر/.test(nq))return "nature";
 return "";
}
function planScore(place,interest){
 var keys=(PLAN_INTERESTS[interest]||PLAN_INTERESTS.general).keys;
 var hay=[place.category,place.name,place.city,place.region].join(" ");
 var sc=0; keys.forEach(function(k){if(hay.indexOf(k)!==-1)sc+=3;});
 if(place.images&&place.images.length)sc+=1;
 return sc;
}
function buildTripPlan(pack,meta,code,days,interest){
 interest=interest||"general";
 var info=PLAN_INTERESTS[interest]||PLAN_INTERESTS.general;
 var landmarks=(pack.landmarks||[]).slice().sort(function(a,b){
  return planScore(b,interest)-planScore(a,interest);});
 var rests=(pack.restaurants||[]).slice();
 var hotels=(pack.hotels||[]).slice().sort(function(a,b){
  return planScore(b,interest)-planScore(a,interest);});
 if(!landmarks.length)return {text:"لا معالم موثقة في "+nameOf(meta)+" بعد لبناء خطة."};
 var dayNames=["اليوم الأول","اليوم الثاني","اليوم الثالث","اليوم الرابع","اليوم الخامس","اليوم السادس","اليوم السابع"];
 var html="",plain="✨ خطة "+(days===1?"يوم":days+" أيام")+" في "+nameOf(meta)+" — "+info.label+"\n"+info.tip+"\n";
 for(var d=0;d<days;d++){
  var morning=landmarks[(d*2)%landmarks.length];
  var afternoon=landmarks[(d*2+1)%landmarks.length];
  var dinner=rests.length?rests[d%rests.length]:null;
  var title=dayNames[d]||("اليوم "+(d+1));
  html+='<div class="plan-day"><b class="plan-day-title">🗓️ '+title+'</b>'+
   '<span class="plan-when">☀️ صباحاً</span>'+helpPlaceBtn(morning,code)+
   (afternoon&&afternoon.id!==morning.id?'<span class="plan-when">🌤️ عصراً</span>'+helpPlaceBtn(afternoon,code):"")+
   (dinner?'<span class="plan-when">🌙 مساءً — عشاء</span>'+helpPlaceBtn(dinner,code):"")+'</div>';
  plain+="\n"+title+":\n☀️ صباحاً: "+morning.name+(morning.city?" ("+morning.city+")":"")+
   (afternoon&&afternoon.id!==morning.id?"\n🌤️ عصراً: "+afternoon.name+(afternoon.city?" ("+afternoon.city+")":""):"")+
   (dinner?"\n🌙 عشاء: "+dinner.name+(dinner.city?" ("+dinner.city+")":""):"")+"\n";
 }
 if(hotels.length){
  html+='<div class="plan-day plan-stay"><b class="plan-day-title">🏨 أين تسكن؟</b>'+
   hotels.slice(0,2).map(function(h){return helpPlaceBtn(h,code);}).join("")+'</div>';
  plain+="\n🏨 السكن: "+hotels.slice(0,2).map(function(h){return h.name;}).join(" · ")+"\n";
 }
 plain+="\n— خطة من بيانات رحّال العالم";
 lastHelpPlan=plain;
 html+='<button class="help-place plan-copy" type="button" data-copy-plan="1">📋 نسخ الخطة</button>';
 return {text:"✨ خطتك في "+nameOf(meta)+" ("+(days===1?"يوم واحد":days+" أيام")+" · "+info.label+") جاهزة — اضغط أي مكان لفتح صفحته. "+info.tip,
  html:html,plain:plain};
}
function helpAnswer(q,opts){
 opts=opts||{};
 var nq=helpNorm(q), code=state.country, pack=state.packs[code];
 var meta=code&&countryMeta(code);
 function top(list,label){
  var items=(list||[]).slice(0,3);
  if(!items.length)return Promise.resolve({text:"لا "+label+" موثقة في "+(meta?nameOf(meta):"هذه الدولة")+" بعد."});
  return Promise.resolve({text:"أبرز "+label+" في "+nameOf(meta)+":",
   html:items.map(function(p){return helpPlaceBtn(p,code);}).join("")});
 }
 function ensurePack(fn){
  if(pack)return Promise.resolve(fn(pack));
  return loadPack(code).then(function(pk){pack=pk;return fn(pk);})
   .catch(function(){return {text:"تعذّر تحميل بيانات الدولة الآن — حاول مجدداً."};});
 }
 /* مصمم الرحلات */
 var wantsPlan=opts.forcePlan||/خطه|رحله|برنامج|صمم|يومين|يومان|ايام/.test(nq);
 if(wantsPlan){
  var days=opts.days||planParseDays(nq);
  var interest=opts.interest||planParseInterest(nq);
  if(!days){
   return Promise.resolve({text:"✨ بكل سرور! كم مدة رحلتك في "+(meta?nameOf(meta):"الدولة")+"؟",
    html:[[1,"يوم واحد"],[2,"يومان"],[3,"٣ أيام"],[5,"٥ أيام"]].map(function(o){
     return '<button class="help-place plan-choice" type="button" data-plan-days="'+o[0]+'"'+
      (interest?' data-plan-interest="'+interest+'"':"")+'>🗓️ '+o[1]+'</button>';}).join("")});
  }
  return ensurePack(function(pk){return buildTripPlan(pk,meta,code,days,interest||"general");});
 }
 if(/^(سلام|مرحبا|هلا|اهلا|hi|hello)/.test(nq))
  return Promise.resolve({text:"أهلاً بك 👋 جرّب «✨ صمم لي رحلة» وسأبني لك خطة أيام من معالم "+(meta?nameOf(meta):"الدولة")+" ومطاعمها وفنادقها، أو اسألني عن أي مكان."});
 if(/اعلان|اعلن|متجر|اشتراك|advertis/.test(nq))
  return Promise.resolve({text:"للإعلان: اختر المدة والموضع، اكتب اسم متجرك وواتساب وعنوان الإعلان، وأرسل — يصل المسؤول جاهزاً ويبقى «قيد مراجعة الطلب» حتى الاعتماد وطلب الدفع.",
   html:'<button class="help-place" type="button" data-help-go="advertise">📣 افتح «أعلن معنا»</button>'});
 if(/عرض|عروض|خصم|باقه|offer/.test(nq))
  return loadOffers().then(function(all){
   var offers=activeOffers(all,visitorOffersCode());
   if(!offers.length)return {text:"لا عروض فعالة في "+(meta?nameOf(meta):"دولتك")+" حالياً."};
   return {text:"🎁 عروض "+nameOf(meta)+" الفعالة:",html:offers.slice(0,3).map(function(o){
    return '<div class="help-offer">🎁 <b>'+esc(o.title)+'</b> '+esc(o.discount||"")+
     (o.ends?' <small>حتى '+esc(o.ends)+'</small>':"")+'</div>';}).join("")};
  });
 if(/سعر|اسعار|بكم|price/.test(nq))
  return Promise.resolve({text:"لا نعرض أسعاراً غير موثقة؛ الفنادق والمطاعم بلا سعر مؤكد تظهر «السعر عند التواصل»."});
 if(/دخول|تسجيل|حساب|login/.test(nq))
  return Promise.resolve({text:"الدخول ببريدك: يصلك رمز من ٦ أرقام، بلا كلمة مرور.",
   html:'<button class="help-place" type="button" data-help-go="login">👤 تسجيل الدخول</button>'});
 if(/قريب|موقعي|near/.test(nq))
  return Promise.resolve({text:state.pos?"موقعك محدد — قسم «قريب منك» في الرئيسية يعرض الأقرب ضمن ١٠٠ كم.":
   "اضغط «حدد موقعي» في الشريط أعلى الرئيسية، وسأعرض أقرب المعالم والفنادق والمطاعم. موقعك يبقى على جهازك."});
 var countries=(state.index&&state.index.countries)||[];
 var hitC=countries.filter(function(c){return c.available!==false&&
  (nq.indexOf(helpNorm(c.name))!==-1||nq.indexOf(helpNorm(c.nameEn))!==-1);})[0];
 if(hitC&&hitC.code!==code)
  return loadPack(hitC.code).then(function(pk){
   return {text:nameOf(hitC)+": "+(pk.landmarks||[]).length+" معلم · "+(pk.hotels||[]).length+
    " فندق · "+(pk.restaurants||[]).length+" مطعم. أبرز معالمها:",
    html:(pk.landmarks||[]).slice(0,3).map(function(p){return helpPlaceBtn(p,hitC.code);}).join("")+
     '<button class="help-place" type="button" data-help-country="'+esc(hitC.code)+'">🌍 افتح '+esc(nameOf(hitC))+'</button>'};
  }).catch(function(){return {text:"تعذّر تحميل بيانات "+nameOf(hitC)+" الآن."};});
 if(/فندق|فنادق|hotel|اسكن|سكن/.test(nq)&&!/قريب/.test(nq))
  return ensurePack(function(pk){return top(pk.hotels,"الفنادق");}).then(function(r){return r;});
 if(/مطعم|مطاعم|اكل|جوع|restaurant/.test(nq))
  return ensurePack(function(pk){return top(pk.restaurants,"المطاعم");}).then(function(r){return r;});
 if(/معلم|معالم|اثار|سياح|landmark/.test(nq))
  return ensurePack(function(pk){return top(pk.landmarks,"المعالم");}).then(function(r){return r;});
 /* اهتمام وحده (عائلة/رومانسي/تاريخ/طبيعة/ميزانية): اقتراحات مخصصة */
 var interestOnly=planParseInterest(nq);
 if(interestOnly)
  return ensurePack(function(pk){
   var info=PLAN_INTERESTS[interestOnly];
   var items=(pk.landmarks||[]).slice().sort(function(a,b){
    return planScore(b,interestOnly)-planScore(a,interestOnly);}).slice(0,3);
   return {text:info.label+" في "+nameOf(meta)+" — "+info.tip,
    html:items.map(function(p){return helpPlaceBtn(p,code);}).join("")+
     '<button class="help-place plan-choice" type="button" data-plan-days="3" data-plan-interest="'+interestOnly+'">✨ حوّلها إلى خطة ٣ أيام</button>'};
  });
 return ensurePack(function(pk){
  var words=nq.split(" ").filter(function(w){return w.length>2;});
  var all=(pk.landmarks||[]).concat(pk.hotels||[],pk.restaurants||[]);
  var scored=all.map(function(p){
   var hay=helpNorm([p.name,p.nameEn,p.city,p.region,p.category].join(" "));
   var sc=words.reduce(function(s,w){return s+(hay.indexOf(w)!==-1?1:0);},0);
   return {p:p,sc:sc};}).filter(function(x){return x.sc>0;})
   .sort(function(a,b){return b.sc-a.sc;}).slice(0,3);
  if(scored.length)
   return {text:"وجدت لك في "+nameOf(meta)+":",
    html:scored.map(function(x){return helpPlaceBtn(x.p,code);}).join("")};
  return {text:"لم أجد إجابة مؤكدة من بيانات التطبيق. جرّب «✨ صمم لي رحلة» أو اسم معلم أو فندق أو دولة، أو راسل الإدارة وسيساعدك اسامه بنفسه."};
 });
}
function renderSupport(app) {
 var ar=state.lang==="ar";
 var meta=state.country&&countryMeta(state.country);
 app.innerHTML='<div class="page-head"><h1>'+(ar?"مساعد رحّال الذكي ✨":"Rahhal Smart Assistant ✨")+'</h1></div>'+
  '<section class="panel help-panel">'+
  '<div class="help-head"><span class="help-avatar" aria-hidden="true">✨</span>'+
  '<span class="help-head-txt"><b>مساعد رحّال الذكي</b><small><i class="help-dot"></i> يصمم رحلتك من بيانات '+
  esc(meta?nameOf(meta):"التطبيق")+' مباشرة</small></span></div>'+
  '<div class="help-msgs" id="helpMsgs" aria-live="polite"></div>'+
  '<div class="help-chips">'+
  '<button class="choice help-chip help-chip-main" type="button" data-help-action="plan">✨ صمم لي رحلة</button>'+
  '<button class="choice help-chip" type="button" data-help-action="day">🗺️ خطة يوم</button>'+
  '<button class="choice help-chip" type="button" data-help-action="hotel">🏨 أفضل فندق</button>'+
  '<button class="choice help-chip" type="button" data-help-action="food">🍽️ أين آكل؟</button>'+
  '<button class="choice help-chip" type="button" data-help-action="offers">🎁 عروض اليوم</button>'+
  '<button class="choice help-chip help-admin-chip" type="button" id="helpAdminBtn">✉️ مراسلة الإدارة</button></div>'+
  '<form class="help-form" id="helpForm"><input name="q" placeholder="اسأل المساعد… مثال: خطة ٣ أيام عائلية" autocomplete="off" required>'+
  '<button class="btn help-send" type="submit" aria-label="إرسال">➤</button></form>'+
  '<div id="helpAdminBox" hidden></div>'+
  '<p class="muted small">مساعد ذكي يعمل من بيانات التطبيق على جهازك — ليس نموذجاً خارجياً، ولا يخترع أسعاراً أو أماكن.</p></section>';
 var msgsEl=$("#helpMsgs");
 var history=store.get("helpChat",[]);
 var planState={days:null,interest:null};
 function scrollMsgs(){msgsEl.scrollTop=msgsEl.scrollHeight;}
 function bubble(who,text,html){
  var d=document.createElement("div");
  d.className="help-msg "+who;
  d.innerHTML='<div class="help-bubble">'+(who==="bot"?'<span class="help-bot-ico">✨</span> ':"")+esc(text)+(html||"")+"</div>";
  msgsEl.appendChild(d); scrollMsgs();
  wireBubble(d);
  return d;
 }
 function typingBubble(){
  var d=document.createElement("div");
  d.className="help-msg bot";
  d.innerHTML='<div class="help-bubble help-typing" aria-label="يكتب"><span></span><span></span><span></span></div>';
  msgsEl.appendChild(d); scrollMsgs();
  return d;
 }
 function wireBubble(d){
  d.querySelectorAll("[data-help-place]").forEach(function(b){
   b.addEventListener("click",function(){var p=b.dataset.helpPlace.split(":");
    nav({view:"place",code:p[0],id:p.slice(1).join(":")});});});
  d.querySelectorAll("[data-help-go]").forEach(function(b){
   b.addEventListener("click",function(){nav({view:b.dataset.helpGo});});});
  d.querySelectorAll("[data-help-country]").forEach(function(b){
   b.addEventListener("click",function(){state.country=b.dataset.helpCountry;
    store.set("country",state.country);nav({view:"home"});});});
  d.querySelectorAll("[data-copy-plan]").forEach(function(b){
   b.addEventListener("click",function(){
    var done=function(){toast("📋 نُسخت خطتك — الصقها أين تشاء.");};
    if(navigator.clipboard&&navigator.clipboard.writeText)
     navigator.clipboard.writeText(lastHelpPlan).then(done).catch(function(){toast("تعذّر النسخ التلقائي.");});
    else toast("تعذّر النسخ التلقائي على هذا الجهاز.");
   });});
  d.querySelectorAll("[data-plan-days]").forEach(function(b){
   b.addEventListener("click",function(){
    planState.days=+b.dataset.planDays;
    if(b.dataset.planInterest){planState.interest=b.dataset.planInterest;finishPlan();}
    else askInterest();
   });});
  d.querySelectorAll("[data-plan-interest]").forEach(function(b){
   if(b.hasAttribute("data-plan-days"))return;
   b.addEventListener("click",function(){
    planState.interest=b.dataset.planInterest;finishPlan();});
  });
 }
 function askInterest(){
  bubble("me",planState.days===1?"يوم واحد":planState.days+" أيام");
  bubble("bot","جميل 🗓️ ما اهتمامك الأكبر في الرحلة؟",
   Object.keys(PLAN_INTERESTS).filter(function(k){return k!=="general";}).map(function(k){
    return '<button class="help-place plan-choice" type="button" data-plan-interest="'+k+'">'+PLAN_INTERESTS[k].label+'</button>';}).join("")+
   '<button class="help-place plan-choice" type="button" data-plan-interest="general">✨ الأبرز عموماً</button>');
 }
 function finishPlan(){
  bubble("me",(PLAN_INTERESTS[planState.interest]||PLAN_INTERESTS.general).label);
  var typing=typingBubble();
  var started=Date.now();
  helpAnswer("",{forcePlan:true,days:planState.days,interest:planState.interest}).then(function(ans){
   var wait=Math.max(0,650-(Date.now()-started));
   setTimeout(function(){typing.remove();bubble("bot",ans.text,ans.html);
    history.push({who:"bot",text:ans.text});store.set("helpChat",history.slice(-30));},wait);
  }).catch(function(){typing.remove();bubble("bot","تعذّر بناء الخطة الآن — حاول مجدداً.");});
 }
 function startPlan(){
  bubble("me","✨ صمم لي رحلة");
  planState={days:null,interest:null};
  bubble("bot","✨ بكل سرور! سأصمم لك خطة من معالم "+(meta?nameOf(meta):"الدولة")+" ومطاعمها وفنادقها. كم مدة رحلتك؟",
   [[1,"يوم واحد"],[2,"يومان"],[3,"٣ أيام"],[5,"٥ أيام"]].map(function(o){
    return '<button class="help-place plan-choice" type="button" data-plan-days="'+o[0]+'">🗓️ '+o[1]+'</button>';}).join(""));
 }
 if(!history.length)bubble("bot","أهلاً 👋 أنا مساعد رحّال الذكي. اضغط «✨ صمم لي رحلة» وسأبني لك خطة أيام حقيقية من بيانات "+(meta?nameOf(meta):"الدولة")+"، أو اسألني عن فندق ومطعم وعروض.");
 else history.slice(-20).forEach(function(m){bubble(m.who,m.text);});
 var myReq=store.get("myHelpRequest",null);
 if(myReq){
  var rec=store.get("admin:messages",[]).filter(function(m){return m.id===myReq.id;})[0];
  if(rec&&rec.reply&&!myReq.replySeen){
   bubble("bot","رد الإدارة: "+rec.reply);
   myReq.replySeen=true;store.set("myHelpRequest",myReq);
  }else if(rec&&!rec.reply)bubble("bot","رسالتك للإدارة ⏳ قيد المراجعة، وسنرد عليك هنا.");
 }
 function ask(q){
  bubble("me",q);
  history.push({who:"me",text:q});store.set("helpChat",history.slice(-30));
  var typing=typingBubble();
  var started=Date.now();
  helpAnswer(q).then(function(ans){
   var wait=Math.max(0,650-(Date.now()-started));
   setTimeout(function(){typing.remove();bubble("bot",ans.text,ans.html);
    history.push({who:"bot",text:ans.text});store.set("helpChat",history.slice(-30));},wait);
  }).catch(function(){typing.remove();bubble("bot","تعذّرت الإجابة الآن — حاول مجدداً أو راسل الإدارة.");});
 }
 $("#helpForm").addEventListener("submit",function(e){e.preventDefault();
  var q=e.target.q.value.trim();if(!q)return;e.target.q.value="";ask(q);});
 app.querySelectorAll("[data-help-action]").forEach(function(b){
  b.addEventListener("click",function(){
   var a=b.dataset.helpAction;
   if(a==="plan")startPlan();
   else if(a==="day")ask("🗺️ خطة يوم واحد");
   else if(a==="hotel")ask("🏨 أفضل فندق");
   else if(a==="food")ask("🍽️ أين آكل؟");
   else if(a==="offers")ask("🎁 عروض اليوم");
  });});
 $("#helpAdminBtn").addEventListener("click",function(){
  var box=$("#helpAdminBox");box.hidden=!box.hidden;
  if(box.hidden||box.innerHTML)return;
  box.innerHTML='<form class="comment-form help-admin-form" id="helpAdminForm">'+
   '<h3>✉️ مراسلة الإدارة</h3>'+
   '<input name="name" placeholder="اسمك *" required>'+
   '<input name="contact" placeholder="واتساب أو بريد للرد *" required>'+
   '<textarea name="message" placeholder="ما الذي تحتاجه؟ *" rows="3" required></textarea>'+
   '<button class="btn ad-submit" type="submit">إرسال للإدارة</button></form>';
  $("#helpAdminForm").addEventListener("submit",function(e){e.preventDefault();
   var fd=new FormData(e.target);
   var req={id:"help-"+Date.now(),name:String(fd.get("name")).trim(),
    contact:String(fd.get("contact")).trim(),message:String(fd.get("message")).trim(),
    country:state.country||"",status:"pending",date:new Date().toISOString(),reply:""};
   if(!req.name||!req.contact||!req.message){toast("أكمل الاسم ووسيلة التواصل والرسالة.");return;}
   var all=store.get("admin:messages",[]);all.unshift(req);store.set("admin:messages",all);
   store.set("myHelpRequest",{id:req.id});
   box.hidden=true;
   bubble("bot","وصلت رسالتك للإدارة ✓ ⏳ قيد المراجعة — سيرد عليك اسامه هنا أو على وسيلة التواصل.");
   toast("أُرسلت رسالتك للإدارة.");});
 });
}

/* ---------- الموجّه ---------- */
function render() { stopAudio(); if (fileAudio) { fileAudio.pause(); fileAudio = null; fileAudioBtn = null; }
  clearInterval(state.heroTimer);
  if (state.speaking && "speechSynthesis" in window) { speechSynthesis.cancel(); state.speaking = false; }
  applyChrome();
  var app = $("#app");
  var r = current();
  /* إعادة رسم العرض نفسه (فلتر/بحث/مفضلة) تحفظ موضع التمرير؛
     التنقل لعرض آخر يبدأ من الأعلى، وفتح قسم يمرّر إلى عنوانه بعد رسمه */
  var routeKey = r.view + ":" + (r.code || "") + ":" + (r.id || "") + ":" + (state.section || "");
  if (forceTopScroll || (routeKey !== lastRouteKey && !pendingSectionScroll)) window.scrollTo(0, 0);
  if (r.view !== "home") pendingSectionScroll = false;
  lastRouteKey = routeKey; forceTopScroll = false;
  if (!state.index) { app.innerHTML = '<div class="loading"><p>' + t("loading") + "</p></div>"; return; }
  if (r.view === "home") renderHome(app);
  else if (r.view === "country") renderCountry(app, r.code);
  else if (r.view === "region") renderRegion(app, r.code, r.region);
  else if (r.view === "place") renderPlace(app, r.code, r.id);
  else if (r.view === "favorites") renderListPage(app, "favorites", t("myFavorites"), t("emptyFav"));
  else if (r.view === "likes") renderListPage(app, "likes", t("myLikes"), t("emptyLikes"));
  else if (r.view === "suggestions") renderSuggestions(app);
  else if (r.view === "visited") renderListPage(app, "visited", t("myVisited"), t("emptyVisited"));
  else if (r.view === "plans") renderPlans(app);
  else if (r.view === "mycomments") renderMyComments(app);
  else if (r.view === "login") renderLogin(app);
  else if (r.view === "settings") renderSettings(app);
  else if (r.view === "advertise") renderAdvertise(app);
  else if (r.view === "support") renderSupport(app);
  else renderHome(app);
}

/* ---------- إقلاع ---------- */
function init() {
  applyChrome();
  $("#btnMenu").addEventListener("click", openDrawer);
  $("#btnBack").addEventListener("click", goBack);
  $("#btnGlobe").addEventListener("click", function () { openSheet(); });
  $("#brand").addEventListener("click", function () { stack = [{ view: "home" }]; state.section = null; forceTopScroll = true; render(); });
  $("#scrim").addEventListener("click", closeDrawer);
  document.querySelector("[data-close-sheet]").addEventListener("click", closeSheet);
  document.querySelector("[data-close-offers]").addEventListener("click", closeOffers);
  $("#offersClose").addEventListener("click", closeOffers);
  if (location.hash === "#offers") setTimeout(openOffers, 1500);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { if (isLightboxOpen()) requestCloseLightbox(); else { closeDrawer(); closeSheet(); closeOffers(); } }
  });
  replaceHist({ depth: 1 });
  if (AUTH_ON) { RahhalAuth.onChange(function () { renderDrawer(); syncMyProfile(); checkMyInbox(); }); RahhalAuth.refreshUser().catch(function (e) { logWarn("auth refreshUser", e); }); }
  /* عدّ التثبيت مرة واحدة لكل جهاز، داخل تطبيق أندرويد المثبّت فقط
     لا على الويب، وبشكل مجهول تماماً (انظر recordInstall). */
  if (AUTH_ON && (location.protocol === "file:" || location.hostname === "appassets.androidplatform.net") &&
      RahhalAuth.recordInstall) RahhalAuth.recordInstall().catch(function (e) { logWarn("recordInstall", e); });
  window.addEventListener("appinstalled", function () {
    if (window.RahhalAuth && RahhalAuth.recordDownload)
      RahhalAuth.recordDownload().catch(function (e) { logWarn("recordDownload", e); });
  });
  loadIndex().then(function () {
    try {
      var q = new URLSearchParams(location.search);
      var dc = q.get("c"), dp = q.get("p");
      if (dc && countryMeta(dc)) {
        state.country = dc; store.set("country", dc);
        if (dp) stack = [{ view: "home" }, { view: "place", code: dc, id: dp }];
      }
    } catch (e) { logWarn("deep-link parse", e); }
    if (stack.length > 1) pushHist({ depth: stack.length });
    render();
  }).catch(function () {
    $("#app").innerHTML = '<div class="empty"><p>' + t("loadError") + '</p><p style="margin-top:12px"><button class="btn" onclick="location.reload()">' + t("retry") + "</button></p></div>";
  });
  if ("serviceWorker" in navigator && location.protocol.indexOf("http") === 0) {
    navigator.serviceWorker.register("sw.js").catch(function (e) { logWarn("serviceWorker register", e); });
  }
}
document.addEventListener("DOMContentLoaded", init);
})();

