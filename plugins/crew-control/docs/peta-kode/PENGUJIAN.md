# PENGUJIAN

## Runner dan perintah
- Unit/integrasi: `node:test` bawaan Node + `node:assert/strict`, dijalankan lewat tsx. Tanpa framework tambahan.
- Semua: `npm test` (= `node --import tsx --test test/*.test.ts`).
- Satu file: `node --import tsx --test test/policy.test.ts`.
- Satu tes berdasarkan nama: tambah `--test-name-pattern="<teks>"`.
- Coverage: tidak ada skrip. Bisa ad hoc dengan `node --experimental-test-coverage --import tsx --test test/*.test.ts` (tidak dikonfigurasi di repo).
- Typecheck (termasuk file tes, `tsconfig.json` mencakup `test`): `npm run typecheck`.
- E2E: Playwright terpisah di `tests/` (paket sendiri `tests/package.json`, config `tests/playwright.config.ts`, `workers: 1`, timeout 45 dtk, viewport 1440x900). Spec di `tests/e2e/*.spec.ts` (12 file, mis. `f2-run.spec.ts`, `fase3.spec.ts`). Config memulai server uji `tests/e2e/server.ts` (build web dulu kecuali `E2E_NO_BUILD=1`), port `E2E_PORT` (default 4791), data di `E2E_ROOT`.

## Lokasi dan nama
- Tes unit/integrasi: `test/<topik>.test.ts` (datar, ~58 file), nama kebab-case Indonesia/Inggris campur (`test/kit-health-api.test.ts`, `test/jeda-panjang.test.ts`). Akhiran `-api`, `-web` menandai target (API server vs logika `web/src/app/lib`).
- Pembantu: `test/helpers.ts` (`waitFor`, `tmpProject`, `setupHarness`), `test/fake-claude.mjs` (proses `claude` tiruan), fixture di `test/fixtures/` (`bukti/`, `limits/`).
- Hasil Playwright (`test-results/`, `tests/test-results/`) bukan sumber.

## Contoh struktur nyata
Logika murni (`test/answers.test.ts`): impor fungsi dari `../web/src/app/lib/answers.js`, satu `test()` per perilaku, nama tes berupa kalimat Indonesia, `assert.deepEqual` pada hasil.

Seam Harness (`test/harness.test.ts`):
```ts
test('run biasa: ...', async (t) => {
  const h = await setupHarness(); t.after(h.close);
  const { dir } = tmpProject();
  const r = h.harness.startRun({ projectDir: dir, prompt: 'tes [ok]' });
  await waitFor(() => terminal(h.run(r.id).status), 8000, 'run selesai');
  assert.equal(h.run(r.id).status, 'done');
});
```
Pola: siapkan lewat helper, daftarkan pembersihan dengan `t.after`, tunggu kondisi dengan `waitFor` (polling 25 ms), bukan `sleep` tetap.

## Mocking
- Tidak memakai `mock.*` dari node:test (tidak ditemukan). Pengganti: proses `claude` tiruan `test/fake-claude.mjs`, dikendalikan lewat penanda di prompt (`[ok]`, `[tanya]`), disuntik via `HarnessOptions.bin/binArgs`.
- Database: `new Store(':memory:')` asli, jangan di-mock.
- Hook server: server HTTP kecil asli di `setupHarness` (`test/helpers.ts`).
- Filesystem: folder sementara `fs.mkdtempSync` lewat `tmpProject()`; jangan menulis ke folder repo.
- Jangan memanggil `claude` asli atau jaringan di tes unit.

## Cakupan
- Unit/integrasi: luas, hampir tiap modul `src/` punya tes (`policy`, `store`, `harness`, `conductor`, `evidence`, `desktop`, `security`, `notifier`, `teams`, `kit-health`, `contract`), plus logika web (`web-lib`, `answers`, `breakpoint`).
- Tes API: lewat server Fastify (`*-api.test.ts`, `server.test.ts`).
- E2E UI: Playwright di `tests/e2e/`; tidak ikut `npm test`, harus dijalankan terpisah dari folder `tests/`.
- Tes komponen React (render DOM): Tidak terdeteksi; tes `*-web` menguji fungsi murni.
- Coverage terukur: Tidak terdeteksi.

_Dianalisis: 2026-11-25_
