# 4 temuan rendah push klien

- Kunci VAPID: `usePushSubscription.subscribe` membandingkan `sub.options.applicationServerKey` dengan kunci server (`sameKey`); beda = unsubscribe lalu subscribe ulang.
- Berhenti berlangganan: `unsubscribe()` ditambah di hook (pushManager.unsubscribe + DELETE /api/push/subscriptions). Tombol di Pengaturan belum ada (perubahan visual, item ui-designer).
- Batas path klik: sw.js hanya menerima `/` dan `/proyek/*`; lainnya diarahkan ke `/`.
- Cache offline: `crew-offline-v1` menjadi `v2`, dengan catatan naikkan versi saat offline.html berubah.
