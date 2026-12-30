// Minimal network-first Service Worker for "КОНТУР" detailing PWA.
// Pre-caches core offline passport shell; safely skips cross-origin and non-GET requests.
var CACHE = "kontur-pwa-v5";
var SHELL = [
  "./",
  "./index.html",
  "./kontur.css",
  "./kontur-scenes.js",
  "./kontur-ambient.js",
  "./kontur-app.js",
  "./kontur-os.js",
  "./manifest.webmanifest",
  "./icon.svg",
  "./icon-192.png",
  "./assets/vendor/qr-mini.js",
  "./assets/hero-1440.webp",
  "./assets/hero-800.webp",
  "./assets/lkp-swirl-1200.webp",
  "./assets/lkp-mirror-1200.webp",
  "./assets/hydro-macro-1200.webp",
  "./assets/ppf-gloss-card-1200.webp",
  "./assets/ppf-edge-1200.webp",
  "./assets/satin-matte-1200.webp",
  "./assets/nappa-piano-1200.webp",
  "./assets/ir-steam-1200.webp",
  "./assets/night-rain-drive-1200.webp",
  "./assets/foam-steam-wash-1200.webp",
  "../../../assets/detailing-core.js",
  "../../../assets/av-track.js",
  "../../../assets/fonts/manrope-cyrillic.woff2",
  "../../../assets/fonts/manrope-latin.woff2",
  "../../../assets/fonts/cormorant-italic-cyrillic.woff2",
  "../../../assets/fonts/cormorant-italic-latin.woff2"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return Promise.all(
        SHELL.map(function (url) {
          return cache.add(url).catch(function () {});
        })
      );
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;
  var url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(req).then(function (res) {
      if (res && res.status === 200 && res.type === "basic") {
        var copy = res.clone();
        caches.open(CACHE).then(function (cache) { cache.put(req, copy); }).catch(function () {});
      }
      return res;
    }).catch(function () {
      return caches.match(req).then(function (hit) {
        return hit || caches.match("./index.html");
      });
    })
  );
});
