# Crew Control

Dashboard lokal untuk menjalankan dan memantau tim agent Claude Code. Berjalan di laptop Windows pemilik; HP hanya lewat Tailscale. Rincian teknis: `docs/ARCHITECTURE.md` (bagian 12 dan 13).

## Prasyarat

Node.js >= 22.13, npm 10, Git, Claude Code CLI >= 2.1.314 (sudah login), plugin `fullstack-dev` dan `ui-designer-kit` terpasang. Tailscale hanya bila ingin membuka dari HP.

## 1. Run locally

Alat: Node >= 22.13 (lihat `.nvmrc`), npm 10+, CLI `claude` di PATH (atau `CREW_CLAUDE_BIN`), Windows; Tailscale hanya untuk HP.

```
npm ci
npm run sprites
npm run dev        # server 127.0.0.1:4780 (watch) + Vite 127.0.0.1:5173
```

Untuk dev, isi `CREW_ALLOWED_ORIGINS=http://127.0.0.1:5173` di `.env`. Vite meneruskan `/api` dan `/hook` ke 4780.

Produksi lokal: `npm run build` (menulis `client/dist`) lalu `npm start`, buka http://127.0.0.1:4780/. Database dibuat otomatis; data ada di `CREW_DATA_HOME` (bawaan `~/.claude/crew-control/`). Port 4777 milik Flow Viewer.

Tes: `npm test`, `npm run typecheck`. Data contoh: `npm run seed`, lalu `CREW_DB=data/demo.db npm start`.

## 2. Isi `.env`

Salin `.env.example` menjadi `.env` (semua opsional, tanpa rahasia). Minimal:

| Variabel | Isi |
|---|---|
| `CREW_WORK_ROOT` | folder kerja tetap; run hanya boleh di folder ini atau di bawahnya |
| `CREW_VAPID_SUBJECT` | `mailto:` pemilik, dipakai pemberitahuan HP (Web Push); dipakai sejak fitur push ada |
| `CREW_HOST` | biarkan `127.0.0.1`. `0.0.0.0` dan `::` ditolak server |

Lainnya: `CREW_PORT`, `CREW_DB`, `CREW_DEFAULT_MODEL`, `CREW_MAX_RUNS`, `CREW_CLAUDE_BIN`, `CREW_TEAM_DIRS`, `CREW_ALLOWED_HOSTS`, `CREW_ALLOWED_ORIGINS`. Artinya ada di `.env.example`. Mulai ulang server setelah mengubah `.env`.

Dengan plugin `crew-control` terpasang (bagian 3), server menyala otomatis di awal setiap sesi Claude Code (`hooks/start-server.cjs`, log di `data/server.log`); `npm ci` dan `npm run build` tetap harus pernah dijalankan. Tugas Task Scheduler "At log on" yang menjalankan `npm start` hanya perlu bila ingin dashboard hidup tanpa membuka sesi Claude Code.

## 3. Plugin `crew-control` (hook sesi desktop)

Plugin ini mengirim kejadian sesi Claude Code di aplikasi desktop ke dashboard: sesi tampil sebagai run berlabel "dari desktop", izin dan pertanyaannya bisa dijawab dari Chat, dan bisa di-Stop. Langkah (sekali saja; server dashboard dijalankan dengan `npm start`, alamat 127.0.0.1:4780):

```
claude plugin install crew-control@ryama-kit
claude plugin disable flow-viewer@ryama-kit
```

Lalu mulai ulang sesi Claude Code (aplikasi desktop atau terminal) agar hook terbaca. Mematikan Flow Viewer mencegah kejadian ganda; nyalakan lagi dengan `claude plugin enable flow-viewer@ryama-kit`.

