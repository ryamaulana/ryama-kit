# PENGUJIAN

Bagian klien dianalisis dari `client/` dan tesnya di `test/`. Bagian "Server" dibawa dari analisis 2026-11-28 dan tidak diperiksa ulang.

## Runner dan perintah
- `node:test` + `node:assert/strict` lewat tsx. Tanpa framework/config tes, tanpa jsdom atau Testing Library.
- Semua: `npm test` (= `node --import tsx --test test/*.test.ts`).
- Klien saja: `node --import tsx --test test/client-*.test.ts test/render-*.test.ts test/push-pwa.test.ts test/web.test.ts` (79 lulus, 0 dilewati pada 2026-11-30 di Windows dengan Chrome/Edge).
- Satu file: `node --import tsx --test test/client-kota.test.ts`; satu tes: tambah `--test-name-pattern="<teks>"`.
- Coverage: tidak ada skrip; ad hoc `node --experimental-test-coverage --import tsx --test test/*.test.ts`. Angka terukur: Tidak terdeteksi.
- Typecheck: `npm run typecheck` (akar + `client`).

## Lokasi dan nama (datar di `test/`, `<topik>.test.ts`)
| Area klien | Tes |
|---|---|
| `client/src/app/lib/*` | `test/client-lib.test.ts` (format, urut-hp), `client-gedung`, `client-butuh-kamu` (jawab), `client-kendali-run` (saran-perintah), `client-kota` (kamera-simpan) |
| Pemetaan di `app/hooks/*` | `client-gedung` (useBuilding), `client-detail-energi` (useDetail, useEnergy), `client-kota` (useCity, useCamera), `client-pengaturan` (useSettings) |
| `client/src/render/*` | `test/render-dasar.test.ts`, `render-kota`, `render-ruangan` |
| Markup `ui/` | hanya `test/client-laporan-fase.test.ts` (`BatangFase`) |
| CSS / ukuran | `test/client-kota-ukuran.test.ts` (Chrome/Edge headless) |
| `client/public/sw.js`, manifest | `test/push-pwa.test.ts` |
| Penyajian `client/dist` | `test/web.test.ts` (dist tiruan di folder sementara, tidak perlu build) |

Awalan: `client-<layar>` untuk logika klien, `render-<topik>` untuk kanvas.

## Contoh nyata
Pemetaan murni (`test/client-pengaturan.test.ts`):
```ts
import { keKontrak, keLayar } from '../client/src/app/hooks/useSettings.js';
test('kontrak ke layar: cache read dalam juta, porsi apa adanya', () => {
  assert.deepEqual(keLayar({ cacheReadPerItem: 2040000, orchestratorShare: 20 }), { cacheReadJt: 2.04, porsi: 20 });
});
```
Fixture inline berupa pabrik dengan override (`test/client-gedung.test.ts`):
```ts
const lt = (agent: string, order: number, o: Record<string, unknown> = {}) =>
  ({ agent, label: agent, order, status: 'diam', items: [], since: null, residents: [], guests: [], ...o }) as never;
```
Render komponen ke HTML statis (`test/client-laporan-fase.test.ts`):
```ts
Object.assign(globalThis, { React }); // JSX di client/ jadi createElement klasik di bawah tsconfig akar
register('data:text/javascript,' + encodeURIComponent("export async function load(u,c,n){return u.endsWith('.css')?{format:'module',source:'',shortCircuit:true}:n(u,c)}"));
const { BatangFase } = await import('../client/src/ui/screens/LaporanEnergi/BatangFase.js'); // impor dinamis, sesudah register
const html = (fase) => renderToStaticMarkup(React.createElement(BatangFase, { fase }));
```
Kepala file tes: komentar tujuan; pola lengkap `// Seam: ... Menangkap: ... Terlewat: ...` (`test/render-dasar.test.ts`). Nama tes Bahasa Indonesia, sering merujuk kode spek (F3, UX 6.2).

## Cara membuat kode klien teruji
- Taruh logika di `app/lib/` atau fungsi `keXxx` yang diekspor dari hook; tes memanggilnya langsung, hook sendiri tidak dijalankan.
- Bila hook mengimpor `api.js` hanya untuk fetch, muat malas di `queryFn` (`app/hooks/useDetail.ts`).
- Dependensi browser disuntik: `LoopEnv` (`render/loop.ts`), `Gudang` (`app/lib/kamera-simpan.ts`), waktu `sekarang`.

## Mocking dan fixture
- `fetch` di-mock per tes dengan `t.mock.method(globalThis, 'fetch', ...)` yang membalas `new Response`/`Response.json` (contoh `hapusGedung` di `test/client-gedung.test.ts`). Selain itu tiruan berupa objek tulisan tangan (env loop palsu; `self` + `vm.runInNewContext` untuk `sw.js` di `test/push-pwa.test.ts`).
- Aset asli dipakai, jangan ditiru: `client/public/sprites/atlas.json`, `atlas-ruangan.json`, `kota-peta.json` (dibaca via `fs`).
- Skema `src/contract` asli dipakai untuk memeriksa badan permintaan/respons (`test/client-butuh-kamu.test.ts`, `client-detail-energi.test.ts`).
- Tes peramban: jalur Chrome/Edge atau `CHROME_PATH`; tanpa peramban, tes di-`skip` (bukan gagal), jadi periksa jumlah `skipped`.

## Server (dari 2026-11-28)
- Kontrak: `test/contract*.test.ts`, daftar `ok`/`bad` + `safeParse`. `test/contract-tunggu-kendali.test.ts` menjaga jumlah file `src/contract` (19, baris ini diperiksa 2026-11-30): perbarui saat menambah file.
- Store: `test/store*.test.ts`; `new Store(':memory:')` atau berkas sementara, jangan di-mock. Migrasi: pola `test/store-kota.test.ts` (mundurkan `PRAGMA user_version`, buka ulang).
- Route: `createApp(...)` + `app.inject`, salin `setup()` dari `test/settings-api.test.ts`.
- `claude` diganti `test/fake-claude.mjs` via `Harness({ bin, binArgs })`; pembantu `test/helpers.ts` (`tmpProject`, `FAKE`, `waitFor`, `setupHarness`). Tanpa jaringan luar.

## E2E
- Infrastruktur Playwright ada: `tests/playwright.config.ts` (paket `tests/package.json`; build lalu `tests/e2e/server.ts` yang menyajikan `client/dist`, port 4791, `E2E_NO_BUILD=1` melewati build), pembantu `tests/e2e/helpers.ts`.
- **Tidak ada spec** di `tests/e2e/` (hanya `server.ts` dan `helpers.ts`). Isi `tests/test-results/` adalah artefak, bukan tes. Tidak ikut `npm test`.

## Celah cakupan klien
- Containers, `app/routes.tsx` (termasuk 403), dan hook sebagai hook (`useLive`, `useRun`, `usePush`, `useWaiting`): tidak dijalankan tes.
- `app/api.ts` `call()` (jalur `ApiFailure`, 204, parse gagal) serta `fetch` mandiri di `useRun.ts`/`useSettings.ts`: tanpa tes (`hapusGedung` sudah dites di `test/client-gedung.test.ts`).
- Komponen `ui/` selain `BatangFase`, interaksi DOM (fokus `Modal`, `esc-berlapis` pemasangan), dan penggambaran kanvas: tanpa tes otomatis.

_Dianalisis: 2026-11-30_
