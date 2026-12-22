/* إدارة رحّال العالم — تعديلات محلية + تصدير/استيراد حزمة دولة JSON.
   لا نشر مباشر: الحفظ في localStorage بنفس مفاتيح التطبيق للمعاينة على هذا الجهاز،
   والنشر يكون برفع JSON المصدّر إلى المستودع.
   المسودات تُحفظ تلقائياً أثناء الكتابة، ومؤشر الحالة يفرّق بين
   «جارٍ الحفظ» و«محفوظ محلياً» و«غير منشور بعد».
   الأعداد الحية (مثبتون/زيارات/تعليقات/تقييمات/قلوب) تُقرأ من Appwrite
   كزائر بقيم js/config.js العامة فقط — لا مفتاح سري أبداً. */
(function () {
"use strict";
var $ = function (s, r) { return (r || document).querySelector(s); };
var esc = function (v) {
  return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
};
var store = {
  get: function (k, d) { try { var v = localStorage.getItem("rahhal-world:" + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set: function (k, v) { try { localStorage.setItem("rahhal-world:" + k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  del: function (k) { try { localStorage.removeItem("rahhal-world:" + k); } catch (e) {} }
};
var index = null, pack = null, code = null;
var editing = { region: null, landmark: null, hotel: null, restaurant: null, offer: null };
var devicePhoto = { region: "", landmark: "", hotel: "", restaurant: "" };
/* null = لم تُقرأ بعد، "error" = تعذّرت القراءة، رقم = عدد حقيقي مقروء */
var live = { installs: null, visits: null, downloads: null, comments: null, ratings: null, hearts: null };
var liveUpdatedAt = null;

function fmt(n) {
  return Number(n || 0).toLocaleString("ar-SA-u-nu-latn");
}
function timeNow() {
  return new Date().toLocaleTimeString("ar-SA-u-nu-latn", { hour: "2-digit", minute: "2-digit" });
}
/* مؤشر الحالة: clean | saving | draft | unpublished | error */
function setStatus(state, text) {
  var el = $("#saveStatus");
  if (!el) return;
  el.dataset.state = state;
  $("#saveStatusText").textContent = text;
}
function hasUnpublished() {
  return !!store.get("admin:unpublished", null) || !!store.get("admin:index", null);
}
function refreshStatus(extra) {
  if (hasUnpublished()) {
    setStatus("unpublished", (extra || "محفوظ محلياً") + " — غير منشور بعد");
  } else {
    setStatus("clean", extra || "محفوظ — لا تعديلات محلية غير منشورة");
  }
}

function toast(msg) {
  var el = $("#toast"); el.textContent = msg; el.hidden = false;
  clearTimeout(toast._t); toast._t = setTimeout(function () { el.hidden = true; }, 3000);
  $("#adminMsg").textContent = msg;
}
function slug(s) {
  return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || ("place-" + Date.now());
}
function fetchJSON(url) {
  return fetch(url, { cache: "no-cache" }).then(function (r) {
    if (!r.ok) throw new Error(r.status);
    return r.json();
  });
}
function meta() {
  return (index.countries || []).filter(function (c) { return c.code === code; })[0] || null;
}
function recomputeCounts() {
  var m = meta(); if (!m || !pack) return;
  var photos = 0;
  (pack.landmarks || []).concat(pack.hotels || [], pack.restaurants || []).forEach(function (p) { photos += (p.images || []).length; });
  (pack.regions || []).forEach(function (r) { photos += (r.images || []).length; });
  m.counts = {
    landmarks: (pack.landmarks || []).length, hotels: (pack.hotels || []).length, restaurants: (pack.restaurants || []).length,
    regions: (pack.regions || []).length, photos: photos,
    gallery: (pack.gallery || []).length,
    regionPhotos: (pack.regions || []).reduce(function (s, r) { return s + (r.images || []).length; }, 0)
  };
  m.name = pack.name; m.nameEn = pack.nameEn; m.capital = pack.capital; m.capitalEn = pack.capitalEn;
  if (pack.tagline) m.tagline = pack.tagline;
  if (pack.taglineEn) m.taglineEn = pack.taglineEn;
  m.pack = "data/countries/" + code + ".json";
  m.available = true;
}
function saveAll(msg) {
  setStatus("saving", "جارٍ الحفظ المحلي…");
  recomputeCounts();
  index.updatedAt = new Date().toISOString().slice(0, 10);
  var ok1 = store.set("admin:index", index);
  var ok2 = store.set("admin:pack:" + code, pack);
  if (!ok1 || !ok2) {
    setStatus("error", "تعذّر الحفظ المحلي — صدّر JSON الآن");
    toast("تعذّر الحفظ المحلي — مساحة الجهاز ممتلئة غالباً بسبب الصور. صدّر JSON الآن.");
    return;
  }
  store.set("admin:unpublished", new Date().toISOString());
  renderAll();
  refreshStatus("محفوظ محلياً " + timeNow());
  toast(msg || "حُفظ محلياً على هذا الجهاز — صدّر JSON للنشر على الجميع.");
}

/* ---------- مسودات تلقائية أثناء الكتابة ---------- */
function draftKey(kind) {
  var slot = kind === "country" ? "country" : (editing[kind] != null ? "edit-" + editing[kind] : "new");
  return "admin:draft:" + code + ":" + kind + ":" + slot;
}
function clearDraft(kind) { store.del(draftKey(kind)); }
/* بعد حذف عنصر تنزاح الفهارس، فمسودات ذلك القسم قد تلتصق بعنصر آخر */
function clearDraftsFor(kind) {
  var prefix = "rahhal-world:admin:draft:" + code + ":" + kind + ":";
  try {
    Object.keys(localStorage)
      .filter(function (k) { return k.indexOf(prefix) === 0; })
      .forEach(function (k) { localStorage.removeItem(k); });
  } catch (e) {}
}
function clearAllDrafts() {
  try {
    Object.keys(localStorage)
      .filter(function (k) { return k.indexOf("rahhal-world:admin:draft:") === 0; })
      .forEach(function (k) { localStorage.removeItem(k); });
  } catch (e) {}
}
var draftTimer = null;
function flushDraft(form, kind) {
  var data = {};
  new FormData(form).forEach(function (v, k) { if (typeof v === "string") data[k] = v; });
  return store.set(draftKey(kind), { at: new Date().toISOString(), fields: data });
}
function scheduleDraftSave(form, kind) {
  setStatus("saving", "جارٍ الحفظ المحلي…");
  clearTimeout(draftTimer);
  draftTimer = setTimeout(function () {
    if (flushDraft(form, kind)) {
      if (hasUnpublished()) refreshStatus("مسودة محفوظة محلياً " + timeNow());
      else setStatus("draft", "مسودة محفوظة محلياً " + timeNow() + " — لم تُطبَّق بعد");
    } else {
      setStatus("error", "تعذّر حفظ المسودة — مساحة الجهاز ممتلئة");
    }
  }, 600);
}
/* استعادة مسودة محفوظة داخل نموذج بعد إعادة رسمه؛ ترجع true إن وُجدت */
function restoreDraft(form, kind) {
  var d = store.get(draftKey(kind), null);
  if (!d || !d.fields) return false;
  var applied = false;
  Object.keys(d.fields).forEach(function (name) {
    var input = form.elements[name];
    if (input && input.type !== "file" && input.value !== d.fields[name]) {
      input.value = d.fields[name];
      applied = true;
    }
  });
  return applied;
}

/* ---------- حقول ---------- */
function field(name, label, val, type, full, attrs) {
  return '<label class="' + (full ? "full" : "") + '">' + esc(label) +
    '<input name="' + name + '" type="' + (type || "text") + '" value="' + esc(val == null ? "" : val) + '" ' + (attrs || "") + "></label>";
}
function area(name, label, val, rows) {
  return '<label class="full">' + esc(label) + '<textarea name="' + name + '" rows="' + (rows || 3) + '">' + esc(val || "") + "</textarea></label>";
}
function regionSelect(val) {
  return '<label>المنطقة<select name="region">' + (pack.regions || []).map(function (r) {
    return '<option value="' + esc(r.name) + '"' + (r.name === val ? " selected" : "") + ">" + esc(r.name) + "</option>";
  }).join("") + "</select></label>";
}
/* خطوة مرقمة في المحرر: تجمع الحقول المتقاربة تحت عنوان واضح */
function step(n, title, inner) {
  return '<fieldset class="form-step"><legend><span class="step-num">' + n + "</span>" +
    esc(title) + '</legend><div class="step-grid">' + inner + "</div></fieldset>";
}
function editingBanner(item, noun) {
  return item && item.name
    ? '<p class="editing-banner">تعدّل الآن ' + noun + " «" + esc(item.name) +
      "» — الحفظ يحدّثه محلياً، و«نموذج جديد» يبدأ عنصراً آخر.</p>"
    : "";
}
function photoFields(kind, img) {
  img = img || {};
  var preview = devicePhoto[kind] || img.url || "";
  return field("imgUrl", "رابط صورة مرخصة/بإذن (أو صورة من الجهاز بالأسفل)", devicePhoto[kind] ? "" : img.url, "url", true) +
    field("imgAuthor", "المصور / صاحب الصورة", img.author) +
    field("imgLicense", "الترخيص / الإذن", img.license) +
    field("imgSource", "صفحة مصدر الصورة", img.sourcePage, "url", true) +
    '<label class="full">صورة من جهازك (تُضغط وتُحفظ محلياً للمعاينة والتصدير)' +
    '<input type="file" accept="image/*" data-device-photo="' + kind + '">' +
    (preview ? '<img class="photo-preview" src="' + esc(preview) + '" alt="معاينة الصورة">' : "") + "</label>";
}
function imagesFrom(fd, kind, existing) {
  var url = devicePhoto[kind] || String(fd.get("imgUrl") || "").trim();
  var rest = (existing && existing.images || []).slice(1);
  if (!url) return rest;
  return [{
    url: url, author: String(fd.get("imgAuthor") || "").trim(),
    license: String(fd.get("imgLicense") || "").trim(),
    sourcePage: String(fd.get("imgSource") || "").trim()
  }].concat(rest);
}
/* ضغط صورة الجهاز: أقصى بعد 1200px، JPEG 0.82 */
function compressPhoto(file) {
  return new Promise(function (resolve, reject) {
    var img = new Image();
    var url = URL.createObjectURL(file);
    img.onload = function () {
      URL.revokeObjectURL(url);
      var scale = Math.min(1, 1200 / Math.max(img.naturalWidth, img.naturalHeight));
      var canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL("image/jpeg", 0.82));
    };
    img.onerror = reject;
    img.src = url;
  });
}
function wirePhotoInputs(root) {
  root.querySelectorAll("[data-device-photo]").forEach(function (input) {
    input.addEventListener("change", function () {
      var file = input.files && input.files[0];
      if (!file) return;
      compressPhoto(file).then(function (dataUrl) {
        /* ثبّت ما كُتب في النموذج كمسودة قبل إعادة رسمه لعرض المعاينة */
        var form = input.closest("form");
        if (form) flushDraft(form, input.dataset.devicePhoto);
        devicePhoto[input.dataset.devicePhoto] = dataUrl;
        renderForms();
        toast("جُهّزت الصورة مضغوطة — احفظ النموذج لتثبيتها محلياً.");
      }).catch(function () { toast("تعذّرت قراءة الصورة."); });
    });
  });
}

/* ---------- نماذج ---------- */
function countryFormHTML() {
  var m = meta() || {};
  /* رمز الدولة بعرض كامل: فيقترن الاسم/الاسم بالإنجليزية في صف،
     والعاصمة/العاصمة بالإنجليزية في الصف التالي معاً ظاهرتين */
  return step(1, "هوية الدولة",
      field("code", "رمز الدولة (حرفان، مثال eg) — لدولة جديدة غيّره ثم احفظ", code, "text", true, 'maxlength="2" required') +
      field("name", "اسم الدولة بالعربية *", pack.name, "text", false, "required") +
      field("nameEn", "الاسم بالإنجليزية", pack.nameEn) +
      field("capital", "العاصمة", pack.capital) +
      field("capitalEn", "العاصمة بالإنجليزية", pack.capitalEn)) +
    step(2, "الشعار والتعريف",
      field("tagline", "شعار قصير", pack.tagline || m.tagline, "text", true) +
      field("taglineEn", "الشعار بالإنجليزية", pack.taglineEn || m.taglineEn, "text", true) +
      area("about", "عن الدولة", pack.about, 4)) +
    '<div class="row-btns"><button class="btn" type="submit">حفظ الدولة محلياً</button>' +
    '<button class="btn secondary" type="button" id="newCountryBtn">دولة جديدة فارغة</button></div>';
}
function regionFormHTML() {
  var r = editing.region != null ? pack.regions[editing.region] : {};
  return editingBanner(editing.region != null ? r : null, "المنطقة") +
    step(1, "بيانات المنطقة",
      field("name", "اسم المنطقة *", r.name, "text", false, "required") +
      field("nameEn", "الاسم بالإنجليزية", r.nameEn) +
      field("capital", "العاصمة/المدينة الرئيسة", r.capital) +
      field("capitalEn", "بالإنجليزية", r.capitalEn) +
      field("tagline", "شعار قصير", r.tagline, "text", true) +
      field("taglineEn", "الشعار بالإنجليزية", r.taglineEn, "text", true)) +
    step(2, "الموقع والتعريف",
      field("lat", "خط العرض (-90 إلى 90)", r.lat, "number", false, 'step="any" min="-90" max="90"') +
      field("lng", "خط الطول (-180 إلى 180)", r.lng, "number", false, 'step="any" min="-180" max="180"') +
      area("about", "عن المنطقة", r.about)) +
    step(3, "الصورة الموثقة", photoFields("region", (r.images || [])[0])) +
    '<div class="row-btns"><button class="btn" type="submit">' + (editing.region != null ? "حفظ تعديل المنطقة" : "إضافة المنطقة") + "</button>" +
    '<button class="btn secondary" type="button" data-clear="region">نموذج جديد</button></div>';
}

function bizKey(kind,id){return "admin:private:"+code+":"+kind+":"+(id||"new");}
function bizGet(kind,id){return store.get(bizKey(kind,id),{});}
function bizFields(kind,p){
 if(kind!=="hotel"&&kind!=="restaurant")return "";
 var b=bizGet(kind,p.id);
 function sel(name,label,val,opts){return '<label>'+label+'<select name="'+name+'">'+opts.map(function(o){return '<option value="'+o[0]+'"'+(val===o[0]?' selected':'')+'>'+o[1]+'</option>';}).join("")+'</select></label>';}
 return '<details class="more-fields biz-fields"><summary>الفرع والاشتراك (خاص)</summary><div class="step-grid">' +
  field("branchUrl","رابط الفرع (حجز/موقع/واتساب)",p.branchUrl||p.officialUrl,"url",true)+
  field("ownerName","اسم صاحب الفرع",b.ownerName)+field("ownerPhone","جوال صاحب الفرع",b.ownerPhone,"tel")+
  field("ownerEmail","بريد صاحب الفرع",b.ownerEmail,"email")+
  field("iban","رقم الحساب البنكي / الآيبان — محلي فقط لا يُنشر",b.iban,"text",true,'autocomplete="off" dir="ltr"')+
  field("annualAmount","المبلغ المقترح سنوياً",b.annualAmount,"number",false,'min="0" step="any"')+
  field("currencyBiz","عملة الاشتراك",b.currency||"SAR")+
  sel("placement","ترتيب الظهور المحجوز",p.placement||"normal",[["first","الأول — مميز"],["middle","الأوسط — مميز"],["normal","عادي"]])+
  sel("payStatus","حالة الدفع",b.payStatus||"pending",[["pending","بانتظار الدفع"],["paid","مدفوع — مؤكد"],["overdue","متأخر"]])+
  field("subStart","بداية الاشتراك",b.subStart,"date")+field("subEnd","نهاية الاشتراك",b.subEnd,"date")+
  '<p class="muted small">الآيبان محلي فقط، لا يُنشر.</p></div></details>';
}
function placeFormHTML(kind) {
  var list = kind === "hotel" ? pack.hotels : kind === "restaurant" ? (pack.restaurants = pack.restaurants || []) : pack.landmarks;
  var p = editing[kind] != null ? list[editing[kind]] : {};
  var isHotel = kind === "hotel"; var isBiz = isHotel || kind === "restaurant";
  var noun = isHotel ? "الفندق" : kind === "restaurant" ? "المطعم" : "المعلم";
  /* نموذج مختصر: الاسم والرابط فقط، والمساعد يعبئ الباقي.
     كل الحقول القديمة باقية داخل «التفاصيل» مطوية للتعديل عند الحاجة. */
  return editingBanner(editing[kind] != null ? p : null, noun) +
    '<div class="ai-box">' +
      field("name", "اسم " + noun + " *", p.name, "text", true, "required") +
      '<label class="full">الرابط أو الموقع' +
      '<input name="aiLink" type="text" dir="ltr" placeholder="https://… رابط خرائط أو موقع أو ويكيبيديا" value="' +
      esc(p.officialUrl || p.branchUrl || "") + '"></label>' +
      '<button class="btn ai-btn" type="button" data-ai-fill="' + kind + '">✨ عبّئ الباقي بالذكاء</button>' +
      '<div class="ai-preview" data-ai-preview="' + kind + '" hidden></div>' +
    "</div>" +
    '<details class="more-fields"><summary>التفاصيل — عبّاها المساعد، عدّل إن لزم</summary><div class="step-grid">' +
      field("nameEn", "الاسم بالإنجليزية", p.nameEn) +
      regionSelect(p.region) +
      field("city", "المدينة", p.city) +
      field("category", kind === "restaurant" ? "المطبخ/التصنيف" : "التصنيف", p.category || (isHotel ? "فندق" : kind === "restaurant" ? "مطعم" : "")) +
      field("id", "المعرّف الإنجليزي (id)", p.id) +
      field("lat", "خط العرض", p.lat, "number", false, 'step="any" min="-90" max="90"') +
      field("lng", "خط الطول", p.lng, "number", false, 'step="any" min="-180" max="180"') +
      area("summary", "ملخص قصير", p.summary, 2) +
      area("description", "الوصف", p.description, 4) +
      (isBiz ? "" : area("history", "التاريخ", p.history, 3) + area("importance", "الأهمية", p.importance, 2) +
        area("facts", "حقائق سريعة (كل حقيقة في سطر)", (p.facts || []).join("\n"), 3)) +
      (isBiz ?
        field("stars", "النجوم (إن موثقة)", p.stars, "number", false, 'min="1" max="5"') +
        field("pricePerNight", "سعر الليلة (إن موثق فقط — وإلا: السعر عند التواصل)", p.pricePerNight, "number", false, 'step="any"') +
        field("currency", "العملة", p.currency) +
        field("contact", "رقم التواصل الموثق", p.contact, "tel") +
        field("officialUrl", "الموقع الرسمي", p.officialUrl, "url", true) +
        field("amenities", "المرافق (مفصولة بفاصلة)", (p.amenities || []).join("، "), "text", true) +
        area("rooms", "الغرف: كل سطر «الاسم | السعر | السعة»", (p.rooms || []).map(function (r) {
          return [r.name, r.price == null ? "" : r.price, r.capacity == null ? "" : r.capacity].join(" | ");
        }).join("\n"), 3) : "") +
      photoFields(kind, (p.images || [])[0]) +
    "</div>" + bizFields(kind, p) + "</details>" +
    '<div class="row-btns"><button class="btn" type="submit">' +
    (editing[kind] != null ? "حفظ التعديل" : "إضافة " + noun) + "</button>" +
    '<button class="btn secondary" type="button" data-clear="' + kind + '">نموذج جديد</button></div>';
}

/* ---------- مساعد التعبئة بالذكاء ----------
   من الاسم/الرابط فقط: إحداثيات من رابط خرائط أو OpenStreetMap،
   وصف وصورة ومصدر من ويكيبيديا/كومنز. لا أسعار مخترعة أبداً:
   السعر يبقى فارغاً = «السعر عند التواصل». معاينة قبل الحفظ دائماً. */
function aiFetch(url, ms) {
  var ctrl = ("AbortController" in window) ? new AbortController() : null;
  var t = ctrl ? setTimeout(function () { ctrl.abort(); }, ms || 9000) : null;
  return fetch(url, { signal: ctrl ? ctrl.signal : undefined })
    .then(function (r) { if (t) clearTimeout(t); if (!r.ok) throw new Error(r.status); return r.json(); });
}
function aiCoordsFromLink(link) {
  var m = /@(-?\d{1,3}\.\d+),(-?\d{1,3}\.\d+)/.exec(link) ||
          /!3d(-?\d{1,3}\.\d+)!4d(-?\d{1,3}\.\d+)/.exec(link) ||
          /[?&](?:q|ll|center)=(-?\d{1,3}\.\d+),(-?\d{1,3}\.\d+)/.exec(link);
  if (!m) return null;
  var lat = +m[1], lng = +m[2];
  return validCoordPair(lat, lng) ? { lat: lat, lng: lng } : null;
}
function aiWiki(lang, q) {
  var url = "https://" + lang + ".wikipedia.org/w/api.php?action=query&format=json&origin=*" +
    "&generator=search&gsrsearch=" + encodeURIComponent(q) + "&gsrlimit=1" +
    "&prop=extracts|pageimages|coordinates|info&exintro=1&explaintext=1&exchars=900" +
    "&piprop=original|name&inprop=url&colimit=1";
  return aiFetch(url).then(function (d) {
    var pages = d && d.query && d.query.pages;
    if (!pages) return null;
    var pg = pages[Object.keys(pages)[0]];
    if (!pg || pg.missing !== undefined) return null;
    return {
      title: pg.title, extract: (pg.extract || "").trim(),
      image: pg.original && pg.original.source, imageName: pg.pageimage,
      lat: pg.coordinates && pg.coordinates[0] && pg.coordinates[0].lat,
      lng: pg.coordinates && pg.coordinates[0] && pg.coordinates[0].lon,
      url: pg.fullurl
    };
  }).catch(function () { return null; });
}
function aiCommonsCredit(fileName) {
  if (!fileName) return Promise.resolve(null);
  var url = "https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*" +
    "&titles=" + encodeURIComponent("File:" + fileName) +
    "&prop=imageinfo&iiprop=extmetadata|url";
  return aiFetch(url).then(function (d) {
    var pages = d && d.query && d.query.pages; if (!pages) return null;
    var pg = pages[Object.keys(pages)[0]];
    var ii = pg && pg.imageinfo && pg.imageinfo[0]; if (!ii) return null;
    var md = ii.extmetadata || {};
    var clean = function (v) { return String((v && v.value) || "").replace(/<[^>]+>/g, "").trim(); };
    return { author: clean(md.Artist), license: clean(md.LicenseShortName), sourcePage: ii.descriptionurl || "" };
  }).catch(function () { return null; });
}
function aiOsm(q) {
  var url = "https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&addressdetails=1&q=" +
    encodeURIComponent(q);
  return aiFetch(url).then(function (rows) {
    var r = rows && rows[0]; if (!r) return null;
    var a = r.address || {};
    return { lat: +r.lat, lng: +r.lon, display: r.display_name || "",
      city: a.city || a.town || a.village || a.county || "",
      state: a.state || a.region || a.province || "" };
  }).catch(function () { return null; });
}
function aiFill(kind, form, btn) {
  var get = function (n) { var el = form.elements[n]; return el ? String(el.value || "").trim() : ""; };
  var set = function (n, v) {
    var el = form.elements[n];
    if (el && v != null && v !== "") { el.value = v; return true; } return false;
  };
  var name = get("name"), link = get("aiLink");
  var prev = form.querySelector('[data-ai-preview="' + kind + '"]');
  if (!name && !link) { toast("اكتب الاسم أو الصق الرابط أولاً."); return; }
  btn.disabled = true; btn.textContent = "✨ جارٍ التعبئة…";
  if (prev) { prev.hidden = false; prev.innerHTML = "<p>يبحث المساعد في المصادر…</p>"; }
  var countryName = pack.name || "";
  var linkName = "";
  var pm = /\/place\/([^/@]+)/.exec(link) || /\/wiki\/([^?#]+)/.exec(link);
  if (pm) { try { linkName = decodeURIComponent(pm[1].replace(/_/g, " ")); } catch (e) { linkName = pm[1]; } }
  if (!name && linkName) { name = linkName; set("name", name); filled.push("الاسم من الرابط"); }
  var wikiQ = name || link.replace(/^https?:\/\/(www\.)?/, "").split("/")[0];
  var filled = [], missing = [], sources = [], matchedRegion = "";
  var coords = aiCoordsFromLink(link);
  if (coords) { set("lat", coords.lat); set("lng", coords.lng); filled.push("الإحداثيات من الرابط"); }
  if (/^https?:\/\//.test(link) && kind !== "landmark" && !get("officialUrl")) set("officialUrl", link);
  var osmP = aiOsm((name || wikiQ) + " " + countryName);
  Promise.all([aiWiki("ar", wikiQ), osmP])
    .then(function (res) {
      var wiki = res[0], osm = res[1];
      if (!wiki || !wiki.extract) return aiWiki("en", wikiQ).then(function (en) { return [en || wiki, osm]; });
      return [wiki, osm];
    })
    .then(function (res) {
      var wiki = res[0], osm = res[1];
      if (wiki) {
        if (wiki.extract) {
          var first = wiki.extract.split(/(?<=[.。])\s+/)[0] || wiki.extract;
          if (set("summary", first.slice(0, 220))) filled.push("الملخص");
          if (set("description", wiki.extract)) filled.push("الوصف");
        }
        if (wiki.image && set("imgUrl", wiki.image)) filled.push("الصورة");
        if (wiki.url) { set("imgSource", wiki.url); sources.push(wiki.url); }
        if (!coords && validCoordPair(wiki.lat, wiki.lng)) {
          set("lat", wiki.lat); set("lng", wiki.lng); coords = { lat: wiki.lat, lng: wiki.lng };
          filled.push("الإحداثيات");
        }
        return aiCommonsCredit(wiki.imageName).then(function (cr) {
          if (cr) { set("imgAuthor", cr.author); set("imgLicense", cr.license);
            if (cr.sourcePage) set("imgSource", cr.sourcePage); }
        });
      }
    })
    .then(function () { return osmP; })
    .then(function (osm) {
      if (osm) {
        if (!coords && validCoordPair(osm.lat, osm.lng)) {
          set("lat", osm.lat); set("lng", osm.lng); coords = osm; filled.push("الإحداثيات من الخريطة");
        }
        if (osm.city && set("city", osm.city)) filled.push("المدينة");
        var hay = (osm.state + " " + osm.display);
        var region = (pack.regions || []).filter(function (r) {
          return r.name && hay.indexOf(r.name.replace(/^منطقة\s+/, "")) !== -1;
        })[0];
        if (region && set("region", region.name)) { matchedRegion = region.name; filled.push("المنطقة: " + region.name); }
      }
      if (!get("lat")) missing.push("الإحداثيات");
      if (!get("imgUrl") && !devicePhoto[kind]) missing.push("الصورة");
      if (!get("description")) missing.push("الوصف");
      var img = get("imgUrl");
      if (prev) prev.innerHTML =
        (img ? '<img class="ai-thumb" src="' + esc(img) + '" alt="">' : "") +
        "<b>" + esc(name || wikiQ) + "</b>" +
        (get("summary") ? "<p>" + esc(get("summary")) + "</p>" : "") +
        "<p>" + [matchedRegion, get("city"),
          get("lat") ? "📍 " + esc(get("lat")) + ", " + esc(get("lng")) : "",
          kind === "landmark" ? "" : "السعر عند التواصل"].filter(Boolean).join(" · ") + "</p>" +
        (filled.length ? '<p class="ai-ok">✓ عبّأ: ' + esc(filled.join("، ")) + "</p>" : "") +
        (missing.length ? '<p class="ai-miss">ناقص: ' + esc(missing.join("، ")) +
          " — أضفه من «التفاصيل» أو اتركه، لا نخترع شيئاً.</p>" : "") +
        (sources.length ? '<p><a href="' + esc(sources[0]) + '" target="_blank" rel="noopener">المصدر</a></p>' : "") +
        '<p class="muted small">راجع المعاينة ثم اضغط «إضافة» للحفظ محلياً.</p>';
      scheduleDraftSave(form, kind);
      toast(filled.length ? "عبّأ المساعد: " + filled.join("، ") : "لم يجد المساعد مصدراً كافياً — أكمل من التفاصيل.");
    })
    .catch(function () { toast("تعذّرت التعبئة — تحقق من الاتصال أو أكمل يدوياً من التفاصيل."); })
    .then(function () { btn.disabled = false; btn.textContent = "✨ عبّئ الباقي بالذكاء"; });
}
function wireAiFill(root) {
  root.querySelectorAll("[data-ai-fill]").forEach(function (btn) {
    btn.addEventListener("click", function () { aiFill(btn.dataset.aiFill, btn.closest("form"), btn); });
  });
}
function renderForms() {
  $("#countryForm").innerHTML = countryFormHTML();
  $("#regionForm").innerHTML = regionFormHTML();
  $("#landmarkForm").innerHTML = placeFormHTML("landmark");
  $("#hotelForm").innerHTML = placeFormHTML("hotel");
  $("#restaurantForm").innerHTML = placeFormHTML("restaurant");
  renderCommerce();
  [["countryForm", "country"], ["regionForm", "region"],
   ["landmarkForm", "landmark"], ["hotelForm", "hotel"], ["restaurantForm", "restaurant"]].forEach(function (pair) {
    var form = document.getElementById(pair[0]);
    if (form && restoreDraft(form, pair[1])) {
      var note = document.createElement("p");
      note.className = "draft-note";
      note.textContent = "استُعيدت مسودة محفوظة تلقائياً على هذا الجهاز — راجعها ثم اضغط حفظ لتطبيقها، أو «نموذج جديد» لتجاهلها.";
      form.insertBefore(note, form.firstChild);
    }
  });
  wirePhotoInputs(document);
  wireAiFill(document);
  document.querySelectorAll("[data-clear]").forEach(function (b) {
    b.addEventListener("click", function () {
      clearTimeout(draftTimer);
      clearDraft(b.dataset.clear);
      editing[b.dataset.clear] = null;
      devicePhoto[b.dataset.clear] = "";
      renderForms();
      refreshStatus();
    });
  });
  var nc = $("#newCountryBtn");
  if (nc) nc.addEventListener("click", function () {
    var newCode = window.prompt("رمز الدولة الجديدة (حرفان بالإنجليزية، مثال: eg)");
    if (!newCode) return;
    newCode = newCode.trim().toLowerCase();
    if (!/^[a-z]{2}$/.test(newCode)) { toast("الرمز يجب أن يكون حرفين إنجليزيين."); return; }
    if ((index.countries || []).some(function (c) { return c.code === newCode; })) { toast("هذه الدولة موجودة أصلاً."); return; }
    index.countries.push({ code: newCode, name: newCode.toUpperCase(), nameEn: "", pack: "data/countries/" + newCode + ".json", available: true, counts: {} });
    index.comingSoon = (index.comingSoon || []).filter(function (c) { return c.code !== newCode; });
    code = newCode;
    pack = { code: newCode, name: "", nameEn: "", capital: "", capitalEn: "", about: "", heritage: [], sources: [], regions: [], landmarks: [], hotels: [], restaurants: [], gallery: [] };
    editing = { region: null, landmark: null, hotel: null, restaurant: null, offer: null };
    saveAll("أُنشئت دولة جديدة محلياً — أكمل بياناتها ثم صدّر حزمتها.");
  });
}
/* بحث وفرز مع الحفاظ على الفهرس الأصلي لكل عنصر، حتى يبقى
   التعديل/الحذف على العنصر الصحيح مهما كان الترتيب المعروض. */
function filterSort(items, query, sort) {
  var q = (query || "").trim().toLowerCase();
  var rows = items.map(function (p, i) { return { p: p, i: i }; }).filter(function (r) {
    if (!q) return true;
    return [r.p.name, r.p.nameEn, r.p.region, r.p.city, r.p.category, r.p.capital]
      .some(function (v) { return v && String(v).toLowerCase().indexOf(q) !== -1; });
  });
  var byName = function (a, b) {
    return String(a.p.name || "").localeCompare(String(b.p.name || ""), "ar");
  };
  if (sort === "name") rows.sort(byName);
  else if (sort === "nameDesc") rows.sort(function (a, b) { return byName(b, a); });
  else if (sort === "region") rows.sort(function (a, b) {
    return String(a.p.region || "").localeCompare(String(b.p.region || ""), "ar") || byName(a, b);
  });
  else if (sort === "photos") rows.sort(function (a, b) {
    return (b.p.images || []).length - (a.p.images || []).length || byName(a, b);
  });
  else if (sort === "places") rows.sort(function (a, b) {
    return (b.p._places || 0) - (a.p._places || 0) || byName(a, b);
  });
  return rows;
}
function thumbHTML(p) {
  var img = (p.images || [])[0];
  if (img && img.url) {
    return '<img class="thumb" loading="lazy" src="' + esc(img.url) + '" alt="" onerror="this.outerHTML=\'<span class=&quot;thumb-empty&quot;>◈</span>\'">';
  }
  return '<span class="thumb-empty" aria-hidden="true">◈</span>';
}
function rowHTML(p, kind, i, metaText) {
  return '<div class="list-row">' + thumbHTML(p) +
    '<span class="who"><b>' + esc(p.name || p.id || "") + "</b><small>" + esc(metaText) + "</small></span>" +
    '<span class="ops"><button class="mini-btn" type="button" data-edit="' + kind + ":" + i + '">تعديل</button>' +
    '<button class="mini-btn del" type="button" data-del="' + kind + ":" + i + '">حذف</button></span></div>';
}
function listHTML(items, kind, query, sort, regionFilter) {
  var rows = filterSort(items, query, sort);
  if (regionFilter) rows = rows.filter(function (r) { return r.p.region === regionFilter; });
  return {
    shown: rows.length,
    html: rows.map(function (r) {
      return rowHTML(r.p, kind, r.i,
        [r.p.region, r.p.city, fmt((r.p.images || []).length) + " صورة"].filter(Boolean).join(" · "));
    }).join("") || '<p class="muted small">لا عناصر مطابقة.</p>'
  };
}
/* خيارات فلتر المنطقة من مناطق الدولة الحالية، مع إبقاء الاختيار إن بقي صالحاً */
function fillRegionFilter(id) {
  var sel = document.getElementById(id);
  if (!sel) return "";
  var cur = sel.value;
  var names = (pack.regions || []).map(function (r) { return r.name; }).filter(Boolean);
  sel.innerHTML = '<option value="">كل المناطق</option>' + names.map(function (n) {
    return '<option value="' + esc(n) + '">' + esc(n) + "</option>";
  }).join("");
  sel.value = names.indexOf(cur) !== -1 ? cur : "";
  return sel.value;
}
function renderLists() {
  var landmarkRegion = fillRegionFilter("filterLandmarkRegion");
  var hotelRegion = fillRegionFilter("filterHotelRegion");
  var regions = (pack.regions || []).map(function (r, i) {
    var places = (pack.landmarks || []).concat(pack.hotels || [])
      .filter(function (p) { return p.region === r.name; }).length;
    return Object.assign({}, r, { _places: places });
  });
  var regionRows = filterSort(regions, $("#searchRegions").value, $("#sortRegions").value)
    .map(function (r) { r.places = r.p._places; return r; });
  /* فرز «الأكثر أماكن» يحتاج العدد قبل الفرز */
  if ($("#sortRegions").value === "places") {
    regionRows.sort(function (a, b) { return b.places - a.places; });
  }
  $("#regionList").innerHTML = regionRows.map(function (r) {
    return rowHTML(r.p, "region", r.i, fmt(r.places) + " مكان · " + fmt((r.p.images || []).length) + " صورة");
  }).join("") || '<p class="muted small">لا مناطق مطابقة.</p>';
  $("#regionCount").textContent = "عرض " + fmt(regionRows.length) + " من " + fmt((pack.regions || []).length) + " منطقة";
  var lm = listHTML(pack.landmarks || [], "landmark", $("#searchLandmarks").value, $("#sortLandmarks").value, landmarkRegion);
  $("#landmarkList").innerHTML = lm.html;
  $("#landmarkCount").textContent = "عرض " + fmt(lm.shown) + " من " + fmt((pack.landmarks || []).length) + " معلم";
  var ht = listHTML(pack.hotels || [], "hotel", $("#searchHotels").value, $("#sortHotels").value, hotelRegion);
  $("#hotelList").innerHTML = ht.html;
  $("#hotelCount").textContent = "عرض " + fmt(ht.shown) + " من " + fmt((pack.hotels || []).length) + " فندق";
  var rt = listHTML(pack.restaurants || [], "restaurant", $("#searchRestaurants").value, "default", "");
  $("#restaurantList").innerHTML = rt.html;
  $("#restaurantCount").textContent = "عرض " + fmt(rt.shown) + " من " + fmt((pack.restaurants || []).length) + " مطعم";
  document.querySelectorAll("[data-edit]").forEach(function (b) {
    b.addEventListener("click", function () {
      var parts = b.dataset.edit.split(":");
      editing[parts[0]] = +parts[1];
      devicePhoto[parts[0]] = "";
      renderForms();
      var form = parts[0] === "region" ? $("#regionForm") : parts[0] === "hotel" ? $("#hotelForm") : parts[0] === "restaurant" ? $("#restaurantForm") : $("#landmarkForm");
      form.closest("details").open = true;
      form.scrollIntoView({ behavior: "smooth", block: "start" });
      var first = form.querySelector('input[name="name"]');
      if (first) setTimeout(function () { first.focus({ preventScroll: true }); }, 450);
    });
  });
  document.querySelectorAll("[data-del]").forEach(function (b) {
    b.addEventListener("click", function () {
      var parts = b.dataset.del.split(":");
      var kind = parts[0], i = +parts[1];
      var list = kind === "region" ? pack.regions : kind === "hotel" ? pack.hotels : kind === "restaurant" ? pack.restaurants : pack.landmarks;
      if (!window.confirm("حذف «" + (list[i].name || "") + "» من النسخة المحلية؟")) return;
      clearDraftsFor(kind);
      list.splice(i, 1);
      editing[kind] = null;
      saveAll("حُذف محلياً — يظهر الحذف للجميع بعد تصدير JSON ونشره.");
    });
  });
}
/* ---------- بطاقات الإحصاء ---------- */
function statCard(icon, value, label, hint, cls) {
  var num;
  if (value === null) num = '<span class="num loading">…</span>';
  else if (value === "error") num = '<span class="num unavailable">غير متاح الآن</span>';
  else num = '<span class="num" data-count="' + value + '">' + fmt(value) + "</span>";
  return '<div class="stat-card ' + (cls || "") + '">' +
    '<span class="ico"><svg aria-hidden="true"><use href="#' + icon + '"/></svg></span>' +
    num + '<span class="lbl">' + label + "</span>" +
    (hint ? '<span class="hint">' + hint + "</span>" : "") + "</div>";
}
function renderStats() {
  var countries = index.countries || [];
  /* مجاميع المحتوى من الفهرس، مع استبدال الدولة الحالية بأعداد حزمتها الفعلية
     حتى تنعكس التعديلات المحلية فوراً */
  var totals = { regions: 0, landmarks: 0, hotels: 0, photos: 0 };
  countries.forEach(function (c) {
    var counts = c.counts || {};
    /* في الفهرس: photos للمعالم والفنادق، وregionPhotos منفصلة — نوحّد التعريف */
    counts = Object.assign({}, counts, {
      photos: (Number(counts.photos) || 0) + (Number(counts.regionPhotos) || 0)
    });
    if (c.code === code && pack) {
      counts = {
        regions: (pack.regions || []).length, landmarks: (pack.landmarks || []).length,
        hotels: (pack.hotels || []).length,
        photos: (pack.landmarks || []).concat(pack.hotels || [], pack.regions || [])
          .reduce(function (s, p) { return s + (p.images || []).length; }, 0)
      };
    }
    Object.keys(totals).forEach(function (k) { totals[k] += Number(counts[k]) || 0; });
  });
  var subs = (typeof subsAll !== "undefined" && subsAll.length) ? subsAll.length : "error";
  $("#statTiles").innerHTML =
    statCard("i-phone", live.installs, "التثبيتات", "", "gold hero-stat") +
    statCard("i-eye", live.visits, "الظهور", "", "hero-stat") +
    statCard("i-export", live.downloads, "التنزيلات", "", "hero-stat") +
    statCard("i-users", subs, "المشتركين", "", "gold hero-stat");
  renderAdRequestStrip(); renderMsgStrip();
  animateCounters();
}
function messagesAll(){return store.get("admin:messages",[]);}
function renderMsgStrip(){
 var strip=$("#msgStrip"); if(!strip)return;
 var pending=messagesAll().filter(function(m){return m.status==="pending";});
 strip.hidden=!pending.length;
 var c=$("#msgCount");
 if(c)c.textContent=pending.length>1?fmt(pending.length):(pending[0]&&pending[0].name)||"";
 var nav=$("#navMsgCount"); if(nav)nav.textContent=fmt(messagesAll().length)+" رسالة";
 var badge=$("#badgeMessages"); if(badge)badge.textContent=fmt(pending.length)+" بانتظار الرد";
}
function renderMessages(){
 var host=$("#msgList"); if(!host)return;
 var msgs=messagesAll(); renderMsgStrip();
 host.innerHTML=msgs.length?msgs.map(function(m,i){
  return '<div class="msg-card"><b>'+esc(m.name)+'</b> <small dir="ltr">'+esc(m.contact)+'</small>'+
   '<small> · '+esc(String(m.date||"").slice(0,10))+(m.country?" · "+esc(m.country.toUpperCase()):"")+
   (m.status==="pending"?' · ⏳ بانتظار ردك':' · ✓ رُدّ عليها')+'</small>'+
   '<p>'+esc(m.message)+'</p>'+
   (m.reply?'<p class="msg-reply">ردك: '+esc(m.reply)+'</p>':"")+
   '<form class="msg-reply-form" data-msg-reply="'+i+'"><input name="reply" placeholder="اكتب ردك…" required>'+
   '<button class="btn" type="submit">رد</button></form></div>';
 }).join(""):'<p class="muted small">لا رسائل بعد.</p>';
 host.querySelectorAll("[data-msg-reply]").forEach(function(f){
  f.addEventListener("submit",function(e){e.preventDefault();
   var msgs=messagesAll();var m=msgs[+f.dataset.msgReply];if(!m)return;
   m.reply=String(new FormData(f).get("reply")||"").trim();
   if(!m.reply)return;
   m.status="answered";store.set("admin:messages",msgs);pushHelpRemote(m);
   renderMessages();toast("حُفظ ردك — يظهر للزائر في محادثة المساعدة.");});
 });
}
function renderAdRequestStrip() {
  var strip = $("#adRequestStrip"); if (!strip) return;
  var pending = adsAll().filter(function (a) { return a.status === "pending"; });
  strip.hidden = !pending.length;
  var c = $("#adRequestCount");
  if (c) c.textContent = pending.length > 1 ? fmt(pending.length) : (pending[0] && pending[0].company) || "";
}
function animateCounters(){
  if(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches)return;
  document.querySelectorAll("#statTiles .num[data-count]").forEach(function(el){
    var target=+el.dataset.count; if(!isFinite(target)||target<=0)return;
    var t0=null,dur=750;
    function step(ts){ if(!t0)t0=ts; var k=Math.min(1,(ts-t0)/dur);
      el.textContent=fmt(Math.round(target*(1-Math.pow(1-k,3))));
      if(k<1)requestAnimationFrame(step); else el.textContent=fmt(target); }
    requestAnimationFrame(step);
  });
}

/* رسوم بصرية SVG/CSS بلا مكتبات: أعمدة تفاعل حية، حلقة دول متاحة/قادمة،
   وأعمدة محتوى. القيم غير المقروءة تظهر «—» بلا أي رقم مخترع،
   وأطوال الأعمدة بمقياس جذري (موضّح في واجهة البطاقة). */
function barRow(label, value, gold) {
  var known = typeof value === "number";
  return { label: label, value: value, gold: !!gold, known: known };
}
function barsHTML(rows) {
  var max = Math.max.apply(null, rows.map(function (r) { return r.known ? r.value : 0; }).concat([1]));
  return rows.map(function (r) {
    var pct = r.known && r.value > 0 ? Math.max(3, Math.round(Math.sqrt(r.value / max) * 100)) : 0;
    return '<div class="bar-row"><span class="bar-lbl">' + esc(r.label) + '</span>' +
      '<span class="bar-track"><span class="bar-fill' + (r.gold ? " gold" : "") +
      '" style="display:block;width:' + pct + '%"></span></span>' +
      '<span class="bar-val' + (r.known ? "" : " na") + '">' +
      (r.known ? fmt(r.value) : "—") + "</span></div>";
  }).join("");
}
function renderChart(available, coming, totals) {
  var host = $("#chartBody");
  if (!host) return;
  var totalCountries = available + coming;
  var frac = totalCountries ? available / totalCountries : 0;
  var circ = 2 * Math.PI * 52;
  var donut =
    '<svg class="donut" viewBox="0 0 128 128" role="img" aria-label="دول متاحة ' +
      fmt(available) + " من " + fmt(totalCountries) + '">' +
      '<circle cx="64" cy="64" r="52" fill="none" stroke="#f2d492" stroke-width="15"/>' +
      '<circle cx="64" cy="64" r="52" fill="none" stroke="url(#donutGrad)" stroke-width="15" ' +
        'stroke-linecap="round" stroke-dasharray="' + (frac * circ).toFixed(1) + " " + circ.toFixed(1) +
        '" transform="rotate(-90 64 64)"/>' +
      '<defs><linearGradient id="donutGrad" x1="0" y1="0" x2="1" y2="1">' +
        '<stop offset="0" stop-color="#0a5a68"/><stop offset="1" stop-color="#2bb3a3"/></linearGradient></defs>' +
      '<text class="donut-num" x="64" y="64" text-anchor="middle">' + fmt(totalCountries) + "</text>" +
      '<text class="donut-sub" x="64" y="82" text-anchor="middle">دولة في الفهرس</text></svg>';
  host.innerHTML =
    '<div class="chart-panel"><h4>التفاعل الحي</h4>' + barsHTML([
      barRow("مثبتون", live.installs, true),
      barRow("زيارات أماكن", live.visits),
      barRow("تعليقات", live.comments),
      barRow("تقييمات", live.ratings),
      barRow("قلوب", live.hearts)
    ]) + "</div>" +
    '<div class="chart-panel"><h4>الدول: متاحة مقابل قادمة</h4><div class="donut-wrap">' + donut +
      '<div class="legend">' +
      '<span><i class="sw-teal"></i>متاحة بمحتوى كامل <b>' + fmt(available) + "</b></span>" +
      '<span><i class="sw-gold"></i>قادمة قريباً <b>' + fmt(coming) + "</b></span>" +
      '<span class="muted">اكتمل ' + fmt(Math.round(frac * 100)) + "٪ من الفهرس</span>" +
      "</div></div></div>" +
    '<div class="chart-panel"><h4>حجم المحتوى</h4>' + barsHTML([
      barRow("مناطق", totals.regions),
      barRow("معالم", totals.landmarks),
      barRow("فنادق", totals.hotels),
      barRow("صور موثقة", totals.photos, true)
    ]) + "</div>";
}

/* قراءة أعداد Appwrite كزائر: قيم config العامة فقط، بلا أي سر.
   المثبتون = صفوف visits بمفتاح __install__، والزيارات = باقي الصفوف. */
function fetchLiveStats() {
  var cfg = (window.RAHHAL_CONFIG && window.RAHHAL_CONFIG.appwrite) || {};
  var tables = cfg.tables || {};
  if (!cfg.endpoint || !cfg.projectId || !cfg.databaseId) {
    live = { installs: "error", visits: "error", downloads: "error", comments: "error", ratings: "error", hearts: "error" };
    liveUpdatedAt = timeNow();
    if (index && pack) renderStats();
    return Promise.resolve();
  }
  function total(table, queries) {
    var path = cfg.endpoint.replace(/\/$/, "") + "/tablesdb/" + encodeURIComponent(cfg.databaseId) +
      "/tables/" + encodeURIComponent(tables[table] || table) + "/rows?" +
      queries.map(function (q) { return "queries[]=" + encodeURIComponent(JSON.stringify(q)); }).join("&");
    var ctrl = ("AbortController" in window) ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 9000) : null;
    return fetch(path, {
      headers: { "Content-Type": "application/json", "X-Appwrite-Project": cfg.projectId },
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) {
      if (timer) clearTimeout(timer);
      if (!r.ok) throw new Error("http-" + r.status);
      return r.json();
    }).then(function (d) {
      if (typeof d.total !== "number") throw new Error("no-total");
      return d.total;
    });
  }
  var limit1 = { method: "limit", values: [1] };
  var jobs = [
    ["installs", total("visits", [{ method: "equal", attribute: "placeKey", values: ["__install__"] }, limit1])],
    ["visits", total("visits", [{ method: "notEqual", attribute: "placeKey", values: ["__install__"] }, limit1])],
    ["downloads", total("visits", [{ method: "equal", attribute: "placeKey", values: ["__download__"] }, limit1])],
    ["comments", total("comments", [limit1])],
    ["ratings", total("ratings", [limit1])],
    ["hearts", total("hearts", [limit1])]
  ];
  return Promise.all(jobs.map(function (job) {
    return job[1].then(function (n) { live[job[0]] = n; })
      .catch(function () { live[job[0]] = "error"; });
  })).then(function () {
    if (typeof live.visits === "number" && typeof live.downloads === "number")
      live.visits = Math.max(0, live.visits - live.downloads);
    liveUpdatedAt = timeNow();
    if (index && pack) renderStats();
  });
}


/* ---------- عروض وفواتير وإعدادات (محلية، الآيبان لا يُنشر) ---------- */
function offersAll(){return store.get("admin:offers",[]);}
function invoicesAll(){return store.get("admin:invoices",[]);}
function placementLabel(v){return v==="first"?"الأول — مميز":v==="middle"?"الأوسط — مميز":"عادي";}
function upsertInvoice(kind,place,biz){
 var invs=invoicesAll(); var key=code+":"+kind+":"+place.id;
 var old=invs.filter(function(x){return x.key===key;})[0];
 var inv=old||{key:key,number:"RW-"+new Date().getFullYear()+"-"+String(invs.length+1).padStart(4,"0"),issued:new Date().toISOString().slice(0,10)};
 Object.assign(inv,{country:code,countryName:pack.name||code,kind:kind,placeId:place.id,branch:place.name,branchUrl:place.branchUrl||"",
  ownerName:biz.ownerName,ownerPhone:biz.ownerPhone,ownerEmail:biz.ownerEmail,iban:biz.iban,amount:biz.annualAmount,
  currency:biz.currency||"SAR",placement:place.placement||"normal",payStatus:biz.payStatus,subStart:biz.subStart,subEnd:biz.subEnd});
 if(!old)invs.unshift(inv); store.set("admin:invoices",invs);
}
function invoiceHTML(inv){
 var paid=inv.payStatus==="paid";
 return '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>فاتورة '+esc(inv.number)+'</title><style>'+
 'body{font-family:system-ui,Tahoma,sans-serif;background:#eef7f6;color:#07333c;margin:0;padding:24px}.card{max-width:720px;margin:auto;background:#fff;border-radius:24px;overflow:hidden;box-shadow:0 18px 50px #0a5a6822}'+
 '.head{background:linear-gradient(135deg,#07333c,#0a7c86 55%,#c99a2e);color:#fff;padding:28px}.head h1{margin:4px 0}.body{padding:26px}.row{display:flex;justify-content:space-between;gap:16px;padding:11px 0;border-bottom:1px solid #e3eeee}.amount{font-size:34px;font-weight:900;color:#0a5a68}.badge{display:inline-block;padding:6px 14px;border-radius:99px;background:'+(paid?'#dff5e9;color:#087443':'#fff3d6;color:#8a5a00')+';font-weight:800}.foot{padding:18px 26px;background:#f6fbfa;color:#52707a;font-size:13px}@media print{body{background:#fff;padding:0}.card{box-shadow:none}}</style></head><body><div class="card">'+
 '<div class="head"><small>رحّال العالم · Rahhal World</small><h1>فاتورة اشتراك إظهار فرع</h1><span class="badge">'+(paid?'مدفوعة':'بانتظار الدفع')+'</span></div><div class="body">'+
 [['رقم الفاتورة',inv.number],['تاريخ الإصدار',inv.issued],['الفرع',inv.branch],['الدولة',inv.countryName],['صاحب الفرع',inv.ownerName||'—'],['ترتيب الظهور المحجوز',placementLabel(inv.placement)],['مدة الاشتراك',(inv.subStart||'—')+' ← '+(inv.subEnd||'—')],['رابط الفرع',inv.branchUrl||'—']].map(function(r){return '<div class="row"><span>'+esc(r[0])+'</span><b>'+esc(r[1])+'</b></div>';}).join("")+
 '<div class="row"><span>المبلغ السنوي</span><span class="amount">'+esc(fmt(inv.amount))+' '+esc(inv.currency)+'</span></div></div>'+
 '<div class="foot">شكراً لشراكتكم مع رحّال العالم. هذه الفاتورة لا تُعد إثبات دفع إلا بحالة «مدفوعة» المؤكدة من الإدارة.</div></div><script>window.onload=function(){setTimeout(function(){window.print()},350)}<\/script></body></html>';
}
function openInvoice(i){
 var inv=invoicesAll()[i]; if(!inv)return;
 var blob=new Blob([invoiceHTML(inv)],{type:"text/html"}); var a=document.createElement("a");
 a.href=URL.createObjectURL(blob); a.target="_blank"; a.rel="noopener"; document.body.appendChild(a); a.click();
 setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},500);
}

function adsAll(){return store.get("admin:ads",[]);}
function adStats(id){var st=store.get("adStats:"+id,{imp:0,click:0,dir:0});st.dir=st.dir||0;return st;}
/* ---------- إعلانات: بطاقات عربية واضحة، أزرار ظاهرة بلا طيّ ---------- */
var adFilter = "all";
function adStatusLabel(v){return {pending:"⏳ قيد المراجعة",approved:"✓ معتمد",rejected:"✕ مرفوض",stopped:"⏸ موقوف"}[v]||"⏳ قيد المراجعة";}
function adPayLabel(v){return {pending:"بانتظار الدفع",requested:"💳 طُلب الدفع",receipt_sent:"🧾 أُرسلت الحوالة",paid:"✅ مدفوع مؤكد",overdue:"متأخر"}[v]||"بانتظار الدفع";}
function adSlotLabel(v){return {"home-banner":"الرئيسية","sponsored-card":"بطاقة مموّلة","country":"صفحة الدولة","offers":"العروض"}[v]||"الرئيسية";}
function adCurrencyLabel(v){return (!v||v==="SAR"||v==="ر.س")?"ر.س":v;}
function adCountryName(c){
 var m=(index&&index.countries||[]).filter(function(x){return x.code===String(c||"").toLowerCase();})[0];
 return m?(m.name||"دولة غير محددة"):"دولة غير محددة";
}
function adDays(ad){return +ad.days||(ad.package==="annual"?365:30);}
function adAmount(ad){
 if(+ad.price>0)return +ad.price;
 var base={starter:299,featured:699,annual:4999}[ad.package]||299;
 var baseDays=ad.package==="annual"?365:30;
 return Math.round(base*adDays(ad)/baseDays);
}
function syncMyAd(ad){
 var mine=store.get("myAdRequest",null);
 if(mine&&mine.id===ad.id){
  ["status","payStatus","price","currency","days","receiptImage","payRequestedAt","paidAt"].forEach(function(k){
   if(ad[k]!==undefined)mine[k]=ad[k];});
  store.set("myAdRequest",mine);
 }
}
function adPayMessage(ad){
 return "مرحباً "+(ad.company||"")+" 👋\nاعتُمد إعلانك «"+(ad.title||"")+"» في رحّال العالم ✓\n"+
  "المبلغ: "+fmt(adAmount(ad))+" "+adCurrencyLabel(ad.currency)+"\n"+
  "المدة: "+fmt(adDays(ad))+" يوم · الموضع: "+adSlotLabel(ad.slot)+" · الدولة: "+adCountryName(ad.country)+"\n"+
  "فضلاً حوّل المبلغ إلى الحساب الذي أرسلناه لك، ثم ارفع صورة الحوالة من صفحة «أعلن معنا» في التطبيق، وسنفعّل إعلانك فور تأكيد الاستلام. شكراً لك 🌹";
}
function renderAds(){
 var form=$("#adForm"); if(!form)return; var ads=adsAll(); renderAdRequestStrip(); renderMessages();
 $("#badgeAds").textContent=fmt(ads.length);var ta=$("#tileAds");if(ta)ta.textContent=fmt(ads.length)+" إعلان";
 function sel(name,label,opts){return '<label>'+label+'<select name="'+name+'">'+opts.map(function(o){return '<option value="'+o[0]+'">'+o[1]+'</option>';}).join("")+'</select></label>';}
 form.innerHTML='<details class="ad-manual"><summary>➕ إضافة إعلان يدوياً</summary><div class="ad-manual-body">'+
  step(1,"الشركة والمسؤول",
  field("company","اسم الشركة *","","text",false,"required")+field("manager","اسم المسؤول")+
  field("whatsapp","جوال واتساب","","tel")+field("email","البريد","","email")+
  field("iban","الحساب البنكي/الآيبان — محلي فقط","","text",true,'dir="ltr" autocomplete="off"'))+
  step(2,"الاستهداف والموضع",
  field("country","الدولة المستهدفة",adCountryName(code))+field("city","المدينة")+field("category","التصنيف")+
  sel("slot","الموضع",[["home-banner","الرئيسية"],["sponsored-card","بطاقة مموّلة"],["country","صفحة الدولة"],["offers","العروض"]])+
  field("starts","البداية","","date")+field("ends","النهاية","","date"))+
  step(3,"محتوى الإعلان",
  field("title","عنوان الإعلان *","","text",true,"required")+area("text","نص الإعلان","",2)+
  field("image","صورة/شعار (رابط)","","url",true)+field("cta","نص الزر","اعرف أكثر")+field("url","رابط الإعلان","","url",true))+
  step(4,"الباقة والدفع والاعتماد",
  sel("package","الباقة (أسعار تجريبية)",[["starter","الأساسية — 299 ر.س/30 يوم"],["featured","المميزة — 699 ر.س/30 يوم"],["annual","السنوية — 4999 ر.س/365 يوم"]])+
  field("price","السعر","","number",false,'min="0" step="any"')+field("currency","العملة","ر.س")+
  sel("payStatus","حالة الدفع",[["pending","بانتظار الدفع"],["requested","طُلب الدفع"],["receipt_sent","أُرسلت الحوالة"],["paid","مدفوع مؤكد"]])+
  sel("status","الاعتماد",[["pending","قيد المراجعة"],["approved","معتمد"],["rejected","مرفوض"],["stopped","موقوف"]])+
  field("priority","الأولوية (الأعلى أولاً)","1","number")+field("freqCap","حد التكرار لكل زائر يومياً","3","number"))+
  '<div class="row-btns"><button class="btn" type="submit">حفظ الإعلان محلياً</button></div></div></details>';
 form.onsubmit=function(e){e.preventDefault();var fd=new FormData(form);var g=function(k){return String(fd.get(k)||"").trim();};
  var ctry=g("country"), hit=(index&&index.countries||[]).filter(function(c){
   return c.code===ctry.toLowerCase()||c.name===ctry||String(c.nameEn||"").toLowerCase()===ctry.toLowerCase();})[0];
  var ad={id:"ad-"+Date.now(),company:g("company"),manager:g("manager"),whatsapp:g("whatsapp"),email:g("email"),iban:g("iban").replace(/\s+/g,""),
   country:hit?hit.code:code,city:g("city"),category:g("category"),slot:g("slot"),starts:g("starts"),ends:g("ends"),
   title:g("title"),text:g("text"),image:g("image"),cta:g("cta"),url:g("url"),package:g("package"),price:num(fd.get("price")),
   days:g("package")==="annual"?365:30,
   currency:(g("currency")==="ر.س"||!g("currency"))?"SAR":g("currency"),payStatus:g("payStatus"),status:g("status"),priority:num(fd.get("priority"))||1,freqCap:num(fd.get("freqCap"))||3};
  ads.unshift(ad);store.set("admin:ads",ads);
  if(ad.price)upsertInvoice("ad",{id:ad.id,name:ad.company+" — إعلان",branchUrl:ad.url,placement:"normal"},
   {ownerName:ad.manager,ownerPhone:ad.whatsapp,ownerEmail:ad.email,iban:ad.iban,annualAmount:ad.price,currency:ad.currency,payStatus:ad.payStatus,subStart:ad.starts,subEnd:ad.ends});
  renderAds();renderCommerce();toast("حُفظ الإعلان محلياً — لا يظهر إلا معتمداً ومدفوعاً وبعد تصدير ads.json ونشره.");};
 var tot=ads.reduce(function(t,ad){var st=adStats(ad.id);t.imp+=st.imp;t.click+=st.click;t.dir+=st.dir;return t;},{imp:0,click:0,dir:0});
 function inFilter(ad){
  if(adFilter==="review")return ad.status==="pending";
  if(adFilter==="pay")return ad.status==="approved"&&ad.payStatus!=="paid";
  if(adFilter==="active")return ad.status==="approved"&&ad.payStatus==="paid";
  return true;
 }
 var counts={all:ads.length,
  review:ads.filter(function(a){return a.status==="pending";}).length,
  pay:ads.filter(function(a){return a.status==="approved"&&a.payStatus!=="paid";}).length,
  active:ads.filter(function(a){return a.status==="approved"&&a.payStatus==="paid";}).length};
 var filters=[["all","الكل"],["review","قيد المراجعة"],["pay","بانتظار الدفع"],["active","فعالة"]].map(function(f){
  return '<button type="button" class="ad-filter'+(adFilter===f[0]?" selected":"")+'" data-ad-filter="'+f[0]+'">'+f[1]+' ('+fmt(counts[f[0]])+')</button>';}).join("");
 var shown=ads.map(function(ad,i){return {ad:ad,i:i};}).filter(function(x){return inFilter(x.ad);});
 $("#adList").innerHTML='<div class="stat-grid ad-totals">'+
  statCard("i-eye",tot.imp,"مشاهدات الإعلانات","كل الحملات","hero-stat")+
  statCard("i-offer",tot.click,"نقرات الإعلانات","كل الحملات","gold hero-stat")+
  statCard("i-map",tot.dir,"توجهات","فتح رابط/واتساب/اتجاهات","hero-stat")+'</div>'+
  '<div class="ad-filters" role="tablist" aria-label="تصفية الإعلانات">'+filters+'</div>'+
  (shown.map(function(x){var ad=x.ad,i=x.i,st=adStats(ad.id);
  var ctr=st.imp?Math.round(st.click/st.imp*1000)/10:0;
  var live=ad.status==="approved"&&ad.payStatus==="paid";
  var btns="";
  if(ad.status==="pending"||ad.status==="rejected"||ad.status==="stopped")
   btns+='<button class="ad-act ok" type="button" data-ad-act="approve" data-i="'+i+'">اعتماد ✓</button>';
  if(ad.status==="pending")
   btns+='<button class="ad-act danger" type="button" data-ad-act="reject" data-i="'+i+'">رفض ✕</button>';
  if(ad.status==="approved"&&ad.payStatus!=="paid"&&ad.payStatus!=="receipt_sent")
   btns+='<button class="ad-act pay" type="button" data-ad-act="request-pay" data-i="'+i+'">طلب الدفع 💳</button>';
  if(ad.payStatus==="receipt_sent"||ad.receiptImage)
   btns+='<button class="ad-act ok" type="button" data-ad-act="confirm-receipt" data-i="'+i+'">تأكيد استلام الحوالة ✓</button>';
  else if(ad.status==="approved"&&ad.payStatus!=="paid")
   btns+='<button class="ad-act ghost" type="button" data-ad-act="confirm-receipt" data-i="'+i+'">تأكيد الدفع يدوياً</button>';
  if(ad.status==="approved")
   btns+='<button class="ad-act danger" type="button" data-ad-act="stop" data-i="'+i+'">إيقاف ⏸</button>';
  btns+='<button class="ad-act ghost" type="button" data-ad-report="'+i+'">تقرير الشركة</button>';
  return '<article class="ad-card2'+(live?" live":"")+'">'+
  '<div class="ad-card2-head"><div class="who"><b>'+esc(ad.company||"شركة")+'</b><span>'+esc(ad.title||"")+'</span></div>'+
  (live?'<span class="ad-badge live">🟢 فعال</span>':"")+'</div>'+
  '<div class="ad-badges"><span class="ad-badge st-'+esc(ad.status||"pending")+'">'+adStatusLabel(ad.status)+'</span>'+
  '<span class="ad-badge pay-'+esc(ad.payStatus||"pending")+'">'+adPayLabel(ad.payStatus)+'</span></div>'+
  '<p class="ad-meta">'+esc(adCountryName(ad.country))+(ad.city?" · "+esc(ad.city):"")+' · '+adSlotLabel(ad.slot)+
  ' · '+fmt(adDays(ad))+' يوم · <b>'+fmt(adAmount(ad))+' '+adCurrencyLabel(ad.currency)+'</b>'+
  (ad.whatsapp?' · واتساب <span dir="ltr">'+esc(ad.whatsapp)+'</span>':"")+
  ((ad.starts||ad.ends)?' · '+esc(ad.starts||"—")+' ← '+esc(ad.ends||"—"):"")+'</p>'+
  '<p class="ad-meta small">👁 '+fmt(st.imp)+' مشاهدة · 👆 '+fmt(st.click)+' نقرة · 🧭 '+fmt(st.dir)+' توجه · '+ctr+'٪ نسبة النقر</p>'+
  (ad.receiptImage?'<button type="button" class="ad-receipt" data-ad-receipt="'+i+'" aria-label="تكبير صورة الحوالة"><img src="'+esc(ad.receiptImage)+'" alt="صورة الحوالة"><span>🧾 صورة الحوالة — اضغط للتكبير</span></button>':"")+
  '<div class="ad-actions">'+btns+'</div></article>';}).join("")||
  '<p class="muted small">لا إعلانات في هذا القسم بعد.</p>');
 document.querySelectorAll("[data-ad-filter]").forEach(function(b){
  b.onclick=function(){adFilter=b.dataset.adFilter;renderAds();};});
 document.querySelectorAll("[data-ad-act]").forEach(function(b){
  b.onclick=function(){
   var ad=ads[+b.dataset.i]; if(!ad)return; var act=b.dataset.adAct;
   if(act==="approve"){ad.status="approved";toast("اعتُمد الإعلان ✓ الخطوة التالية: اضغط «طلب الدفع 💳».");}
   if(act==="reject"){ad.status="rejected";toast("رُفض الطلب — يظهر الرفض للمعلن مع زر طلب جديد.");}
   if(act==="stop"){ad.status="stopped";toast("أُوقف الإعلان.");}
   if(act==="confirm-receipt"){ad.status="approved";ad.payStatus="paid";ad.paidAt=new Date().toISOString();
    toast("✅ أُكد استلام الحوالة — الإعلان فعال. صدّر ads.json وانشره ليظهر للجميع.");}
   if(act==="request-pay"){
    ad.status="approved";ad.payStatus="requested";ad.payRequestedAt=new Date().toISOString();
    if(!ad.price)ad.price=adAmount(ad);
    store.set("admin:ads",ads);syncMyAd(ad);pushAdRemote(ad);
    var msg=adPayMessage(ad), digits=String(ad.whatsapp||"").replace(/\D/g,"");
    renderAds();
    if(digits){window.open("https://wa.me/"+digits+"?text="+encodeURIComponent(msg),"_blank","noopener");
     toast("💳 طُلب الدفع — فُتحت رسالة واتساب جاهزة للمعلن بالمبلغ.");}
    else if(navigator.clipboard&&navigator.clipboard.writeText){
     navigator.clipboard.writeText(msg).then(function(){toast("💳 طُلب الدفع — نُسخت رسالة المعلن، الصقها له في واتساب.");})
      .catch(function(){toast("💳 طُلب الدفع — تظهر خطوة الدفع للمعلن في «أعلن معنا».");});}
    else toast("💳 طُلب الدفع — تظهر خطوة الدفع للمعلن في «أعلن معنا».");
    return;
   }
   store.set("admin:ads",ads);syncMyAd(ad);pushAdRemote(ad);renderAds();
  };});
 document.querySelectorAll("[data-ad-receipt]").forEach(function(b){
  b.onclick=function(){
   var ad=ads[+b.dataset.adReceipt]; if(!ad||!ad.receiptImage)return;
   var ov=document.createElement("div");ov.className="ad-receipt-overlay";
   ov.innerHTML='<img src="'+esc(ad.receiptImage)+'" alt="صورة الحوالة مكبرة"><button type="button" class="btn">إغلاق ✕</button>';
   ov.onclick=function(){ov.remove();};
   document.body.appendChild(ov);
  };});
 document.querySelectorAll("[data-ad-report]").forEach(function(b){b.onclick=function(){var ad=ads[+b.dataset.adReport];var st=adStats(ad.id);
  var html='<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>تقرير إعلان '+esc(ad.company)+'</title><style>body{font-family:system-ui;background:#eef7f6;color:#07333c;padding:24px}.card{max-width:680px;margin:auto;background:#fff;border-radius:24px;padding:28px;box-shadow:0 18px 50px #0a5a6822}.n{font-size:42px;font-weight:900;color:#0a7c86}</style><div class="card"><small>رحّال العالم</small><h1>تقرير حملة '+esc(ad.company)+'</h1><p>'+esc(ad.title)+'</p><p>الظهور<br><span class="n">'+st.imp+'</span></p><p>النقرات<br><span class="n">'+st.click+'</span></p><p>نسبة النقر CTR: <b>'+(st.imp?Math.round(st.click/st.imp*1000)/10:0)+'٪</b></p><p>الموضع: '+adSlotLabel(ad.slot)+' · الدولة: '+esc(adCountryName(ad.country))+'</p></div><script>setTimeout(function(){window.print()},350)<\/script>';
  var a=document.createElement("a");a.href=URL.createObjectURL(new Blob([html],{type:"text/html"}));a.target="_blank";document.body.appendChild(a);a.click();};});
 var ex=$("#exportAdsBtn");if(ex)ex.onclick=function(){
  var pub=ads.filter(function(ad){return ad.status==="approved"&&ad.payStatus==="paid";}).map(function(ad){
   var c=Object.assign({},ad);delete c.iban;delete c.manager;delete c.whatsapp;delete c.email;delete c.payStatus;
   delete c.receiptImage;delete c.receiptAt;delete c.payRequestedAt;delete c.paidAt;return c;});
  download("ads.json",{version:1,updatedAt:new Date().toISOString().slice(0,10),
   packages:[{id:"starter",name:"الأساسية",price:299,currency:"SAR",days:30,note:"سعر تجريبي قابل للتعديل"},{id:"featured",name:"المميزة",price:699,currency:"SAR",days:30,note:"سعر تجريبي قابل للتعديل"},{id:"annual",name:"السنوية",price:4999,currency:"SAR",days:365,note:"سعر تجريبي قابل للتعديل"}],ads:pub});
  toast("صُدّرت الإعلانات المعتمدة المدفوعة فقط، بلا بيانات بنكية أو صور حوالات — ارفعها إلى data/ads.json.");};
}
function renderCommerce(){
 renderAds(); var of=$("#offerForm"); if(!of)return;
 var offers=offersAll(), invs=invoicesAll();
 $("#badgeOffers").textContent=fmt(offers.length); $("#badgeInvoices").textContent=fmt(invs.length);
 var to=$("#tileOffers");if(to)to.textContent=fmt(offers.length)+" عرض";var ti=$("#tileInvoices");if(ti)ti.textContent=fmt(invs.length)+" فاتورة";
 of.innerHTML=step(1,"عرض جديد داخل الدولة الحالية",
  field("title","عنوان العرض *","","text",true,"required")+field("discount","الخصم (مثال 20٪)")+
  field("branch","اسم الفرع")+field("branchUrl","رابط الفرع","","url",true)+
  field("starts","يبدأ","","date")+field("ends","ينتهي","","date")+
  area("note","وصف قصير / فعالية", "",2))+
  '<div class="row-btns"><button class="btn" type="submit">حفظ العرض محلياً</button></div>';
 of.onsubmit=function(e){e.preventDefault();var fd=new FormData(of);
  offers.unshift({id:"offer-"+Date.now(),country:code,title:String(fd.get("title")||"").trim(),discount:String(fd.get("discount")||"").trim(),
   branch:String(fd.get("branch")||"").trim(),branchUrl:String(fd.get("branchUrl")||"").trim(),starts:String(fd.get("starts")||""),
   ends:String(fd.get("ends")||""),note:String(fd.get("note")||"").trim(),active:true});
  store.set("admin:offers",offers); store.set("admin:unpublished",new Date().toISOString()); renderCommerce(); toast("حُفظ العرض محلياً — صدّر offers.json للنشر.");};
 $("#offerList").innerHTML=offers.map(function(o,i){
  return '<div class="list-row"><span class="who"><b>'+esc(o.title)+'</b><small>'+esc([o.country,o.branch,o.discount,o.ends].filter(Boolean).join(" · "))+'</small></span>'+
  '<span class="ops"><button class="mini-btn" type="button" data-offer-toggle="'+i+'">'+(o.active?"إيقاف":"تفعيل")+'</button>'+
  '<button class="mini-btn del" type="button" data-offer-del="'+i+'">حذف</button></span></div>';}).join("")||'<p class="muted small">لا عروض بعد.</p>';
 document.querySelectorAll("[data-offer-toggle]").forEach(function(b){b.onclick=function(){offers[+b.dataset.offerToggle].active=!offers[+b.dataset.offerToggle].active;store.set("admin:offers",offers);renderCommerce();};});
 document.querySelectorAll("[data-offer-del]").forEach(function(b){b.onclick=function(){offers.splice(+b.dataset.offerDel,1);store.set("admin:offers",offers);renderCommerce();};});
 $("#invoiceList").innerHTML=invs.map(function(inv,i){
  return '<div class="list-row invoice-row"><span class="who"><b>'+esc(inv.branch)+' · '+esc(fmt(inv.amount))+' '+esc(inv.currency)+'</b><small>'+
  esc(inv.number+" · "+placementLabel(inv.placement)+" · "+(inv.payStatus==="paid"?"مدفوعة":"بانتظار الدفع"))+'</small></span>'+
  '<span class="ops"><button class="mini-btn" type="button" data-invoice="'+i+'">الفاتورة / PDF</button></span></div>';}).join("")||'<p class="muted small">لا فواتير بعد — أضف فندقاً أو مطعماً بمبلغ سنوي لتوليد فاتورة.</p>';
 document.querySelectorAll("[data-invoice]").forEach(function(b){b.onclick=function(){openInvoice(+b.dataset.invoice);};});
 var ex=$("#exportOffersBtn"); if(ex)ex.onclick=function(){download("offers.json",{version:1,updatedAt:new Date().toISOString().slice(0,10),offers:offers.filter(function(o){return o.active;})});toast("صُدّرت العروض — ارفعها إلى data/offers.json للنشر.");};
 var sf=$("#settingsForm"); var st=store.get("admin:settings",{maxNotif:2,notif:true});
 sf.innerHTML=step(1,"إشعارات العروض والفعاليات",
  '<label>الحد الأقصى أسبوعياً<select name="maxNotif">'+[0,1,2,3].map(function(n){return '<option value="'+n+'"'+(st.maxNotif===n?' selected':'')+'>'+n+'</option>';}).join("")+'</select></label>'+
  '<label class="check-row"><input type="checkbox" name="notif" '+(st.notif?'checked':'')+'> تفعيل تذكير العروض داخل التطبيق</label>'+
  '<p class="muted small">Push لجهاز مغلق يحتاج تفعيل Web Push/FCM واختباراً حقيقياً؛ الحالي إشعار داخل التطبيق وبموافقة الزائر.</p>')+
  '<div class="row-btns"><button class="btn" type="submit">حفظ الإعدادات</button></div>';
 sf.onsubmit=function(e){e.preventDefault();var fd=new FormData(sf);store.set("admin:settings",{maxNotif:+fd.get("maxNotif"),notif:!!fd.get("notif")});toast("حُفظت إعدادات الإشعارات محلياً.");};
}
/* العروض نافذة مخفية في اللوحة: تفتح بزر صغير فقط وتغلق بوضوح */
function openAdminOffers(){var w=$("#offersModalWrap");if(!w)return;w.hidden=false;var c=$("#adminOffersClose");if(c)c.focus();}
function closeAdminOffers(){var w=$("#offersModalWrap");if(w)w.hidden=true;}
function closeDrawer(){
 var sb=$(".sidebar"); if(sb)sb.classList.remove("open");
 var sc=$("#drawerScrim"); if(sc)sc.hidden=true;
 var st=$("#sideToggle"); if(st)st.setAttribute("aria-expanded","false");
 document.body.classList.remove("drawer-open");
}
function openDrawer(){
 var sb=$(".sidebar"); if(sb)sb.classList.add("open");
 var sc=$("#drawerScrim"); if(sc)sc.hidden=false;
 var st=$("#sideToggle"); if(st)st.setAttribute("aria-expanded","true");
 document.body.classList.add("drawer-open");
}
function showWindow(id){
 var home=id==="home"; document.body.dataset.window=id;
 ["sec-stats"].forEach(function(x){var el=document.getElementById(x);if(el)el.hidden=!home;});
 document.querySelectorAll("details.sec").forEach(function(sec){
   var show=!home&&(sec.id===id||(id==="sec-country"&&(sec.id==="sec-country"||sec.id==="sec-regions"))||(id==="sec-settings"&&(sec.id==="sec-settings"||sec.id==="sec-export")));
   sec.hidden=!show; if(show){sec.open=true;sec.classList.remove("win-in");void sec.offsetWidth;sec.classList.add("win-in");}
 });
 var cb=$(".country-bar"); if(cb)cb.hidden=home;
 document.querySelectorAll(".edit-only").forEach(function(el){el.hidden=home;});
 document.querySelectorAll("[data-window]").forEach(function(b){b.classList.toggle("active",b.dataset.window===id);});
 closeDrawer();
 window.scrollTo({top:0,behavior:"smooth"});
}
function renderAll() {
  var sel = $("#countrySel");
  sel.innerHTML = (index.countries || []).map(function (c) {
    return '<option value="' + esc(c.code) + '"' + (c.code === code ? " selected" : "") + ">" +
      esc(c.name || c.code) + " (" + esc(c.code) + ")</option>";
  }).join("");
  var m = meta() || {};
  var flag = $("#countryFlag");
  flag.src = m.flag || ("flags/" + code + ".svg");
  flag.alt = "علم " + (pack.name || m.name || code);
  flag.onerror = function () { flag.onerror = null; flag.src = "icons/icon.svg"; };
  $("#currentCountryInfo").textContent =
    (pack.name || m.name || code) + " · " + fmt((pack.regions || []).length) + " منطقة · " +
    fmt((pack.landmarks || []).length) + " معلم · " + fmt((pack.hotels || []).length) + " فندق" +
    (store.get("admin:pack:" + code, null) ? " · عليها تعديلات محلية غير منشورة" : " · بيانات منشورة بلا تعديل محلي");
  $("#navCountryHint").textContent = pack.name || m.name || code;
  $("#navRegionCount").textContent = fmt((pack.regions || []).length) + " منطقة";
  $("#navLandmarkCount").textContent = fmt((pack.landmarks || []).length) + " معلم";
  $("#navHotelCount").textContent = fmt((pack.hotels || []).length) + " فندق";
  $("#badgeCountry").textContent = code.toUpperCase();
  $("#badgeRegions").textContent = fmt((pack.regions || []).length);
  $("#badgeLandmarks").textContent = fmt((pack.landmarks || []).length);
  $("#badgeHotels").textContent = fmt((pack.hotels || []).length);
  $("#badgeRestaurants").textContent = fmt((pack.restaurants || []).length);
  var setTxt=function(id,v){var e=$(id);if(e)e.textContent=v;};
  setTxt("#navRestaurantCount",fmt((pack.restaurants||[]).length)+" مطعم");
  setTxt("#tileRegions",fmt((pack.regions||[]).length)+" منطقة");
  setTxt("#tileLandmarks",fmt((pack.landmarks||[]).length)+" معلم");
  setTxt("#tileHotels",fmt((pack.hotels||[]).length)+" فندق");
  setTxt("#tileRestaurants",fmt((pack.restaurants||[]).length)+" مطعم");
  renderStats();
  renderForms();
  renderLists();
}

/* ---------- حفظ النماذج ---------- */
function num(v) { var n = parseFloat(v); return isNaN(n) ? null : n; }
/* تحقق إحداثيات: زوج كامل أو فارغ، داخل النطاق، ليست (0,0).
   يرجع {lat,lng} أو {error} — لا تُحفظ إحداثيات فاسدة أبداً. */
function coordsFrom(fd) {
  var la = String(fd.get("lat") == null ? "" : fd.get("lat")).trim();
  var ln = String(fd.get("lng") == null ? "" : fd.get("lng")).trim();
  if (!la && !ln) return { lat: null, lng: null };
  if (!la || !ln) return { error: "الإحداثيات ناقصة: أدخل خط العرض وخط الطول معاً أو اتركهما فارغين." };
  var lat = Number(la), lng = Number(ln);
  if (!isFinite(lat) || !isFinite(lng)) return { error: "الإحداثيات ليست أرقاماً صالحة." };
  if (lat < -90 || lat > 90) return { error: "خط العرض خارج النطاق (-90 إلى 90) — هل بُدّل مع خط الطول؟" };
  if (lng < -180 || lng > 180) return { error: "خط الطول خارج النطاق (-180 إلى 180)." };
  if (lat === 0 && lng === 0) return { error: "الإحداثيات (0,0) نقطة افتراضية في المحيط — أدخل موقعاً حقيقياً أو اتركها فارغة." };
  return { lat: lat, lng: lng };
}
function validCoordPair(lat, lng) {
  if (lat == null && lng == null) return true;
  var la = +lat, ln = +lng;
  return lat != null && lng != null && isFinite(la) && isFinite(ln) &&
    la >= -90 && la <= 90 && ln >= -180 && ln <= 180 && !(la === 0 && ln === 0);
}
function coordWarnings(lat, lng, selfId) {
  var warns = [];
  if (lat == null) return warns;
  var dec = function (v) { var str = String(v), d = str.indexOf("."); return d === -1 ? 0 : str.length - d - 1; };
  if (dec(lat) <= 2 && dec(lng) <= 2) warns.push("إحداثيات خشنة (منزلتان عشريتان أو أقل) — ستظهر للزائر تقريبية");
  var dup = (pack.landmarks || []).concat(pack.hotels || [], pack.restaurants || [])
    .filter(function (x) { return x.id !== selfId && +x.lat === lat && +x.lng === lng; });
  if (dup.length) warns.push("نفس نقطة «" + dup[0].name + "» تماماً — تحقق أنها ليست نسخاً");
  return warns;
}
function bindForms() {
  $("#countrySel").addEventListener("change", function (e) { loadCountry(e.target.value); });
  $("#countryForm").addEventListener("submit", function (e) {
    e.preventDefault();
    clearTimeout(draftTimer);
    clearDraft("country");
    var fd = new FormData(e.target);
    var newCode = String(fd.get("code") || code).trim().toLowerCase();
    if (newCode !== code) {
      if (!/^[a-z]{2}$/.test(newCode)) { toast("رمز الدولة حرفان إنجليزيان."); return; }
      if (newCode === "il") { toast("هذا الرمز غير معتمد في رحّال العالم."); return; }
      if ((index.countries || []).some(function (c) { return c.code === newCode; })) { toast("الرمز مستخدم لدولة أخرى."); return; }
      meta().code = newCode;
      store.del("admin:pack:" + code);
      code = newCode; pack.code = newCode;
    }
    pack.name = String(fd.get("name") || "").trim();
    pack.nameEn = String(fd.get("nameEn") || "").trim();
    pack.capital = String(fd.get("capital") || "").trim();
    pack.capitalEn = String(fd.get("capitalEn") || "").trim();
    pack.tagline = String(fd.get("tagline") || "").trim();
    pack.taglineEn = String(fd.get("taglineEn") || "").trim();
    pack.about = String(fd.get("about") || "").trim();
    clearDraft("country");
    saveAll();
  });
  $("#regionForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var fd = new FormData(e.target);
    var rc = coordsFrom(fd);
    if (rc.error) { toast(rc.error); return; }
    var existing = editing.region != null ? pack.regions[editing.region] : {};
    var region = Object.assign({}, existing, {
      name: String(fd.get("name") || "").trim(), nameEn: String(fd.get("nameEn") || "").trim(),
      capital: String(fd.get("capital") || "").trim(), capitalEn: String(fd.get("capitalEn") || "").trim(),
      tagline: String(fd.get("tagline") || "").trim(), taglineEn: String(fd.get("taglineEn") || "").trim(),
      lat: rc.lat, lng: rc.lng,
      about: String(fd.get("about") || "").trim(),
      images: imagesFrom(fd, "region", existing)
    });
    if (editing.region != null) {
      var oldName = pack.regions[editing.region].name;
      pack.regions[editing.region] = region;
      if (oldName !== region.name) {
        (pack.landmarks || []).concat(pack.hotels || [], pack.restaurants || []).forEach(function (p) {
          if (p.region === oldName) p.region = region.name;
        });
      }
    } else pack.regions.push(region);
    clearTimeout(draftTimer);
    clearDraft("region");
    editing.region = null; devicePhoto.region = "";
    saveAll();
  });
  function placeSubmit(kind) {
    return function (e) {
      e.preventDefault();
      var fd = new FormData(e.target);
      var pc = coordsFrom(fd);
      if (pc.error) { toast(pc.error); return; }
      var list = kind === "hotel" ? pack.hotels : kind === "restaurant" ? (pack.restaurants = pack.restaurants || []) : pack.landmarks;
      var existing = editing[kind] != null ? list[editing[kind]] : {};
      var nameEn = String(fd.get("nameEn") || "").trim();
      var place = Object.assign({}, existing, {
        id: String(fd.get("id") || "").trim() || existing.id || slug(nameEn),
        type: kind, name: String(fd.get("name") || "").trim(), nameEn: nameEn,
        region: String(fd.get("region") || ""), city: String(fd.get("city") || "").trim(),
        category: String(fd.get("category") || "").trim(),
        lat: pc.lat, lng: pc.lng,
        summary: String(fd.get("summary") || "").trim(),
        description: String(fd.get("description") || "").trim(),
        images: imagesFrom(fd, kind, existing),
        sources: existing.sources || []
      });
      if (kind === "landmark") {
        place.history = String(fd.get("history") || "").trim() || null;
        place.importance = String(fd.get("importance") || "").trim() || null;
        place.facts = String(fd.get("facts") || "").split("\n").map(function (x) { return x.trim(); }).filter(Boolean);
      } else {
        place.branchUrl = String(fd.get("branchUrl") || "").trim() || null;
        place.placement = String(fd.get("placement") || "normal");
        place.stars = num(fd.get("stars"));
        place.pricePerNight = num(fd.get("pricePerNight"));
        place.currency = String(fd.get("currency") || "").trim() || null;
        place.contact = String(fd.get("contact") || "").trim() || null;
        place.officialUrl = String(fd.get("officialUrl") || "").trim() || null;
        place.amenities = String(fd.get("amenities") || "").split(/[،,]/).map(function (x) { return x.trim(); }).filter(Boolean);
        place.rooms = String(fd.get("rooms") || "").split("\n").map(function (line) {
          var parts = line.split("|").map(function (x) { return x.trim(); });
          return parts[0] ? { name: parts[0], price: num(parts[1]), capacity: num(parts[2]) } : null;
        }).filter(Boolean);
      }
      if (editing[kind] != null) list[editing[kind]] = place; else list.push(place);
      if (kind === "hotel" || kind === "restaurant") {
        var biz = { ownerName:String(fd.get("ownerName")||"").trim(), ownerPhone:String(fd.get("ownerPhone")||"").trim(),
          ownerEmail:String(fd.get("ownerEmail")||"").trim(), iban:String(fd.get("iban")||"").replace(/\s+/g,""),
          annualAmount:num(fd.get("annualAmount")), currency:String(fd.get("currencyBiz")||"SAR").trim(),
          payStatus:String(fd.get("payStatus")||"pending"), subStart:String(fd.get("subStart")||""), subEnd:String(fd.get("subEnd")||"") };
        store.set(bizKey(kind, place.id), biz);
        if (biz.annualAmount) upsertInvoice(kind, place, biz);
      }
      var warns = coordWarnings(pc.lat, pc.lng, place.id);
      clearTimeout(draftTimer);
      clearDraft(kind);
      editing[kind] = null; devicePhoto[kind] = "";
      saveAll();
      if (warns.length) toast("تنبيه إحداثيات: " + warns.join("؛ "));
    };
  }
  $("#landmarkForm").addEventListener("submit", placeSubmit("landmark"));
  $("#hotelForm").addEventListener("submit", placeSubmit("hotel"));
  $("#restaurantForm").addEventListener("submit", placeSubmit("restaurant"));
  ["searchRegions", "searchLandmarks", "searchHotels", "searchRestaurants",
   "filterLandmarkRegion", "filterHotelRegion"].forEach(function (id) {
    document.getElementById(id).addEventListener("input", renderLists);
  });
  ["sortRegions", "sortLandmarks", "sortHotels",
   "filterLandmarkRegion", "filterHotelRegion"].forEach(function (id) {
    document.getElementById(id).addEventListener("change", renderLists);
  });
  /* حفظ تلقائي للمسودة أثناء الكتابة في أي نموذج تعديل */
  [["countryForm", "country"], ["regionForm", "region"],
   ["landmarkForm", "landmark"], ["hotelForm", "hotel"], ["restaurantForm", "restaurant"]].forEach(function (pair) {
    var form = document.getElementById(pair[0]);
    form.addEventListener("input", function (e) {
      if (e.target.type === "file") return;
      scheduleDraftSave(form, pair[1]);
    });
  });
}

/* ---------- تصدير / استيراد ---------- */
function download(filename, data) {
  var blob = new Blob([JSON.stringify(data, null, 1)], { type: "application/json" });
  var a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = filename;
  document.body.appendChild(a); a.click();
  setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 400);
}
function bindExportImport() {
  $("#exportPackBtn").addEventListener("click", function () {
    recomputeCounts();
    download("rahhal-" + code + "-bundle.json", { kind: "rahhal-country-bundle", version: 1, indexEntry: meta(), pack: pack });
    refreshStatus("صُدّرت الحزمة " + timeNow());
    toast("صُدّرت حزمة الدولة — ارفع pack إلى data/countries/" + code + ".json وحدّث الفهرس للنشر. التصدير وحده لا ينشر.");
  });
  $("#exportIndexBtn").addEventListener("click", function () {
    recomputeCounts();
    download("rahhal-index.json", index);
    refreshStatus("صُدّر الفهرس " + timeNow());
    toast("صُدّر الفهرس JSON — ارفعه إلى data/index.json في المستودع للنشر.");
  });
  $("#importFile").addEventListener("change", function (e) {
    var file = e.target.files && e.target.files[0];
    if (!file) return;
    file.text().then(function (text) {
      var data = JSON.parse(text);
      var importedPack = data.pack || (data.landmarks ? data : null);
      if (!importedPack || !importedPack.code) { toast("ملف غير صالح: لا حزمة دولة فيه."); return; }
      if (String(importedPack.code).toLowerCase() === "il") { toast("حزمة برمز غير معتمد في رحّال العالم — رُفض الاستيراد."); return; }
      var badCoords = 0;
      ["regions", "landmarks", "hotels", "restaurants"].forEach(function (k) {
        (importedPack[k] || []).forEach(function (x) {
          if (!validCoordPair(x.lat, x.lng)) { x.lat = null; x.lng = null; badCoords++; }
        });
      });
      code = importedPack.code;
      pack = importedPack;
      pack.regions = pack.regions || []; pack.landmarks = pack.landmarks || [];
      pack.hotels = pack.hotels || []; pack.restaurants = pack.restaurants || []; pack.gallery = pack.gallery || [];
      var entry = data.indexEntry || { code: code, name: pack.name, nameEn: pack.nameEn, available: true };
      var i = (index.countries || []).findIndex(function (c) { return c.code === code; });
      if (i === -1) index.countries.push(entry); else index.countries[i] = Object.assign({}, index.countries[i], entry);
      index.comingSoon = (index.comingSoon || []).filter(function (c) { return c.code !== code; });
      editing = { region: null, landmark: null, hotel: null, restaurant: null, offer: null };
      ["country", "region", "landmark", "hotel"].forEach(clearDraftsFor);
      saveAll("استُوردت الحزمة وحُفظت محلياً للمعاينة — لم تُنشر بعد." +
        (badCoords ? " صُفّرت إحداثيات " + badCoords + " عنصر فاسدة." : ""));
    }).catch(function () { toast("تعذّرت قراءة الملف — تأكد أنه JSON صالح."); });
    e.target.value = "";
  });
  $("#resetBtn").addEventListener("click", function () {
    if (!window.confirm("مسح كل التعديلات والمسودات المحلية والعودة لبيانات النشر؟")) return;
    store.del("admin:index");
    store.del("admin:unpublished");
    clearAllDrafts();
    (index.countries || []).forEach(function (c) { store.del("admin:pack:" + c.code); });
    location.reload();
  });
}

/* ---------- تحميل ---------- */
function loadCountry(newCode) {
  clearTimeout(draftTimer);
  code = newCode;
  editing = { region: null, landmark: null, hotel: null, restaurant: null, offer: null };
  devicePhoto = { region: "", landmark: "", hotel: "", restaurant: "" };
  ["searchRegions", "searchLandmarks", "searchHotels"].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) el.value = "";
  });
  var local = store.get("admin:pack:" + code, null);
  if (local && local.code === code) { pack = local; renderAll(); refreshStatus(); return; }
  var m = meta();
  fetchJSON((m && m.pack) || ("data/countries/" + code + ".json")).then(function (p) {
    pack = p; renderAll(); refreshStatus();
  }).catch(function () {
    pack = { code: code, name: (m && m.name) || code, nameEn: (m && m.nameEn) || "", regions: [], landmarks: [], hotels: [], restaurants: [], gallery: [] };
    renderAll(); refreshStatus();
    toast("تعذّر تحميل حزمة الدولة من الشبكة — بدأت بحزمة فارغة محلية.");
  });
}

/* ===== معالج إضافة فرع بصري: ٣ خطوات باختيارات ومعاينة حية ===== */
var branchState={kind:"hotel",placement:"normal",pay:"pending",step:1};
function branchField(n){var f=$("#branchForm");return f?String((new FormData(f)).get(n)||"").trim():"";}
function branchPreview(){
 var name=branchField("name")||"اسم الفرع",city=branchField("city"),region=branchField("region");
 var amt=branchField("annualAmount"),cur=branchField("currencyBiz")||"SAR";
 var kindLbl=branchState.kind==="hotel"?"فندق":"مطعم",ico=branchState.kind==="hotel"?"🏨":"🍽️";
 var payLbl=branchState.pay==="paid"?"مدفوعة ✓":branchState.pay==="overdue"?"متأخرة":"بانتظار الدفع";
 $("#branchPreview").innerHTML=
  '<div class="preview-card"><div class="pc-top"><span class="pc-ico">'+ico+'</span><span><b>'+esc(name)+'</b><small>'+
  esc([kindLbl,city,region].filter(Boolean).join(" · "))+'</small></span>'+
  (branchState.placement!=="normal"?'<span class="pc-badge">مميز · '+esc(placementLabel(branchState.placement))+'</span>':"")+'</div></div>'+
  '<div class="preview-invoice"><div class="row"><span>فاتورة اشتراك سنوي</span><b>'+esc(name)+'</b></div>'+
  '<div class="row"><span>ترتيب الظهور</span><b>'+esc(placementLabel(branchState.placement))+'</b></div>'+
  '<div class="row"><span>المبلغ المقترح</span><b>'+(amt?esc(fmt(+amt))+" "+esc(cur):"—")+'</b></div>'+
  '<div class="row"><span>حالة الدفع</span><b>'+payLbl+'</b></div></div>';
}
function branchGo(step){
 branchState.step=step;
 document.querySelectorAll(".branch-step").forEach(function(el){el.hidden=+el.dataset.step!==step;});
 $("#branchBar").style.width=(step/3*100)+"%";
 $("#branchStepLabel").textContent="خطوة "+["١","٢","٣"][step-1]+" من ٣ · "+["الفرع","الظهور والاشتراك","المالك والمعاينة"][step-1];
 $("#branchBack").hidden=step===1; $("#branchNext").hidden=step===3; $("#branchSave").hidden=step!==3;
 if(step===3)branchPreview();
}
function openBranch(){
 var sel=$("#branchRegion");
 sel.innerHTML='<option value="">— اختر المنطقة —</option>'+((pack&&pack.regions)||[]).map(function(r){
   return '<option value="'+esc(r.name)+'">'+esc(r.name)+'</option>';}).join("");
 $("#branchWrap").hidden=false; branchGo(1);
 var n=$('#branchForm [name="name"]'); if(n)n.focus();
}
function closeBranch(){$("#branchWrap").hidden=true;}
function bindBranch(){
 if(location.hash==="#branch")setTimeout(openBranch,900);
 if(location.hash==="#offers")setTimeout(openAdminOffers,900);
 document.querySelectorAll("[data-open-branch]").forEach(function(b){b.addEventListener("click",openBranch);});
 $("#branchClose").addEventListener("click",closeBranch);
 document.querySelectorAll("[data-close-branch]").forEach(function(el){el.addEventListener("click",closeBranch);});
 document.addEventListener("keydown",function(e){if(e.key==="Escape")closeBranch();});
 function pick(attr,key){document.querySelectorAll("[data-"+attr+"]").forEach(function(b){
   b.addEventListener("click",function(){branchState[key]=b.dataset[attr];
     document.querySelectorAll("[data-"+attr+"]").forEach(function(x){x.classList.toggle("selected",x===b);});
     if(branchState.step===3)branchPreview();});});}
 pick("kind","kind"); pick("placement","placement"); pick("pay","pay");
 $("#branchForm").addEventListener("input",function(){if(branchState.step===3)branchPreview();});
 $("#branchNext").addEventListener("click",function(){
   if(branchState.step===1&&!branchField("name")){toast("اكتب اسم الفرع أولاً.");$('#branchForm [name="name"]').focus();return;}
   branchGo(Math.min(3,branchState.step+1));});
 $("#branchBack").addEventListener("click",function(){branchGo(Math.max(1,branchState.step-1));});
 $("#branchForm").addEventListener("submit",function(e){
   e.preventDefault();
   var kind=branchState.kind, name=branchField("name");
   if(!name){branchGo(1);toast("اكتب اسم الفرع أولاً.");return;}
   var list=kind==="hotel"?pack.hotels:(pack.restaurants=pack.restaurants||[]);
   var id=slug(branchField("nameEn")||name), base=id, i=2;
   while(list.some(function(x){return x.id===id;}))id=base+"-"+(i++);
   var place={id:id,type:kind,name:name,nameEn:"",region:branchField("region"),city:branchField("city"),
     category:kind==="hotel"?"فندق":"مطعم",lat:null,lng:null,summary:"",description:"",images:[],sources:[],
     branchUrl:branchField("branchUrl")||null,placement:branchState.placement,stars:null,pricePerNight:null,
     currency:null,contact:branchField("ownerPhone")||null,officialUrl:branchField("branchUrl")||null,amenities:[],rooms:[]};
   list.push(place);
   var biz={ownerName:branchField("ownerName"),ownerPhone:branchField("ownerPhone"),ownerEmail:"",
     iban:branchField("iban").replace(/\s+/g,""),annualAmount:num(branchField("annualAmount")),
     currency:branchField("currencyBiz")||"SAR",payStatus:branchState.pay,subStart:"",subEnd:""};
   store.set(bizKey(kind,place.id),biz);
   if(biz.annualAmount)upsertInvoice(kind,place,biz);
   closeBranch(); e.target.reset();
   saveAll("أُضيف الفرع «"+name+"» محلياً — صدّر JSON للنشر على الجميع.");
   showWindow(kind==="hotel"?"sec-hotels":"sec-restaurants");
 });
}

/* ---------- المشتركين: خانة واحدة لاسامه وحده ----------
   الخصوصية: لا بيانات مشتركين في ملفات عامة ولا في تطبيق الزائر.
   البوابة هنا واجهة فقط؛ الحماية الحقيقية دالة خادمية (adminApi)
   تتحقق من JWT جلسة اسامه قبل إرجاع أي حساب أو إرسال حملة،
   وصف كل مشترك في Appwrite صلاحيته لصاحبه فقط. */
var subsAll=[], subsSel={}, subsDemo=false;
function subsOwner(){return String((window.RAHHAL_CONFIG||{}).ownerEmail||"").toLowerCase();}
function subsEndpoint(){return String(((window.RAHHAL_CONFIG||{}).adminApi||{}).endpoint||"").replace(/\/$/,"");}
function subsCountryName(c){
 var m=(index&&index.countries||[]).filter(function(x){return x.code===c;})[0];
 return m?(m.name||c):(c?c.toUpperCase():"غير معروفة");
}
function subsFiltered(){
 var c=($("#subsCountry")||{}).value||"", r=($("#subsRegion")||{}).value||"",
     q=String(($("#subsSearch")||{}).value||"").trim().toLowerCase(),
     consentOnly=!!($("#subsConsentOnly")||{}).checked;
 return subsAll.filter(function(s){
  if(c&&s.country!==c)return false;
  if(r&&s.region!==r)return false;
  if(consentOnly&&!s.notifConsent)return false;
  if(q&&[s.displayName,s.email,s.phone,s.region].join(" ").toLowerCase().indexOf(q)===-1)return false;
  return true;
 });
}
function subsSelectedList(){return subsAll.filter(function(s){return subsSel[s.userId];});}
function renderSubsList(){
 var rows=subsFiltered(), sel=subsSelectedList(),
     selConsent=sel.filter(function(s){return s.notifConsent;}).length;
 var el=$("#subsList"); if(!el)return;
 $("#subsCount").textContent=fmt(rows.length)+"/"+fmt(subsAll.length)+" · محدد "+fmt(sel.length);
 $("#badgeSubscribers").textContent=fmt(subsAll.length)+" مشترك";
 el.innerHTML=rows.length?rows.map(function(s){
  var acct=s.email||s.phone||"—";
  var where=subsCountryName(s.country)+(s.region?" · "+s.region:"");
  return '<label class="sub-row'+(subsSel[s.userId]?" selected":"")+'" title="'+esc((s.displayName||"")+" · "+acct+" · "+where+
   " · آخر دخول "+String(s.lastSeen||"—").slice(0,10))+'">'+
   '<input type="checkbox" data-sub="'+esc(s.userId)+'"'+(subsSel[s.userId]?" checked":"")+'>'+
   '<span class="sub-main"><b>'+esc(s.displayName||"مشترك")+'</b>'+
   '<span class="sub-acct" dir="ltr">'+esc(acct)+'</span>'+
   '<span class="sub-where">📍 '+esc(where)+'</span></span>'+
   '<span class="sub-bell'+(s.notifConsent?" on":"")+'" title="'+(s.notifConsent?"موافق على الإشعارات":"غير موافق على الإشعارات")+'">'+(s.notifConsent?"🔔":"🔕")+'</span></label>';
 }).join(""):'<p class="muted small">لا مطابقين.</p>';
 el.querySelectorAll("[data-sub]").forEach(function(cb){
  cb.addEventListener("change",function(){subsSel[cb.dataset.sub]=cb.checked;renderSubsList();});
 });
 var open=$("#subsNotifyOpen");
 if(open){open.disabled=!selConsent;open.textContent="📣 إرسال إشعار للمحددين ("+fmt(selConsent)+")";}
 var send=$("#subsSendBtn"); if(send)send.disabled=!selConsent;
}
function renderSubsPanel(){
 if(index&&pack)renderStats();
 var countries={},regions={};
 subsAll.forEach(function(s){if(s.country)countries[s.country]=1;if(s.region)regions[s.region]=1;});
 $("#subsBody").innerHTML=
  (subsDemo?'<p class="subs-demo-note">⚠ بيانات تجريبية للمعاينة فقط.</p>':"")+
  '<div class="subs-filters">'+
  '<label class="subs-field subs-field-wide"><span>بحث</span>'+
  '<input class="adm-search subs-search" id="subsSearch" type="search" placeholder="الاسم أو الحساب أو المنطقة…" aria-label="بحث"></label>'+
  '<div class="subs-filter-grid">'+
  '<label class="subs-field"><span>الدولة</span>'+
  '<select class="adm-search" id="subsCountry" aria-label="الدولة"><option value="">كل الدول</option>'+
   Object.keys(countries).sort().map(function(c){return '<option value="'+esc(c)+'">'+esc(subsCountryName(c))+"</option>";}).join("")+"</select></label>"+
  '<label class="subs-field"><span>المنطقة</span>'+
  '<select class="adm-search" id="subsRegion" aria-label="المنطقة"><option value="">كل المناطق</option>'+
   Object.keys(regions).sort().map(function(r){return '<option value="'+esc(r)+'">'+esc(r)+"</option>";}).join("")+"</select></label></div>"+
  '<label class="subs-consent"><input type="checkbox" id="subsConsentOnly">'+
  '<span>🔔 الموافقون على الإشعارات فقط</span></label>'+
  '<div class="subs-actions">'+
  '<button class="mini-btn" type="button" id="subsSelectFiltered">☑ تحديد الكل</button>'+
  '<button class="mini-btn" type="button" id="subsClearSel">✕ إلغاء</button>'+
  '<button class="mini-btn" type="button" id="subsRefresh">↻ تحديث</button>'+
  "</div></div>"+
  '<div class="subs-bar"><span class="list-count" id="subsCount"></span>'+
  '<button class="btn subs-notify-btn" type="button" id="subsNotifyOpen" disabled>📣 إرسال إشعار للمحددين (0)</button></div>'+
  '<div class="subs-list" id="subsList"></div>'+
  '<div class="subs-modal-wrap" id="subsModalWrap" hidden>'+
  '<div class="offers-modal-scrim" data-close-subs-modal></div>'+
  '<section class="subs-modal" role="dialog" aria-modal="true" aria-label="إرسال إشعار">'+
  '<div class="offers-modal-head"><h2>📣 إشعار للمحددين</h2>'+
  '<button class="offers-close" type="button" data-close-subs-modal aria-label="إغلاق">✕</button></div>'+
  '<form class="adm-form" id="subsCampaignForm">'+
  field("title","العنوان *","","text",true,"required maxlength=\"80\"")+
  area("body","النص","",2)+
  field("url","رابط (اختياري)","","url",true,'dir="ltr" placeholder="https://…"')+
  '<p class="muted small">للمحددين الموافقين 🔔 فقط، داخل التطبيق.</p>'+
  '<div class="row-btns"><button class="btn" type="submit" id="subsSendBtn" disabled>إرسال</button></div>'+
  "</form></section></div>";
 var modal=$("#subsModalWrap");
 var openBtn=$("#subsNotifyOpen");
 if(openBtn)openBtn.addEventListener("click",function(){modal.hidden=false;
  var t=modal.querySelector('input[name="title"]'); if(t)t.focus();});
 modal.querySelectorAll("[data-close-subs-modal]").forEach(function(el){
  el.addEventListener("click",function(){modal.hidden=true;});});
 ["subsSearch","subsCountry","subsRegion","subsConsentOnly"].forEach(function(id){
  $("#"+id).addEventListener("input",renderSubsList);
  $("#"+id).addEventListener("change",renderSubsList);
 });
 $("#subsSelectFiltered").addEventListener("click",function(){
  subsFiltered().forEach(function(s){subsSel[s.userId]=true;});renderSubsList();
 });
 $("#subsClearSel").addEventListener("click",function(){subsSel={};renderSubsList();});
 $("#subsRefresh").addEventListener("click",loadSubscribers);
 $("#subsCampaignForm").addEventListener("submit",function(e){
  e.preventDefault();
  var fd=new FormData(e.target);
  var title=String(fd.get("title")||"").trim(), body=String(fd.get("body")||"").trim(),
      url=String(fd.get("url")||"").trim();
  var targets=subsSelectedList().filter(function(s){return s.notifConsent;});
  if(!title||!targets.length)return;
  if(!confirm("إرسال «"+title+"» إلى "+targets.length+" مشترك محدد موافق على الإشعارات فقط؟"))return;
  if(subsDemo){toast("معاينة فقط: لم يُرسل شيء.");var m=$("#subsModalWrap");if(m)m.hidden=true;return;}
  var btn=$("#subsSendBtn"); btn.disabled=true; btn.textContent="جارٍ الإرسال…";
  RahhalAuth.createJWT().then(function(jwt){
   return fetch(subsEndpoint()+"/campaign",{method:"POST",
    headers:{"Content-Type":"application/json","Authorization":"Bearer "+jwt},
    body:JSON.stringify({title:title,body:body,url:url,userIds:targets.map(function(s){return s.userId;})})});
  }).then(function(r){if(!r.ok)throw new Error("http-"+r.status);return r.json();})
   .then(function(d){toast("أُرسل الإشعار إلى "+fmt(d.sent||targets.length)+" مشترك محدد.");})
   .catch(function(){toast("تعذّر الإرسال — لم يُدّعَ وصوله. تحقق من تفعيل الدالة الخادمية.");})
   .then(function(){btn.textContent="إرسال";var m=$("#subsModalWrap");if(m)m.hidden=true;renderSubsList();});
 });
 renderSubsList();
}

/* مزامنة طلبات الإعلان ورسائل المساعدة من الدالة الخادمية (للمسؤول وحده) */
var remoteSyncDone=false;
function adminApiCall(path,method,body){
 if(!subsEndpoint()||!window.RahhalAuth||!RahhalAuth.user())return Promise.reject(new Error("not-ready"));
 return RahhalAuth.createJWT().then(function(jwt){
  return fetch(subsEndpoint()+path,{method:method||"GET",
   headers:{"Content-Type":"application/json","Authorization":"Bearer "+jwt},
   body:body==null?undefined:JSON.stringify(body)});
 }).then(function(r){if(!r.ok)throw new Error("http-"+r.status);return r.json();});
}
function syncRemoteRequests(){
 if(remoteSyncDone||!subsEndpoint())return;
 var u=window.RahhalAuth&&RahhalAuth.user();
 if(!u||String(u.email||"").toLowerCase()!==subsOwner())return;
 remoteSyncDone=true;
 adminApiCall("/admin/ad-requests").then(function(d){
  var remote=(d&&d.requests)||[];if(!remote.length)return;
  var local=adsAll(),byId={};local.forEach(function(a){byId[a.id]=a;});
  remote.forEach(function(r){r.remoteId=r.id;
   if(byId[r.id])Object.assign(byId[r.id],r);else local.unshift(r);});
  store.set("admin:ads",local);renderAds();renderAdRequestStrip();
 }).catch(function(){remoteSyncDone=false;});
 adminApiCall("/admin/help").then(function(d){
  var remote=(d&&d.requests)||[];if(!remote.length)return;
  var local=messagesAll(),byId={};local.forEach(function(m){byId[m.id]=m;});
  remote.forEach(function(r){r.remoteId=r.id;
   if(byId[r.id])Object.assign(byId[r.id],r);else local.unshift(r);});
  store.set("admin:messages",local);renderMessages();
 }).catch(function(){});
}
function pushAdRemote(ad){
 if(!ad||!ad.remoteId)return;
 adminApiCall("/admin/ad-request","POST",{id:ad.remoteId,status:ad.status,payStatus:ad.payStatus,price:adAmount(ad)})
  .catch(function(){toast("حُفظ محلياً — تعذّرت مزامنة الحالة للمعلن الآن.");});
}
function pushHelpRemote(m){
 if(!m||!m.remoteId)return;
 adminApiCall("/admin/help/reply","POST",{id:m.remoteId,reply:m.reply})
  .catch(function(){toast("حُفظ الرد محلياً — تعذّرت مزامنته للزائر الآن.");});
}
function subsGateHTML(){
 var u=window.RahhalAuth&&RahhalAuth.user();
 if(!u){
  return '<p class="muted">هذه الخانة مقفلة: سجّل دخولك ببريدك أنت فقط لفتحها.</p>'+
   '<form class="adm-form" id="subsLoginForm">'+
   field("email","بريد المسؤول",subsOwner(),"email",true,'dir="ltr" required')+
   '<div class="row-btns"><button class="btn" type="submit">إرسال رمز الدخول</button></div></form>'+
   '<form class="adm-form" id="subsCodeForm" hidden>'+
   field("code","رمز الدخول (6 أرقام)","","text",true,'dir="ltr" inputmode="numeric" maxlength="6" required')+
   '<div class="row-btns"><button class="btn" type="submit">تأكيد الدخول</button></div></form>';
 }
 if(String(u.email||"").toLowerCase()!==subsOwner()){
  return '<p class="muted">⛔ هذا الحساب ليس حساب المسؤول، فلا تُعرض هنا أي بيانات مشتركين.</p>'+
   '<div class="row-btns"><button class="btn secondary" type="button" id="subsLogout">تسجيل الخروج</button></div>';
 }
 if(!subsEndpoint()){
  return '<p class="muted">الدالة الخادمية غير مضبوطة بعد.</p>';
 }
 return '<p class="muted">جارٍ قراءة المشتركين…</p>';
}
function wireSubsGate(){
 var lf=$("#subsLoginForm");
 if(lf)lf.addEventListener("submit",function(e){
  e.preventDefault();
  var email=String(new FormData(lf).get("email")||"").trim();
  RahhalAuth.sendCode(email).then(function(){
   $("#subsCodeForm").hidden=false;toast("أُرسل رمز الدخول إلى بريدك.");
  }).catch(function(){toast("تعذّر إرسال الرمز — تحقق من البريد والاتصال.");});
 });
 var cf=$("#subsCodeForm");
 if(cf)cf.addEventListener("submit",function(e){
  e.preventDefault();
  RahhalAuth.verifyCode(String(new FormData(cf).get("code")||"")).then(loadSubscribers)
   .catch(function(){toast("الرمز غير صحيح أو منتهٍ.");});
 });
 var lo=$("#subsLogout");
 if(lo)lo.addEventListener("click",function(){RahhalAuth.logout().then(loadSubscribers);});
}
function loadSubscribers(){
 var body=$("#subsBody"); if(!body)return;
 subsDemo=false;
 if(!window.RahhalAuth||!RahhalAuth.enabled){
  body.innerHTML='<p class="muted">تسجيل الدخول غير متاح حالياً.</p>';return;
 }
 Promise.race([RahhalAuth.refreshUser().catch(function(){return null;}),
  new Promise(function(r){setTimeout(r,6000);})]).then(function(){
  var u=RahhalAuth.user();
  if(!u||String(u.email||"").toLowerCase()!==subsOwner()||!subsEndpoint()){
   body.innerHTML=subsGateHTML();wireSubsGate();return;
  }
  body.innerHTML=subsGateHTML();
  RahhalAuth.createJWT().then(function(jwt){
   return fetch(subsEndpoint()+"/subscribers",{headers:{"Authorization":"Bearer "+jwt}});
  }).then(function(r){return r.json().catch(function(){return{};}).then(function(d){if(!r.ok)throw new Error("http-"+r.status+(d.reason?" · "+d.reason:""));return d;});})
   .then(function(d){subsAll=(d&&d.subscribers)||[];renderSubsPanel();syncRemoteRequests();})
   .catch(function(e){
    body.innerHTML='<p class="muted">تعذّرت قراءة المشتركين ('+String(e&&e.message||e)+') — تحقق أنك مسجل ببريد المسؤول ثم أعد المحاولة.</p>'+
     '<div class="row-btns"><button class="btn secondary" type="button" id="subsRetry">إعادة المحاولة</button></div>';
    $("#subsRetry").addEventListener("click",loadSubscribers);
   });
 });
}

function init() {
  bindBranch();
  loadSubscribers();
  bindForms();
  bindExportImport();
  refreshStatus();
  fetchLiveStats();
  $("#refreshStats").addEventListener("click", function () {
    live = { installs: null, visits: null, downloads: null, comments: null, ratings: null, hearts: null };
    liveUpdatedAt = null;
    if (index && pack) renderStats();
    fetchLiveStats().then(function () { toast("حُدّثت الأعداد الحية من Appwrite."); });
  });
  function markNavActive(targetId) {
    document.querySelectorAll("[data-open-sec],[data-goto]").forEach(function (b) {
      var t = b.dataset.openSec || b.dataset.goto;
      b.classList.toggle("active", t === targetId);
    });
  }
  var st=$("#sideToggle");if(st)st.addEventListener("click",function(){
    $(".sidebar").classList.contains("open")?closeDrawer():openDrawer();});
  var scx=$("#sideClose");if(scx)scx.addEventListener("click",closeDrawer);
  var scr=$("#drawerScrim");if(scr)scr.addEventListener("click",closeDrawer);
  document.addEventListener("keydown",function(e){if(e.key==="Escape")closeDrawer();});
  document.querySelectorAll("[data-window]").forEach(function(btn){btn.addEventListener("click",function(){showWindow(btn.dataset.window);});});
  document.querySelectorAll("[data-add-place]").forEach(function(btn){btn.addEventListener("click",function(){
    showWindow("sec-landmarks");
    setTimeout(function(){var f=$("#landmarkForm");if(f){f.scrollIntoView({behavior:"smooth",block:"start"});
      var first=f.querySelector('input[name="name"]');if(first)first.focus({preventScroll:true});}},350);
    toast("اكتب الاسم أو الصق الرابط، والمساعد يعبئ الباقي.");
  });});
  showWindow("home");
  if(location.hash&&document.getElementById(location.hash.slice(1))){showWindow(location.hash.slice(1));setTimeout(function(){window.scrollTo(0,0);var sec=document.getElementById(location.hash.slice(1));if(sec)sec.scrollIntoView({block:"start"});},60);}
  document.querySelectorAll("[data-open-admin-offers]").forEach(function(btn){btn.addEventListener("click",openAdminOffers);});
  var aoc=$("#adminOffersClose"); if(aoc)aoc.addEventListener("click",closeAdminOffers);
  document.querySelectorAll("[data-close-admin-offers]").forEach(function(el){el.addEventListener("click",closeAdminOffers);});
  document.addEventListener("keydown",function(e){if(e.key==="Escape")closeAdminOffers();});
  document.querySelectorAll("[data-open-sec]").forEach(function (btn) {
    btn.addEventListener("click", function () { showWindow(btn.dataset.openSec); });
  });
  document.querySelectorAll("[data-goto]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      showWindow(btn.dataset.goto==="sec-stats"?"home":btn.dataset.goto);
    });
  });
  var localIndex = store.get("admin:index", null);
  var start = function (idx) {
    index = idx;
    var first = (index.countries || [])[0];
    if (!first) { toast("لا دول في الفهرس."); return; }
    loadCountry(first.code);
    if(subsAll.length)renderSubsPanel();
  };
  if (localIndex && localIndex.countries) start(localIndex);
  else fetchJSON("data/index.json").then(start).catch(function () { toast("تعذّر تحميل الفهرس."); });
  var deferred = null;
  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault(); deferred = e; $("#installAdmin").hidden = false;
  });
  $("#installAdmin").addEventListener("click", function () {
    if (deferred) { deferred.prompt(); deferred = null; $("#installAdmin").hidden = true; }
  });
  if ("serviceWorker" in navigator && location.protocol.indexOf("http") === 0) {
    navigator.serviceWorker.register("sw.js").catch(function () {});
  }
}
document.addEventListener("DOMContentLoaded", init);
document.addEventListener("DOMContentLoaded", function(){
  var wm=/[?&]win=([a-z-]+)/.exec(location.search);
  if(wm){setTimeout(function(){showWindow(wm[1]);document.documentElement.style.scrollBehavior="auto";window.scrollTo(0,0);},700);return;}
  if(/[?&]drawer=1/.test(location.search)){setTimeout(function(){var sb=$(".sidebar");if(sb)sb.style.transition="none";openDrawer();
   if(/[?&]dbgrect=1/.test(location.search))setTimeout(function(){
     var sb=$(".sidebar"),lk=$(".side-link"),ic=$(".side-link .ico");
     var pre=document.createElement("pre");pre.id="dbg";
     pre.textContent=JSON.stringify({sb:sb.getBoundingClientRect().toJSON(),lk:lk.getBoundingClientRect().toJSON(),ic:ic.getBoundingClientRect().toJSON(),iw:innerWidth,dir:document.dir});
     document.body.appendChild(pre);},600);},150);return;}
  if(!/[?&]navtest=1/.test(location.search))return;
  setTimeout(function(){
    var out=[], seen={};
    function visible(id){var e=document.getElementById(id);return !!e&&!e.hidden;}
    document.querySelectorAll("[data-window]").forEach(function(b){
      var w=b.dataset.window; if(seen[w])return; seen[w]=1;
      b.click();
      var ok = w==="home" ? visible("sec-stats") : visible(w);
      out.push((ok?"PASS":"FAIL")+" window:"+w+" label:"+(b.textContent||"").trim().slice(0,30));
    });
    var add=document.querySelector("[data-add-place]");
    if(add){add.click();out.push((visible("sec-landmarks")?"PASS":"FAIL")+" add-place->sec-landmarks");}
    var inv=document.querySelector('.qa[data-window="sec-invoices"]');
    if(inv){inv.click();out.push((visible("sec-invoices")?"PASS":"FAIL")+" add-invoice->sec-invoices");}
    var off=document.querySelector("[data-open-admin-offers]");
    if(off){off.click();var m=$("#offersModalWrap");out.push((m&&!m.hidden?"PASS":"FAIL")+" offers-modal");
      var c=$("#adminOffersClose");if(c)c.click();}
    var br=document.querySelector("[data-open-branch]");
    if(br){br.click();var bw=$("#branchWrap");out.push((bw&&!bw.hidden?"PASS":"FAIL")+" branch-wizard");
      var bc=$("#branchClose");if(bc)bc.click();}
    out.push((document.querySelector(".bottomnav")?"FAIL":"PASS")+" no-bottomnav");
    var tg=$("#sideToggle"); if(tg){tg.click();
      out.push(($(".sidebar").classList.contains("open")?"PASS":"FAIL")+" drawer-open");
      var sc=$("#sideClose"); if(sc)sc.click();
      out.push((!$(".sidebar").classList.contains("open")?"PASS":"FAIL")+" drawer-close");}
    var pre=document.createElement("pre");pre.id="navtest-results";pre.textContent=out.join("\n");
    document.body.appendChild(pre);
  },1600);
});
})();
