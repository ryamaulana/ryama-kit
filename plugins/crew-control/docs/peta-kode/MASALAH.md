# MASALAH

Dua bagian: (1) area `client`, `src/contract`, `src/store`, `src/routes` (dianalisis ulang 2026-11-28); (2) area `src` lain, dibawa dari analisis 2026-11-25 dan tidak diperiksa ulang. Tidak ada `TODO/FIXME/HACK/@ts-ignore` di area (1).

## 1. Area client, contract, store, routes

### Celah fungsional (klien baru tracer)

- `client/src/app/routes.tsx:4-8`: hanya satu rute (`/pengaturan` -> `client/src/app/tracer/PengaturanTracer.tsx`); semua path lain di-redirect ke sana. Dampak: UI sungguhan belum ada; `web/` (UI lama) masih terpisah dan `npm run typecheck` memeriksa keduanya. Arah: ganti tracer dengan container nyata, tambah rute di `routes.tsx`.
- `client/src/app/api.ts:9-20`: hanya `get` + `getSettings`; belum ada helper POST/PUT/DELETE, dan tidak ada abort/timeout pada `fetch`. Arah: tambah `send()` dengan pola `ApiFailure` yang sama sebelum fitur tulis dibuat.
- `client/src/app/tracer/PengaturanTracer.tsx:10-12`: `useEffect(load, [])` tanpa pembatalan; setState setelah unmount/balapan. Tracer dibuang nanti, jangan ditiru; pakai `@tanstack/react-query` (sudah dependensi).
- `src/routes/settings.ts:1`: hanya `GET /api/settings`; PUT energi belum ada, padahal `Store.getEnergyThresholds` (`src/store/index.ts:100`) membaca kunci `energy.*` dari tabel `settings`. Tak ada jalur tulis tervalidasi.

### Kerapuhan arsitektur

- `src/routes/settings.ts:5`: `import { ok } from '../server.js'` melingkar dengan `src/server.ts:29,144`. Aman sekarang karena `ok` hanya dipakai saat request; setiap plugin rute baru yang meniru pola ini mewarisi risiko (impor di tingkat modul bisa undefined). Arah: pindahkan `ok`/`err` (`src/server.ts:74`) ke modul netral mis. `src/routes/reply.ts`.
- `src/server.ts:124`: `ZodError` saat `schema.parse` respons = 500 `internal_error`. Kontrak menyimpang baru ketahuan di runtime; dan `ok()` mem-parse tiap respons (biaya CPU pada daftar besar, mis. `runArchive`).
- `client/vite.config.ts:11` dan `client/tsconfig.json:4`: alias `@contract` ke `src/contract/index.ts` ditulis dua kali (Vite + tsconfig); salah satu berubah tanpa yang lain = build/typecheck pecah. Klien mengimpor zod runtime dari kontrak, jadi perubahan kontrak langsung memengaruhi bundel.
- `client/vite.config.ts:6,10`: proksi dev dikunci ke `http://127.0.0.1:4780`; port server lain = klien dev gagal diam-diam.
- `src/contract/errors.ts:6-14`: `ERROR_STATUS` 44 kode ditulis tangan; `test/contract-tunggu-kendali.test.ts` mengunci jumlahnya, jadi tambah kode wajib sinkron dengan tes dan dokumen ARCHITECTURE. `src/contract/common.ts:5` berkomentar "limit_paused dan ready_review ... belum dipakai server" padahal `Store.markDisconnected` (`src/store/index.ts:199`) memakainya: komentar usang.

### Store (`src/store`)

