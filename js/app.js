/* رحّال العالم | Rahhal World — واجهة مستقلة، تحميل كسول لحزم الدول */
(function () {
"use strict";
var CFG = window.RAHHAL_CONFIG || { supabase: {} };
var SUPABASE_ON = !!(CFG.supabase && CFG.supabase.url && CFG.supabase.anonKey);
var $ = function (s, r) { return (r || document).querySelector(s); };
var esc = function (v) {
  return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
};
var store = {
  get: function (k, d) { try { var v = localStorage.getItem("rahhal-world:" + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set: function (k, v) { try { localStorage.setItem("rahhal-world:" + k, JSON.stringify(v)); } catch (e) {} },
  del: function (k) { try { localStorage.removeItem("rahhal-world:" + k); } catch (e) {} }
};

/* ---------- اللغة ---------- */
var T = {
  ar: {
    app: "رحّال العالم", loading: "جارٍ التحميل…", countries: "اختر دولتك", comingSoon: "قادمة قريباً",
    landmarks: "المعالم", hotels: "الفنادق", regions: "المناطق", photos: "صورة",
    search: "ابحث عن معلم…", allRegions: "كل المناطق", allCats: "كل التصنيفات",
    sortFeatured: "الأبرز", sortNearest: "الأقرب إليّ", sortName: "الاسم",
    locate: "حدد موقعي", located: "تم تحديد موقعك — تُعرض المسافات الآن",
    locateFail: "تعذّر تحديد الموقع", results: "نتيجة", noResults: "لا نتائج مطابقة — جرّب كلمة أخرى أو غيّر الفلاتر.",
    aboutCountry: "عن الدولة", heritage: "التراث والحضارات", regionsCities: "المناطق والمدن",
    explore: "استكشف", capital: "العاصمة", priceOnContact: "السعر عند التواصل", perNight: "/ ليلة",
    directions: "الاتجاهات", openMap: "فتح في الخرائط", listen: "استمع", stop: "إيقاف",
    favorite: "المفضلة", visited: "زرتها", addPlan: "أضف لخطة", share: "مشاركة",
    description: "عن المكان", history: "التاريخ", importance: "الأهمية", facts: "حقائق سريعة",
    location: "الموقع", rooms: "الغرف والأجنحة", amenities: "المرافق", contact: "التواصل",
    officialSite: "الموقع الرسمي", bookWhats: "طلب حجز عبر واتساب", capacity: "ضيوف",
    rate: "قيّم تجربتك", comments: "التعليقات", yourName: "اسمك", yourComment: "اكتب تعليقك…",
    publish: "نشر", localNote: "التقييمات والتعليقات محلية على جهازك حالياً، وتُفعّل للمشاركة بعد ربط Supabase.",
    sources: "المصادر", photoBy: "تصوير", license: "الترخيص",
    menu: "القائمة", login: "تسجيل الدخول", loginSub: "يُفعّل بعد ربط Supabase",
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
    email: "البريد الإلكتروني", code: "رمز الدخول", sendCode: "إرسال الرمز", confirm: "تأكيد الدخول",
    loginOff: "تسجيل الدخول غير مفعّل بعد — يُفعّل بعد ربط Supabase بهذا التطبيق. يمكنك التصفح والمفضلة والخطط محلياً دون حساب.",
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
    searchInOther: "ابحث في", tapPhoto: "اضغط الصورة لتكبيرها"
  },
  en: {
    app: "Rahhal World", loading: "Loading…", countries: "Choose your country", comingSoon: "Coming soon",
    landmarks: "Landmarks", hotels: "Hotels", regions: "Regions", photos: "photos",
    search: "Search a place or city…", allRegions: "All regions", allCats: "All categories",
    sortFeatured: "Featured", sortNearest: "Nearest", sortName: "Name",
    locate: "My location", located: "Location set — distances are shown now",
    locateFail: "Could not get your location", results: "results", noResults: "No matches — try another word or filter.",
    aboutCountry: "About the country", heritage: "Heritage & civilizations", regionsCities: "Regions & cities",
    explore: "Explore", capital: "Capital", priceOnContact: "Price on request", perNight: "/ night",
    directions: "Directions", openMap: "Open in Maps", listen: "Listen", stop: "Stop",
    favorite: "Favorite", visited: "Visited", addPlan: "Add to plan", share: "Share",
    description: "About this place", history: "History", importance: "Why it matters", facts: "Quick facts",
    location: "Location", rooms: "Rooms & suites", amenities: "Amenities", contact: "Contact",
    officialSite: "Official site", bookWhats: "Booking request via WhatsApp", capacity: "guests",
    rate: "Rate your visit", comments: "Comments", yourName: "Your name", yourComment: "Write a comment…",
    publish: "Post", localNote: "Ratings and comments are local to this device for now; shared ones activate after Supabase is connected.",
    sources: "Sources", photoBy: "Photo", license: "License",
    menu: "Menu", login: "Sign in", loginSub: "Activates after Supabase is connected",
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
    email: "Email", code: "Sign-in code", sendCode: "Send code", confirm: "Confirm sign-in",
    loginOff: "Sign-in is not active yet — it activates after Supabase is connected to this app. Browsing, favorites and plans work locally without an account.",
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
    searchInOther: "Search in", tapPhoto: "Tap photo to enlarge"
  }
};

var state = {
  lang: store.get("lang", "ar") === "en" ? "en" : "ar",
  theme: store.get("theme", "light") === "dark" ? "dark" : "light", /* فاتح افتراضياً دائماً */
  index: null, packs: {}, country: store.get("country", null),
  tab: "landmarks", query: "", region: "", category: "", sort: "featured",
  pos: null, heroTimer: null, speaking: false
};
function t(k) { return (T[state.lang] && T[state.lang][k]) || T.ar[k] || k; }
function nameOf(o) { return state.lang === "en" && o && o.nameEn ? o.nameEn : (o && o.name) || ""; }
var CAT_EN = { "أثري": "Archaeological", "ثقافي": "Cultural", "ديني": "Religious",
  "ساحلي": "Coastal", "سواحل وشواطئ": "Coasts & beaches", "طبيعة": "Nature",
  "طبيعي": "Natural", "فندق": "Hotel", "مدن تاريخية": "Historic cities",
  "معالم أثرية": "Archaeological sites", "منتزهات وحدائق": "Parks & gardens" };
function catOf(c) { return state.lang === "en" && CAT_EN[c] ? CAT_EN[c] : (c || ""); }
var TAGLINE_EN = { sa: "From the Two Holy Mosques to AlUla and the Edge of the World",
  ye: "Old Sanaa, green Ibb and Socotra" };
function taglineOf(c) {
  if (state.lang === "en") return c.taglineEn || TAGLINE_EN[c.code] || c.tagline || "";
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
function amenOf(a) { return state.lang === "en" && AMEN_EN[a] ? AMEN_EN[a] : (a || ""); }
function regionTaglineOf(r) {
  if (state.lang === "en") return (r && r.taglineEn) || "";
  return (r && r.tagline) || "";
}
function resultsLabel(n) {
  if (state.lang === "en") return n + (n === 1 ? " result" : " results");
  return n + " نتيجة";
}
function regionNameOf(pack, regionName) {
  if (state.lang !== "en" || !pack) return regionName || "";
  var r = (pack.regions || []).filter(function (x) { return x.name === regionName; })[0];
  return (r && r.nameEn) || regionName || "";
}
function whereOf(p, pack) {
  var parts = [];
  if (p.city) parts.push(regionNameOf(pack, p.city)); /* المدينة باسم منطقتها تُترجم معها */
  if (p.region && p.region !== p.city) parts.push(regionNameOf(pack, p.region));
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
  target: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.4" fill="currentColor" stroke="none"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3" stroke-linecap="round"/></svg>'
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
    var cached = store.get("cache:pack:" + code, null);
    if (cached) { state.packs[code] = cached; return cached; }
    throw e;
  });
}
function countryMeta(code) {
  return ((state.index && state.index.countries) || []).filter(function (c) { return c.code === code; })[0] || null;
}
function allPlaces(pack) { return (pack.landmarks || []).concat(pack.hotels || []); }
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
  el.querySelector(".lb-close").addEventListener("click", closeLightbox);
  var pv = el.querySelector(".lb-prev"), nx = el.querySelector(".lb-next");
  if (pv) pv.addEventListener("click", function () { show(idx - 1); });
  if (nx) nx.addEventListener("click", function () { show(idx + 1); });
  el.addEventListener("click", function (e) { if (e.target === el) closeLightbox(); });
  try { history.pushState({ depth: stack.length, lightbox: true }, "", location.pathname + location.search); } catch (e) {}
}
function closeLightbox() {
  if (lightbox) { lightbox.remove(); lightbox = null; }
}
function isLightboxOpen() { return !!lightbox; }

/* ---------- تنقّل خطوة بخطوة ---------- */
var stack = [{ view: "home" }];
function current() { return stack[stack.length - 1]; }
function nav(route, replace) {
  if (replace) stack[stack.length - 1] = route; else stack.push(route);
  try { history.pushState({ depth: stack.length }, "", location.pathname + location.search); } catch (e) {}
  render();
}
function goBack() {
  if (stack.length > 1) { stack.pop(); render(); }
  /* من الرئيسية لا خروج */
}
/* عقد أندرويد: true إن استهلكت الواجهة زر رجوع الهاتف، false من الرئيسية فقط */
window.__rahhalBack = function () {
  if (isLightboxOpen()) { closeLightbox(); return true; }
  if (isDrawerOpen() || !$("#sheetWrap").hidden) { closeDrawer(); closeSheet(); return true; }
  if (stack.length > 1) { stack.pop(); render(); return true; }
  return false;
};
window.addEventListener("popstate", function () {
  if (isLightboxOpen()) {
    closeLightbox();
    try { history.pushState({ depth: stack.length }, "", location.pathname + location.search); } catch (e) {}
    return;
  }
  if (isDrawerOpen() || !$("#sheetWrap").hidden) {
    closeDrawer(); closeSheet();
    try { history.pushState({ depth: stack.length }, "", location.pathname + location.search); } catch (e) {}
    return;
  }
  if (stack.length > 1) { stack.pop(); render(); }
  else { try { history.pushState({ depth: 1 }, "", location.pathname + location.search); } catch (e) {} }
});
function applyChrome() {
  document.documentElement.lang = state.lang;
  document.documentElement.dir = state.lang === "en" ? "ltr" : "rtl";
  document.documentElement.dataset.theme = state.theme;
  $("#brandName").textContent = t("app");
  document.title = t("app") + (state.lang === "ar" ? " | Rahhal World" : "");
  $("#btnBack").hidden = stack.length <= 1;
  var meta = state.country && countryMeta(state.country);
  $("#globeLabel").textContent = meta ? nameOf(meta) : "";
  $("#loadingText") && ($("#loadingText").textContent = t("loading"));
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
function drawerItem(icon, label, sub, action, extra) {
  return '<button class="drawer-item" data-action="' + action + '">' + icon +
    '<span class="grow">' + esc(label) + (sub ? "<small>" + esc(sub) + "</small>" : "") + "</span>" + (extra || "") + "</button>";
}
function renderDrawer() {
  var notif = store.get("notifications", false);
  $("#drawer").innerHTML =
    '<div class="drawer-head"><img src="icons/icon.svg" alt="" width="46" height="46"><span><b>' + t("app") + "</b><small>" +
      esc(state.country && countryMeta(state.country) ? nameOf(countryMeta(state.country)) : "") + "</small></span></div>" +
    drawerItem(ICON.user, t("login"), SUPABASE_ON ? "" : t("loginSub"), "login") +
    drawerItem(ICON.globe, t("changeCountry"), "", "country") +
    '<div class="drawer-item">' + ICON.bell + '<span class="grow">' + t("notifications") + "<small>" + t("notifSub") + '</small></span>' +
      '<label class="switch"><input type="checkbox" id="notifToggle"' + (notif ? " checked" : "") + '><i></i></label></div>' +
    '<div class="drawer-sep"></div>' +
    drawerItem(ICON.heart, t("myFavorites"), String(store.get("favorites", []).length), "favorites") +
    drawerItem(ICON.check, t("myVisited"), String(store.get("visited", []).length), "visited") +
    drawerItem(ICON.plan, t("myPlans"), String(store.get("plans", []).length), "plans") +
    '<div class="drawer-sep"></div>' +
    drawerItem(ICON.lang, t("language"), state.lang === "ar" ? "العربية" : "English", "language") +
    drawerItem(ICON.sun, t("appearance"), state.theme === "dark" ? t("dark") : t("light"), "theme") +
    drawerItem(ICON.gear, t("settings"), "", "settings") +
    drawerItem(ICON.help, t("support"), "", "support");
  $("#drawer").querySelectorAll("[data-action]").forEach(function (b) {
    b.addEventListener("click", function () { drawerAction(b.dataset.action); });
  });
  $("#notifToggle").addEventListener("change", function (e) { setNotifications(e.target.checked, e.target); });
}
function drawerAction(a) {
  if (a === "country" || a === "language") { closeDrawer(); openSheet(); return; }
  if (a === "theme") {
    state.theme = state.theme === "dark" ? "light" : "dark";
    store.set("theme", state.theme); applyChrome(); renderDrawer(); return;
  }
  closeDrawer();
  nav({ view: a });
}
function setNotifications(on, input) {
  if (!on) { store.set("notifications", false); toast(t("notifOff")); return; }
  if (!("Notification" in window)) { store.set("notifications", true); toast(t("notifOn")); return; }
  Notification.requestPermission().then(function (perm) {
    if (perm === "granted") {
      store.set("notifications", true); toast(t("notifOn"));
      try { new Notification(t("app"), { body: t("notifOn"), icon: "icons/icon-192.png" }); } catch (e) {}
    } else {
      store.set("notifications", false); if (input) input.checked = false; toast(t("notifDenied"));
    }
  });
}

/* ---------- ورقة الدولة/اللغة ---------- */
function flagHTML(c, cls) {
  if (c && c.flag) return '<img class="flag ' + (cls || "") + '" src="' + esc(c.flag) + '" alt="" onerror="this.outerHTML=\'<span class=&quot;flag flag-fallback&quot;>' + esc((c.code || "").toUpperCase()) + '</span>\'">';
  return '<span class="flag flag-fallback">' + esc(((c && c.code) || "").toUpperCase()) + "</span>";
}
function openSheet() {
  var countries = (state.index && state.index.countries) || [];
  var soon = (state.index && state.index.comingSoon) || [];
  $("#sheet").innerHTML = '<div class="grab"></div><h2>' + t("countries") + "</h2>" +
    countries.map(function (c) {
      var counts = c.counts || {};
      return '<button class="country-row' + (state.country === c.code ? " selected" : "") + '" data-country="' + esc(c.code) + '"' + (c.available === false ? " disabled" : "") + ">" +
        flagHTML(c) + '<span class="grow"><b>' + esc(nameOf(c)) + "</b><small>" +
        esc(taglineOf(c) || (c.capital ? t("capital") + ": " + (state.lang === "en" && c.capitalEn ? c.capitalEn : c.capital) : "")) +
        (counts.landmarks != null ? " · " + counts.landmarks + " " + t("landmarks") : "") + "</small></span>" +
        (state.country === c.code ? ICON.check : "") + "</button>";
    }).join("") +
    soon.map(function (c) {
      return '<button class="country-row" disabled>' + flagHTML(c) +
        '<span class="grow"><b>' + esc(nameOf(c)) + "</b>" + (c.region ? "<small>" + esc(state.lang === "en" && c.regionEn ? c.regionEn : c.region) + "</small>" : "") +
        '</span><span class="soon">' + t("comingSoon") + "</span></button>";
    }).join("") +
    '<h2 style="margin-top:18px">' + t("language") + '</h2><div class="lang-row">' +
    '<button data-lang="ar" class="' + (state.lang === "ar" ? "selected" : "") + '">العربية</button>' +
    '<button data-lang="en" class="' + (state.lang === "en" ? "selected" : "") + '">English</button></div>';
  $("#sheetWrap").hidden = false;
  $("#sheet").querySelectorAll("[data-country]").forEach(function (b) {
    b.addEventListener("click", function () { selectCountry(b.dataset.country); closeSheet(); });
  });
  $("#sheet").querySelectorAll("[data-lang]").forEach(function (b) {
    b.addEventListener("click", function () { setLang(b.dataset.lang); openSheet(); });
  });
}
function closeSheet() { $("#sheetWrap").hidden = true; }
function setLang(lang) {
  state.lang = lang === "en" ? "en" : "ar";
  store.set("lang", state.lang); applyChrome(); render();
}
function selectCountry(code) {
  state.country = code; store.set("country", code);
  state.region = ""; state.category = ""; state.query = "";
  applyChrome();
  if (current().view !== "home") stack = [{ view: "home" }];
  render();
}

/* ---------- مسافات ---------- */
function haversine(a, b, c, d) {
  var R = 6371, p = Math.PI / 180;
  var h = Math.sin((c - a) * p / 2) ** 2 + Math.cos(a * p) * Math.cos(c * p) * Math.sin((d - b) * p / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
function distLabel(p) {
  if (!state.pos || p.lat == null || p.lng == null) return "";
  var km = haversine(state.pos.lat, state.pos.lng, +p.lat, +p.lng);
  return km < 1 ? Math.round(km * 1000) + " " + t("m") : (km < 10 ? km.toFixed(1) : Math.round(km)) + " " + t("km");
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
    (p.category ? '<span class="badge">' + esc(catOf(p.category)) + "</span>" : "") +
    (dist ? '<span class="dist">' + esc(dist) + "</span>" : "") + "</span>" +
    '<span class="card-body"><b>' + esc(nameOf(p)) + "</b>" +
    '<span class="where">' + esc(whereOf(p, state.packs[code])) + "</span>" +
    (p.summary ? '<span class="sum">' + esc(p.summary) + "</span>" : "") +
    '<span class="card-foot">' + starsHTML(p.stars || p.googleRating) +
    (p.type === "hotel" ? priceHTML(p) : "") +
    (placeImages(p).length > 1 ? '<span class="muted">' + placeImages(p).length + " " + t("photos") + "</span>" : "") +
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
    if (im && slides.length < 8) slides.push({ url: im.url, title: nameOf(p), sub: whereOf(p, pack) });
  });
  if (!slides.length) {
    countryGallery(pack).slice(0, 8).forEach(function (im) {
      slides.push({ url: im.url, title: im.caption || nameOf(pack), sub: "" });
    });
  }
  return slides;
}
function startHero(slides) {
  clearInterval(state.heroTimer);
  if (slides.length < 2) return;
  var i = 0;
  state.heroTimer = setInterval(function () {
    var imgs = document.querySelectorAll(".hero-media img");
    var cap = $(".hero-caption");
    if (!imgs.length || !cap) { clearInterval(state.heroTimer); return; }
    imgs[i % imgs.length].classList.remove("show");
    i = (i + 1) % slides.length;
    imgs[i].classList.add("show");
    cap.innerHTML = esc(slides[i].title) + (slides[i].sub ? "<small>" + esc(slides[i].sub) + "</small>" : "");
  }, 6000);
}
function filteredPlaces(pack) {
  var list = (state.tab === "hotels" ? pack.hotels : pack.landmarks) || [];
  var q = state.query.trim().toLowerCase();
  list = list.filter(function (p) {
    if (state.region && p.region !== state.region) return false;
    if (state.category && p.category !== state.category) return false;
    if (q) {
      var hay = [p.name, p.nameEn, p.city, p.region, p.category, p.summary].filter(Boolean).join(" ").toLowerCase();
      if (hay.indexOf(q) === -1) return false;
    }
    return true;
  });
  if (state.sort === "name") list = list.slice().sort(function (a, b) { return nameOf(a).localeCompare(nameOf(b), state.lang); });
  else if (state.sort === "nearest" && state.pos) {
    list = list.slice().sort(function (a, b) {
      var da = a.lat == null ? 1e9 : haversine(state.pos.lat, state.pos.lng, +a.lat, +a.lng);
      var db = b.lat == null ? 1e9 : haversine(state.pos.lat, state.pos.lng, +b.lat, +b.lng);
      return da - db;
    });
  }
  return list;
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
    var regions = (pack.regions || []).map(function (r) { return r.name; });
    var cats = [];
    allPlaces(pack).forEach(function (p) { if (p.category && cats.indexOf(p.category) === -1) cats.push(p.category); });
    var list = filteredPlaces(pack);
    app.innerHTML =
      (slides.length ?
        '<section class="hero"><div class="hero-media">' +
        slides.map(function (s, i) { return '<img src="' + esc(s.url) + '" alt="" class="' + (i ? "" : "show") + '" onerror="this.remove()">'; }).join("") +
        '<div class="hero-caption">' + esc(slides[0].title) + (slides[0].sub ? "<small>" + esc(slides[0].sub) + "</small>" : "") + "</div></div></section>" : "") +
      '<section class="section"><h2>' + t("countries") + '</h2><div class="countries">' +
      countries.map(function (c) {
        var n = c.counts || {};
        return '<button class="country-card' + (state.country === c.code ? " selected" : "") + '" data-country-card="' + esc(c.code) + '">' +
          flagHTML(c) + "<b>" + esc(nameOf(c)) + "</b>" +
          '<span class="tag">' + esc(taglineOf(c)) + "</span>" +
          '<span class="counts">' +
          (n.landmarks != null ? "<span>" + n.landmarks + " " + t("landmarks") + "</span>" : "") +
          (n.hotels != null ? "<span>" + n.hotels + " " + t("hotels") + "</span>" : "") +
          (n.regions != null ? "<span>" + n.regions + " " + t("regions") + "</span>" : "") +
          "</span></button>";
      }).join("") + "</div>" +
      '<p style="margin-top:10px"><button class="action-btn" data-view-country>' + ICON.globe + t("viewCountry") + ": " + esc(nameOf(pack)) + "</button></p></section>" +
      '<section class="tools"><div class="tabs" role="tablist">' +
      '<button data-tab="landmarks" class="' + (state.tab === "landmarks" ? "selected" : "") + '">' + t("landmarks") + "</button>" +
      '<button data-tab="hotels" class="' + (state.tab === "hotels" ? "selected" : "") + '">' + t("hotels") + "</button></div>" +
      '<div class="search-row"><label class="search-box">' + ICON.search +
      '<input id="searchInput" type="search" placeholder="' + esc(t("search")) + '" value="' + esc(state.query) + '"></label>' +
      '<button id="locateBtn" class="locate-btn' + (state.pos ? " on" : "") + '">' + ICON.target + t("locate") + "</button></div>" +
      '<div class="filter-row">' +
      '<select id="regionSel"><option value="">' + t("allRegions") + "</option>" +
      (pack.regions || []).map(function (r) { return '<option' + (state.region === r.name ? " selected" : "") + ' value="' + esc(r.name) + '">' + esc(nameOf(r)) + "</option>"; }).join("") + "</select>" +
      '<select id="catSel"><option value="">' + t("allCats") + "</option>" +
      cats.map(function (c) { return '<option' + (state.category === c ? " selected" : "") + ' value="' + esc(c) + '">' + esc(catOf(c)) + "</option>"; }).join("") + "</select>" +
      '<select id="sortSel">' +
      '<option value="featured"' + (state.sort === "featured" ? " selected" : "") + ">" + t("sortFeatured") + "</option>" +
      '<option value="nearest"' + (state.sort === "nearest" ? " selected" : "") + ">" + t("sortNearest") + "</option>" +
      '<option value="name"' + (state.sort === "name" ? " selected" : "") + ">" + t("sortName") + "</option></select></div>" +
      '<p class="result-line">' + resultsLabel(list.length) + " · " + esc(nameOf(pack)) + "</p></section>" +
      (list.length ? '<div class="grid">' + list.map(function (p) { return cardHTML(p, pack.code); }).join("") + "</div>"
                   : '<div class="empty"><p>' + t("noResults") + "</p>" +
                     (state.query.trim() ? countries.filter(function (c) { return c.available !== false && c.code !== state.country; }).map(function (c) {
                       return '<p style="margin-top:12px"><button class="btn" data-search-other="' + esc(c.code) + '">' +
                         ICON.search + " " + t("searchInOther") + " " + esc(nameOf(c)) + ": «" + esc(state.query.trim()) + "»</button></p>";
                     }).join("") : "") + "</div>") +
      '<p class="footer-note">' + t("app") + " · " + t("version") + " " + esc(CFG.version || "1.0.0") +
      ' · <a href="privacy.html">' + t("privacy") + "</a></p>";
    startHero(slides);
    app.querySelectorAll("[data-country-card]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (b.dataset.countryCard === state.country) nav({ view: "country", code: state.country });
        else selectCountry(b.dataset.countryCard);
      });
    });
    $("[data-view-country]", app).addEventListener("click", function () { nav({ view: "country", code: state.country }); });
    app.querySelectorAll("[data-tab]").forEach(function (b) {
      b.addEventListener("click", function () { state.tab = b.dataset.tab; state.category = ""; render(); });
    });
    var si = $("#searchInput", app);
    si.addEventListener("input", function () {
      state.query = si.value;
      var pos = si.selectionStart;
      renderHomeKeepFocus(pos);
    });
    $("#regionSel", app).addEventListener("change", function (e) { state.region = e.target.value; render(); });
    $("#catSel", app).addEventListener("change", function (e) { state.category = e.target.value; render(); });
    $("#sortSel", app).addEventListener("change", function (e) {
      state.sort = e.target.value;
      if (state.sort === "nearest" && !state.pos) locate(true); else render();
    });
    $("#locateBtn", app).addEventListener("click", function () { locate(false); });
    app.querySelectorAll("[data-search-other]").forEach(function (b) {
      b.addEventListener("click", function () {
        state.country = b.dataset.searchOther; store.set("country", state.country);
        state.region = ""; state.category = ""; /* الكلمة والتبويب يبقيان */
        applyChrome(); render();
      });
    });
    wireCards(app);
  }).catch(function () {
    app.innerHTML = '<div class="empty"><p>' + t("loadError") + '</p><p style="margin-top:12px"><button class="btn" id="retryBtn">' + t("retry") + "</button></p></div>";
    $("#retryBtn").addEventListener("click", render);
  });
}
var searchTimer = null;
function renderHomeKeepFocus(pos) {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(function () {
    render();
    var si = $("#searchInput");
    if (si) { si.focus(); try { si.setSelectionRange(pos, pos); } catch (e) {} }
  }, 220);
}
function locate(thenRender) {
  if (!navigator.geolocation) { toast(t("locateFail")); return; }
  navigator.geolocation.getCurrentPosition(function (pos) {
    state.pos = { lat: pos.coords.latitude, lng: pos.coords.longitude };
    toast(t("located")); render();
  }, function () { toast(t("locateFail")); if (thenRender) render(); }, { timeout: 10000 });
}

