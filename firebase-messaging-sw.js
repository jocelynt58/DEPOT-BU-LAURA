/* Firebase Cloud Messaging Service Worker — dual-host compatible. */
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
messaging.onBackgroundMessage((payload) => {
  const data = (payload && payload.data) || {};
  const notif = (payload && payload.notification) || {};
  const title = notif.title || data.title || 'Ada pesanan masuk';
  const body = notif.body || data.body || 'Ketuk untuk membuka Panel Pemilik.';
  const orderCode = data.orderCode || '';
  const isRevision = data.type === 'revision';
  return self.registration.showNotification(title, {
    body, icon: './assets/icon-192.png', badge: './assets/icon-192.png',
    tag: orderCode ? 'dbl-order-' + orderCode : 'dbl-order-alert',
    renotify: true, requireInteraction: true,
    vibrate: isRevision ? [220, 90, 220, 90, 300] : [200, 100, 200],
    data: { url: 'https://depotbulaura.pages.dev/#admin', orderCode, type: data.type || 'new_order' }
  });
});
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(clients.openWindow('https://depotbulaura.pages.dev/#admin'));
});