- `src/store/queries.ts:19-63`, `queries2.ts:28,31,62`, `queries3.ts:29,50`: `JSON.parse` kolom `json`/`files`/`keys`/`item_keys` tanpa validasi skema dan `as Row[]` (`Record<string, any>`: `queries2.ts:6`, `queries3.ts:6`, `kota.ts:5`). Baris korup/lama meledak saat dibaca, dan salah nama kolom tidak tertangkap tipe. Arah: parse hasil dengan skema `src/contract/*` di batas baca.
- `src/store/queries.ts`, `queries2.ts`, `queries3.ts`: dinamai menurut fase, bukan domain; `queries3.ts:1` mengaku "Fase 1 bagian 2" dan memuat bukti+aktivitas+aturan+push+notifikasi+pengaturan+kesehatan+riwayat, dan `selectEvidenceById` terselip di akhir (`:119`). Arah: pecah per entitas.
- `src/store/migrations.ts`: hanya maju (v1-v5), tanpa tes migrasi dari DB v1-v4 asli yang ditemukan (hanya `test/store*.test.ts`). Blok v<2/v<3/v<4 memakai `BEGIN/COMMIT` tanpa `ROLLBACK` bila gagal di tengah (`:21,48,72`); kegagalan meninggalkan transaksi terbuka pada koneksi. Blok v<5 sudah idempoten (`addCol`), blok lain tidak. Arah: bungkus tiap blok dalam try/catch + ROLLBACK.
- `src/store/index.ts:157`: `runArchive` memuat semua event run (`eventsAfter(runId, 0, MAX_SAFE_INTEGER)`) ke memori; run panjang = respons dan memori besar. `eventsAfter` default 5000 (`:170`); `replayAndSubscribe` (`:175`) membaca semua halaman sinkron di event loop.
- `src/store/index.ts:30` `setMaxListeners(100)` pada satu bus untuk semua run + `ALL`; langganan SSE bocor (lupa panggil fungsi lepas) hanya memicu peringatan di batas itu. Tabel `events` tidak pernah dipangkas kecuali `deleteRun` (`src/store/queries3.ts:96`).
- `src/store/index.ts:195-214` `markDisconnected`: `listRuns(undefined, 100000)` lalu `saveRun` per run tanpa transaksi; banyak run = banyak tulis WAL dan event pada start.
- `src/store/queries3.ts:84-85` (`searchRuns`): `LIKE '%q%'` pada `title` dan `json_extract(json,'$.prompt')` = pindai penuh tabel `runs`; lambat untuk riwayat besar. Indeks tak membantu.
- `src/store/queries3.ts:76,106` `EFF_STATUS` memakai `json_extract` per baris; filter status tak bisa memakai indeks `runs_status`.
- `src/store/kota.ts:20-25` `assignPlot`: baca-lalu-tulis tanpa transaksi; dua pemanggil bersamaan bisa berebut nomor (dilindungi indeks UNIQUE `projects_plot`, tapi yang kalah melempar galat mentah, bukan dicoba ulang).
- `src/store/queries3.ts:34-37` `upsertPushSub`: hanya cek prefiks `https://` (tanpa daftar host push resmi); SSRF terbatas karena `src/notifier/webpush.ts` mengirim ke endpoint itu. Arah: validasi host.
- `src/store/queries3.ts:54-59` `upsertNotification`: cek-lalu-sisip tidak atomik (`isNew` dari SELECT terpisah); sinkron satu proses, aman selama Node single-thread.

### Celah tes

- Tidak ada tes untuk `client/src` (`test/` hanya berjalan lewat `node --test test/*.test.ts` di `package.json:12`; `tests/e2e` Playwright terpisah dan belum diperiksa isinya untuk klien baru). `api.ts` (percabangan `ApiFailure` network/unknown) tidak teruji.
- `src/routes/settings.ts` diuji lewat `test/settings-api.test.ts`; tidak terdeteksi tes untuk `energy.*` bernilai non-numerik di `getEnergyThresholds` (jatuh ke bawaan, `src/store/index.ts:101`).
- Tidak terdeteksi tes migrasi lintas versi, `searchRuns` dengan karakter escape, atau `assignPlot` konkuren.

### Dependensi

- `node:sqlite` (`src/store/index.ts:3`) eksperimental; `engines` Node tidak terdeteksi di `package.json`. Perintah `dev`/`start` memakai `--import tsx` (TS dijalankan tanpa build di produksi).
- `client/dist` diabaikan git (commit `f63ee4a`); server menyajikannya, jadi `npm run build` wajib sebelum `start` di lingkungan baru.

## 2. Area `src` lain (analisis 2026-11-25, tidak diperiksa ulang)

- Keamanan: `src/server.ts:444-461` rute `/hook/*` lepas dari batas laju umum (`src/security.ts:101`), limiter `'desktop'` satu kunci; `src/security.ts:98-100,62-70` identitas Tailscale dari header loopback, `CREW_TAILSCALE_USERS` kosong = tanpa cek; `src/security.ts:57` CSP `style-src 'unsafe-inline'`; `src/security.ts:37-38` semua `*.ts.net` diterima bila `CREW_ALLOWED_HOSTS` kosong; `src/harness/index.ts:89,542` token hook hex 16 byte tanpa kedaluwarsa; `src/backlog/index.ts:127` memanggil `backlog.js` dengan argumen turunan item.
- Utang: `src/harness/index.ts` (636 baris), `src/conductor/backlog-flow.ts` (514), `src/server.ts` (465, `createApp` merakit semua rute; arahkan rute baru ke `src/routes/<nama>.ts`); `any` di batas protokol (`src/harness/index.ts:379,421,438,449,501`, `src/harness/stream.ts:34`, `src/transcripts.ts:29`, `src/server.ts:119`); duplikasi `isLoopbackHost` (`src/server.ts:56`) vs `src/security.ts:8,26`; `src/teams/fullstack.fallback.json` bisa menyimpang.
- Rapuh: `catch {}` menelan galat (`src/harness/index.ts:309,599`, `src/server.ts:66`, `src/git.ts:38`, `src/evidence/scan.ts:24`, `src/transcripts.ts:73,97`); regex limit di `src/harness/limits.ts:49-52`; ekstraksi dari teks bebas (`src/desktop.ts:18`, `src/harness/stream.ts:52`, `src/transcripts.ts:19,39`); `taskkill` Windows di `src/harness/index.ts:84`.
- Performa: `src/transcripts.ts:62-73` baca JSONL per baris; `src/server.ts:61-67` baca `docs/backlog.json` sinkron; limiter `src/security.ts:74` tak membersihkan kunci tak aktif.
- Celah tes: `src/seed.ts`, jalur galat `src/kit-health.ts`, pembersihan limiter, CLI claude nyata (hanya `test/fake-claude.mjs`), beban SSE (`MAX_STREAMS` `src/security.ts:86`).

_Dianalisis: 2026-11-28_
