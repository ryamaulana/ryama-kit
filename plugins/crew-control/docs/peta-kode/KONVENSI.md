# KONVENSI

Bagian klien dianalisis dari `client/`. Bagian "Server" dibawa dari analisis 2026-11-28 dan tidak diperiksa ulang.

## Tooling
- Formatter/linter: Tidak terdeteksi (tanpa ESLint, Prettier, Biome, EditorConfig). Gaya dijaga manual: 2 spasi, kutip tunggal, titik koma, baris panjang diperbolehkan. Satu komentar `eslint-disable` di `client/src/ui/screens/Gedung/KanvasRuangan.tsx` tidak punya pengaruh.
- Pagar otomatis: `npm run typecheck` = `tsc --noEmit && tsc --noEmit -p client` (`package.json`).
- `tsconfig.json` (akar): `strict`, `NodeNext`, ES2023, `jsx: react-jsx`, include `src`, `test`; punya `paths` `@contract`. `client/tsconfig.json` extends akar, menambah lib `DOM`, include `src` + `vite.config.ts`.
- ESM murni; klien dibangun `npm run build` (`vite build client`) ke `client/dist`. Dev: Vite port 5173, proxy `/api` dan `/hook` ke 4780 (`client/vite.config.ts`).

## Lapisan klien (`client/src`)
| Folder | Isi | Aturan |
|---|---|---|
| `app/containers/` | `<Layar>Container.tsx` | hook + router + pemetaan ke props layar; tanpa markup layar (kecuali fallback galat kecil) |
| `app/hooks/` | `use<Domain>.ts` | react-query + fungsi pemetaan murni `keXxx` yang diekspor |
| `app/lib/` | logika murni, kebab-case | dapat diuji di Node |
| `ui/screens/<Layar>/` | `<Layar>Screen.tsx`, sub-komponen, `<layar>.css`, `contoh.ts` | presentasional: data lewat props, aksi lewat callback `onX`; tidak mengimpor `app/`, react-query, atau `fetch` |
| `ui/parts/` | komponen bersama | CSS di `ui/styles/parts.css` / `parts-khusus.css` |
| `render/` | kanvas isometrik (`iso`, `camera`, `layout`, `scene`, `room`, `loop`) | tanpa React; dependensi browser disuntik (`LoopEnv` di `render/loop.ts`) |

- `contoh.ts` memuat **tipe props layar** dan data contoh, juga konstanta/helper tampilan yang dipakai produksi (`ketLantai`, `KATA_STATUS` di `ui/screens/Gedung/contoh.ts`). Jangan dihapus sebagai "data uji". Tipe props utama sebagian ada di file Screen (`PengaturanScreenProps`).

## Penamaan
- Komponen PascalCase `.tsx`; hook `useX.ts`; modul lain kebab-case (`app/lib/kamera-simpan.ts`).
- Identifier campur Indonesia (`keLayar`, `muatUlang`, `terpilih`, `onCobaLagi`) dan Inggris (hook, `getCity`). Komentar, teks UI, pesan galat Bahasa Indonesia.
- Pemetaan kontrak -> props: awalan `ke` (`keDetailProps`, `keLayar`, `keKontrak`). Tipe props: `<Nama>Props`; tujuan navigasi: union `TujuanNav*` + peta `RUTE` di container (`app/containers/PengaturanContainer.tsx`).
- CSS: BEM dengan blok per layar/komponen (`.atur__papan`, `.tombol--utama`, `.kota__status--putus`); nilai dari token `var(--space-8)` di `ui/styles/tokens.css`. Tanpa CSS modules/Tailwind.

## Import dan export
- Import relatif selalu berekstensi `.js`; CSS diimpor di komponen pemakai; global (`tokens`, `fonts`, `base`) di `main.tsx`.
- Urutan: paket (react, react-query, router) -> `@contract` -> lokal -> CSS. Tanpa pengurut otomatis.
- Tipe: `import type` atau `type` inline.
- Kontrak hanya lewat barrel. Ada dua gaya: `@contract` (`app/api.ts`, `useRun.ts`) dan relatif `../../../../src/contract/index.js` (`app/hooks/useDetail.ts`). Untuk kode baru pakai `@contract`. Alias terdefinisi di `tsconfig.json`, `client/tsconfig.json`, dan `client/vite.config.ts`; ubah ketiganya bersamaan. Komentar di `useDetail.ts` bahwa tsconfig akar tak punya alias sudah tidak sesuai.
- `useDetail.ts` dan `useEnergy.ts` memuat `api.js` malas (`await import('../api.js')`) agar fungsi pemetaannya bisa dites.
- Named export saja; tanpa `export default` (kecuali `client/vite.config.ts`).

