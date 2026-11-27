# MASALAH (area `src`)

Kodebase `src` kecil (~5.4K baris, 52 file) dan rapi: nyaris tanpa `TODO/FIXME/@ts-ignore`. Butir di bawah adalah risiko nyata, urut kira-kira menurut dampak.

## Keamanan

- `src/server.ts:444-461` (`/hook/desktop`, `/hook/:token`): rute hook tidak kena batas laju umum (`src/security.ts:101` melewatkan `/hook/`). `/hook/desktop` hanya dijaga header `X-Crew-Hook: 1` + limiter global satu kunci `'desktop'` (600/menit), sehingga satu klien lokal dapat menghabiskan jatah semua sesi. Perbaikan: token per sesi desktop atau kunci limiter per peer.
- `src/security.ts:98-100`, `:62-70`: identitas Tailscale bergantung pada header `Tailscale-User-Login` yang hanya dipercaya dari loopback. Aman bila `tailscale serve` satu-satunya proksi loopback; proses lokal lain bisa memalsukannya. `CREW_TAILSCALE_USERS` kosong = tanpa cek (`:64`); hanya `exposureError` (`:118`) yang mencegah host terbuka. Perbaikan: dokumentasikan asumsi, tolak bila ada proksi loopback lain.
- `src/security.ts:57` CSP memakai `style-src 'unsafe-inline'` (dibutuhkan kanvas peta/Mermaid). Dampak: XSS lewat style; script tetap `'self'`.
- `src/security.ts:37-38`: bila `CREW_ALLOWED_HOSTS` kosong, semua `*.ts.net` diterima. Perbaikan: wajibkan nama host tepat.
- `src/harness/index.ts:89`: hook PreToolUse memakai token hex 16 byte lewat HTTP loopback; tidak ada kedaluwarsa selain `byToken.delete` saat run berakhir (`:542`).
- `src/backlog/index.ts:127`: menjalankan `node {home}/.claude/skills/backlog/backlog.js` dengan argumen turunan item; periksa bahwa `argvOf` tak pernah meneruskan input mentah tanpa validasi (shell tidak dipakai, jadi risiko terbatas ke argumen CLI).

## Utang teknis

- `src/harness/index.ts` (636 baris), `src/conductor/backlog-flow.ts` (514), `src/server.ts` (465): file besar berisi banyak tanggung jawab. `createApp` di `server.ts` merakit semua rute dalam satu fungsi. Arah: pecah rute per domain (`src/routes/<nama>.ts`).
- `any` pada batas protokol: `src/harness/index.ts:379,421,438,449,501`, `src/harness/stream.ts:34`, `src/transcripts.ts:29`, `src/server.ts:119`. Dampak: bentuk pesan claude tak diperiksa tipe. Arah: skema zod untuk pesan stream-json.
- Penamaan `src/store/queries.ts`, `queries2.ts`, `queries3.ts` berdasarkan fase, bukan domain; sulit dicari. Arah: ganti per entitas.
- `src/harness/index.ts:~295`: `run as Run & { limitResetAt?: ... }` (cast di luar tipe `Run`). Arah: masukkan ke kontrak `src/contract/runs.ts`.
- Duplikasi `isLoopbackHost` (`src/server.ts:56`) dengan `hostnameOf`/`isLoopback` di `src/security.ts:8,26`.
- `src/teams/fullstack.fallback.json`: salinan statis tim; bisa menyimpang dari kit sebenarnya.

## Area rapuh

- `catch {}` yang menelan galat: `src/harness/index.ts:599` (token run gagal diam-diam), `:309`, `src/server.ts:66`, `src/git.ts:38`, `src/evidence/scan.ts:24`, `src/transcripts.ts:73,97`. Dampak: data token/bukti hilang tanpa jejak. Arah: log tingkat warn minimal.
- `src/harness/limits.ts:49-52`: parsing teks limit Claude dengan regex (`resets 3pm (zona)`); format berubah = jadwal lanjut jatuh ke 30 menit (`harness/index.ts:~298`).
- `src/desktop.ts:18`, `src/harness/stream.ts:52`, `src/transcripts.ts:19,39`: ekstraksi `ITEM <key>`, path `.wt`, `agentId:` dari teks/prompt bebas. Format prompt berubah = atribusi item/agent hilang.
- `src/harness/index.ts:84`: `taskkill` di Windows; di non-Windows proses anak bisa tertinggal bila `kill` hanya ke pid induk (periksa `killTreeOf`).
- `JSON.parse` tanpa validasi skema di `src/store/queries*.ts` (kolom `json`): data lama/korup meledak saat dibaca; migrasi hanya aditif (`src/store/migrations.ts:19`).
- `src/server.ts:123`: ZodError pada respons = 500; kontrak yang menyimpang baru ketahuan saat runtime.

## Performa

- `src/store/queries.ts:19-49`: baca penuh JSON per baris lalu parse; `eventsAfter` default 5000 (`src/store/index.ts:142`). Tanpa pemangkasan event, tabel `events` tumbuh terus (hanya `deleteRun` yang menghapus, `src/store/queries3.ts`).
- `src/transcripts.ts`: membaca transkrip JSONL per baris (`:62-73`) setiap sesi berakhir; transkrip besar membebani proses.
- `src/server.ts:61-67` (`openBacklog`) membaca `docs/backlog.json` sinkron untuk tiap folder yang dilist.
- Limiter `createRateLimiter` (`src/security.ts:74`) menyimpan Map per kunci tanpa pembersihan kunci tak aktif secara berkala (dibersihkan hanya saat kunci itu datang lagi).

## Dependensi

- `node:sqlite` (`src/store/index.ts:3`) masih eksperimental menurut versi Node; butuh Node yang mendukung. Pin versi Node di `package.json` `engines` (tidak terdeteksi).
- `web-push` 4.0.0 (`src/notifier/webpush.ts`) berukuran kecil perawatannya; periksa advisori berkala.

## Celah tes

- Ada ~65 file di `test/`, tetapi tidak terdeteksi tes untuk: `src/harness/limits.ts` regex waktu reset lintas zona (hanya `test/limits.test.ts`, cek kasus format baru), `src/seed.ts`, `src/kit-health.ts` jalur galat, dan pembersihan limiter `src/security.ts`.
- Tes harness memakai `test/fake-claude.mjs`; perilaku nyata CLI claude tidak diuji otomatis (hanya `spike/`).
- Tidak terdeteksi tes beban untuk SSE (`MAX_STREAMS` di `src/security.ts:86`) atau pertumbuhan tabel `events`.

_Dianalisis: 2026-11-25_
