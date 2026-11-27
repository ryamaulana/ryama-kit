# ARSITEKTUR (cakupan: `src/`)

Server Node + Fastify (ESM, TypeScript via tsx) yang membungkus proses `claude` CLI. Satu proses, satu DB SQLite (`node:sqlite`), klien React di `web/` dilayani dari `web/dist`.

## Diagram

```
 Browser/PWA (web/src) --HTTP+SSE--> server.ts (Fastify, zod di batas)
 Claude Code desktop --POST /hook/desktop--> server.ts -> desktop.ts (DesktopSessions)
 claude CLI (proses anak) --POST /hook/:token--> server.ts -> Harness.hook

 server.ts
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
| Entry | baca env (zod), cek eksposur, rakit Store/Harness/FreeFlow/notifier/app, shutdown | `src/main.ts` |
| HTTP | semua rute `/api/*`, `/hook/*`, hook keamanan, error handler, static SPA | `src/server.ts` |
| Kontrak | skema zod + tipe bersama (request/response/event); sumber kebenaran API | `src/contract/*.ts` (barrel `index.ts`) |
| Harness | proses `claude`: spawn, stdin/stdout stream-json, izin (`control_request`), rule, pause/resume/stop, limit | `src/harness/index.ts`, `stream.ts`, `session.ts`, `limits.ts` |
| Conductor | admisi run, transisi status tanpa proses | `src/conductor/index.ts`, `status.ts` |
| Flow | FreeFlow (perintah sesi), BacklogFlow (alur backlog/batch/milestone) | `src/conductor/free-flow.ts`, `backlog-flow.ts` |
| Store | semua akses SQLite; tiap tulis run/pesan = event ber-`seq` | `src/store/index.ts`, `queries*.ts`, `migrations.ts`, `archive.ts`, `types.ts` |
| Read model | papan proyek, review, compare, kit-health | `src/board.ts`, `review.ts`, `compare.ts`, `kit-health.ts` |
| Desktop | sesi Claude Code desktop via hook + transkrip token | `src/desktop.ts`, `transcripts.ts` |
| Tim | katalog plugin tim dari `CREW_TEAM_DIRS`, render agent md | `src/teams/catalog.ts`, `agent-md.ts`, `fullstack.fallback.json` |
| Evidence | file bukti run (scan, baca aman) | `src/evidence/` |
| Backlog | port ke `docs/backlog.json` + CLI backlog | `src/backlog/index.ts` |
| Notifier | notifikasi + Web Push (VAPID) | `src/notifier/index.ts`, `webpush.ts` |
| Keamanan | peer/host/origin, rate limit, CSP, eksposur | `src/security.ts`, `policy.ts` |
| Proyek/git | resolusi folder proyek aman, git | `src/projects.ts`, `src/git.ts` |
| Seed | data demo (`npm run seed`) | `src/seed.ts` |

## Lapisan

contract (zod) <- store <- harness <- conductor/flow <- server. `web/` hanya bicara lewat HTTP (`web/src/app/api.ts`).

## Titik masuk

- `src/main.ts` (`npm start`/`dev`); hook plugin `hooks/hooks.json` -> `hooks/start-server.cjs` + `POST /hook/desktop`.
- Rute run: `src/server.ts:227` (`POST /api/runs`), pesan `:385`, SSE `:424`, hook agent `:459`.

## Alur data utama

1. Mulai run: `server.ts:227` -> `parse(StartRunRequestV2)` -> `resolveProject` (`projects.ts`) -> `Conductor.start` (`admit`, `conductor/index.ts:62`) -> `Harness.startRun` (`harness/index.ts:44`) -> `launch` (`:77`) spawn `claude`.
2. Output: `Harness.onLine` (`:420`) -> `onAssistant/onControlRequest/onResult` -> `Store.saveRun/addMessage` -> `emit` (`store/index.ts:31`) -> bus -> SSE klien.
3. Izin: `onControlRequest` (`harness/index.ts:449`) -> pesan "pertanyaan" -> klien `POST .../answer` (`server.ts:401`) -> `Harness.answer` (`:142`) -> rule tersimpan (`saveRule`).
4. Selesai giliran: `Harness.onTurn` diisi `FreeFlow` (`free-flow.ts:15`) -> `closeSession` setelah `graceMs`.
5. Respons selalu lewat `ok(reply, Schema, data)` (`server.ts:73`) yang memvalidasi keluaran.

## Batasan / state global

- `Harness` stateful di memori (peta `Live`); `Store.markDisconnected()` saat start menandai run sisa sesi lama.
- Callback global di Harness diisi pihak luar: `harness.onTurn` (FreeFlow), `harness.teamAgentsOf` (`server.ts:90`). Hanya satu pemasang `onTurn`.
- `Conductor` diinstansiasi di `createApp`, bukan di `main.ts`; `FreeFlow` di `main.ts`. Jangan buat FreeFlow kedua (menimpa `onTurn`).
- Tidak terdeteksi import melingkar; `Conductor` mengekspor ulang `HarnessError` sebagai `ConductorError`.
- `server.ts` besar (465 baris, semua rute di satu fungsi `createApp`).

## Anti-pola dan lakukan ini

- Jangan akses `node:sqlite` di luar `src/store/`; tambah method di `Store` + query di `queries*.ts`.
- Jangan kembalikan data mentah dari rute; definisikan skema di `src/contract/` dan pakai `ok(...)`.
- Jangan `throw new Error` untuk galat klien; pakai `HarnessError(code, pesan, status, details)`.
- Jangan spawn `claude` selain lewat `Harness`; jangan lewati `Conductor.admit` saat memulai/melanjutkan run.
- Skema DB: tambah langkah di `src/store/migrations.ts`, jangan ubah yang ada.

## Penanganan error

`HarnessError`/`EvidenceFileError`/`PathError` -> format `{error:{code,message,details}}` lewat `setErrorHandler` (`server.ts:119`). `ZodError` pada respons = 500 (bug server). 5xx: detail hanya di `console.error`.

## Lintas-modul

- Validasi: zod di batas request (`parse`, `server.ts:75`) dan respons (`ok`); env divalidasi di `main.ts:15`.
- Keamanan: hook `onRequest` (`server.ts:103`) cek peer/host/origin/content-type; `installNetworkSecurity` (`security.ts`) untuk Tailscale, rate limit, CSP. Server menolak bind `0.0.0.0`.
- Log: `console.log/error` saja; tidak ada logger terstruktur (`Fastify logger:false`).
- Auth: tanpa login; hanya pembatasan jaringan/Tailscale dan token hook per sesi (`/hook/:token`).

_Dianalisis: 2026-11-25_
