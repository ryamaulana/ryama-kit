# INTEGRASI

## Layanan luar
- **CLI `claude` (Claude Code)**: integrasi utama, bukan SDK. `src/harness/index.ts:99` men-spawn `claude -p --input-format stream-json --output-format stream-json --verbose --permission-prompt-tool stdio --settings <json>` (argumen di `:93-97`, `--resume`/`--session-id`, `--model`). Parser stream di `src/harness/stream.ts`, sesi di `src/harness/session.ts`, deteksi limit/jadwal di `src/harness/limits.ts`. Auth ditangani CLI sendiri; server tidak memegang API key.
- **Hook Claude Code -> server**: `hooks/hooks.json` mengirim HTTP POST ke `http://127.0.0.1:4780/hook/desktop` (header `X-Crew-Hook: 1`) untuk SessionStart, UserPromptSubmit, Pre/PostToolUse, PermissionRequest (timeout 3600 dtk), SubagentStart/Stop, Stop, SessionEnd. `hooks/start-server.cjs` menyalakan server saat SessionStart. Rute: `src/server.ts:444` (`/hook/desktop`), `:459` (`/hook/:token`, hook run harness; kontrak `src/contract/hooks.ts`).
- **Web Push (VAPID)**: `web-push` di `src/notifier/webpush.ts`; kunci dibuat otomatis di `data/vapid.json`. Pengirim dijalankan `src/notifier/index.ts`.
- **Tailscale**: `tailscale serve` memproksi ke localhost; server memercayai header `Tailscale-User-Login` hanya dari loopback (`src/security.ts:89-121`, `src/server.ts:54-55,446`).
- **Git lokal**: `src/git.ts` (via `node:child_process`), tanpa remote API.
- Tidak terdeteksi: API cloud/SDK pihak ketiga lain, webhook masuk dari layanan luar.

## Penyimpanan
- SQLite lewat `node:sqlite`, WAL, migrasi `PRAGMA user_version` (`src/store/migrations.ts`): file `CREW_DB` (default `data/crew.db`); skema `src/store/migrations.ts`, query `src/store/queries*.ts`, arsip `src/store/archive.ts`. File lain di `data/`: `demo.db`, `real-test.db`, `server.log`, `vapid.json` (semua di-gitignore).
- Transkrip sesi Claude dibaca dari `~/.claude/projects` (`src/transcripts.ts`, `transcriptRoot`).
- Definisi tim dibaca dari `CREW_TEAM_DIRS` (default folder induk `plugins/`): `src/teams/catalog.ts`, `agent-md.ts`, cadangan `src/teams/fullstack.fallback.json`.
- Cache: tidak terdeteksi.

## Auth dan keamanan jaringan
- Klien (`client/src/app/api.ts`) memanggil `/api/*` same-origin lewat `fetch`, mem-parse respons dengan skema `@contract`; di dev lewat proxy Vite. Rute REST terbaru: `GET /api/settings` (`src/routes/settings.ts`).
- Tanpa login aplikasi. Perlindungan: bind host (tolak `0.0.0.0`/`::`, `src/main.ts:30`), daftar login Tailscale (`CREW_TAILSCALE_USERS`), allowlist host/origin, batas laju, CSP (`installNetworkSecurity` di `src/security.ts`).

## Logging
- `console.log/error` ke stdout; `data/server.log` (pengalihan manual). Fastify logger: lihat `src/server.ts`. Tanpa layanan log eksternal.

## CI/hosting
- Tidak terdeteksi (tanpa `.github/workflows`). Tes e2e lokal: `tests/playwright.config.ts` (port `E2E_PORT` 4791).

## Env var (semua opsional, divalidasi zod di `src/main.ts:15-28`; contoh di `.env.example`)
`CREW_PORT`, `CREW_HOST`, `CREW_WORK_ROOT`, `CREW_DB`, `CREW_DEFAULT_MODEL`, `CREW_MAX_RUNS` (1-3), `CREW_CLAUDE_BIN`, `CREW_TEAM_DIRS`, `CREW_ALLOWED_HOSTS`, `CREW_ALLOWED_ORIGINS`, `CREW_TAILSCALE_USERS`, `CREW_VAPID_SUBJECT`. Hanya e2e: `E2E_PORT`, `E2E_ROOT`, `E2E_NO_BUILD`. File `.env` ADA (tidak dibaca).

_Dianalisis: 2026-11-28_
