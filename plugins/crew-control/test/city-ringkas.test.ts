// Seam: GET /api/city dan DELETE /api/buildings/:id lewat HTTP inject; data dari Store (:memory:) seperti ditulis Harness/DesktopSessions.
// Menangkap: tiap aturan masalah UX 6.1 (menunggu, gagal, boros, data bolong, kedaluwarsa), lampu 7 hari, nama kembar, totals, hapus + 409.
// Terlewat: rumus meter (diuji di energy-*), penulisan pesan sungguhan, tampilan.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import Fastify from 'fastify';
import { cityRoutes } from '../src/routes/city.js';
import { Store } from '../src/store/index.js';
import type { Message, Run } from '../src/contract/index.js';

const NOW = new Date('2026-11-28T12:00:00Z');
const ago = (ms: number) => new Date(NOW.getTime() - ms).toISOString();
const MIN = 60_000, DAY = 86_400_000;
const Z = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 };

const run = (id: string, project: string, status: Run['status'], origin: Run['origin'] = 'desktop', startedAt = ago(MIN)): Run => ({
  id, project, projectName: 'x', prompt: 'x', model: null, origin, status, reason: null, lastLog: null,
  sessionId: null, pending: 0, tokens: null, startedAt, endedAt: null, durationMs: null,
});
const setup = async () => {
  const store = new Store(':memory:');
  const app = Fastify();
  await app.register(cityRoutes, { store, now: () => NOW });
  const building = (id: string, p: string, name: string, last: string | null) =>
    store.saveProject({ id, path: p, name, teamId: null, batchSize: null, lastCommandId: null, lastActivityAt: last });
  const city = async () => (await app.inject({ method: 'GET', url: '/api/city' })).json();
  const act = (id: string, runId: string, agent: string, status: 'running' | 'done' | 'failed', at = ago(MIN)) =>
    store.saveActivity({ id, runId, sessionId: 's', agent, inTeam: true, itemKey: null, round: 0, status, startedAt: at, endedAt: null, modelUsed: null, toolCount: 0, files: [], tokens: Z });
  return { store, app, building, city, act };
};
const byId = (c: any, id: string) => c.buildings.find((b: any) => b.id === id);

test('lampu: aktif saat agent bekerja, diam saat aktivitas baru, mati >= 7 hari (gedung tetap ada)', async () => {
  const { store, building, city, act } = await setup();
  building('a', '/w/a', 'a', ago(MIN)); building('b', '/w/b', 'b', ago(6 * DAY)); building('c', '/w/c', 'c', ago(7 * DAY)); building('d', '/w/d', 'd', null);
  store.saveRun(run('r1', '/w/a', 'running'), { projectId: 'a', origin: 'desktop' });
  act('x1', 'r1', 'be', 'running');
  const c = await city();
  assert.deepEqual(c.buildings.map((b: any) => [b.id, b.light]).sort(), [['a', 'aktif'], ['b', 'diam'], ['c', 'mati'], ['d', 'mati']]);
  assert.equal(c.totals.working, 1);
  assert.equal(byId(c, 'a').workingFloors, 1);
});

test('nama kembar ditambah folder induk; nama unik tetap; plot tetap dan plotCount', async () => {
  const { building, city } = await setup();
  building('a', '/w/satu/app', 'app', ago(MIN)); building('b', '/w/dua/app', 'app', ago(MIN)); building('c', '/w/x/lain', 'lain', ago(MIN));
  const c = await city();
  assert.equal(byId(c, 'a').displayName, 'app (satu)'); assert.equal(byId(c, 'b').displayName, 'app (dua)'); assert.equal(byId(c, 'c').displayName, 'lain');
  assert.deepEqual(c.buildings.map((b: any) => b.plot).sort(), [1, 2, 3]);
  assert.equal(c.plotCount, 3);
  const again = await city();
  assert.equal(byId(again, 'a').plot, byId(c, 'a').plot);
});

test('menunggu dihitung per gedung + terlama; kedaluwarsa terpisah dan tidak masuk angka menunggu', async () => {
  const { store, building, city } = await setup();
  building('a', '/w/a', 'a', ago(MIN)); building('b', '/w/b', 'b', ago(MIN));
  store.saveRun(run('r1', '/w/a', 'needs_owner'), { projectId: 'a', origin: 'desktop' });
  store.saveRun(run('r2', '/w/b', 'done'), { projectId: 'b', origin: 'desktop' }); // sesi sudah mati
  const m = (id: string, runId: string, at: string): Message => ({ id, runId, kind: 'question', text: '', createdAt: at, state: 'pending', questions: [{ question: 'Q?', header: null, multiSelect: false, options: [{ label: 'A', description: null }] }], tool: null, answer: null, answeredAt: null, sentOnResume: false });
  store.saveMessage(m('m1', 'r1', ago(12 * MIN))); store.saveMessage(m('m2', 'r1', ago(3 * MIN))); store.saveMessage(m('m3', 'r2', ago(5 * MIN)));
  const c = await city();
  assert.equal(byId(c, 'a').waiting, 2); assert.equal(byId(c, 'a').oldestWaitingAt, ago(12 * MIN)); assert.equal(byId(c, 'b').waiting, 0);
  assert.equal(c.totals.waiting, 2); assert.equal(c.totals.oldestWaitingAt, ago(12 * MIN)); assert.equal(c.totals.expired, 1);
});

