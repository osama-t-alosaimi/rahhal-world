/* رحّال العالم — Service Worker للزوار فقط.
   الإدارة (admin.html/js/css/manifest) لا تدخل كاش الزوار أبداً ولا تُخدَم منه:
   تُترك لطلب الشبكة العادي حتى لا تصل نسخة إدارة قديمة لزائر ولا العكس.
   الهيكل والبيانات: شبكة أولاً (لا كاش-أولاً قديم)، والكاش بديل دون اتصال.
   الصور والأعلام والأيقونات: كاش أولاً مع تحديث خلفي. */
var CACHE = "rahhal-world-v1.6.1";
/* كاش الـsprites الحالي يبقى عند تحديث الهيكل؛ القديم بإصدار سابق يُحذف وحده */
var SPRITE_CACHE = "rahhal-sprites-" + CACHE.replace("rahhal-world-", "");
var SHELL = [
  "./", "index.html", "css/style.css",
  "js/config.js", "js/i18n.js", "js/qr.js", "js/auth.js", "js/app.js",
  "manifest.webmanifest", "privacy.html", "icons/icon.svg",
  "icons/icon-192.png", "icons/icon-512.png"
];
var ADMIN_PATH = /(^|\/)admin(\.html|\.webmanifest)?$|(^|\/)js\/admin\.js$|(^|\/)css\/admin\.css$/;

function putCache(req, res) {
  if (!res || (res.status !== 200 && res.type !== "opaque")) return;
  var copy = res.clone();
  caches.open(CACHE).then(function (c) { return c.put(req, copy); })
    .catch(function (e) { console.warn("[sw] cache put failed", req.url, e); });
}
function networkFirst(req) {
  return fetch(req).then(function (res) { putCache(req, res); return res; })
    .catch(function (e) {
      return caches.match(req).then(function (hit) {
        if (hit) return hit;
        console.warn("[sw] network-first miss (offline, not cached)", req.url, e);
        throw e;
      });
    });
}

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) { return c.addAll(SHELL); })
      .then(function () { return self.skipWaiting(); })
      .catch(function (err) { console.warn("[sw] install precache failed", err); })
  );
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE && k !== SPRITE_CACHE; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  var sameOrigin = url.origin === location.origin;

  /* الإدارة خارج كاش الزوار تماماً */
  if (sameOrigin && ADMIN_PATH.test(url.pathname)) return;

  /* تنقّل الصفحات وهيكل التطبيق والبيانات: شبكة أولاً */
  if (req.mode === "navigate" ||
      (sameOrigin && (/\/data\//.test(url.pathname) ||
        /\.(html|css|js|json|webmanifest)$/.test(url.pathname)))) {
    e.respondWith(networkFirst(req));
    return;
  }

  /* الصور (منها صور ويكيميديا) والأعلام والأيقونات: كاش أولاً + تحديث خلفي */
  if (req.destination === "image" || (sameOrigin && /\.(svg|png|jpg|jpeg|webp|ico)$/.test(url.pathname))) {
    e.respondWith(
      caches.match(req).then(function (hit) {
        var network = fetch(req).then(function (res) { putCache(req, res); return res; })
          .catch(function (err) {
            if (hit) return hit;
            console.warn("[sw] image fetch failed", req.url, err);
            throw err;
          });
        return hit || network;
      })
    );
    return;
  }
  /* بقية الطلبات (صوت وغيره): شبكة عادية دون تدخّل */
});
