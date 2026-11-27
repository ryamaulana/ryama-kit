# KONVENSI (area `src`)

## Tooling
- Formatter dan linter: Tidak terdeteksi (tanpa ESLint, Prettier, Biome, EditorConfig). Gaya dijaga manual.
- Satu-satunya pagar otomatis: `npm run typecheck` = `tsc --noEmit && tsc --noEmit -p web`. Config `tsconfig.json`: `strict: true`, `module/moduleResolution: NodeNext`, target ES2023, cakupan `src`, `test`, `web/src`.
- ESM murni (`"type": "module"` di `package.json`); TS dijalankan langsung lewat `tsx` (`node --import tsx`), tanpa build server.

## Penamaan
- File `src/`: huruf kecil, kebab-case, satu kata bila bisa (`src/kit-health.ts`, `src/conductor/backlog-flow.ts`). Modul besar jadi folder dengan `index.ts` (`src/store/index.ts`, `src/harness/index.ts`).
- Kelas PascalCase (`Store`, `Harness`, `FreeFlow`, `BacklogFlow`, `DesktopSessions`); fungsi/variabel camelCase (`buildReview`, `healthDrill`); konstanta set/regex UPPER_SNAKE (`FILE_TOOLS`, `DESTRUCTIVE`, `CHAIN` di `src/policy.ts`).
- Tipe/skema zod satu nama dua makna: `export const ApiError = z.object(...)` lalu `export type ApiError = z.infer<...>` (`src/contract/errors.ts`).
- Kode galat snake_case, terdaftar di `ERROR_STATUS` (`src/contract/errors.ts`).
- Komentar, pesan galat, nama tes: Bahasa Indonesia. Identifier tetap Inggris.

## Import
- Import relatif dengan ekstensi `.js` (wajib NodeNext), mis. `from './projects.js'`. Tanpa alias path.
- Urutan lazim (lihat `src/server.ts`, `src/store/index.ts`): builtin `node:` dulu, lalu paket pihak ketiga, lalu modul lokal. Tidak ada pengurut otomatis.
- Impor tipe memakai `type` inline (`import { Store, type Run }`); re-export tipe dengan `export type *` (`src/store/index.ts`).

## Export
- Named export saja; `export default` tidak dipakai di `src/`. Barrel `index.ts` per folder (`src/contract/index.ts`, `src/store/index.ts`) menjadi pintu masuk; modul luar mengimpor dari barrel.

## Pola error
- HTTP: helper `err(reply, status, code, message, details?)` di `src/server.ts:69` mengirim `{ error: { code, message, details? } }` (`satisfies ApiError`). Respons sukses divalidasi lewat `ok(reply, schema, data)` (`src/server.ts:73`); input lewat `parse(schema, data)`.
- Domain: kelas `HarnessError(code, message, status)` di `src/harness/session.ts`, dilempar mis. `new HarnessError('not_found', 'Run tidak ditemukan.', 404)`; kode harus ada di `ERROR_STATUS`.
- Galat tak terduga: detail hanya ke log server, klien menerima `internal_error` (`src/conductor/backlog-flow.ts:195`).
- Parse JSON file luar dibungkus try/catch lalu fallback aman (`openBacklog` di `src/server.ts:61`).

## Logging
- Tanpa library logger; `console.error` untuk kegagalan dengan prefiks modul (`[backlog] ...` di `src/backlog/index.ts:155`), `console.log` hanya di `src/main.ts` dan `src/seed.ts`. Fastify dipakai tanpa logger khusus (tidak terdeteksi konfigurasi).

## Desain fungsi/modul
- Fungsi murni kecil dengan komentar JSDoc `/** ... */` satu-dua baris di atas; komentar kepala file menjelaskan tujuan dan referensi PRD (`src/policy.ts`, `src/store/index.ts`).
- Kontrak data = skema zod di `src/contract/*.ts`; semua batas I/O divalidasi di sana.
- Penyimpanan hanya lewat kelas `Store` (`src/store/index.ts`); kueri SQL ditaruh di `src/store/queries*.ts`.
- Jalan pintas sengaja ditandai komentar `// shortcut: <apa>; naikkan bila <syarat>` (7 kemunculan di `src/`, mis. `src/policy.ts:3`). Ikuti pola ini saat mengambil jalan pintas.
- Hindari `as any` di `src/` (tidak ada); `as any` hanya muncul di tes (`test/answers.test.ts:6`).

_Dianalisis: 2026-11-25_
