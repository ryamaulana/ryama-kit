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

1. Pasang Tailscale di laptop dan HP, masuk dengan akun yang sama.
2. Batasi siapa yang boleh masuk: isi `CREW_TAILSCALE_USERS` di `.env` dengan login Tailscale pemilik (pisah koma bila lebih dari satu), lalu mulai ulang server. Kosong berarti semua anggota tailnet boleh. Bila daftar diisi, hanya akses lewat `tailscale serve` (langkah 3) yang diterima; membuka langsung `http://100.x.y.z:4780` dari perangkat tailnet ditolak, karena header login bisa dipalsukan di jalur itu (temuan M1). Jangan mengisi `CREW_HOST` dengan IP Tailscale sebagai pengganti `tailscale serve`.
3. Bagikan server ke tailnet (tetap tanpa membuka ke internet umum):

```
tailscale serve --bg --https=443 http://127.0.0.1:4780
```

4. Di HP buka `https://<laptop>.<tailnet>.ts.net`, pilih Tambahkan ke layar utama, lalu tekan Aktifkan pemberitahuan.

Untuk berhenti berbagi: `tailscale serve reset`. Jangan memakai `tailscale funnel` (itu membuka ke internet umum).

## Risiko izin otomatis A3

Izin otomatis A3 (policy) memakai pola sederhana dan TIDAK menahan semua bahaya. Terima risikonya hanya bila dipakai di laptop sendiri:

- Path POSIX absolut tidak ditahan (mis. `cat /etc/passwd`); hanya path drive-letter dan `..` yang dideteksi.
- `git -C . push` lolos, karena pola hanya cocok dengan `git push` tanpa opsi sebelum subcommand.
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
