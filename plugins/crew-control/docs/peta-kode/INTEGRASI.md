# INTEGRASI

Cakupan `--paths client`; titik sambung di server dicantumkan seperlunya.

## Klien -> server (same-origin, tanpa SDK dan tanpa layanan luar langsung)
| Pemakai | Endpoint |
|---|---|
| `client/src/app/api.ts` | GET `/api/city`, `/api/buildings/:id`, `.../detail`, `.../energy`, `/api/waiting`, `/api/settings`; POST `/api/waiting/:id/answer`, `/api/waiting/:id/dismiss` |
| `client/src/app/lib/jawab.ts` | URL gambar `/api/waiting/:id/images/:n` |
| `client/src/app/hooks/useRun.ts` | GET `/api/commands`; POST `/api/buildings/:id/runs`, `.../stop`; DELETE `/api/queue/:id` |
| `client/src/app/hooks/useBuilding.ts` | DELETE `/api/buildings/:id` |
| `client/src/app/hooks/useSettings.ts` | PUT `/api/settings/energy`, POST `/api/push/test` |
| `client/src/app/hooks/usePush.ts` | POST/DELETE `/api/push/subscriptions` |
| `client/src/app/hooks/useLive.ts` | SSE `/api/live` (event `hello`, `changed`; skema `LiveEvent`; rute `src/routes/live.ts`) |

- Aset statis: `/sprites/kota-peta.json` (`client/src/app/containers/KotaContainer.tsx`), `/sprites/atlas.json` + `atlas-<skala>x.png` (`client/src/render/atlas.ts`).
- Pola endpoint baru: skema di `src/contract/`, lalu fungsi `get`/`call` + kunci `qk` di `client/src/app/api.ts` (respons di-parse zod, galat jadi `ApiFailure(status, code, message)`). `useRun.ts`, `useSettings.ts`, `usePush.ts`, dan `useBuilding.ts` punya `fetch` sendiri di luar `call`.
- Request non-GET **wajib** `Content-Type: application/json` (kirim `{}` bila tanpa isi), jika tidak server menjawab 415 (`src/server.ts`, hook `onRequest`).
- Data baru yang perlu segar langsung: pakai kunci `qk.*`, tambahkan pembatalannya di `useLive.ts`.

## Auth dan keamanan
- Tanpa login aplikasi dan tanpa token di klien. 403 pada query/mutasi TanStack menampilkan `AksesDitolakContainer` (`client/src/app/routes.tsx`).
- Server (`src/server.ts`, `src/security.ts`): cek alamat peer, Host, Origin, `sec-fetch-site`; daftar login Tailscale (header `Tailscale-User-Login`); batas laju; CSP (`installNetworkSecurity`). `src/main.ts` menolak host `0.0.0.0`/`::`.
- Endpoint push divalidasi allowlist `isAllowedPushEndpoint` (`src/server.ts`).

## Penyimpanan di peramban
- `localStorage` dan `sessionStorage`: posisi kamera kota (`client/src/app/lib/kamera-simpan.ts`, akses dibungkus try).
- Cache data: hanya TanStack Query di memori. `client/public/sw.js` tidak meng-cache aset (bukan offline).
- IndexedDB: tidak terdeteksi.

## Web Push
- Daftar SW di `client/src/main.tsx` (`/sw.js`). Kunci publik VAPID dari `GET /api/settings` (`pushPublicKey`), dipakai di `usePush.ts`.
- `client/public/sw.js`: menangani `push` (termasuk `resolve` untuk menutup notifikasi lewat `tag`) dan `notificationclick` (buka `/tunggu#<id>`).
- Pengirim: `src/notifier/webpush.ts` (`web-push`; `vapid.json` dibuat otomatis di folder yang sama dengan DB), loop di `src/notifier/index.ts`. Uji kirim: `src/routes/push.ts`.

## Layanan luar di sisi server
- CLI `claude`: di-spawn `src/harness/index.ts` (`-p`, stream-json, `--permission-prompt-tool stdio`, `--settings` berisi hook HTTP). Auth ditangani CLI.
- Hook Claude Code -> `POST /hook/desktop` (`hooks/hooks.json`, header `X-Crew-Hook: 1`) dan `POST /hook/:token` (run harness), rute di `src/routes/hook.ts`. `hooks/start-server.cjs` menyalakan server saat SessionStart.
- Tailscale (`tailscale serve`), git lokal (`src/git.ts`), CLI backlog kit Fullstack (`backlogCfg` di `src/server.ts`).

## Penyimpanan di server
- SQLite `node:sqlite` (`src/store/`). Lokasi diatur `src/paths.ts`: `CREW_DB`, atau `crew.db` di `CREW_DATA_HOME` (default `~/.claude/crew-control`).
- Transkrip dibaca dari `~/.claude/projects` (`src/transcripts.ts`).

## Logging
- Klien: hanya `console.warn` saat daftar SW gagal (`client/src/main.tsx`). Pelacak galat/analitik: tidak terdeteksi.
- Server: `console.log/error`; Fastify `logger: false` (`src/server.ts`). Bila dinyalakan hook, log ke `server.log` di folder data (`hooks/start-server.cjs`).

## CI/hosting
- CI: tidak terdeteksi. Hosting: `client/dist` disajikan server lokal (`src/server.ts`).
- Webhook dari layanan luar: tidak terdeteksi.

## Env var
- Klien: tidak ada.
- Server (semua opsional; sebagian besar divalidasi zod di `src/main.ts`): `CREW_PORT`, `CREW_HOST`, `CREW_WORK_ROOT`, `CREW_DB`, `CREW_DATA_HOME`, `CREW_DEFAULT_MODEL`, `CREW_MAX_RUNS`, `CREW_CLAUDE_BIN`, `CREW_TEAM_DIRS`, `CREW_ALLOWED_HOSTS`, `CREW_ALLOWED_ORIGINS`, `CREW_TAILSCALE_USERS`, `CREW_VAPID_SUBJECT`.
- E2E: `E2E_PORT` (default 4791), `E2E_ROOT`, `E2E_NO_BUILD` (`tests/playwright.config.ts`).
- Contoh nama di `.env.example`; `.env` ADA (tidak dibaca).

_Dianalisis: 2026-11-30_
