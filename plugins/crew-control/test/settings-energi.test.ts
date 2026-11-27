// Seam: PUT /api/settings/energy lewat app.inject (Fastify) di atas Store ':memory:'.
// Menangkap: simpan ambang dan respons Settings, GET membaca nilai baru, skema strict (field ekstra, tipe, batas 1..1e9 dan 1..100,
// bilangan bulat untuk cache read), galat 400 invalid_request tidak mengubah nilai tersimpan.
// Terlewat: layar Pengaturan (item fe) dan pemakaian ambang oleh kota/laporan (dites di energy-meter).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Harness } from '../src/harness/index.js';
import { createApp } from '../src/server.js';
import { Store } from '../src/store/index.js';
import { FAKE, tmpProject } from './helpers.js';

function setup() {
  const { root } = tmpProject('x');
  const store = new Store(':memory:');
  const harness = new Harness({ store, hookBaseUrl: 'http://127.0.0.1:1', bin: process.execPath, binArgs: [FAKE], maxRuns: 2 });
  const app = createApp({ store, harness, workRoot: root, maxRuns: 2 });
  return { store, app, close: () => { harness.shutdown(); return app.close(); } };
}
type App = ReturnType<typeof setup>['app'];
const put = (app: App, payload: unknown) => app.inject({ method: 'PUT', url: '/api/settings/energy', payload: payload as object });

test('PUT /api/settings/energy menyimpan ambang dan mengembalikan Settings', async () => {
  const t = setup();
  const r = await put(t.app, { cacheReadPerItem: 1500000, orchestratorShare: 12.5 });
  assert.equal(r.statusCode, 200);
  assert.deepEqual(r.json().energy, { cacheReadPerItem: 1500000, orchestratorShare: 12.5 });
  assert.deepEqual(r.json().defaults, { cacheReadPerItem: 2040000, orchestratorShare: 20 });
  const g = await t.app.inject({ method: 'GET', url: '/api/settings' });
  assert.deepEqual(g.json().energy, { cacheReadPerItem: 1500000, orchestratorShare: 12.5 });
  assert.deepEqual(t.store.getEnergyThresholds(), { cacheReadPerItem: 1500000, orchestratorShare: 12.5 });
  await t.close();
});

test('PUT batas bawah dan atas diterima (1 dan 1e9, 1 dan 100)', async () => {
  const t = setup();
  for (const body of [{ cacheReadPerItem: 1, orchestratorShare: 1 }, { cacheReadPerItem: 1e9, orchestratorShare: 100 }]) {
    const r = await put(t.app, body);
    assert.equal(r.statusCode, 200, JSON.stringify(body));
    assert.deepEqual(r.json().energy, body);
  }
  await t.close();
});

test('PUT ditolak 400 invalid_request dan nilai lama tetap', async () => {
  const t = setup();
  await put(t.app, { cacheReadPerItem: 1000, orchestratorShare: 30 });
  const bad: unknown[] = [
    { cacheReadPerItem: 0, orchestratorShare: 20 }, { cacheReadPerItem: 1e9 + 1, orchestratorShare: 20 }, { cacheReadPerItem: 1.5, orchestratorShare: 20 },
    { cacheReadPerItem: 1000, orchestratorShare: 0 }, { cacheReadPerItem: 1000, orchestratorShare: 100.01 }, { cacheReadPerItem: '1000', orchestratorShare: 20 },
    { cacheReadPerItem: 1000 }, { orchestratorShare: 20 }, { cacheReadPerItem: 1000, orchestratorShare: 20, extra: 1 }, {}, [],
  ];
  for (const body of bad) {
    const r = await put(t.app, body);
    assert.equal(r.statusCode, 400, JSON.stringify(body));
    assert.equal(r.json().error.code, 'invalid_request');
  }
  assert.deepEqual(t.store.getEnergyThresholds(), { cacheReadPerItem: 1000, orchestratorShare: 30 });
  await t.close();
});
