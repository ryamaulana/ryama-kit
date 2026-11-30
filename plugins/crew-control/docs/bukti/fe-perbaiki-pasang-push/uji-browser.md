Uji di Chromium 1254 (build produksi, data contoh):

| Cek | Sebelum | Sesudah |
|---|---|---|
| Cek `client/dist` (daftar SW, tautan manifest, ikon) | gagal | lulus |
| `serviceWorker.ready` di 1440 dan 375 | tidak diuji di browser | selesai, `/sw.js` aktif |
| Galat manifest dan installability (profil persisten) | tidak diuji di browser | tidak ada |
| `/manifest.webmanifest`, `/sw.js`, dua ikon | tidak diuji di browser | 200, tipe konten benar |
| Browser tanpa `serviceWorker` | tidak diuji di browser | halaman Butuh kamu tampil, tanpa galat halaman |
| Klik "Nyalakan" di 375 | tidak diuji di browser | sampai ke `PushManager.subscribe` |

Belum diuji: `subscribe` tidak selesai di Chromium otomatis, jadi langganan, kiriman push, dan pemasangan di HP asli belum terbukti.
