/* =====================================================================
 * Depot Bu Laura — Firebase Cloud Messaging Service Worker
 * Menerima notifikasi pesanan baru & revisi meskipun browser DITUTUP.
 * Simpan file ini di root repository GitHub (sejajar dengan index.html).
 * ===================================================================== */
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: "AIzaSyBzqHMbsCasHLNV6qyyxpFv2SeUuPBzQmU",
  authDomain: "depot-bu-laura-1f53e.firebaseapp.com",
  projectId: "depot-bu-laura-1f53e",
  storageBucket: "depot-bu-laura-1f53e.firebasestorage.app",
  messagingSenderId: "524004142158",
  appId: "1:524004142158:web:7fd555f7037fa61c40671f"
});

const messaging = firebase.messaging();

// Saat pesan push masuk ketika tab/browser tidak aktif atau DITUTUP
messaging.onBackgroundMessage((payload) => {
  const data = (payload && payload.data) || {};
  const notif = (payload && payload.notification) || {};

  const title = notif.title || data.title || 'Pesanan Baru — Depot Bu Laura';
  const body = notif.body || data.body || 'Ada pesanan masuk. Ketuk untuk membuka Panel Pemilik.';
  const orderCode = data.orderCode || '';
  const tag = orderCode ? `dbl-order-${orderCode}` : (data.tag || 'dbl-order-alert');
  const isRevision = data.type === 'revision';

  const options = {
    body,
    icon: '/assets/icon-192.png',
    badge: '/assets/icon-192.png',
    tag,
    renotify: true,
    requireInteraction: true,
    vibrate: isRevision ? [220, 90, 220, 90, 300] : [200, 100, 200],
    data: {
      url: data.url || '/#admin',
      orderCode,
      type: data.type || 'new_order'
    }
  };

  return self.registration.showNotification(title, options);
});

// Saat admin mengetuk notifikasi di HP/desktop
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || '/#admin';

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        try {
          const clientUrl = new URL(client.url);
          if (clientUrl.origin === self.location.origin) {
            if ('focus' in client) return client.focus();
          }
        } catch (_) {}
      }
      if (clients.openWindow) return clients.openWindow(targetUrl);
      return null;
    })
  );
});