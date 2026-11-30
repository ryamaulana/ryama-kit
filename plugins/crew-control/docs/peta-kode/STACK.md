# STACK

Cakupan `--paths client`, dilengkapi manifest dan config akar. UI satu-satunya ada di `client/` (folder `web/` tidak ada).

## Bahasa dan runtime
- TypeScript strict, ESM (`"type": "module"` di `package.json`), target ES2023, `module`/`moduleResolution: NodeNext` (`tsconfig.json`). Klien mewarisi ini, jadi import relatif **wajib berekstensi `.js`** (mis. `./app/routes.js` di `client/src/main.tsx`). CSS diimpor langsung (`./ui/styles/tokens.css`).
- `client/tsconfig.json`: extends akar, `jsx: react-jsx`, lib `DOM` + `DOM.Iterable`, types `vite/client`, path `@contract` -> `../src/contract/index.ts`.
- Node `>=22.13` (`engines` di `package.json`; `.nvmrc` = 22.13.0). Server memakai `node:sqlite` (`src/store/index.ts`) dan jalan tanpa build lewat `tsx` (`src/main.ts`).

## Package manager
- npm. Lockfile `package-lock.json` (akar, klien + server satu paket) dan `tests/package-lock.json` (paket e2e `crew-e2e`).
- `client/` tidak punya `package.json`; dependensi klien ditambah di `package.json` akar. Pustaka frontend dipatok persis (tanpa `^`).

## Framework dan pustaka kunci
| Area | Pustaka | Lokasi pakai |
|---|---|---|
| UI | `react`, `react-dom` 19.3.1 | `client/src/main.tsx`, `client/src/ui/` |
| Routing | `react-router` 7.18.5 (`BrowserRouter`) | `client/src/main.tsx`, daftar rute di `client/src/app/routes.tsx` |
| Data server | `@tanstack/react-query` 5.106.0 | `QueryClient` di `client/src/app/routes.tsx`, kunci `qk` di `client/src/app/api.ts`, hook di `client/src/app/hooks/` |
| Validasi/kontrak | `zod` ^4.6 | `src/contract/index.ts` lewat alias `@contract` (`client/src/app/api.ts`) |
| Grafis | Canvas buatan sendiri, tanpa pustaka | `client/src/render/` (`scene.ts`, `room.ts`, `iso.ts`, `camera.ts`, `loop.ts`, `atlas.ts`) |
| HTTP server | `fastify` ^5.12, `@fastify/static` 10.1.10 | `src/server.ts` (menyajikan `client/dist`) |
| Push | `web-push` 4.0.0 | `src/notifier/webpush.ts` |
| Build | `vite` 6.4.5, `@vitejs/plugin-react` 4.7.0 | `client/vite.config.ts` |
| Tipe | `typescript` ^7.0.2 | skrip `typecheck` |
| Dev | `concurrently` 10.0.6 | skrip `dev` |
| Tes unit | `node:test` + `tsx` | `test/*.test.ts` (klien: `test/client-*.test.ts`, `test/render-*.test.ts`, mengimpor `../client/src/...`) |
| Tes e2e | `@playwright/test` ^1.64 | `tests/playwright.config.ts`; `tests/e2e/` hanya berisi `helpers.ts` dan `server.ts`, tanpa file spec |

## Skrip npm (`package.json`)
- `dev`: server (`--watch`) + `vite client`. `start`: server saja. `build`: `vite build client`. `seed`: `src/seed.ts`.
- `test`: `node --import tsx --test test/*.test.ts`. `typecheck`: `tsc --noEmit && tsc --noEmit -p client`.
- `sprites`: `scripts/sprites/index.cjs` (CommonJS, hanya modul bawaan Node). Membaca `docs/design-tokens.css`, menulis ke `client/public/sprites/`.

## Konfigurasi
- `client/vite.config.ts`: root `client`, `base: '/'`, alias `@contract`, dev port 5173, proxy `/api` dan `/hook` ke `http://127.0.0.1:4780`, output `client/dist` (`emptyOutDir`). Alamat proxy ditulis tetap, tidak mengikuti `CREW_PORT`.
- `client/index.html` (entry `/src/main.tsx`), `client/public/manifest.webmanifest` + `client/public/sw.js` + `client/public/icons/` (PWA, tanpa plugin Vite PWA).
- Gaya: CSS biasa. Token `client/src/ui/styles/tokens.css`, font `fonts.css` (Tiny5, Rubik di `client/public/font/`), reset `base.css`; CSS komponen di `client/src/ui/styles/parts*.css` dan di samping layar (`client/src/ui/screens/<Layar>/*.css`).
- Klien tidak memakai `import.meta.env`.
- Akar: `tsconfig.json` (include `src`, `test`), `.env.example`, `.claude-plugin/plugin.json`, `hooks/hooks.json`.
- Linter/formatter: tidak terdeteksi di cakupan dan manifest.

## File hasil generate
- `client/dist/` (build, di-gitignore). `client/public/sprites/` (hasil `npm run sprites`, ikut di-commit; ubah lewat `scripts/sprites/`).

## Platform
- Dev: Windows (`CREW_WORK_ROOT` default `D:\01_Workspace` di `src/main.ts`; `taskkill` di `src/harness/limits.ts`), CLI `claude` di PATH atau `CREW_CLAUDE_BIN`. Buka `http://localhost:5173`.
- Prod: satu proses lokal, default `127.0.0.1:4780`. Jalankan `npm run build` dulu; tanpa `client/dist/index.html` hanya API yang jalan (`src/server.ts`, `hasDist`). Rute klien jatuh ke `index.html`.
- Browser: `EventSource`, Canvas; Service Worker + `PushManager` untuk notifikasi (`client/src/app/hooks/usePush.ts`).

_Dianalisis: 2026-11-30_