## Data dan state
- Server state: `@tanstack/react-query`; kunci dari `qk` di `app/api.ts`. `app/hooks/useLive.ts` (SSE `/api/live`) membatalkan lewat kunci itu, jadi kunci baru yang harus ikut live wajib masuk `qk` dan `useLive`. `useDetail`/`useEnergy` menulis literal `['detail', id, p]` / `['energy', id, p]` (awalan sama).
- `QueryClient`, rute, dan penanganan 403 global ada di `app/routes.tsx`.
- State lokal `useState`; tanpa store global. Persistensi browser hanya `app/lib/kamera-simpan.ts` (akses storage dibungkus try, disuntik lewat `Gudang`).
- Layar menerima `keadaan` (`'memuat' | 'siap' | 'galat' | 'kosong'`, sesuai kebutuhan layar).

## Desain fungsi dan komponen
- Komponen fungsi, props didestrukturisasi dengan default. Pembungkus elemen: `ButtonHTMLAttributes & {...}` (`ui/parts/Tombol.tsx`).
- Data tanpa markup bisa lewat render-prop (`app/containers/KendaliRunContainer.tsx`).
- Aksesibilitas pola wajib: `role="status"`/`role="alert"`, `aria-labelledby`, dialog memakai `ui/parts/Modal.tsx` (jebakan fokus, Esc).
- Angka/umur tampilan lewat `app/lib/format.ts` (`formatToken`, `formatUmur`, `umurDari`); nilai kosong tampil `—`. Waktu "sekarang" disuntik sebagai parameter (`sekarang = Date.now()`).

## Pola error dan logging
- `ApiFailure(status, code, message)` (`app/api.ts`): jaringan putus = status 0, kode `network`; badan galat di-parse `ApiError`; sukses di-`schema.parse`.
- Endpoint baru: tambahkan fungsi bernama di `app/api.ts` memakai `call()` (contoh `answerWaiting`: badan di-parse skema sebelum dikirim). `call` tidak diekspor, sehingga `useRun.ts`, `useSettings.ts`, `useBuilding.ts` (`hapusGedung`), `usePush.ts` menulis `fetch` sendiri; jangan tambah salinan lagi. Varian `useSettings.ts` membuang pesan server ("Permintaan ditolak.").
- Mutasi: `onSuccess`/`onError` memanggil `invalidateQueries`; kode status khusus (409/410) ditangani eksplisit (`useRun.ts`).
- Logging: tanpa library; satu `console.warn` di `client/src/main.tsx`.

## Komentar
- Kepala file `//` menjelaskan tujuan + rujukan spek (`UX 6.1`, `F10`, `ADR 0001`); JSDoc satu baris untuk fungsi/prop.
- Jalan pintas: `// shortcut: <apa>; naikkan bila <syarat>` (contoh `app/hooks/useBuilding.ts`, `render/room.ts`).

## Server (`src/contract`, `src/store`, `src/routes`; dari 2026-11-28)
- File kebab-case; folder modul dengan `index.ts` barrel (`export *` di `src/contract/index.ts`, `export type *` di `src/store/index.ts`).
- Skema zod PascalCase + tipe senama via `z.infer`; objek `.strict()`; string dibatasi `.trim().min().max()`; union lewat `z.discriminatedUnion` (`src/contract/waiting.ts`). Kode galat snake_case di `ERROR_STATUS` (`src/contract/errors.ts`).
- Route: plugin `<nama>Routes` (`FastifyPluginAsync<Opsi>`), respons lewat `ok(reply, schema, data)` / `err(...)` dari `src/server.ts` (pola `src/routes/settings.ts`; impor melingkar disengaja).
- DB hanya lewat kelas `Store` (`src/store/index.ts`); SQL berparameter `?`, upsert `ON CONFLICT DO UPDATE`; nama `upsertX`/`selectX`; baris snake_case dipetakan `toX(r)`. Migrasi aditif `PRAGMA user_version` (`src/store/migrations.ts`).
- Impor: `node:` -> paket -> lokal berekstensi `.js`.

_Dianalisis: 2026-11-30_
