# STRUKTUR (cakupan: `src/`)

## Pohon dan fungsi

```
plugins/crew-control/
  src/                     server (TypeScript ESM, dijalankan tsx tanpa build)
    main.ts                entry + env
    server.ts              semua rute HTTP
    contract/              skema zod + tipe API (common, runs, messages, projects, teams, review, evidence, hooks, health, push, errors)
    harness/               proses claude (index, stream, session, limits)
    conductor/             admisi + status + flow (index, status, free-flow, backlog-flow)
    store/                 SQLite (index, queries, queries2, queries3, migrations, archive, types)
    teams/                 katalog tim, agent-md, fullstack.fallback.json
    evidence/              scan, files, index
    backlog/               port backlog.json + CLI
    notifier/              notifier + webpush
    board.ts review.ts compare.ts kit-health.ts   read model
    desktop.ts transcripts.ts                     sesi desktop
    projects.ts git.ts security.ts policy.ts seed.ts
  web/                     klien Vite + React (src/app: api, hooks, containers, lib, routes.tsx; src/ui: chat, health, parts, preview, project, review, screens, styles); hasil build `web/dist` (generate)
  test/                    tes unit/API `*.test.ts` + `fake-claude.mjs`, `helpers.ts`, `fixtures/`
  tests/e2e/               Playwright (`*.spec.ts`, `playwright.config.ts`, paket terpisah)
  hooks/                   `hooks.json`, `start-server.cjs` (plugin Claude Code)
  data/                    DB runtime (`crew.db`, `demo.db`, `vapid.json`, `server.log`); generate, jangan commit isi
  docs/                    `PRD.md`, `peta-kode/`
  spike/                   eksperimen
```

## File kunci

- Entry: `src/main.ts`; rute: `src/server.ts`; config env: `src/main.ts:15`.
- Logika inti: `src/harness/index.ts` (636 baris), `src/conductor/backlog-flow.ts` (514).
- Kontrak: `src/contract/index.ts` (barrel). Migrasi: `src/store/migrations.ts`.
- Tes: `test/<topik>.test.ts` (runner `node --test`), e2e di `tests/e2e/`.

## Konvensi nama

File `kebab-case.ts`; satu topik per file; tes `<topik>.test.ts`; import relatif dengan ekstensi `.js` (ESM). Query tambahan memakai sufiks angka (`queries2.ts`, `queries3.ts`).

## Di mana menaruh kode baru

- Endpoint baru: skema di `src/contract/<topik>.ts` (ekspor lewat `contract/index.ts`), rute di `src/server.ts` dengan pola `parse(...)` + `ok(reply, Schema, ...)` seperti `/api/runs` (`:227`). Bila logika panjang, taruh di modul sendiri (pola `board.ts`, `compare.ts`) dan panggil dari rute.
- Tabel/kolom baru: langkah baru di `src/store/migrations.ts`, query di `src/store/queries3.ts` (atau berkas baru), method di `Store` (`src/store/index.ts`), tipe baris di `src/store/types.ts`.
- Alur run baru: kelas di `src/conductor/<nama>.ts` memakai `Harness` + `Conductor.admit`, dirakit di `createApp` (`server.ts:88`).
- Util terkait keamanan: `src/security.ts` / `src/policy.ts`.
- Layar/komponen web: `web/src/ui/<area>/` (tampilan) dan `web/src/app/containers|hooks` (data); rute di `web/src/app/routes.tsx`.
- Tes: `test/<topik>.test.ts`, gunakan `test/helpers.ts` dan `test/fake-claude.mjs` untuk meniru claude.

## Hasil generate (jangan edit)

`web/dist/`, `data/*.db`, `data/vapid.json`, `data/server.log`, `test-results/`, `tests/test-results/`, `node_modules/`.

_Dianalisis: 2026-11-25_
