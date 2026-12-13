const CACHE_NAME = "guardianes-cerquin-v1";
const ASSETS = [
  "./",
  "./index.html",
  "./css/styles.css",
  "./js/audio.js",
  "./js/data.js",
  "./js/sprites.js",
  "./js/game.js",
  "./manifest.json",
  "./assets/icon-192.png",
  "./assets/icon-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)));
});

self.addEventListener("fetch", (event) => {
  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request))
  );
});
