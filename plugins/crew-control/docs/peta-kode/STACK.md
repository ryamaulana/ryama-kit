# STACK

Cakupan `--paths client,src/contract,src/store,src/routes`, dilengkapi manifest akar. `web/` (UI lama) masih ada di repo tetapi bukan lagi UI yang disajikan server.

## Bahasa dan runtime
- TypeScript strict, ESM (`"type": "module"`), target ES2023, `module: NodeNext` (`tsconfig.json`). Import relatif di server memakai ekstensi `.js` (mis. `../contract/index.js` di `src/routes/settings.ts`); klien juga (`./app/routes.js` di `client/src/main.tsx`).
- Node.js `>=22.13` (`engines` di `package.json`); memakai `node:sqlite` bawaan (`src/store/index.ts`) dan `--env-file-if-exists`. `@types/node` ^22.
- Server dijalankan tanpa build: `node --import tsx src/main.ts` (`tsx` ^4.23). Tipe dicek terpisah lewat `tsc`.
- Frontend: React 19.3 + TSX di `client/src`, tsconfig sendiri `client/tsconfig.json` (extends akar, `jsx: react-jsx`, lib DOM, path `@contract`).

## Package manager
- npm; lockfile `package-lock.json` (akar) dan `tests/package-lock.json` (paket e2e terpisah). Versi dependensi frontend dipatok persis (tanpa `^`), server memakai `^`.

## Framework dan pustaka kunci
| Area | Pustaka | Lokasi pakai |
|---|---|---|
| HTTP server | `fastify` ^5.12, `@fastify/static` 10.1 | `src/server.ts` (sajikan `client/dist` lewat `distDir` dari `src/main.ts:54`), plugin rute `src/routes/settings.ts` didaftarkan di `src/server.ts:144` |
| Validasi/kontrak | `zod` ^4.6 | `src/contract/*.ts` (barrel `src/contract/index.ts`, dipakai server dan klien lewat alias `@contract`) |
| DB | `node:sqlite` (`DatabaseSync`, WAL) | `src/store/index.ts`, `queries.ts`/`queries2.ts`/`queries3.ts`, `kota.ts`, `archive.ts`, migrasi berversi `PRAGMA user_version` di `src/store/migrations.ts` |
| UI | `react` 19.3.1, `react-router` 7.18, `@tanstack/react-query` 5.106, `react-markdown`+`remark-gfm`, `mermaid`, `@xyflow/react` | `client/src` (baru terpakai: `react`, `react-router`; sisanya terpasang, belum diimpor) |
| Build klien | `vite` 6.4 + `@vitejs/plugin-react` 4.7 | `client/vite.config.ts` (root `client`, alias `@contract` -> `src/contract/index.ts`, dev port 5173, proxy `/api` dan `/hook` ke 4780, output `client/dist`, `emptyOutDir`) |
| Push | `web-push` 4.0.0 | `src/notifier/webpush.ts` |
| Dev | `concurrently` | skrip `dev` |
| Tes unit | `node:test` + `tsx` | `test/*.test.ts` |
| Tes e2e | `@playwright/test` | `tests/` (paket sendiri) |

## Skrip npm (`package.json`)
- `dev`: server (`--watch`) + `vite client`. `start`: server saja. `build`: `vite build client`. `seed`: `src/seed.ts`. `test`: `node --import tsx --test test/*.test.ts`. `typecheck`: `tsc --noEmit && tsc --noEmit -p client && tsc --noEmit -p web` (TypeScript ^7.0.2). `sprites`: `node scripts/sprites/index.cjs` (folder `scripts/` tidak ada di repo saat ini).

## Konfigurasi
- `tsconfig.json` (include `src`, `test`, `web/src`; `client/src` dicek lewat `client/tsconfig.json`), `client/tsconfig.json`, `client/vite.config.ts`, `client/index.html`, `client/public/`, `.env.example`, `.claude-plugin/plugin.json`, `hooks/hooks.json`.
- Gaya klien: CSS biasa, token di `client/src/ui/styles/tokens.css`, font di `fonts.css`, reset di `base.css`.
- Linter/formatter: tidak terdeteksi (tanpa ESLint/Prettier/Biome).

## Platform
- Dev: Windows (path default `D:\01_Workspace`, `taskkill` di `src/harness/limits.ts`), butuh CLI `claude` di PATH (atau `CREW_CLAUDE_BIN`). Dev klien: buka `http://localhost:5173` (proxy ke server 4780).
- Prod: proses lokal tunggal, default `127.0.0.1:4780`, menyajikan `client/dist` (harus `npm run build` dulu; tanpa `index.html` hanya API yang jalan). Akses jarak jauh lewat `tailscale serve`. Tanpa Docker/hosting.

_Dianalisis: 2026-11-28_
