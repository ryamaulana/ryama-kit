# ARSITEKTUR (cakupan: `src/`, `client/`)

Server Node + Fastify (ESM, TypeScript via tsx) yang membungkus proses `claude` CLI. Satu proses, satu DB SQLite (`node:sqlite`), klien React di `client/` (Vite) dilayani dari `client/dist`. Klien baru sedang dibangun bertahap (baru satu rute: Pengaturan); `web/` adalah klien lama (hanya sisa `web/dist`, `web/index.html`, tidak ada `web/src` terlacak).

## Diagram

```
 Browser/PWA (client/src) --HTTP+SSE--> server.ts (Fastify, zod di batas)
 Claude Code desktop --POST /hook/desktop--> server.ts -> desktop.ts (DesktopSessions)
 claude CLI (proses anak) --POST /hook/:token--> server.ts -> Harness.hook

 server.ts
   |-- routes/*.ts (plugin Fastify per topik; baru settings.ts)  -> Store
   |-- Conductor (admisi: 1 run/proyek, kapasitas CREW_MAX_RUNS)  -> Harness
   |-- BacklogFlow (batch/milestone/review)  -> Conductor, Harness, backlog/ (port CLI)
   |-- FreeFlow (prompt bebas, "giliran selesai = run selesai") -> Harness
   |-- catalog (teams/) , board/review/compare/kit-health (read model dari Store)
 Harness (spawn claude, stream JSON, izin/rule, limit) -> Store
 Store (SQLite + EventEmitter bus) -> SSE /api/runs/:id/events, notifier/ (Web Push)
```

## Komponen

| Komponen | Tanggung jawab | Path |
|---|---|---|
| Entry | baca env (zod), cek eksposur, rakit Store/Harness/FreeFlow/notifier/app; `distDir` = `client/dist` (`main.ts:54`) | `src/main.ts` |
| HTTP | rute `/api/*`, `/hook/*`, hook keamanan, error handler, static SPA + fallback `index.html` | `src/server.ts` |
| Rute modular | plugin `FastifyPluginAsync<Opsi>` per topik, didaftarkan di `createApp` (`server.ts:144`) | `src/routes/settings.ts` |
| Kontrak | skema zod + tipe bersama (request/response/event); sumber kebenaran API; dipakai server dan klien | `src/contract/*.ts` (barrel `index.ts`) |
| Klien | SPA Vite + React 19 Router; `@contract` -> `src/contract/index.ts` | `client/src/main.tsx`, `app/routes.tsx`, `app/api.ts`, `app/tracer/` |
| Harness | proses `claude`: spawn, stream-json, izin, rule, pause/resume/stop, limit | `src/harness/*` |
| Conductor/Flow | admisi run; FreeFlow, BacklogFlow | `src/conductor/*` |
| Store | semua akses SQLite; tiap tulis run/pesan = event ber-`seq` | `src/store/index.ts`, `queries*.ts`, `kota.ts`, `migrations.ts`, `archive.ts`, `types.ts` |
| Read model | papan, review, compare, kit-health | `src/board.ts`, `review.ts`, `compare.ts`, `kit-health.ts` |
| Lain | desktop, tim, evidence, backlog, notifier, keamanan, proyek/git, seed | `src/desktop.ts`, `teams/`, `evidence/`, `backlog/`, `notifier/`, `security.ts`, `policy.ts`, `projects.ts`, `git.ts`, `seed.ts` |

## Lapisan

`contract` (zod) <- `store` <- `harness` <- `conductor/flow` <- `routes` + `server`. Klien hanya bicara lewat HTTP (`client/src/app/api.ts`) dan hanya mengimpor `@contract` (tipe + skema), tidak pernah `src/store`.

### Kontrak (`src/contract/`)

- Per topik satu file: `runs`, `messages` (152 baris, terbesar), `teams`, `projects`, `review`, `evidence`, `hooks`, `health`, `push`, `city` (kota/gedung), `energy`, `waiting` (antrean "butuh kamu"), `commands`, `live` (event SSE `changed|hello`), `settings`, `errors`, `constants`, `common`.
- `errors.ts`: `ERROR_STATUS` = peta kode galat -> status HTTP (44 kode; dijaga contract test); `ApiError` = bentuk `{error:{code,message,details?}}`. Kode baru: tambah ke `ERROR_STATUS`, perbarui tes kontrak.
- Skema memakai `.strict()`; tipe diekspor dengan nama sama dengan skema (`export const Settings` + `export type Settings`).
- Pola hindari impor melingkar antar-kontrak: `energy.ts` menerima skema `run` sebagai parameter (`makeEnergyReport(run)`), `waiting.ts` mengimpor `Question` dari `messages.ts` satu arah.

### Store (`src/store/`)

- `index.ts` kelas `Store` (219 baris): fasad + bus event; query dipecah `queries.ts`/`queries2.ts`/`queries3.ts`; tabel kota (petak, penghuni, tamu, celah, antrean) di `kota.ts` (fungsi murni menerima `DatabaseSync`, dipanggil `import * as k` di `index.ts:12`).
- `migrations.ts` langkah skema berurutan; `types.ts` tipe baris (`ResidentRow`, `GuestVisitRow`, `RunGapRow`, `RunQueueRow`, `ProjectCity`); `archive.ts` pengarsipan.
- Pola baris: SQL snake_case di-map manual ke camelCase di tiap fungsi (`kota.ts:36`).

### Klien (`client/`)

