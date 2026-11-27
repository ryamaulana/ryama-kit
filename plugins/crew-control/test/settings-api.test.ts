// Seam: GET /api/settings membaca ambang energi dari SQLite dan batas run dari server.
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

test('GET /api/settings: bawaan, batas run, dan push key kosong', async () => {
  const t = setup();
  const r = await t.app.inject({ method: 'GET', url: '/api/settings' });
  assert.equal(r.statusCode, 200);
  assert.deepEqual(r.json(), {
    energy: { cacheReadPerItem: 2040000, orchestratorShare: 20 },
    defaults: { cacheReadPerItem: 2040000, orchestratorShare: 20 },
    maxRuns: { value: 2, editable: false, source: 'CREW_MAX_RUNS' },
    pushPublicKey: null,
  });
  await t.close();
});

test('GET /api/settings: ambang tersimpan di database terbaca', async () => {
  const t = setup();
  t.store.setSetting('energy.cache_read_per_item', '1500000');
  t.store.setSetting('energy.orchestrator_share', '35');
  const r = await t.app.inject({ method: 'GET', url: '/api/settings' });
  assert.deepEqual(r.json().energy, { cacheReadPerItem: 1500000, orchestratorShare: 35 });
  await t.close();
});
