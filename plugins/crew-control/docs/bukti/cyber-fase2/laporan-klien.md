# Tinjauan keamanan klien Web Push (sec-tinjau-push-klien)

Cakupan: web/public/sw.js, web/src/app/hooks/usePushSubscription.ts, web/src/app/lib/push.ts, web/public/manifest.webmanifest, web/public/offline.html. Baca-saja.

## Temuan
Tidak ada critical, high, atau medium.

- RENDAH | web/src/app/hooks/usePushSubscription.ts:17 | `getSubscription()` dipakai ulang tanpa memeriksa `applicationServerKey`. Bila kunci VAPID server berganti (vapid.json dibuat ulang), langganan lama tetap dikirim ke server dan push gagal diam-diam sampai server menandainya mati | Bandingkan `sub.options.applicationServerKey` dengan kunci saat ini; bila beda, `unsubscribe()` lalu `subscribe()` ulang.
- RENDAH | web/src/app/hooks/usePushSubscription.ts:5-26 | Tidak ada jalur berhenti berlangganan di klien (DELETE /api/push/subscriptions ada di server, tak dipanggil). Perangkat yang hilang atau dipinjam terus menerima notifikasi (isi dipotong < 120 karakter, nama proyek) sampai gagal 410 | Tambah `unsubscribe()` (pushManager + DELETE) di panel Pengaturan; sudah sejalan dengan batas jumlah langganan di laporan.md.
- RENDAH | web/public/sw.js:40-46 | `notificationclick` hanya memeriksa origin, bukan path. URL berasal dari payload terenkripsi buatan server sendiri (src/notifier/index.ts:42), jadi risiko kecil, tetapi `open.navigate` ke path apa pun di origin yang sama (mis. /api/...) mungkin | Terima hanya path berawalan `/proyek/` atau `/`; selain itu pakai `/`.
- RENDAH | web/public/sw.js:3-7 | Salinan offline.html di-cache sekali (`crew-offline-v1`) dan hanya ikut diperbarui bila nama CACHE berubah; versi lama bisa bertahan. Bukan celah, hanya basi | Naikkan nama CACHE saat offline.html berubah, atau cache-bust.
- INFO | web/public/manifest.webmanifest | Tanpa `id`; scope "/" dan start_url "/" sama origin; ikon lokal; tanpa URL eksternal, `shortcuts`, atau `share_target`. Aman | Opsional: tambah `"id": "/"` agar identitas PWA stabil.

## Diperiksa dan lolos
- sw.js: handler fetch hanya `mode === 'navigate'`; /api, SSE, bukti tidak pernah di-cache (tak ada kebocoran data ke Cache Storage; hanya /offline.html). Fallback hanya saat jaringan gagal, bukan pada respons 4xx/5xx. `cache.add` menolak respons tidak-ok, jadi halaman galat tidak ikut tersimpan.
- sw.js push: JSON diurai dalam try/catch; title/body dipakai sebagai teks notifikasi (bukan HTML), tidak ada `eval`, `importScripts`, atau fetch keluar; `tag` dicek bertipe string; jalur `resolve` menutup notifikasi.
- usePushSubscription/push.ts: izin hanya diminta saat `subscribe()` (aksi pengguna); `userVisibleOnly: true`; kunci publik VAPID dari /api/config (publik by design), tak ada kunci privat di bundel; badan POST disaring `toSubscribeBody` (endpoint + keys wajib, label dipotong 80); validasi endpoint (SSRF) ada di server (laporan.md); galat ditelan tanpa membocorkan detail; `atob` yang gagal tertangkap try/catch.
- offline.html: tanpa JS, tanpa sumber eksternal, style inline diizinkan CSP (`style-src 'unsafe-inline'`); satu tautan relatif "/"; tidak memuat rahasia, hanya teks umum dan nama Tailscale.
- Header: respons memakai nosniff + no-store + CSP (`script-src 'self'`, `object-src 'none'`); sw.js disajikan same-origin sehingga scope "/" sah dan tak ada injeksi skrip lintas origin.

## Bagian daftar periksa
Dicek: Input dan DB (batas klien-ke-server), API (kontrak langganan), Rahasia dan konfigurasi (VAPID di bundel), Deployment (CSP, header, cache). Dilewati: Auth/sesi (tidak ada sesi di klien; peer/Tailscale di laporan.md), Upload file, Pembayaran (tidak ada).

Keputusan: PASS. Tidak ada temuan medium ke atas, jadi tidak ada item urgent yang disarankan.
