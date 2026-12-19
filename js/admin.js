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
var editing = { region: null, landmark: null, hotel: null };
var devicePhoto = { region: "", landmark: "", hotel: "" };
/* null = لم تُقرأ بعد، "error" = تعذّرت القراءة، رقم = عدد حقيقي مقروء */
var live = { installs: null, visits: null, comments: null, ratings: null, hearts: null };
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
  (pack.landmarks || []).concat(pack.hotels || []).forEach(function (p) { photos += (p.images || []).length; });
  (pack.regions || []).forEach(function (r) { photos += (r.images || []).length; });
  m.counts = {
    landmarks: (pack.landmarks || []).length, hotels: (pack.hotels || []).length,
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
      field("lat", "خط العرض", r.lat, "number", false, 'step="any"') +
      field("lng", "خط الطول", r.lng, "number", false, 'step="any"') +
      area("about", "عن المنطقة", r.about)) +
    step(3, "الصورة الموثقة", photoFields("region", (r.images || [])[0])) +
    '<div class="row-btns"><button class="btn" type="submit">' + (editing.region != null ? "حفظ تعديل المنطقة" : "إضافة المنطقة") + "</button>" +
    '<button class="btn secondary" type="button" data-clear="region">نموذج جديد</button></div>';
}
function placeFormHTML(kind) {
  var list = kind === "hotel" ? pack.hotels : pack.landmarks;
  var p = editing[kind] != null ? list[editing[kind]] : {};
  var isHotel = kind === "hotel";
  return editingBanner(editing[kind] != null ? p : null, isHotel ? "الفندق" : "المعلم") +
    step(1, "البيانات الأساسية",
      field("name", (isHotel ? "اسم الفندق *" : "اسم المعلم *"), p.name, "text", false, "required") +
      field("nameEn", "الاسم بالإنجليزية", p.nameEn) +
      regionSelect(p.region) +
      field("city", "المدينة", p.city) +
      field("category", "التصنيف", p.category || (isHotel ? "فندق" : "")) +
      field("id", "المعرّف الإنجليزي (id) — اتركه فارغاً للتوليد", p.id)) +
    step(2, "الموقع",
      field("lat", "خط العرض", p.lat, "number", false, 'step="any"') +
      field("lng", "خط الطول", p.lng, "number", false, 'step="any"')) +
    step(3, isHotel ? "المحتوى وتفاصيل الفندق الموثقة" : "المحتوى والتاريخ",
      area("summary", "ملخص قصير", p.summary, 2) +
      area("description", "الوصف", p.description, 4) +
      (isHotel ? "" : area("history", "التاريخ", p.history, 3) + area("importance", "الأهمية", p.importance, 2) +
        area("facts", "حقائق سريعة (كل حقيقة في سطر)", (p.facts || []).join("\n"), 3)) +
      (isHotel ?
        field("stars", "النجوم (إن موثقة)", p.stars, "number", false, 'min="1" max="5"') +
        field("pricePerNight", "سعر الليلة (إن موثق فقط)", p.pricePerNight, "number", false, 'step="any"') +
        field("currency", "العملة", p.currency) +
        field("contact", "رقم التواصل/واتساب الموثق (دولياً)", p.contact, "tel") +
        field("officialUrl", "الموقع الرسمي", p.officialUrl, "url", true) +
        field("amenities", "المرافق (مفصولة بفاصلة)", (p.amenities || []).join("، "), "text", true) +
        area("rooms", "الغرف: كل سطر «الاسم | السعر | السعة»", (p.rooms || []).map(function (r) {
          return [r.name, r.price == null ? "" : r.price, r.capacity == null ? "" : r.capacity].join(" | ");
        }).join("\n"), 3) : "")) +
    step(4, "الصورة الموثقة", photoFields(kind, (p.images || [])[0])) +
    '<div class="row-btns"><button class="btn" type="submit">' +
    (editing[kind] != null ? "حفظ التعديل" : (isHotel ? "إضافة الفندق" : "إضافة المعلم")) + "</button>" +
    '<button class="btn secondary" type="button" data-clear="' + kind + '">نموذج جديد</button></div>';
}
function renderForms() {
  $("#countryForm").innerHTML = countryFormHTML();
  $("#regionForm").innerHTML = regionFormHTML();
  $("#landmarkForm").innerHTML = placeFormHTML("landmark");
  $("#hotelForm").innerHTML = placeFormHTML("hotel");
  [["countryForm", "country"], ["regionForm", "region"],
   ["landmarkForm", "landmark"], ["hotelForm", "hotel"]].forEach(function (pair) {
    var form = document.getElementById(pair[0]);
    if (form && restoreDraft(form, pair[1])) {
      var note = document.createElement("p");
      note.className = "draft-note";
      note.textContent = "استُعيدت مسودة محفوظة تلقائياً على هذا الجهاز — راجعها ثم اضغط حفظ لتطبيقها، أو «نموذج جديد» لتجاهلها.";
      form.insertBefore(note, form.firstChild);
    }
  });
  wirePhotoInputs(document);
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
    pack = { code: newCode, name: "", nameEn: "", capital: "", capitalEn: "", about: "", heritage: [], sources: [], regions: [], landmarks: [], hotels: [], gallery: [] };
    editing = { region: null, landmark: null, hotel: null };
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
  document.querySelectorAll("[data-edit]").forEach(function (b) {
    b.addEventListener("click", function () {
      var parts = b.dataset.edit.split(":");
      editing[parts[0]] = +parts[1];
      devicePhoto[parts[0]] = "";
      renderForms();
      var form = parts[0] === "region" ? $("#regionForm") : parts[0] === "hotel" ? $("#hotelForm") : $("#landmarkForm");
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
      var list = kind === "region" ? pack.regions : kind === "hotel" ? pack.hotels : pack.landmarks;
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
  else num = '<span class="num">' + fmt(value) + "</span>";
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
  $("#statTiles").innerHTML =
    statCard("i-phone", live.installs, "مثبتون", "مسجّلون منذ تفعيل العدّ في v1.2.1", "gold wide") +
    statCard("i-eye", live.visits, "زيارات أماكن", "من جدول visits") +
    statCard("i-comment", live.comments, "تعليقات", "من جدول comments") +
    statCard("i-star", live.ratings, "تقييمات", "من جدول ratings") +
    statCard("i-heart", live.hearts, "قلوب", "من جدول hearts") +
    statCard("i-globe", countries.length, "دول متاحة", "بمحتوى كامل") +
    statCard("i-soon", (index.comingSoon || []).length, "دول قادمة", "قريباً") +
    statCard("i-map", totals.regions, "مناطق", "في كل الدول المتاحة") +
    statCard("i-landmark", totals.landmarks, "معالم", "في كل الدول المتاحة") +
    statCard("i-hotel", totals.hotels, "فنادق", "في كل الدول المتاحة") +
    statCard("i-photo", totals.photos, "صور موثقة", "معالم وفنادق ومناطق");
  renderChart(countries.length, (index.comingSoon || []).length, totals);
  $("#statsUpdated").textContent = liveUpdatedAt
    ? "آخر قراءة للأعداد الحية من Appwrite: " + liveUpdatedAt + " — إن تعذّرت قراءة عدد ظهر «غير متاح الآن» بدل أي رقم مخترع."
    : "الأعداد الحية: جارٍ القراءة من Appwrite…";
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
    live = { installs: "error", visits: "error", comments: "error", ratings: "error", hearts: "error" };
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
    ["comments", total("comments", [limit1])],
    ["ratings", total("ratings", [limit1])],
    ["hearts", total("hearts", [limit1])]
  ];
  return Promise.all(jobs.map(function (job) {
    return job[1].then(function (n) { live[job[0]] = n; })
      .catch(function () { live[job[0]] = "error"; });
  })).then(function () {
    liveUpdatedAt = timeNow();
    if (index && pack) renderStats();
  });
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
  renderStats();
  renderForms();
  renderLists();
}

/* ---------- حفظ النماذج ---------- */
function num(v) { var n = parseFloat(v); return isNaN(n) ? null : n; }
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
    var existing = editing.region != null ? pack.regions[editing.region] : {};
    var region = Object.assign({}, existing, {
      name: String(fd.get("name") || "").trim(), nameEn: String(fd.get("nameEn") || "").trim(),
      capital: String(fd.get("capital") || "").trim(), capitalEn: String(fd.get("capitalEn") || "").trim(),
      tagline: String(fd.get("tagline") || "").trim(), taglineEn: String(fd.get("taglineEn") || "").trim(),
      lat: num(fd.get("lat")), lng: num(fd.get("lng")),
      about: String(fd.get("about") || "").trim(),
      images: imagesFrom(fd, "region", existing)
    });
    if (editing.region != null) {
      var oldName = pack.regions[editing.region].name;
      pack.regions[editing.region] = region;
      if (oldName !== region.name) {
        (pack.landmarks || []).concat(pack.hotels || []).forEach(function (p) {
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
      var list = kind === "hotel" ? pack.hotels : pack.landmarks;
      var existing = editing[kind] != null ? list[editing[kind]] : {};
      var nameEn = String(fd.get("nameEn") || "").trim();
      var place = Object.assign({}, existing, {
        id: String(fd.get("id") || "").trim() || existing.id || slug(nameEn),
        type: kind, name: String(fd.get("name") || "").trim(), nameEn: nameEn,
        region: String(fd.get("region") || ""), city: String(fd.get("city") || "").trim(),
        category: String(fd.get("category") || "").trim(),
        lat: num(fd.get("lat")), lng: num(fd.get("lng")),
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
      clearTimeout(draftTimer);
      clearDraft(kind);
      editing[kind] = null; devicePhoto[kind] = "";
      saveAll();
    };
  }
  $("#landmarkForm").addEventListener("submit", placeSubmit("landmark"));
  $("#hotelForm").addEventListener("submit", placeSubmit("hotel"));
  ["searchRegions", "searchLandmarks", "searchHotels",
   "filterLandmarkRegion", "filterHotelRegion"].forEach(function (id) {
    document.getElementById(id).addEventListener("input", renderLists);
  });
  ["sortRegions", "sortLandmarks", "sortHotels",
   "filterLandmarkRegion", "filterHotelRegion"].forEach(function (id) {
    document.getElementById(id).addEventListener("change", renderLists);
  });
  /* حفظ تلقائي للمسودة أثناء الكتابة في أي نموذج تعديل */
  [["countryForm", "country"], ["regionForm", "region"],
   ["landmarkForm", "landmark"], ["hotelForm", "hotel"]].forEach(function (pair) {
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
      code = importedPack.code;
      pack = importedPack;
      pack.regions = pack.regions || []; pack.landmarks = pack.landmarks || [];
      pack.hotels = pack.hotels || []; pack.gallery = pack.gallery || [];
      var entry = data.indexEntry || { code: code, name: pack.name, nameEn: pack.nameEn, available: true };
      var i = (index.countries || []).findIndex(function (c) { return c.code === code; });
      if (i === -1) index.countries.push(entry); else index.countries[i] = Object.assign({}, index.countries[i], entry);
      index.comingSoon = (index.comingSoon || []).filter(function (c) { return c.code !== code; });
      editing = { region: null, landmark: null, hotel: null };
      ["country", "region", "landmark", "hotel"].forEach(clearDraftsFor);
      saveAll("استُوردت الحزمة وحُفظت محلياً للمعاينة — لم تُنشر بعد.");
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
  editing = { region: null, landmark: null, hotel: null };
  devicePhoto = { region: "", landmark: "", hotel: "" };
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
    pack = { code: code, name: (m && m.name) || code, nameEn: (m && m.nameEn) || "", regions: [], landmarks: [], hotels: [], gallery: [] };
    renderAll(); refreshStatus();
    toast("تعذّر تحميل حزمة الدولة من الشبكة — بدأت بحزمة فارغة محلية.");
  });
}
function init() {
  bindForms();
  bindExportImport();
  refreshStatus();
  fetchLiveStats();
  $("#refreshStats").addEventListener("click", function () {
    live = { installs: null, visits: null, comments: null, ratings: null, hearts: null };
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
  document.querySelectorAll("[data-open-sec]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var sec = document.getElementById(btn.dataset.openSec);
      if (!sec) return;
      sec.open = true;
      markNavActive(btn.dataset.openSec);
      sec.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });
  document.querySelectorAll("[data-goto]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var el = document.getElementById(btn.dataset.goto);
      if (!el) return;
      markNavActive(btn.dataset.goto);
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });
  var localIndex = store.get("admin:index", null);
  var start = function (idx) {
    index = idx;
    var first = (index.countries || [])[0];
    if (!first) { toast("لا دول في الفهرس."); return; }
    loadCountry(first.code);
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
})();
