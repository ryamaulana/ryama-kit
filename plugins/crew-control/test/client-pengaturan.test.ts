// Logika Pengaturan: pemetaan jt <-> kontrak dan simpan ambang (PUT) lewat kontrak.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { keKontrak, keLayar } from '../client/src/app/hooks/useSettings.js';

test('kontrak ke layar: cache read dalam juta, porsi apa adanya', () => {
  assert.deepEqual(keLayar({ cacheReadPerItem: 2040000, orchestratorShare: 20 }), { cacheReadJt: 2.04, porsi: 20 });
});

test('layar ke kontrak: jt jadi bilangan bulat, tanpa galat floating point', () => {
  assert.deepEqual(keKontrak({ cacheReadJt: 2.04, porsi: 20 }), { cacheReadPerItem: 2040000, orchestratorShare: 20 });
  assert.equal(keKontrak({ cacheReadJt: 1.1, porsi: 5.5 }).cacheReadPerItem, 1100000);
});

test('di luar rentang kontrak ditolak sebelum dikirim', () => {
  assert.throws(() => keKontrak({ cacheReadJt: 2, porsi: 101 }));
  assert.throws(() => keKontrak({ cacheReadJt: 0, porsi: 20 }));
});
