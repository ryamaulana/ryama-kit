# STACK

Cakupan `--paths src` (server), dilengkapi manifest akar dan `web/`.

## Bahasa dan runtime
- TypeScript strict, ESM (`"type": "module"`), target ES2023, `module: NodeNext` (`tsconfig.json`). Import relatif di server memakai ekstensi `.js` (mis. `./contract/index.js`).
- Node.js dengan `node:sqlite` bawaan (dipakai di `src/store/*`) dan `--env-file-if-exists`; `@types/node` ^22. Versi Node minimum tidak dideklarasikan (tidak ada `engines`/`.nvmrc`).
- Server dijalankan tanpa build: `node --import tsx src/main.ts` (`tsx` ^4.23). Tipe dicek terpisah lewat `tsc`.
- Frontend: React 19.3 + TSX (`web/src`), tsconfig sendiri `web/tsconfig.json`.

## Package manager
- npm; lockfile `package-lock.json` (akar) dan `tests/package-lock.json` (paket e2e terpisah).

## Framework dan pustaka kunci
| Area | Pustaka | Lokasi pakai |
|---|---|---|
| HTTP server | `fastify` ^5.12, `@fastify/static` | `src/server.ts` (sajikan `web/dist`, fallback SPA) |
| Validasi | `zod` ^4.6 | `src/contract/*.ts` (kontrak bersama server+web, alias `@contract`), `src/main.ts` (parse env) |
| DB | `node:sqlite` (mode WAL) | `src/store/index.ts`, `queries*.ts`, `migrations.ts` |
| Push | `web-push` 4.0.0 | `src/notifier/webpush.ts` |
| UI | `react`, `react-router` 7, `@tanstack/react-query`, `react-markdown`+`remark-gfm`, `mermaid`, `@xyflow/react` | `web/src` |
| Build web | `vite` 6.4 + `@vitejs/plugin-react` | `web/vite.config.ts` (alias `@contract` -> `src/contract/index.ts`, proxy `/api` dan `/hook` ke 4780, output `web/dist`) |
| Dev | `concurrently` | skrip `dev` |
| Tes unit | `node:test` + `tsx` | `test/*.test.ts` |
| Tes e2e | `@playwright/test` ^1.64 | `tests/` (paket sendiri), `tests/playwright.config.ts` |

## Skrip npm (`package.json`)
- `dev`: server (watch) + `vite web` bersamaan. `start`: server saja. `build`: `vite build web`. `seed`: `src/seed.ts`. `test`: `node --import tsx --test test/*.test.ts`. `typecheck`: `tsc --noEmit && tsc --noEmit -p web` (TypeScript ^7.0.2).

## Konfigurasi
- `tsconfig.json` (include `src`, `test`, `web/src`), `web/tsconfig.json`, `web/vite.config.ts`, `.env.example` (daftar var, semua opsional), `.claude-plugin/plugin.json`, `hooks/hooks.json`.
- Linter/formatter: tidak terdeteksi (tanpa ESLint/Prettier/Biome).

## Platform
- Dev: Windows (path default `D:\01_Workspace`, `taskkill` untuk menghentikan proses di `src/harness/limits.ts:84`), butuh CLI `claude` terpasang di PATH (atau `CREW_CLAUDE_BIN`).
- Prod: proses lokal tunggal di laptop, default `127.0.0.1:4780`; akses jarak jauh lewat `tailscale serve`. Tidak ada Docker/hosting.

_Dianalisis: 2026-11-25_
