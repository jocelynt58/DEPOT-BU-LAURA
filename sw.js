/* Service Worker Offline-First — Depot Bu Laura (@segobuntelsurabaya)
 * Ubah angka versi CACHE_NAME setiap kali kamu memperbarui index.html/aset
 * agar browser pelanggan otomatis memuat versi terbaru.
 */
const CACHE_PREFIX = 'depot-bu-laura-';
const CACHE_VERSION = 'v3';
const CACHE_NAME = `${CACHE_PREFIX}${CACHE_VERSION}`;

const PRECACHE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './assets/logo.png',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/apple-touch-icon.png',
  './assets/favicon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(async (cache) => {
        await Promise.allSettled(
          PRECACHE_ASSETS.map(async (assetUrl) => {
            const response = await fetch(new Request(assetUrl, { cache: 'reload' }));
            if (response.ok) {
              await cache.put(assetUrl, response);
            }
          })
        );
      })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const { request } = event;

  // Hanya proses request GET
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Lewati lintas-origin (Firebase Auth, Cloud Firestore, API eksternal)
  if (url.origin !== self.location.origin) return;

  // Lewati sw.js & endpoint internal Firebase Hosting agar update/auth tidak nyangkut
  if (url.pathname.endsWith('/sw.js') || url.pathname.startsWith('/__/')) return;

  const isNavigation = request.mode === 'navigate';
  const cacheKey = isNavigation ? './index.html' : request;

  // Jalankan revalidate jaringan secara paralel (dipanggil sinkron di fetch handler)
  const networkUpdatePromise = fetch(request)
    .then(async (networkResponse) => {
      if (networkResponse && networkResponse.ok && networkResponse.type === 'basic') {
        const responseClone = networkResponse.clone();
        const cache = await caches.open(CACHE_NAME);
        await cache.put(cacheKey, responseClone);
      }
      return networkResponse;
    })
    .catch(() => null);

  event.waitUntil(networkUpdatePromise);

  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cachedResponse = await cache.match(cacheKey);
      if (cachedResponse) {
        return cachedResponse;
      }

      const networkResponse = await networkUpdatePromise;
      if (networkResponse) {
        return networkResponse;
      }

      if (isNavigation) {
        const fallback = await cache.match('./index.html');
        if (fallback) return fallback;
      }

      return new Response('Offline', {
        status: 503,
        statusText: 'Service Unavailable',
        headers: { 'Content-Type': 'text/plain; charset=utf-8' }
      });
    })
  );
});