/* ---------- صفحة دولة ---------- */
function renderCountry(app, code) {
  app.innerHTML = '<div class="loading"><p>' + t("loading") + "</p></div>";
  loadPack(code).then(function (pack) {
    var meta = countryMeta(code) || {};
    var gallery = countryGallery(pack);
    var counts = meta.counts || {};
    app.innerHTML =
      '<div class="page-head"><h1>' + esc(nameOf(pack)) + "</h1>" +
      (pack.capital ? '<p class="muted">' + t("capital") + ": " + esc(state.lang === "en" && pack.capitalEn ? pack.capitalEn : pack.capital) + "</p>" : "") +
      '<div class="chips">' +
      "<span>" + (counts.landmarks != null ? counts.landmarks : (pack.landmarks || []).length) + " " + t("landmarks") + "</span>" +
      "<span>" + (counts.hotels != null ? counts.hotels : (pack.hotels || []).length) + " " + t("hotels") + "</span>" +
      "<span>" + (counts.regions != null ? counts.regions : (pack.regions || []).length) + " " + t("regions") + "</span>" +
      (counts.photos != null ? "<span>" + counts.photos + " " + t("photos") + "</span>" : "") + "</div></div>" +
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
          "<b>" + esc(nameOf(r)) + "</b><small>" + esc(regionTaglineOf(r) || (state.lang === "en" ? (r.capitalEn || "") : (r.capital || ""))) +
          (n ? " · " + resultsLabel(n) : "") +
          (imgs.length > 1 ? " · " + imgs.length + " " + t("photos") : "") + "</small></button>";
      }).join("") + "</div></section>" +
      '<p style="margin-top:18px"><button class="btn" data-explore>' + t("explore") + " " + esc(nameOf(pack)) + "</button></p>";
    wireGalleries(app);
    app.querySelectorAll("[data-region]").forEach(function (b) {
      b.addEventListener("click", function () { nav({ view: "region", code: code, region: b.dataset.region }); });
    });
    $("[data-explore]", app).addEventListener("click", function () {
      state.country = code; store.set("country", code); state.region = "";
      stack = [{ view: "home" }]; render();
    });
  }).catch(function () { app.innerHTML = '<div class="empty">' + t("loadError") + "</div>"; });
}

