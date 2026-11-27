# PENGUJIAN (area `client`, `src/contract`, `src/store`, `src/routes`)

## Runner dan perintah
- Unit/integrasi: `node:test` + `node:assert/strict` lewat tsx. Tanpa framework tambahan.
- Semua: `npm test` (= `node --import tsx --test test/*.test.ts`).
- Satu file: `node --import tsx --test test/store-kota.test.ts`.
- Satu tes: tambah `--test-name-pattern="<teks>"`.
- Coverage: tidak ada skrip; ad hoc `node --experimental-test-coverage --import tsx --test test/*.test.ts`.
- Typecheck (termasuk tes dan klien): `npm run typecheck`.
- E2E: Playwright di `tests/` (paket sendiri, `tests/playwright.config.ts`), spec `tests/e2e/*.spec.ts`, server uji `tests/e2e/server.ts`. Tidak ikut `npm test`. Spec yang ada menyasar UI `web/`, bukan `client/`.

## Lokasi dan nama per area
| Area | Tes | Catatan |
|---|---|---|
| `src/contract/*` | `test/contract.test.ts`, `test/contract-tunggu-kendali.test.ts`, `test/contract-kota-energi.test.ts` | `import * as C from '../src/contract/index.js'`, uji `safeParse` sukses/gagal |
| `src/store/*` | `test/store.test.ts`, `test/store-kota.test.ts`, `test/store-replay.test.ts`, `test/archive-run-web.test.ts` | Store nyata, `:memory:` atau berkas SQLite sementara |
| `src/routes/settings.ts` | `test/settings-api.test.ts` | `createApp(...)` lalu `app.inject` |
| `client/` | Tidak terdeteksi | Tanpa tes komponen, tanpa tes untuk `client/src/app/api.ts`; hanya diperiksa `tsc -p client` dan build |

Nama: `test/<topik>.test.ts` datar; akhiran `-api` = lewat server Fastify. Pembantu: `test/helpers.ts` (`tmpProject`, `FAKE`, `waitFor`, `setupHarness`), `test/fake-claude.mjs`.

## Contoh nyata
Kontrak (`test/contract-tunggu-kendali.test.ts`): satu `test()` per skema, daftar `ok`/`bad` berisi objek, loop `assert.ok(C.X.safeParse(b).success, JSON.stringify(b))`; kasus gagal mencakup field ekstra (strict), batas panjang, dan kind asing.

Route (`test/settings-api.test.ts`):
```ts
function setup() {
  const { root } = tmpProject('x');
  const store = new Store(':memory:');
  const harness = new Harness({ store, hookBaseUrl: 'http://127.0.0.1:1', bin: process.execPath, binArgs: [FAKE], maxRuns: 2 });
  const app = createApp({ store, harness, workRoot: root, maxRuns: 2 });
  return { store, app, close: () => { harness.shutdown(); return app.close(); } };
}
const r = await t.app.inject({ method: 'GET', url: '/api/settings' });
assert.equal(r.statusCode, 200);
assert.deepEqual(r.json(), { ... });
```
Route baru: salin `setup()` ini, panggil `t.close()` di akhir tiap tes.

Store/migrasi (`test/store-kota.test.ts`): buat berkas di `os.tmpdir()` lewat `mkdtempSync`, tulis data dengan `Store`, mundurkan skema lewat `DatabaseSync` (`DROP TABLE`, `PRAGMA user_version = 4`), buka ulang `Store`, assert data utuh. Pola ini dipakai untuk migrasi baru di `src/store/migrations.ts`.

Kepala tiap file tes: `// Seam: <yang diuji>. Menangkap: ... Terlewat: ...`.

## Mocking
- Tidak memakai `mock.*` node:test. Pengganti `claude`: `test/fake-claude.mjs` via `Harness({ bin, binArgs })`.
- DB: jangan di-mock; pakai `new Store(':memory:')` atau berkas sementara.
- Filesystem: folder sementara (`tmpProject`, `mkdtempSync`); jangan tulis ke repo.
- Tanpa jaringan nyata; `hookBaseUrl` diarahkan ke `127.0.0.1:1`.

## Cakupan dan celah
- Kontrak, store, dan `GET /api/settings`: tercakup.
- Klien `client/`: tanpa tes (api.ts, routes, `PengaturanTracer.tsx`); tes mutlak perlu runner DOM baru, belum ada.
- Respons error `ApiFailure` di `client/src/app/api.ts` tidak diuji.
- Tes route belum ada untuk fallback statis `client/dist`.
- Coverage terukur: Tidak terdeteksi.

_Dianalisis: 2026-11-28_