- Server dashboard mati: hook gagal cepat (batas 2 detik) dan Claude Code berjalan seperti biasa; sesi yang berlangsung saat itu tidak tercatat.
- Port bukan 4780 (`CREW_PORT`): ubah URL di `hooks/hooks.json` plugin.
- Sesi yang dijalankan dashboard sendiri tidak muncul dua kali. Folder di luar `CREW_WORK_ROOT` tetap tampil dengan path aslinya.
- Stop dari dashboard berlaku di langkah alat berikutnya (hook tidak bisa mematikan proses desktop). Sesi desktop tidak bisa dikirimi prompt dari dashboard.

## 4. Buka dari HP lewat Tailscale

**Saat ini ditutup.** Akses lewat Tailscale ditolak secara bawaan, walau `CREW_TAILSCALE_USERS` terisi, sampai diuji di jaringan Tailscale asli bersama pemilik. Pemakaian di laptop sendiri (`http://localhost:4780`) tetap jalan.

Batas penutupan: server menolak peer non-loopback, Host selain localhost, dan permintaan yang membawa header proksi (`X-Forwarded-*`, `Forwarded`, `Tailscale-User-*`). Penerus lokal yang meneruskan ke `127.0.0.1` dengan Host `localhost` tanpa header apa pun tidak bisa dibedakan dari laptop sendiri. Karena itu, selama akses ditutup, **jangan menjalankan `tailscale serve`** (atau proksi lain) ke port dashboard, dan jangan memakai `tailscale funnel`. Bila pernah dijalankan: `tailscale serve reset`.

### Uji jaringan asli (bersama pemilik)

Hanya untuk sesi uji; matikan lagi sesudahnya.

1. Pasang Tailscale di laptop dan HP, masuk dengan akun yang sama.
2. Di `.env`: isi `CREW_TAILSCALE_USERS` dengan login Tailscale pemilik (pisah koma bila lebih dari satu; daftar kosong tetap menolak semua akses dari luar laptop), lalu `CREW_TAILSCALE_OPEN=1`. Biarkan `CREW_HOST=127.0.0.1`. Mulai ulang server; log menampilkan peringatan bahwa saklar terbuka.
3. Bagikan server ke tailnet (tanpa membuka ke internet umum): `tailscale serve --bg --https=443 http://127.0.0.1:4780`.
4. Di HP buka `https://<laptop>.<tailnet>.ts.net`. Harus terbuka untuk login terdaftar.
5. Periksa penolakan: dari perangkat tailnet dengan login lain harus 403; membuka langsung `http://100.x.y.z:4780` harus gagal; `curl -H "Host: localhost" -H "X-Forwarded-For: 1.2.3.4" http://127.0.0.1:4780/api/health` di laptop harus 403. Catat juga header yang benar-benar dikirim `tailscale serve` (minimal `Tailscale-User-Login` dan Host `*.ts.net`).
6. Selesai uji: kosongkan `CREW_TAILSCALE_OPEN`, jalankan `tailscale serve reset`, mulai ulang server. Akses tetap ditutup sampai hasil uji dinyatakan lulus dan bawaan diubah lewat item backlog.

## Risiko izin otomatis A3

Izin otomatis A3 (policy) memakai pola sederhana dan TIDAK menahan semua bahaya. Terima risikonya hanya bila dipakai di laptop sendiri:

- Path POSIX absolut tidak ditahan (mis. `cat /etc/passwd`); hanya path drive-letter dan `..` yang dideteksi.
- `node -e` dan `curl -d @file https://...` tidak ditahan.
- Symlink di dalam proyek yang menunjuk ke luar tidak ditahan.

Jangan pakai A3 di mesin bersama atau server. Bila perlu, tambah pola git dengan opsi dan path POSIX absolut di `src/policy.ts` lebih dulu (temuan M2, `docs/bukti/cyber-fase1.md`).

## Perintah lain

| Perintah | Isi |
|---|---|
| `npm run dev` | server (4780) + Vite (5173) untuk pengembangan |
| `npm run seed` | data contoh ke `data/demo.db` (jalankan server dengan `CREW_DB=data/demo.db`) |
| `npm test` | tes otomatis (claude tiruan, tanpa kuota) |
| `npm run typecheck` | cek tipe |
