// Seam: POST /api/buildings/:id/stop (controlRoutes + Conductor.stop + StopRegistry) dengan claude tiruan dan pemilik sesi tiruan.
// Menangkap: run Crew Control berhenti <= 5 dtk, respons 202 `stopping`, 409 no_active_run, 404, sesi terminal lewat registry
//   (bukan Harness), idempoten, run di gedung lain tidak ikut berhenti.
// Terlewat: Desktop asli (dipasang item be-pencatatan-gedung) dan sesi terminal nyata.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { StopRegistry } from '../src/conductor/index.js';
import type { Run } from '../src/contract/index.js';
import { projectId } from '../src/projects.js';
import fs from 'node:fs';
import path from 'node:path';
import Fastify from 'fastify';
import { Conductor } from '../src/conductor/index.js';
import { controlRoutes } from '../src/routes/control.js';
import { setupHarness, tmpProject, waitFor } from './helpers.js';

async function setup(maxRuns = 1) {
  const h = await setupHarness({ maxRuns: 3 });
  const { root } = tmpProject('x');
  const conductor = new Conductor({ store: h.store, harness: h.harness, maxRuns, workRoot: root });
  const app = Fastify();
  await app.register(controlRoutes, { store: h.store, conductor, workRoot: root });
  const building = (name: string) => {
    const dir = path.join(root, name);
    fs.mkdirSync(dir, { recursive: true });
    const id = projectId(dir);
    h.store.saveProject({ id, path: dir, name, teamId: null, batchSize: null, lastCommandId: null, lastActivityAt: null });
    return { id, dir };
  };
  const post = (id: string, payload: unknown) => app.inject({ method: 'POST', url: `/api/buildings/${id}/runs`, payload: payload as any });
  const close = async () => { h.close(); await app.close(); };
  return { ...h, conductor, app, root, building, post, close };
}


const stopUrl = (id: string) => ({ method: 'POST' as const, url: `/api/buildings/${id}/stop`, payload: {} as any });

test('stop run Crew Control: 202 stopping, proses mati dan status stopped <= 5 dtk, run gedung lain tetap jalan', async (t) => {
  const s = await setup(2); t.after(s.close);
  const [a, b] = ['a', 'b'].map(s.building);
  const ra = (await s.post(a.id, { prompt: '[stop]' })).json().run;
  const rb = (await s.post(b.id, { prompt: '[stop]' })).json().run;
  const t0 = Date.now();
  const r = await s.app.inject(stopUrl(a.id));
  assert.equal(r.statusCode, 202);
  assert.equal(r.json().run.id, ra.id);
  assert.equal(r.json().run.status, 'stopping');
  await waitFor(() => s.store.getRun(ra.id)!.status === 'stopped', 5000, 'stopped');
  assert.ok(Date.now() - t0 <= 5000);
  assert.equal(s.store.getRun(rb.id)!.status, 'running');
  assert.equal((await s.app.inject(stopUrl(a.id))).json().error.code, 'no_active_run'); // sudah berhenti
});

test('stop tanpa run aktif 409 no_active_run; gedung asing 404; body berisi 400', async (t) => {
  const s = await setup(); t.after(s.close);
  const a = s.building('a');
  assert.equal((await s.app.inject(stopUrl(a.id))).json().error.code, 'no_active_run');
  assert.equal((await s.app.inject(stopUrl('tidak-ada'))).statusCode, 404);
  assert.equal((await s.app.inject({ ...stopUrl(a.id), payload: { x: 1 } })).statusCode, 400);
});

test('sesi terminal: dihentikan lewat registry, bukan Harness; run lain tidak tersentuh', async (t) => {
  const s = await setup(); t.after(s.close);
  const a = s.building('a');
  const row: Run = {
    id: 'desk1', project: a.dir, projectName: 'a', prompt: 'terminal', model: null, origin: 'desktop', status: 'running', reason: null,
    lastLog: null, sessionId: 'sess-desk', pending: 0, tokens: null, startedAt: new Date().toISOString(), endedAt: null, durationMs: null,
  };
  s.store.saveRun(row, { projectId: projectId(a.dir), origin: 'desktop' });
  const calls: string[] = [];
  const reg: StopRegistry = s.conductor.stops;
  reg.add({
    owns: (id) => id === 'desk1',
    stop: (id) => { calls.push(id); const n = { ...row, status: 'stopped' as const, endedAt: new Date().toISOString() }; s.store.saveRun(n); return n; },
  });
  const r = await s.app.inject(stopUrl(a.id));
  assert.equal(r.statusCode, 202);
  assert.deepEqual(calls, ['desk1']);
  assert.equal(r.json().run.status, 'stopped');
  assert.equal(s.store.getRun('desk1')!.status, 'stopped');
});
