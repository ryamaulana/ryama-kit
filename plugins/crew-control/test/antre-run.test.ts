// Seam: POST /api/buildings/:id/runs dan DELETE /api/queue/:id lewat app.inject (plugin controlRoutes + Conductor + Harness dengan claude tiruan).
// Menangkap: 201 + resumeCommand, 202 antre FIFO + mulai otomatis saat slot kosong, batal antre, project_busy, building_hidden,
//   perintah khusus terminal ditolak, input ketat, perintah berisiko dari run dashboard tetap ditanyakan (policy.ts), folder di luar CREW_WORK_ROOT.
// Terlewat: claude asli, rute terpasang di server.ts (item lain), restart server saat antre.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import Fastify from 'fastify';
import { Conductor } from '../src/conductor/index.js';
import { createApp } from '../src/server.js';
import { controlRoutes } from '../src/routes/control.js';
import { projectId } from '../src/projects.js';
import { setupHarness, tmpProject, waitFor } from './helpers.js';

export async function setup(maxRuns = 1) {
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

test('mulai run: 201 dengan resumeCommand claude --resume <sessionId>', async (t) => {
  const s = await setup(); t.after(s.close);
  const b = s.building('a');
  const r = await s.post(b.id, { prompt: 'halo [ok]' });
  assert.equal(r.statusCode, 201);
  const { run } = r.json();
  assert.match(run.sessionId, /^[0-9a-f-]{36}$/);
  assert.equal(run.resumeCommand, `claude --resume ${run.sessionId}`);
  assert.equal(run.origin, 'dashboard');
  assert.equal(s.store.getRun(run.id)!.project, fs.realpathSync(b.dir));
});

test('kapasitas penuh: 202 antre FIFO, mulai otomatis saat slot kosong, urutan dihormati', async (t) => {
  const s = await setup(1); t.after(s.close);
  const [a, b, c] = ['a', 'b', 'c'].map(s.building);
  const first = (await s.post(a.id, { prompt: '[stop]' })).json().run;
  const q1 = await s.post(b.id, { prompt: 'dua [ok]' });
  assert.equal(q1.statusCode, 202);
  assert.deepEqual({ ...q1.json().queued, id: 'x' }, { id: 'x', position: 1, running: 1, max: 1 });
  const q2 = await s.post(c.id, { prompt: 'tiga [ok]' });
  assert.equal(q2.json().queued.position, 2);
  assert.equal(s.store.listRuns(b.dir).length, 0);

  s.conductor.stop(first.id); // slot kosong -> b mulai dulu, c menunggu b selesai (jatah 1)
  await waitFor(() => s.store.listRuns(b.dir).length === 1, 8000, 'antrean pertama mulai');
  assert.equal(s.store.listRuns(c.dir).length, 0);
  await waitFor(() => s.store.listRuns(c.dir).length === 1, 12000, 'antrean kedua mulai setelah yang pertama selesai');
  assert.equal(s.store.listQueuedRuns().length, 0);
  assert.equal(s.store.listRuns(b.dir)[0]!.prompt, 'dua [ok]');
});

test('batalkan antre: 204; id sudah dimulai 409 already_started; id asing 404; yang dibatalkan tidak pernah jalan', async (t) => {
  const s = await setup(1); t.after(s.close);
  const [a, b] = ['a', 'b'].map(s.building);
  const first = (await s.post(a.id, { prompt: '[stop]' })).json().run;
  const qid = (await s.post(b.id, { prompt: 'batal' })).json().queued.id;
  assert.equal((await s.app.inject({ method: 'DELETE', url: `/api/queue/${qid}` })).statusCode, 204);
  assert.equal(s.store.listQueuedRuns().length, 0);
  assert.equal((await s.app.inject({ method: 'DELETE', url: '/api/queue/tidak-ada' })).statusCode, 404);

  const qid2 = (await s.post(b.id, { prompt: 'jalan [ok]' })).json().queued.id;
  s.conductor.stop(first.id);
  await waitFor(() => s.store.listRuns(b.dir).length === 1, 8000, 'antre mulai');
  const late = await s.app.inject({ method: 'DELETE', url: `/api/queue/${qid2}` });
  assert.equal(late.statusCode, 409);
  assert.equal(late.json().error.code, 'already_started');
  assert.equal(s.store.listRuns(b.dir).filter((r) => r.prompt === 'batal').length, 0);
});

test('gedung sudah punya run aktif atau antrean: 409 project_busy', async (t) => {
  const s = await setup(1); t.after(s.close);
  const [a, b] = ['a', 'b'].map(s.building);
  await s.post(a.id, { prompt: '[stop]' });
  assert.equal((await s.post(a.id, { prompt: 'lagi' })).json().error.code, 'project_busy');
  assert.equal((await s.post(b.id, { prompt: 'antre' })).statusCode, 202);
  assert.equal((await s.post(b.id, { prompt: 'antre lagi' })).json().error.code, 'project_busy');
});

test('perintah khusus terminal ditolak 400 terminal_only_command; tidak ada run dan tidak ada antrean', async (t) => {
  const s = await setup(); t.after(s.close);
  const b = s.building('a');
  for (const p of ['/clear', '/mcp', '/resume', '/compact lagi']) {
    const r = await s.post(b.id, { prompt: p });
    assert.equal(r.statusCode, 400, p);
    assert.equal(r.json().error.code, 'terminal_only_command');
  }
  assert.equal((await s.post(b.id, { prompt: '/clear' })).json().error.message, '/clear hanya bisa dipakai di terminal.');
  assert.equal(s.store.listRuns().length, 0);
  assert.equal(s.store.listQueuedRuns().length, 0);
});

test('input ketat dan gedung: field asing/prompt kosong/model asing 400, id asing 404, gedung disembunyikan 410', async (t) => {
  const s = await setup(); t.after(s.close);
  const b = s.building('a');
  for (const body of [{ prompt: '   ' }, { prompt: 'x'.repeat(8001) }, { prompt: 'x', model: 'gpt' }, { prompt: 'x', project: '/etc' }, {}]) {
    assert.equal((await s.post(b.id, body)).statusCode, 400, JSON.stringify(body).slice(0, 40));
  }
  assert.equal((await s.post('tidak-ada', { prompt: 'x' })).statusCode, 404);
  s.store.hideProject(b.id, new Date().toISOString());
  assert.equal((await s.post(b.id, { prompt: 'x' })).statusCode, 410);
  assert.equal(s.store.listRuns().length, 0);
});

test('gedung yang foldernya di luar CREW_WORK_ROOT atau hilang: 404 tanpa run', async (t) => {
  const s = await setup(); t.after(s.close);
  const out = tmpProject('luar');
  s.store.saveProject({ id: 'luar1', path: out.dir, name: 'luar', teamId: null, batchSize: null, lastCommandId: null, lastActivityAt: null });
  const gone = s.building('hilang');
  fs.rmSync(gone.dir, { recursive: true });
  for (const id of ['luar1', gone.id]) {
    const r = await s.post(id, { prompt: 'x' });
    assert.equal(r.statusCode, 404, id);
    assert.equal(r.json().error.code, 'not_found');
  }
  assert.equal(s.store.listRuns().length, 0);
});

test('aturan izin sama: perintah berisiko dari run dashboard tidak disetujui otomatis (needs_owner)', async (t) => {
  const s = await setup(); t.after(s.close);
  const b = s.building('a');
  const { run } = (await s.post(b.id, { prompt: '[izin-bahaya]' })).json();
  const row = await waitFor(() => { const r = s.store.getRun(run.id); return r && r.status === 'needs_owner' ? r : null; }, 8000, 'menunggu pemilik');
  assert.equal(row.pending, 1);
});

test('prompt dengan karakter shell disimpan apa adanya (tanpa shell)', async (t) => {
  const s = await setup(); t.after(s.close);
  const b = s.building('a');
  const prompt = '[ok] $(calc) ; echo "x" | `id` && rm -rf /';
  const { run } = (await s.post(b.id, { prompt })).json();
  assert.equal(s.store.getRun(run.id)!.prompt, prompt);
  await waitFor(() => s.store.getRun(run.id)!.status === 'done', 8000, 'run selesai tanpa efek samping');
});

/** Antrean sudah ada di DB sebelum server dibuat (sisa sebelum restart): satu folder di luar folder kerja di depan, satu sah. */
async function restartWithQueue(demo = false) {
  const h = await setupHarness({ maxRuns: 3 });
  const { root, dir } = tmpProject('sah');
  const outside = tmpProject('luar').dir;
  for (const [id, p] of [['luar1', outside], ['sah1', dir]] as const) {
    h.store.saveProject({ id, path: p, name: id, teamId: null, batchSize: null, lastCommandId: null, lastActivityAt: null });
    h.store.enqueueRun({ id: `q-${id}`, projectId: id, prompt: `${id} [ok]`, model: null, createdAt: new Date(Date.now() + (id === 'sah1' ? 1 : 0)).toISOString() });
  }
  if (demo) h.store.setSetting('demo_label', 'Data contoh');
  const app = createApp({ store: h.store, harness: h.harness, workRoot: root, maxRuns: 1 });
  await app.listen({ port: 0, host: '127.0.0.1' });
  const close = async () => { h.close(); await app.close(); };
  return { ...h, dir, outside, close };
}

test('server dimulai ulang: antrean tersimpan langsung jalan; folder di luar folder kerja dibatalkan, tidak dijalankan', async (t) => {
  const s = await restartWithQueue(); t.after(s.close);
  await waitFor(() => s.store.listRuns(s.dir).length === 1, 8000, 'antrean mulai tanpa pemicu lain');
  assert.equal(s.store.listRuns(s.outside).length, 0);
  assert.equal(s.store.listQueuedRuns().length, 0);
  const run = s.store.listRuns(s.dir)[0]!;
  assert.equal(run.prompt, 'sah1 [ok]');
  await waitFor(() => s.store.getRun(run.id)!.status === 'done', 8000, 'run selesai');
});

test('data contoh (demo_label): start server tidak menjalankan antrean', async (t) => {
  const s = await restartWithQueue(true); t.after(s.close);
  assert.equal(s.store.listRuns().length, 0);
  assert.equal(s.store.listQueuedRuns().length, 2);
});