- Titik masuk `client/index.html` -> `src/main.tsx` -> `BrowserRouter` + `AppRoutes` (`app/routes.tsx`): `/pengaturan` -> `PengaturanTracer`; `*` -> redirect `/pengaturan`.
- `app/api.ts`: `get(url, schema)` -> `fetch` -> `schema.parse` (respons divalidasi zod); galat jaringan = `ApiFailure(0,'network')`, galat server di-parse `ApiError` -> `ApiFailure(status, code, message)`. Fungsi API baru: `export const getX = () => get('/api/x', X)`.
- `app/tracer/PengaturanTracer.tsx` bersifat sementara (komentar: dibuang saat container Pengaturan sungguhan dibuat). State lokal `useState` + `useEffect`; belum ada hooks/containers/lib.
- Gaya: `ui/styles/{tokens,fonts,base}.css` diimpor di `main.tsx`; font di `client/public/font/`.
- Dev: Vite port 5173 memproksi `/api` dan `/hook` ke `127.0.0.1:4780` (`client/vite.config.ts`). Build -> `client/dist` (generate).

## Titik masuk

- `src/main.ts` (`npm start`/`dev`); hook plugin `hooks/hooks.json` -> `hooks/start-server.cjs` + `POST /hook/desktop`.
- Rute: `POST /api/runs` `src/server.ts:227`, pesan `:385`, SSE `:424`, hook agent `:459`; `GET /api/health` `:143`; `GET /api/settings` `src/routes/settings.ts:10`.
- Klien: `client/src/main.tsx`.

## Alur data utama

1. Mulai run: `server.ts:227` -> `parse(StartRunRequestV2)` -> `resolveProject` -> `Conductor.start` (`conductor/index.ts:62`) -> `Harness.startRun` (`harness/index.ts:44`) -> `launch` spawn `claude`.
2. Output: `Harness.onLine` -> `Store.saveRun/addMessage` -> `emit` (`store/index.ts:31`) -> bus -> SSE klien.
3. Izin: `onControlRequest` -> pesan "pertanyaan" -> klien `POST .../answer` -> `Harness.answer` -> `saveRule`.
4. Selesai giliran: `Harness.onTurn` diisi `FreeFlow` -> `closeSession` setelah `graceMs`.
5. Pengaturan (pola rute modular): klien `getSettings` (`client/src/app/api.ts:20`) -> `GET /api/settings` (`routes/settings.ts:10`) -> `store.getEnergyThresholds()` (`store/index.ts:100`) + `ENERGY_DEFAULTS` + `maxRuns` -> `ok(reply, Settings, ...)` -> klien `Settings.parse`.
6. Respons selalu lewat `ok(reply, Schema, data)` (`server.ts:74`) yang memvalidasi keluaran.

## Batasan / state global

- `Harness` stateful di memori (peta `Live`); `Store.markDisconnected()` saat start.
- Callback global Harness: `harness.onTurn` (FreeFlow, hanya satu pemasang), `harness.teamAgentsOf` (`server.ts:90`). Jangan buat FreeFlow kedua.
- `Conductor` dibuat di `createApp`, `FreeFlow` di `main.ts`.
- Import melingkar yang disengaja: `src/routes/settings.ts` mengimpor `ok` dari `../server.js`, sedangkan `server.ts:29` mengimpor `settingsRoutes`. Aman karena `ok` hanya dipakai saat request. Rute baru bisa meniru; jangan memakai `ok` di level modul. Lebih bersih: pindahkan `ok`/`parse`/`err` ke modul helper bersama bila rute bertambah.
- `server.ts` masih besar (467 baris, mayoritas rute di `createApp`); rute baru ke `src/routes/`.
- `ErrorCode` pada `ERROR_STATUS` harus selaras dengan `err(...)` di server.
- Tipe klien menempel ke `src/contract/index.ts` lewat alias `@contract` (Vite `resolve.alias` + `client/tsconfig.json` paths); modul kontrak tidak boleh mengimpor `node:*`.

## Anti-pola dan lakukan ini

- Jangan akses `node:sqlite` di luar `src/store/`; tambah method di `Store` + query di `queries*.ts`/`kota.ts`.
- Jangan kembalikan data mentah dari rute; definisikan skema di `src/contract/` dan pakai `ok(...)`.
- Jangan `fetch` mentah di komponen klien; tambah fungsi di `client/src/app/api.ts` yang di-parse skema `@contract`.
- Jangan duplikasi tipe API di klien; impor dari `@contract`.
- Jangan `throw new Error` untuk galat klien; pakai `HarnessError(code, pesan, status, details)`.
- Jangan spawn `claude` selain lewat `Harness`; jangan lewati `Conductor.admit`.
- Skema DB: tambah langkah di `src/store/migrations.ts`, jangan ubah yang ada.

## Penanganan error

- Server: `HarnessError`/`EvidenceFileError`/`PathError` -> `{error:{code,message,details}}` lewat `setErrorHandler` (`server.ts:120`). `ZodError` = 500 (bug server). 5xx: detail hanya `console.error`. Rute tak dikenal -> 404 `not_found`; GET non-`/api|/hook` tanpa ekstensi -> `index.html` (SPA fallback, `server.ts:130`).
- Klien: `ApiFailure` (`client/src/app/api.ts:5`); komponen menampilkan `e.message` dengan `role="alert"` dan tombol "Coba lagi" (`PengaturanTracer.tsx`).

## Lintas-modul

- Validasi: zod di batas request (`parse`) dan respons (`ok`); klien memvalidasi respons dengan skema yang sama; env di `main.ts:15`.
- Keamanan: hook `onRequest` (`server.ts:103`), `installNetworkSecurity` (`security.ts`); server menolak bind `0.0.0.0`.
- Log: `console.log/error` saja (`Fastify logger:false`); klien tanpa logger.
- Auth: tanpa login; pembatasan jaringan/Tailscale + token hook per sesi (`/hook/:token`).

_Dianalisis: 2026-11-28_
