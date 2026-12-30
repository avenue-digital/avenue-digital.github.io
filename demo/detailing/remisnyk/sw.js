// Minimal network-first Service Worker for "Ремісник" detailing atelier PWA.
// Pre-caches full shell & media bank; safely skips cross-origin and non-GET requests.
var CACHE = "remisnyk-pwa-v2";
var SHELL = [
  "./",
  "./index.html",
  "./remisnyk.css",
  "./remisnyk-app.js",
  "./remisnyk-os.js",
  "./manifest.webmanifest",
  "./icon.svg",
  "./icon-192.png",
  "./icon-512.png",
  "./assets/vendor/qr-mini.js",
  "./assets/hero-1440.webp",
  "./assets/hero-800.webp",
  "./assets/tunnel-before-1200.webp",
  "./assets/tunnel-after-1200.webp",
  "./assets/nappa-cognac-1200.webp",
  "./assets/alcantara-wheel-1200.webp",
  "./assets/nappa-barrier-1200.webp",
  "./assets/piano-veneer-1200.webp",
  "./assets/steam-ozone-1200.webp",
  "./assets/family-duo-1200.webp",
  "../../../assets/av-track.js",
  "../../../assets/avenue-motion.js",
  "../../../assets/avenue-os-core.js",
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