/* ---------- صفحة منطقة ---------- */
function renderRegion(app, code, regionName) {
  app.innerHTML = '<div class="loading"><p>' + t("loading") + "</p></div>";
  loadPack(code).then(function (pack) {
    var region = (pack.regions || []).filter(function (r) { return r.name === regionName; })[0] || { name: regionName };
    var gallery = regionImages(pack, region);
    var places = allPlaces(pack).filter(function (p) { return p.region === regionName; });
    app.innerHTML =
      '<div class="page-head"><h1>' + esc(nameOf(region)) + "</h1>" +
      (regionTaglineOf(region) ? '<p class="muted">' + esc(regionTaglineOf(region)) + "</p>" : "") +
      (region.capital ? '<p class="muted">' + t("capital") + ": " + esc(state.lang === "en" && region.capitalEn ? region.capitalEn : region.capital) + "</p>" : "") + "</div>" +
      (gallery.length ? '<section class="section"><h2>' + t("regionGallery") + "</h2>" + galleryHTML(gallery, nameOf(region)) + "</section>" : "") +
      (region.about ? '<section class="panel"><p>' + esc(region.about) + "</p></section>" : "") +
      '<section class="section"><h2>' + t("placesInRegion") + " (" + places.length + ")</h2>" +
      (places.length ? '<div class="grid">' + places.map(function (p) { return cardHTML(p, code); }).join("") + "</div>"
                     : '<div class="empty">' + t("noResults") + "</div>") + "</section>" +
      '<p style="margin-top:16px"><button class="action-btn" data-filter-home>' + t("explore") + "</button></p>";
    wireGalleries(app); wireCards(app);
    $("[data-filter-home]", app).addEventListener("click", function () {
      state.country = code; store.set("country", code); state.region = regionName;
      stack = [{ view: "home" }]; render();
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
function speak(text) {
  if (!("speechSynthesis" in window)) return;
  if (state.speaking) { speechSynthesis.cancel(); state.speaking = false; render(); return; }
  var u = new SpeechSynthesisUtterance(text);
  u.lang = state.lang === "en" ? "en-US" : "ar-SA";
  u.rate = 0.95;
  u.onend = u.onerror = function () { state.speaking = false; var b = $("#listenBtn"); if (b) b.innerHTML = ICON.sound + t("listen"); };
  speechSynthesis.cancel(); speechSynthesis.speak(u);
  state.speaking = true;
  var b = $("#listenBtn"); if (b) b.innerHTML = ICON.sound + t("stop");
}
function renderPlace(app, code, id) {
  app.innerHTML = '<div class="loading"><p>' + t("loading") + "</p></div>";
  loadPack(code).then(function (pack) {
    var p = findPlace(code, id);
    if (!p) { app.innerHTML = '<div class="empty">' + t("noResults") + "</div>"; return; }
    var key = keyOf(code, id);
    var fav = store.get("favorites", []).indexOf(key) !== -1;
    var vis = store.get("visited", []).indexOf(key) !== -1;
    var images = placeImages(p);
    var isHotel = p.type === "hotel";
    var mapUrl = p.mapUrl || (p.lat != null && p.lng != null ? "https://www.google.com/maps/search/?api=1&query=" + p.lat + "," + p.lng : "");
    var dirUrl = p.lat != null && p.lng != null ? "https://www.google.com/maps/dir/?api=1&destination=" + p.lat + "," + p.lng : mapUrl;
    var phone = String(p.contact || "").replace(/[^\d+]/g, "");
    var wa = phone.replace(/\D/g, "").length >= 9 ? "https://wa.me/" + phone.replace(/\D/g, "") + "?text=" + encodeURIComponent((state.lang === "en" ? "Hello, I would like to book at " : "مرحباً، أرغب بالحجز في ") + p.name) : "";
    var ratings = store.get("ratings", {}); var myRate = ratings[key] || 0;
    var comments = (store.get("comments", {})[key]) || [];
    var osm = p.lat != null && p.lng != null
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
      '<button class="action-btn' + (fav ? " on" : "") + '" id="favBtn">' + ICON.heart + t("favorite") + "</button>" +
      '<button class="action-btn' + (vis ? " on" : "") + '" id="visBtn">' + ICON.check + t("visited") + "</button>" +
      '<button class="action-btn" id="planBtn">' + ICON.plan + t("addPlan") + "</button>" +
      '<button class="action-btn" id="shareBtn">' + ICON.share + t("share") + "</button>" +
      '<button class="action-btn" id="listenBtn">' + ICON.sound + t("listen") + "</button>" +
      (dirUrl ? '<a class="action-btn primary" href="' + esc(dirUrl) + '" target="_blank" rel="noopener">' + ICON.pin + t("directions") + "</a>" : "") +
      (isHotel && wa ? '<a class="action-btn gold" href="' + esc(wa) + '" target="_blank" rel="noopener">' + t("bookWhats") + "</a>" : "") +
      "</div>" +
      (p.summary || p.description ? '<section class="panel"><h2>' + t("description") + "</h2>" +
        (p.summary ? "<p><b>" + esc(p.summary) + "</b></p>" : "") +
        (p.description ? "<p>" + esc(p.description) + "</p>" : "") + "</section>" : "") +
      (p.history ? '<section class="panel"><h2>' + t("history") + "</h2><p>" + esc(p.history) + "</p></section>" : "") +
      (p.importance ? '<section class="panel"><h2>' + t("importance") + "</h2><p>" + esc(p.importance) + "</p></section>" : "") +
      ((p.facts || []).length ? '<section class="panel"><h2>' + t("facts") + '</h2><ul class="facts">' +
        p.facts.map(function (f) { return "<li>" + esc(f) + "</li>"; }).join("") + "</ul></section>" : "") +
      (isHotel && (p.amenities || []).length ? '<section class="panel"><h2>' + t("amenities") + '</h2><div class="amenities">' +
        p.amenities.map(function (a) { return "<span>" + esc(amenOf(a)) + "</span>"; }).join("") + "</div></section>" : "") +
      (isHotel && (p.rooms || []).length ? '<section class="panel"><h2>' + t("rooms") + '</h2><div class="rooms">' +
        p.rooms.map(function (r) {
          return '<div class="room"><span><b>' + esc(r.name || "") + "</b>" +
            (r.capacity ? ' <span class="muted small">· ' + esc(r.capacity) + " " + t("capacity") + "</span>" : "") + "</span>" +
            (r.price == null ? '<span class="price">' + t("priceOnContact") + "</span>"
                             : '<span class="price">' + esc(r.price) + " " + esc(p.currency || "") + "</span>") + "</div>";
        }).join("") + "</div></section>" : "") +
      (isHotel && (p.contact || p.officialUrl) ? '<section class="panel"><h2>' + t("contact") + "</h2>" +
        (p.contact ? "<p>" + esc(p.contact) + "</p>" : "") +
        (p.officialUrl ? '<p style="margin-top:8px"><a class="action-btn" href="' + esc(p.officialUrl) + '" target="_blank" rel="noopener">' + t("officialSite") + "</a></p>" : "") +
        "</section>" : "") +
      (osm || mapUrl ? '<section class="panel"><h2>' + t("location") + "</h2>" +
        (osm ? '<iframe class="map-frame" loading="lazy" title="' + esc(t("location")) + '" src="' + esc(osm) + '"></iframe>' : "") +
        (mapUrl ? '<p style="margin-top:10px"><a class="action-btn" href="' + esc(mapUrl) + '" target="_blank" rel="noopener">' + ICON.pin + t("openMap") + "</a></p>" : "") +
        "</section>" : "") +
      '<section class="panel"><h2>' + t("rate") + '</h2><div class="rate-row" id="rateRow">' +
      [1, 2, 3, 4, 5].map(function (n) { return '<button data-rate="' + n + '" class="' + (n <= myRate ? "on" : "") + '" aria-label="' + n + '">★</button>'; }).join("") +
      '</div><h2 style="margin-top:16px">' + t("comments") + " (" + comments.length + ")</h2>" +
      '<div id="commentList">' + comments.map(function (c) {
        return '<div class="comment"><b>' + esc(c.name || "") + "</b> <small>" + esc(c.date || "") + "</small><p>" + esc(c.text || "") + "</p></div>";
      }).join("") + "</div>" +
      '<form class="comment-form" id="commentForm"><input name="name" placeholder="' + esc(t("yourName")) + '" maxlength="60">' +
      '<textarea name="text" rows="3" placeholder="' + esc(t("yourComment")) + '" maxlength="600" required></textarea>' +
      '<button class="btn" type="submit">' + t("publish") + "</button></form>" +
      '<p class="notice">' + t("localNote") + "</p></section>" +
      ((p.sources || []).length ? '<div class="sources"><span class="lbl">' + t("sources") + ":</span>" +
        p.sources.map(function (s) {
          return s.url ? '<a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(s.name || s.url) + "</a>"
                       : "<span>" + esc(s.name || "") + "</span>";
        }).join("") + "</div>" : "");
    wireGalleries(app);
    $("#favBtn").addEventListener("click", function () { toast(toggleList("favorites", key) ? t("addedFav") : t("removedFav")); render(); });
    $("#visBtn").addEventListener("click", function () { toast(toggleList("visited", key) ? t("addedVisited") : t("removedVisited")); render(); });
    $("#planBtn").addEventListener("click", function () { openPlanSheet(code, p); });
    $("#shareBtn").addEventListener("click", function () {
      var data = { title: nameOf(p), text: nameOf(p) + " — " + t("app"), url: location.href };
      if (navigator.share) navigator.share(data).catch(function () {});
      else if (navigator.clipboard) navigator.clipboard.writeText(data.url).then(function () { toast(t("linkCopied")); });
    });
    $("#listenBtn").addEventListener("click", function () {
      speak([nameOf(p), p.summary, p.description, p.history].filter(Boolean).join(". "));
    });
    app.querySelectorAll("[data-rate]").forEach(function (b) {
      b.addEventListener("click", function () {
        var r = store.get("ratings", {}); r[key] = +b.dataset.rate; store.set("ratings", r); render();
      });
    });
    $("#commentForm").addEventListener("submit", function (e) {
      e.preventDefault();
      var fd = new FormData(e.target);
      var all = store.get("comments", {});
      all[key] = all[key] || [];
      all[key].unshift({ name: String(fd.get("name") || "").trim() || "—", text: String(fd.get("text") || "").trim(), date: new Date().toLocaleDateString(state.lang === "en" ? "en" : "ar") });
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
  return Promise.all(Object.keys(codes).map(function (c) { return loadPack(c).catch(function () { return null; }); }))
    .then(function () {
      return keys.map(function (k) {
        var parts = k.split(":"); var code = parts[0], id = parts.slice(1).join(":");
        var p = findPlace(code, id);
        return p ? { p: p, code: code } : null;
      }).filter(Boolean);
    });
}
function renderListPage(app, listName, title, emptyText) {
  app.innerHTML = '<div class="page-head"><h1>' + esc(title) + '</h1></div><div class="loading"><p>' + t("loading") + "</p></div>";
  resolveKeys(store.get(listName, [])).then(function (items) {
    app.innerHTML = '<div class="page-head"><h1>' + esc(title) + "</h1></div>" +
      (items.length ? '<div class="grid">' + items.map(function (it) { return cardHTML(it.p, it.code); }).join("") + "</div>"
                    : '<div class="empty">' + esc(emptyText) + "</div>");
    wireCards(app);
  });
}
function renderPlans(app) {
  var plans = store.get("plans", []);
  var keys = [];
  plans.forEach(function (pl) { (pl.items || []).forEach(function (k) { if (keys.indexOf(k) === -1) keys.push(k); }); });
  resolveKeys(keys).then(function (items) {
    var byKey = {};
    items.forEach(function (it) { byKey[keyOf(it.code, it.p.id)] = it; });
    app.innerHTML = '<div class="page-head"><h1>' + t("myPlans") + "</h1></div>" +
      (plans.length ? '<div class="list-rows">' + plans.map(function (pl, i) {
        return '<div class="plan-card"><b>' + esc(pl.name) + '</b> <button class="mini-btn" data-del-plan="' + i + '">' + t("remove") + "</button><ul>" +
          (pl.items || []).map(function (k, j) {
            var it = byKey[k];
            return "<li>" + (it ? '<button data-place="' + esc(it.p.id) + '" data-code="' + esc(it.code) + '" style="font-weight:700;color:var(--teal-dark)">' + esc(nameOf(it.p)) + "</button>" : esc(k)) +
              ' <button class="mini-btn" data-del-item="' + i + ":" + j + '">' + t("remove") + "</button></li>";
          }).join("") + "</ul></div>";
      }).join("") + "</div>" : '<div class="empty">' + t("emptyPlans") + "</div>") +
      '<form id="planForm" class="comment-form" style="margin-top:16px"><input name="name" placeholder="' + esc(t("planName")) + '" maxlength="60" required>' +
      '<button class="btn" type="submit">' + t("newPlan") + "</button></form>";
    wireCards(app);
    app.querySelectorAll("[data-del-plan]").forEach(function (b) {
      b.addEventListener("click", function () {
        var all = store.get("plans", []); all.splice(+b.dataset.delPlan, 1); store.set("plans", all); render();
      });
    });
    app.querySelectorAll("[data-del-item]").forEach(function (b) {
      b.addEventListener("click", function () {
        var parts = b.dataset.delItem.split(":");
        var all = store.get("plans", []); all[+parts[0]].items.splice(+parts[1], 1); store.set("plans", all); render();
      });
    });
    $("#planForm").addEventListener("submit", function (e) {
      e.preventDefault();
      var all = store.get("plans", []);
      all.push({ name: String(new FormData(e.target).get("name") || "").trim(), items: [] });
      store.set("plans", all); render();
    });
  });
}
function renderLogin(app) {
  app.innerHTML = '<div class="page-head"><h1>' + t("login") + "</h1></div>" +
    (SUPABASE_ON ? "" : '<p class="notice">' + t("loginOff") + "</p>") +
    '<form class="panel" id="loginForm"><div class="field"><label for="loginEmail">' + t("email") + '</label>' +
    '<input id="loginEmail" type="email" autocomplete="email" placeholder="name@example.com" ' + (SUPABASE_ON ? "" : "disabled") + "></div>" +
    '<p style="margin-top:14px"><button class="btn" type="submit" ' + (SUPABASE_ON ? "" : "disabled") + ">" + t("sendCode") + "</button></p>" +
    '<div class="field"><label for="loginCode">' + t("code") + '</label>' +
    '<input id="loginCode" inputmode="numeric" autocomplete="one-time-code" ' + (SUPABASE_ON ? "" : "disabled") + "></div>" +
    '<p style="margin-top:14px"><button class="btn secondary" type="button" id="confirmBtn" ' + (SUPABASE_ON ? "" : "disabled") + ">" + t("confirm") + "</button></p></form>";
  /* عند ربط Supabase لاحقاً تُستكمل هنا مكالمات auth.signInWithOtp / verifyOtp دون تغيير الواجهة */
}
function renderSettings(app) {
  app.innerHTML = '<div class="page-head"><h1>' + t("settings") + "</h1></div>" +
    '<section class="panel"><p>' + t("settingsText") + "</p>" +
    '<div class="field"><label>' + t("language") + '</label><div class="lang-row">' +
    '<button data-set-lang="ar" class="' + (state.lang === "ar" ? "selected" : "") + '">العربية</button>' +
    '<button data-set-lang="en" class="' + (state.lang === "en" ? "selected" : "") + '">English</button></div></div>' +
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
    ["favorites", "visited", "plans", "ratings", "comments", "notifications"].forEach(function (k) { store.del(k); });
    toast(t("cleared")); render();
  });
}
function renderSupport(app) {
  app.innerHTML = '<div class="page-head"><h1>' + t("support") + "</h1></div>" +
    '<section class="panel"><p>' + t("supportText") + "</p>" +
    '<p style="margin-top:12px"><a class="action-btn" href="privacy.html">' + t("privacy") + "</a></p></section>";
}

/* ---------- الموجّه ---------- */
function render() {
  clearInterval(state.heroTimer);
  if (state.speaking && "speechSynthesis" in window) { speechSynthesis.cancel(); state.speaking = false; }
  applyChrome();
  var app = $("#app");
  var r = current();
  window.scrollTo(0, 0);
  if (!state.index) { app.innerHTML = '<div class="loading"><p>' + t("loading") + "</p></div>"; return; }
  if (r.view === "home") renderHome(app);
  else if (r.view === "country") renderCountry(app, r.code);
  else if (r.view === "region") renderRegion(app, r.code, r.region);
  else if (r.view === "place") renderPlace(app, r.code, r.id);
  else if (r.view === "favorites") renderListPage(app, "favorites", t("myFavorites"), t("emptyFav"));
  else if (r.view === "visited") renderListPage(app, "visited", t("myVisited"), t("emptyVisited"));
  else if (r.view === "plans") renderPlans(app);
  else if (r.view === "login") renderLogin(app);
  else if (r.view === "settings") renderSettings(app);
  else if (r.view === "support") renderSupport(app);
  else renderHome(app);
}

/* ---------- إقلاع ---------- */
function init() {
  applyChrome();
  $("#btnMenu").addEventListener("click", openDrawer);
  $("#btnBack").addEventListener("click", goBack);
  $("#btnGlobe").addEventListener("click", openSheet);
  $("#brand").addEventListener("click", function () { stack = [{ view: "home" }]; render(); });
  $("#scrim").addEventListener("click", closeDrawer);
  document.querySelector("[data-close-sheet]").addEventListener("click", closeSheet);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { if (isLightboxOpen()) closeLightbox(); else { closeDrawer(); closeSheet(); } }
  });
  try { history.replaceState({ depth: 1 }, "", location.pathname + location.search); } catch (e) {}
  loadIndex().then(function () { render(); }).catch(function () {
    $("#app").innerHTML = '<div class="empty"><p>' + t("loadError") + '</p><p style="margin-top:12px"><button class="btn" onclick="location.reload()">' + t("retry") + "</button></p></div>";
  });
  if ("serviceWorker" in navigator && location.protocol.indexOf("http") === 0) {
    navigator.serviceWorker.register("sw.js").catch(function () {});
  }
}
document.addEventListener("DOMContentLoaded", init);
})();
