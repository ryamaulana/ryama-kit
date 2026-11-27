# STRUKTUR (cakupan: `src/`, `client/`)

## Pohon dan fungsi

```
plugins/crew-control/
  src/                     server (TypeScript ESM, dijalankan tsx tanpa build)
    main.ts                entry + env
    server.ts              rute HTTP inti + error handler + static SPA
    routes/                plugin Fastify per topik (baru: settings.ts)
    contract/              skema zod + tipe API (common, runs, messages, projects, teams, review, evidence, hooks, health, push, errors, city, energy, live, settings, waiting, commands, constants); barrel index.ts
    harness/               proses claude (index, stream, session, limits)
    conductor/             admisi + status + flow (index, status, free-flow, backlog-flow)
    store/                 SQLite (index, queries, queries2, queries3, kota, migrations, archive, types)
    teams/ evidence/ backlog/ notifier/
    board.ts review.ts compare.ts kit-health.ts   read model
    desktop.ts transcripts.ts                     sesi desktop
    projects.ts git.ts security.ts policy.ts seed.ts
  client/                  klien baru Vite + React (alias @contract -> src/contract)
    index.html vite.config.ts tsconfig.json
    public/font/           Rubik-wght.ttf, Tiny5-var.ttf
    src/main.tsx           entry: BrowserRouter + AppRoutes + impor CSS
    src/app/               api.ts (klien HTTP), routes.tsx, tracer/ (sementara)
    src/ui/styles/         tokens.css, fonts.css, base.css
    dist/                  hasil build (generate, di-ignore)
  web/                     klien lama; di git tersisa tidak ada sumber (hanya artefak dist lokal), jangan dipakai
  test/                    tes unit/API `*.test.ts` + `fake-claude.mjs`, `helpers.ts`, `fixtures/`
  tests/e2e/               Playwright (paket terpisah)
  hooks/                   `hooks.json`, `start-server.cjs`
  data/                    DB runtime; generate
  docs/                    PRD, ARCHITECTURE, UX, DESIGN, BACKLOG, `backlog.json`, `adr/`, `bukti/`, `peta-kode/`
  spike/                   eksperimen
```

## File kunci

- Entry server: `src/main.ts` (env `:15`, `distDir` `:54`); rute inti `src/server.ts`; rute modular `src/routes/settings.ts`.
- Entry klien: `client/src/main.tsx`; rute klien `client/src/app/routes.tsx`; klien API `client/src/app/api.ts`.
- Kontrak: `src/contract/index.ts` (barrel, tiap file baru wajib ditambah di sini); kode galat `src/contract/errors.ts`.
- Migrasi: `src/store/migrations.ts`. Logika inti: `src/harness/index.ts`, `src/conductor/backlog-flow.ts`.
- Tes: `test/<topik>.test.ts` (`node --test`), e2e `tests/e2e/`.

## Konvensi nama

- Server: `kebab-case.ts`, satu topik per file, import relatif dengan ekstensi `.js`; query tambahan sufiks angka (`queries2.ts`, `queries3.ts`) atau per domain (`kota.ts`).
- Klien: komponen `PascalCase.tsx` (mis. `PengaturanTracer.tsx`), modul non-komponen `camelCase.ts` (`api.ts`, `routes.tsx`); import relatif dengan `.js`; tipe/skema API lewat `@contract`.
- Kontrak: skema `PascalCase` dengan tipe bernama sama; request `...Request`, query `...Query`.

## Di mana menaruh kode baru

- Endpoint baru: skema di `src/contract/<topik>.ts` + `export * from` di `contract/index.ts`; rute sebagai plugin di `src/routes/<topik>.ts` (pola `src/routes/settings.ts`: `FastifyPluginAsync<Opsi>`, `ok(reply, Schema, data)`), daftarkan di `createApp` dekat `server.ts:144` dengan `app.register(...)`. Logika panjang ke modul sendiri (pola `board.ts`).
- Kode galat baru: `ERROR_STATUS` di `src/contract/errors.ts` (+ perbarui contract test).
- Tabel/kolom baru: langkah di `src/store/migrations.ts`, query di `src/store/queries3.ts` atau file domain baru (pola `kota.ts`), method di `Store` (`src/store/index.ts`), tipe baris di `src/store/types.ts`.
- Alur run baru: kelas di `src/conductor/<nama>.ts` memakai `Harness` + `Conductor.admit`, dirakit di `createApp`.
- Fungsi panggil API di klien: `client/src/app/api.ts` (`export const getX = () => get('/api/x', X)`).
- Layar baru: container data di `client/src/app/containers/<Layar>.tsx` (hooks di `client/src/app/hooks/`), tampilan di `client/src/ui/<area>/`, rute di `client/src/app/routes.tsx`. Folder ini belum ada; buat saat dibutuhkan. Ganti `app/tracer/PengaturanTracer.tsx` saat container Pengaturan sungguhan dibuat.
- Gaya/token: `client/src/ui/styles/tokens.css`; font di `client/public/font/`.
- Util keamanan: `src/security.ts` / `src/policy.ts`.
- Tes: `test/<topik>.test.ts` dengan `test/helpers.ts` dan `test/fake-claude.mjs`.

## Hasil generate (jangan edit)

`client/dist/`, `web/dist/`, `data/*.db`, `data/vapid.json`, `data/server.log`, `test-results/`, `tests/test-results/`, `node_modules/`.

_Dianalisis: 2026-11-28_