test('gagal: lantai gagal pada run terakhir menandai gedung; lantai yang lalu pulih tidak', async () => {
  const { store, building, city, act } = await setup();
  building('a', '/w/a', 'a', ago(MIN)); building('b', '/w/b', 'b', ago(MIN));
  store.saveRun(run('r1', '/w/a', 'running'), { projectId: 'a', origin: 'desktop' });
  store.saveRun(run('r2', '/w/b', 'running'), { projectId: 'b', origin: 'desktop' });
  act('a1', 'r1', 'be', 'failed', ago(5 * MIN)); act('a2', 'r1', 'fe', 'done');
  act('b1', 'r2', 'be', 'failed', ago(5 * MIN)); act('b2', 'r2', 'be', 'done', ago(2 * MIN));
  const c = await city();
  assert.equal(byId(c, 'a').failed, true); assert.equal(byId(c, 'b').failed, false);
});

test('boros: meter boros dihitung di totals.wasteful; tanpa run = tanpa_data', async () => {
  const { store, building, city } = await setup();
  building('a', '/w/a', 'a', ago(MIN)); building('b', '/w/b', 'b', ago(MIN));
  store.saveRun(run('r1', '/w/a', 'done'), { projectId: 'a', origin: 'dashboard' });
  // 1 item selesai, cache read 3.000.000 > 1,2 x ambang 2.040.000
  store.saveSession({ id: 's1', runId: 'r1', batchId: null, kind: 'batch', startedAt: ago(MIN), endedAt: null, end: null, modelUsed: null, tokens: { ...Z, cacheRead: 3_000_000 } });
  store.saveBatch({ id: 'b1', runId: 'r1', milestoneId: null, number: 1, sessionId: 's1', itemKeys: ['t1'], commitHash: null, commitError: null, startedAt: ago(MIN), endedAt: null, tokens: Z, result: { done: ['t1'], failed: [], added: [] } });
  store.saveItem({ projectId: 'a', itemKey: 't1', milestoneId: null, title: 't', agent: 'be', type: null, status: 'done', attempts: 1, origin: 'asli', fixOf: null, firstSeenAt: ago(MIN), doneAt: ago(MIN), doneBatchId: 'b1', tokens: Z });
  const c = await city();
  assert.equal(byId(c, 'a').meter.status, 'boros'); assert.equal(c.totals.wasteful, 1);
  assert.equal(byId(c, 'b').meter.status, 'tanpa_data'); assert.equal(byId(c, 'b').runStatus, null);
});

test('data bolong dan antre run', async () => {
  const { store, building, city } = await setup();
  building('a', '/w/a', 'a', ago(MIN)); building('b', '/w/b', 'b', ago(MIN));
  store.addRunGap({ id: 'g1', projectId: 'a', runId: null, fromAt: ago(2 * MIN), toAt: ago(MIN) });
  store.enqueueRun({ id: 'q1', projectId: 'b', prompt: 'p', model: null, createdAt: ago(MIN) });
  const c = await city();
  assert.equal(byId(c, 'a').gap, true); assert.equal(byId(c, 'b').gap, false); assert.equal(c.totals.queued, 1);
});

test('hapus: 204 menyembunyikan; muncul lagi saat unhide; 409 run aktif; 404; body asing 400', async () => {
  const { store, app, building, city } = await setup();
  building('a', '/w/a', 'a', ago(MIN)); building('b', '/w/b', 'b', ago(MIN));
  store.saveRun(run('r1', '/w/b', 'running'), { projectId: 'b', origin: 'desktop' });
  const del = (id: string, payload: object = {}) => app.inject({ method: 'DELETE', url: `/api/buildings/${id}`, payload });
  assert.equal((await del('a', { x: 1 })).statusCode, 400);
  assert.equal((await del('a')).statusCode, 204);
  assert.deepEqual((await city()).buildings.map((b: any) => b.id), ['b']);
  assert.equal(store.projectCity('a')?.hiddenAt, NOW.toISOString());
  const busy = await del('b'); assert.equal(busy.statusCode, 409); assert.equal(busy.json().error.code, 'run_active');
  assert.equal((await del('zzz')).statusCode, 404);
  store.unhideProject('a'); // sesi baru di folder itu
  assert.equal((await city()).buildings.length, 2);
});
