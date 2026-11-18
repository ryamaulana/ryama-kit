// Service worker Crew Control: push + klik notifikasi. Sengaja TANPA cache API/data (ARCHITECTURE 7.I);
// satu-satunya yang disimpan: halaman offline.
const OFFLINE = '/offline.html';
// Naikkan versi ini setiap offline.html berubah, supaya salinan lama dibuang saat activate.
const CACHE = 'crew-offline-v2';

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.add(OFFLINE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

// Hanya navigasi halaman yang gagal jaringan dijawab offline.html; /api dan lainnya tidak disentuh.
self.addEventListener('fetch', (e) => {
  if (e.request.mode !== 'navigate') return;
  e.respondWith(fetch(e.request).catch(() => caches.match(OFFLINE)));
});

self.addEventListener('push', (e) => {
  let p = {};
  try { p = e.data ? e.data.json() : {}; } catch { /* isi bukan JSON: tampilkan notifikasi bawaan */ }
  const tag = typeof p.tag === 'string' ? p.tag : undefined;
  if (p.resolve && tag) {
    // Sudah terjawab: tutup notifikasi bertag itu. Browser mewajibkan satu notifikasi per push, jadi tampilkan lalu tutup.
    e.waitUntil(self.registration.getNotifications({ tag }).then((open) => {
      open.forEach((n) => n.close());
      return self.registration.showNotification(p.title || 'Crew Control', { tag, silent: true })
        .then(() => self.registration.getNotifications({ tag }))
        .then((ns) => ns.forEach((n) => n.close()));
    }));
    return;
  }
  e.waitUntil(self.registration.showNotification(p.title || 'Butuh kamu', {
    body: p.body || '', tag, icon: '/icons/icon-192.png', badge: '/icons/icon-192.png', data: { url: typeof p.url === 'string' ? p.url : '/' },
  }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || '/', self.location.origin);
  if (url.origin !== self.location.origin) return; // hanya alamat aplikasi ini
  if (url.pathname !== '/' && !url.pathname.startsWith('/proyek/')) url.href = new URL('/', self.location.origin).href; // path lain dialihkan ke beranda
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((cs) => {
    const open = cs.find((c) => 'focus' in c);
    if (open) return open.navigate(url.href).then((c) => (c || open).focus()).catch(() => open.focus());
    return self.clients.openWindow(url.href);
  }));
});
