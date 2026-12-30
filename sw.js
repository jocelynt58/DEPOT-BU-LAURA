
// Depot Bu Laura — Service Worker
// Versi dinaikkan agar seluruh HP pelanggan & admin langsung memuat promo & logika terbaru.
const CACHE_NAME = 'depot-bu-laura-v2026-12-30-mascots83';
const PRECACHE_URLS = [
  './',
  './index.html',
  './manifest.json',
  './assets/mascots/dbl-mascots.css',
  './assets/mascots/dbl-mascots.js',
  './assets/mascots/si-buntel-256.webp',
  './assets/mascots/si-buntel-cooking-256.webp',
  './assets/mascots/oyen-256.webp',
  './assets/mascots/oyen-happy-256.webp'
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS).catch(() => {}))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME && key.startsWith('depot-bu-laura'))
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  // Jangan cache API, Firebase, Firestore, atau domain eksternal
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;
  if (url.pathname.endsWith('firebase-messaging-sw.js')) return;

  // Network-first untuk HTML/navigasi agar promo & update terbaru langsung tampil
  const isHtml = req.mode === 'navigate' || url.pathname === '/' || url.pathname.endsWith('.html') || url.pathname.endsWith('/manifest.json');
  if (isHtml) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(req).then((cached) => cached || caches.match('./index.html')))
    );
    return;
  }

  // Stale-while-revalidate untuk aset statis lokal (ikon, CSS, manifest)
  event.respondWith(
    caches.match(req).then((cached) => {
      const fetchPromise = fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => cached);
      return cached || fetchPromise;
    })
  );
});
