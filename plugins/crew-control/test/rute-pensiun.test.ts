// Seam: HTTP createApp. Rute yang hanya dipakai tampilan lama sudah dipensiunkan (ARCHITECTURE 2); rute yang masih dipakai tetap ada.
// Menangkap: rute lama terpasang lagi atau rute yang dipertahankan ikut terhapus. Terlewat: isi respons rute yang dipertahankan.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Harness } from '../src/harness/index.js';
import { createApp } from '../src/server.js';
import { Store } from '../src/store/index.js';
import { FAKE, tmpProject } from './helpers.js';

const GONE = [
  ['GET', '/api/folders'], ['POST', '/api/folders'], ['GET', '/api/projects'], ['GET', '/api/projects/x'], ['PUT', '/api/projects/x/settings'],
  ['DELETE', '/api/projects/x/rules/y'], ['GET', '/api/runs'], ['GET', '/api/compare?a=a&b=b'], ['GET', '/api/kit-health'], ['GET', '/api/kit-health/items'],
  ['GET', '/api/kit-health/drill/agents'], ['GET', '/api/milestones/x'], ['POST', '/api/milestones/x/approve'], ['POST', '/api/milestones/x/fixes'],
  ['GET', '/api/evidence/x/file'], ['GET', '/api/evidence/x/asset?path=a'],
] as const;

test('rute tampilan lama menjawab 404 rute tidak ditemukan; rute yang dipertahankan tetap ada', async (t) => {
  const { root } = tmpProject('app');
  const store = new Store(':memory:');
  const harness = new Harness({ store, hookBaseUrl: 'http://127.0.0.1:1', bin: process.execPath, binArgs: [FAKE], maxRuns: 1 });
  const app = createApp({ store, harness, workRoot: root, maxRuns: 1 });
  t.after(async () => { harness.shutdown(); await app.close(); });
  const call = (method: 'GET' | 'POST' | 'PUT' | 'DELETE', url: string) =>
    app.inject({ method, url, headers: { host: 'localhost:4780', 'content-type': 'application/json' }, ...(method === 'GET' ? {} : { payload: '{}' }) });
  for (const [m, url] of GONE) {
    const r = await call(m, url);
    assert.equal(r.statusCode, 404, `${m} ${url}`);
    assert.equal(r.json().error.message, 'Rute tidak ditemukan.', `${m} ${url}`);
  }
  for (const url of ['/api/health', '/api/config', '/api/city', '/api/settings', '/api/commands', '/api/waiting']) assert.equal((await call('GET', url)).statusCode, 200, url);
  assert.equal((await call('GET', '/api/runs/x')).json().error.message, 'Run tidak ditemukan.');
});
