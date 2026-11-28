// Service worker: tampilkan notifikasi "Butuh kamu"; ketuk membuka /tunggu#<id item>.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

const baca = (e) => { try { return e.data ? e.data.json() : {}; } catch { return {}; } };

self.addEventListener('push', (e) => {
  const p = baca(e);
  e.waitUntil((async () => {
    if (p.resolve) { // item sudah terjawab: tutup notifikasinya, jangan tampilkan yang baru
      for (const n of await self.registration.getNotifications({ tag: p.tag })) n.close();
      return;
    }
    await self.registration.showNotification(p.title || 'Crew Control', { body: p.body || '', tag: p.tag, data: p });
  })());
});

// Tujuan: url dari server bila sudah /tunggu..., selain itu /tunggu#<id> dari p.id; tanpa id = /tunggu.
const tujuan = (p) =>
  typeof p.url === 'string' && p.url.startsWith('/tunggu') ? p.url : `/tunggu${p.id ? `#${encodeURIComponent(p.id)}` : ''}`;

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = tujuan(e.notification.data || {});
  e.waitUntil((async () => {
    const buka = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const c = buka.find((w) => 'navigate' in w);
    if (c) { await c.navigate(url); return c.focus(); }
    return self.clients.openWindow(url);
  })());
});
