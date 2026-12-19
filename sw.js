/* رحّال العالم — Service Worker: هيكل التطبيق من الكاش، البيانات شبكة أولاً */
var CACHE = "rahhal-world-v1.3.0";
var SHELL = [
  "./", "index.html", "css/style.css", "js/config.js", "js/i18n.js", "js/qr.js", "js/app.js",
  "admin.html", "admin.webmanifest", "js/admin.js",
  "manifest.webmanifest", "privacy.html", "icons/icon.svg",
  "icons/icon-192.png", "icons/icon-512.png"
];

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);

  /* البيانات: شبكة أولاً حتى تصل الدول/التحديثات، والكاش بديل دون اتصال */
  if (url.origin === location.origin && url.pathname.indexOf("/data/") !== -1) {
    e.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); });
        return res;
      }).catch(function () { return caches.match(req); })
    );
    return;
  }

  /* هيكل التطبيق والصور: كاش أولاً مع تحديث خلفي */
  e.respondWith(
    caches.match(req).then(function (hit) {
      var network = fetch(req).then(function (res) {
        if (res && res.status === 200 && (url.origin === location.origin || req.destination === "image")) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () { return hit; });
      return hit || network;
    })
  );
});
