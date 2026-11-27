# KONVENSI (area `client`, `src/contract`, `src/store`, `src/routes`)

## Tooling
- Formatter dan linter: Tidak terdeteksi (tanpa ESLint, Prettier, Biome, EditorConfig). Gaya dijaga manual.
- Pagar otomatis satu-satunya: `npm run typecheck` = `tsc --noEmit && tsc --noEmit -p client && tsc --noEmit -p web`.
- `tsconfig.json` (akar): `strict`, `module/moduleResolution: NodeNext`, target ES2023, `jsx: react-jsx`, cakupan `src`, `test`, `web/src`.
- `client/tsconfig.json` extends akar, menambah `lib: DOM`, cakupan `client/src` + `vite.config.ts`.
- ESM murni (`"type": "module"`); server jalan via `tsx`; klien dibangun `vite build client` ke `client/dist`.

## Penamaan
- File server (`src/contract`, `src/store`, `src/routes`): kebab-case huruf kecil satu kata (`src/contract/waiting.ts`, `src/routes/settings.ts`). Folder jadi modul dengan `index.ts` barrel.
- File komponen React klien: PascalCase `.tsx` (`client/src/app/tracer/PengaturanTracer.tsx`); non-komponen kecil (`client/src/app/api.ts`, `routes.tsx`).
- Skema zod PascalCase, tipe dengan nama sama: `export const WaitingItem = z.object(...)` lalu `export type WaitingItem = z.infer<typeof WaitingItem>` (`src/contract/waiting.ts`, `src/contract/errors.ts`).
- Plugin route: `<nama>Routes` bertipe `FastifyPluginAsync<Opsi>` + antarmuka `<Nama>RouteOptions` (`src/routes/settings.ts`).
- Fungsi SQL store: `upsertX`, `selectX`, `selectXs` (`src/store/queries2.ts`); baris DB snake_case dipetakan ke camelCase lewat `toX(r)`.
- Kode galat snake_case, kunci `ERROR_STATUS` (`src/contract/errors.ts`).
- Komentar, pesan galat, nama tes: Bahasa Indonesia; identifier Inggris (campur istilah domain Indonesia: `kota`, `gedung`, `petak`).

## Import
- Server: relatif dengan ekstensi `.js` (wajib NodeNext): `from '../contract/index.js'`. Urutan: `node:` -> paket -> lokal; tanpa pengurut otomatis.
- Klien: kontrak diimpor lewat alias `@contract` (-> `src/contract/index.ts`), didefinisikan ganda di `client/tsconfig.json` (`paths`) dan `client/vite.config.ts` (`resolve.alias`). Ubah keduanya bersamaan. Impor lokal klien tetap `.js` (`'./tracer/PengaturanTracer.js'`).
- Klien dan route hanya mengimpor kontrak lewat barrel `src/contract/index.ts`, bukan file satuan. Tambah file kontrak baru = tambahkan `export * from './x.js'` di barrel.
- Tipe: `import type { ... }` terpisah atau `type` inline.
- `src/routes/settings.ts` mengimpor `ok` dari `../server.js` (impor melingkar disengaja, aman karena dipakai saat request; beri komentar seperti itu bila mengulang).

## Export
- Named export; `export default` tidak dipakai. Barrel `export *` di `src/contract/index.ts`; `export type *` di `src/store/index.ts`.

## Kontrak (`src/contract`)
- Semua batas I/O = skema zod. Objek respons/permintaan memakai `.strict()` (`src/contract/waiting.ts`); string input dibatasi `.trim().min().max()`.
- Union diskriminan lewat `z.discriminatedUnion` (`AnswerWaiting`).
- Kode galat baru: tambahkan ke `ERROR_STATUS` (`src/contract/errors.ts`); tes `test/contract-tunggu-kendali.test.ts` menjaga jumlah kode (44), perbarui angkanya.

## Pola error
- HTTP: `err(reply, status, code, message, details?)` dan `ok(reply, schema, data)` di `src/server.ts`; route memakai `ok` dengan skema kontrak (`src/routes/settings.ts`).
- Klien: `ApiFailure(status, code, message)` di `client/src/app/api.ts`; jaringan putus = status 0, kode `network`; body galat di-parse dengan `ApiError`. Respons sukses di-`schema.parse` (gagal parse melempar ZodError).

## Store (`src/store`)
- Akses DB hanya lewat kelas `Store` (`src/store/index.ts`); SQL di `queries.ts`, `queries2.ts`, `queries3.ts`, `kota.ts`, `archive.ts`; skema/migrasi di `migrations.ts`; tipe baris di `types.ts`.
- SQL selalu berparameter `?`; upsert `INSERT ... ON CONFLICT DO UPDATE`; `COALESCE` agar simpan ulang tanpa meta tak menimpa. Tanpa DELETE (komentar kepala `queries2.ts`).
- Migrasi aditif berversi `PRAGMA user_version` (`src/store/migrations.ts`).
- Tipe baris longgar `type Row = Record<string, any>` dipakai di file queries (14 kemunculan `any` di `src/store`).

## Logging
- Tanpa library logger; `console.error` berprefiks modul. Tidak ada logging di area ini.

## Desain
- Komentar kepala file menjelaskan tujuan (`// Plugin Fastify: ...`, `// SQL entitas v2 ...`); tes memakai kepala `// Seam: ... Menangkap: ... Terlewat: ...`.
- Jalan pintas ditandai `// shortcut: <apa>; naikkan bila <syarat>`.
- Klien: komponen fungsi, data lewat `@tanstack/react-query` memakai fungsi di `client/src/app/api.ts` (pola `getSettings`); route di `client/src/app/routes.tsx`; CSS global di `client/src/ui/styles/` (`tokens.css`, `fonts.css`, `base.css`).

_Dianalisis: 2026-11-28_
