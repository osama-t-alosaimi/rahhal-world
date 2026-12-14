/* إدارة رحّال العالم — تعديلات محلية + تصدير/استيراد حزمة دولة JSON.
   لا نشر مباشر: الحفظ في localStorage بنفس مفاتيح التطبيق للمعاينة على هذا الجهاز،
   والنشر يكون برفع JSON المصدّر إلى المستودع. */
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
  recomputeCounts();
  index.updatedAt = new Date().toISOString().slice(0, 10);
  var ok1 = store.set("admin:index", index);
  var ok2 = store.set("admin:pack:" + code, pack);
  if (!ok1 || !ok2) { toast("تعذّر الحفظ المحلي — مساحة الجهاز ممتلئة غالباً بسبب الصور. صدّر JSON الآن."); return; }
  renderAll();
  toast(msg || "حُفظ محلياً على هذا الجهاز — صدّر JSON للنشر على الجميع.");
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
function photoFields(kind, img) {
  img = img || {};
  var preview = devicePhoto[kind] || img.url || "";
  return field("imgUrl", "رابط صورة مرخصة/بإذن (أو صورة من الجهاز بالأسفل)", devicePhoto[kind] ? "" : img.url, "url", true) +
    field("imgAuthor", "المصور / صاحب الصورة", img.author) +
    field("imgLicense", "الترخيص / الإذن", img.license) +
    field("imgSource", "صفحة مصدر الصورة", img.sourcePage, "url", true) +
    '<label class="full">📷 صورة من جهازك (تُضغط وتُحفظ محلياً للمعاينة والتصدير)' +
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
  return field("code", "رمز الدولة (حرفان، مثال eg) — لدولة جديدة غيّره ثم احفظ", code, "text", true, 'maxlength="2" required') +
    field("name", "اسم الدولة بالعربية *", pack.name, "text", false, "required") +
    field("nameEn", "الاسم بالإنجليزية", pack.nameEn) +
    field("capital", "العاصمة", pack.capital) +
    field("capitalEn", "العاصمة بالإنجليزية", pack.capitalEn) +
    field("tagline", "شعار قصير", pack.tagline || m.tagline, "text", true) +
    field("taglineEn", "الشعار بالإنجليزية", pack.taglineEn || m.taglineEn, "text", true) +
    area("about", "عن الدولة", pack.about, 4) +
    '<div class="row-btns"><button class="btn" type="submit">حفظ الدولة محلياً</button>' +
    '<button class="btn secondary" type="button" id="newCountryBtn">دولة جديدة فارغة</button></div>';
}
function regionFormHTML() {
  var r = editing.region != null ? pack.regions[editing.region] : {};
  return field("name", "اسم المنطقة *", r.name, "text", false, "required") +
    field("nameEn", "الاسم بالإنجليزية", r.nameEn) +
    field("capital", "العاصمة/المدينة الرئيسة", r.capital) +
    field("capitalEn", "بالإنجليزية", r.capitalEn) +
    field("tagline", "شعار قصير", r.tagline, "text", true) +
    field("taglineEn", "الشعار بالإنجليزية", r.taglineEn, "text", true) +
    field("lat", "خط العرض", r.lat, "number", false, 'step="any"') +
    field("lng", "خط الطول", r.lng, "number", false, 'step="any"') +
    area("about", "عن المنطقة", r.about) +
    photoFields("region", (r.images || [])[0]) +
    '<div class="row-btns"><button class="btn" type="submit">' + (editing.region != null ? "حفظ تعديل المنطقة" : "إضافة المنطقة") + "</button>" +
    '<button class="btn secondary" type="button" data-clear="region">نموذج جديد</button></div>';
}
function placeFormHTML(kind) {
  var list = kind === "hotel" ? pack.hotels : pack.landmarks;
  var p = editing[kind] != null ? list[editing[kind]] : {};
  var isHotel = kind === "hotel";
  return field("name", (isHotel ? "اسم الفندق *" : "اسم المعلم *"), p.name, "text", false, "required") +
    field("nameEn", "الاسم بالإنجليزية", p.nameEn) +
    regionSelect(p.region) +
    field("city", "المدينة", p.city) +
    field("category", "التصنيف", p.category || (isHotel ? "فندق" : "")) +
    field("id", "المعرّف الإنجليزي (id) — اتركه فارغاً للتوليد", p.id) +
    field("lat", "خط العرض", p.lat, "number", false, 'step="any"') +
    field("lng", "خط الطول", p.lng, "number", false, 'step="any"') +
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
      }).join("\n"), 3) : "") +
    photoFields(kind, (p.images || [])[0]) +
    '<div class="row-btns"><button class="btn" type="submit">' +
    (editing[kind] != null ? "حفظ التعديل" : (isHotel ? "إضافة الفندق" : "إضافة المعلم")) + "</button>" +
    '<button class="btn secondary" type="button" data-clear="' + kind + '">نموذج جديد</button></div>';
}
function renderForms() {
  $("#countryForm").innerHTML = countryFormHTML();
  $("#regionForm").innerHTML = regionFormHTML();
  $("#landmarkForm").innerHTML = placeFormHTML("landmark");
  $("#hotelForm").innerHTML = placeFormHTML("hotel");
  wirePhotoInputs(document);
  document.querySelectorAll("[data-clear]").forEach(function (b) {
    b.addEventListener("click", function () {
      editing[b.dataset.clear] = null;
      devicePhoto[b.dataset.clear] = "";
      renderForms();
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
function listHTML(items, kind, query) {
  var q = (query || "").trim();
  return items.map(function (p, i) {
    if (q && (p.name || "").indexOf(q) === -1 && (p.nameEn || "").toLowerCase().indexOf(q.toLowerCase()) === -1) return "";
    return '<div class="list-row"><span><b>' + esc(p.name || p.id || "") + "</b><small>" +
      esc([p.region, p.city, (p.images || []).length + " صورة"].filter(Boolean).join(" · ")) + "</small></span>" +
      '<span class="ops"><button class="mini-btn" data-edit="' + kind + ":" + i + '">تعديل</button>' +
      '<button class="mini-btn" data-del="' + kind + ":" + i + '">حذف</button></span></div>';
  }).join("") || '<p class="muted small">لا عناصر.</p>';
}
function renderLists() {
  $("#regionList").innerHTML = (pack.regions || []).map(function (r, i) {
    var n = (pack.landmarks || []).concat(pack.hotels || []).filter(function (p) { return p.region === r.name; }).length;
    return '<div class="list-row"><span><b>' + esc(r.name) + "</b><small>" + n + " مكان · " + (r.images || []).length + " صورة</small></span>" +
      '<span class="ops"><button class="mini-btn" data-edit="region:' + i + '">تعديل</button>' +
      '<button class="mini-btn" data-del="region:' + i + '">حذف</button></span></div>';
  }).join("") || '<p class="muted small">لا مناطق بعد.</p>';
  $("#landmarkList").innerHTML = listHTML(pack.landmarks || [], "landmark", $("#searchLandmarks").value);
  $("#hotelList").innerHTML = listHTML(pack.hotels || [], "hotel", $("#searchHotels").value);
  document.querySelectorAll("[data-edit]").forEach(function (b) {
    b.addEventListener("click", function () {
      var parts = b.dataset.edit.split(":");
      editing[parts[0]] = +parts[1];
      devicePhoto[parts[0]] = "";
      renderForms();
      var form = parts[0] === "region" ? $("#regionForm") : parts[0] === "hotel" ? $("#hotelForm") : $("#landmarkForm");
      form.closest("details").open = true;
      form.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });
  document.querySelectorAll("[data-del]").forEach(function (b) {
    b.addEventListener("click", function () {
      var parts = b.dataset.del.split(":");
      var kind = parts[0], i = +parts[1];
      var list = kind === "region" ? pack.regions : kind === "hotel" ? pack.hotels : pack.landmarks;
      if (!window.confirm("حذف «" + (list[i].name || "") + "» من النسخة المحلية؟")) return;
      list.splice(i, 1);
      editing[kind] = null;
      saveAll("حُذف محلياً — يظهر الحذف للجميع بعد تصدير JSON ونشره.");
    });
  });
}
function renderAll() {
  var sel = $("#countrySel");
  sel.innerHTML = (index.countries || []).map(function (c) {
    return '<option value="' + esc(c.code) + '"' + (c.code === code ? " selected" : "") + ">" +
      esc(c.name || c.code) + " (" + esc(c.code) + ")</option>";
  }).join("");
  $("#statTiles").innerHTML =
    [["المناطق", (pack.regions || []).length], ["المعالم", (pack.landmarks || []).length],
     ["الفنادق", (pack.hotels || []).length],
     ["الصور", (pack.landmarks || []).concat(pack.hotels || [], pack.regions || [])
       .reduce(function (s, p) { return s + (p.images || []).length; }, 0)]]
    .map(function (t) { return '<div class="tile"><b>' + t[1] + "</b>" + t[0] + "</div>"; }).join("");
  renderForms();
  renderLists();
}

/* ---------- حفظ النماذج ---------- */
function num(v) { var n = parseFloat(v); return isNaN(n) ? null : n; }
function bindForms() {
  $("#countrySel").addEventListener("change", function (e) { loadCountry(e.target.value); });
  $("#countryForm").addEventListener("submit", function (e) {
    e.preventDefault();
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
      editing[kind] = null; devicePhoto[kind] = "";
      saveAll();
    };
  }
  $("#landmarkForm").addEventListener("submit", placeSubmit("landmark"));
  $("#hotelForm").addEventListener("submit", placeSubmit("hotel"));
  $("#searchLandmarks").addEventListener("input", renderLists);
  $("#searchHotels").addEventListener("input", renderLists);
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
    toast("صُدّرت حزمة الدولة — ارفع pack إلى data/countries/" + code + ".json وحدّث الفهرس للنشر.");
  });
  $("#exportIndexBtn").addEventListener("click", function () {
    recomputeCounts();
    download("rahhal-index.json", index);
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
      saveAll("استُوردت الحزمة وحُفظت محلياً للمعاينة — لم تُنشر بعد.");
    }).catch(function () { toast("تعذّرت قراءة الملف — تأكد أنه JSON صالح."); });
    e.target.value = "";
  });
  $("#resetBtn").addEventListener("click", function () {
    if (!window.confirm("مسح كل التعديلات المحلية والعودة لبيانات النشر؟")) return;
    store.del("admin:index");
    (index.countries || []).forEach(function (c) { store.del("admin:pack:" + c.code); });
    location.reload();
  });
}

/* ---------- تحميل ---------- */
function loadCountry(newCode) {
  code = newCode;
  editing = { region: null, landmark: null, hotel: null };
  devicePhoto = { region: "", landmark: "", hotel: "" };
  var local = store.get("admin:pack:" + code, null);
  if (local && local.code === code) { pack = local; renderAll(); return; }
  var m = meta();
  fetchJSON((m && m.pack) || ("data/countries/" + code + ".json")).then(function (p) {
    pack = p; renderAll();
  }).catch(function () {
    pack = { code: code, name: (m && m.name) || code, nameEn: (m && m.nameEn) || "", regions: [], landmarks: [], hotels: [], gallery: [] };
    renderAll();
    toast("تعذّر تحميل حزمة الدولة من الشبكة — بدأت بحزمة فارغة محلية.");
  });
}
function init() {
  bindForms();
  bindExportImport();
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
