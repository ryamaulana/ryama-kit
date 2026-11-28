// Seam: GET /api/buildings/:id/detail lewat HTTP inject; Store :memory: + docs/backlog.json di folder sementara.
// Menangkap: angka sama dengan backlog.json (item selesai/total, kerja ulang, fase) dan token sesi (run, gedung, run sebelumnya), pilihan run, saringan agent+fase, gagal di atas, backlogError, 400/404, batas 50.
// Terlewat: tampilan, penulisan data oleh Harness, rumus cache read per item (tes meter).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import Fastify from 'fastify';
import { detailRoutes } from '../src/routes/detail.js';
import { createCatalog } from '../src/teams/catalog.js';
import { Store } from '../src/store/index.js';
import type { Run } from '../src/contract/index.js';

const NOW = new Date('2026-11-28T12:00:00Z');
const MIN = 60_000;
const ago = (ms: number) => new Date(NOW.getTime() - ms).toISOString();
const Z = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 };
const run = (id: string, project: string, status: Run['status'], extra: Partial<Run> = {}): Run => ({
  id, project, projectName: 'x', prompt: 'x', model: null, origin: 'dashboard', status, reason: null, lastLog: null,
  sessionId: null, pending: 0, tokens: null, startedAt: ago(60 * MIN), endedAt: null, durationMs: null, ...extra,
});
const BACKLOG = {
  project: 'x', milestones: [{ id: 'm1', name: 'Fase satu', kind: 'Backend' }, { id: 'm2', name: 'Fase dua', kind: 'UI' }],
  items: [
    { id: 'a', status: 'done', milestone: 'm1', origin: 'asli' }, { id: 'b', status: 'done', milestone: 'm1', origin: 'asli' },
    { id: 'c', status: 'failed', milestone: 'm1', origin: 'perbaikan', fixOf: 'a' }, { id: 'd', status: 'todo', milestone: 'm2', origin: 'asli' },
    { id: 'e', status: 'rejected', milestone: 'm2' }, { id: 'f', status: 'parked', milestone: 'm2' },
  ],
};

const setup = async (backlog: string | object | null = BACKLOG) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'detail-'));
  fs.mkdirSync(path.join(dir, 'docs'));
  if (backlog !== null) fs.writeFileSync(path.join(dir, 'docs', 'backlog.json'), typeof backlog === 'string' ? backlog : JSON.stringify(backlog));
  const store = new Store(':memory:');
  const catalog = createCatalog([path.resolve(import.meta.dirname, '..', '..')]);
  const app = Fastify();
  await app.register(detailRoutes, { store, catalog, maxRuns: 2, backlogFile: 'docs/backlog.json', now: () => NOW });
  store.saveProject({ id: 'a', path: dir, name: 'a', teamId: null, batchSize: null, lastCommandId: null, lastActivityAt: null });
  store.markFullstack('a');
  const get = async (qs = '', id = 'a') => { const r = await app.inject({ method: 'GET', url: `/api/buildings/${id}/detail${qs}` }); return { code: r.statusCode, body: r.json() }; };
  const sess = (id: string, runId: string, tokens: { input: number; output: number; cacheRead?: number }) =>
    store.saveSession({ id, runId, batchId: null, kind: 'turn', startedAt: ago(30 * MIN), endedAt: null, end: null, modelUsed: null, tokens: { ...Z, ...tokens } });
  const act = (id: string, runId: string, agent: string, status: 'running' | 'done' | 'failed', itemKey: string | null, startedAt = ago(MIN)) =>
    store.saveActivity({ id, runId, sessionId: 's', agent, inTeam: true, itemKey, round: 0, status, startedAt, endedAt: null, modelUsed: null, toolCount: 0, files: [], tokens: Z });
  const addRun = (id: string, status: Run['status'], extra: Partial<Run> = {}, origin: 'dashboard' | 'desktop' = 'dashboard') =>
    store.saveRun(run(id, dir, status, { origin, ...extra }), { projectId: 'a', origin });
  return { store, get, sess, act, addRun, dir };
};

test('angka sama dengan backlog.json dan token sesi; run sebelumnya jadi baseline; total gedung terpisah dari run', async () => {
  const { get, sess, addRun } = await setup();
  addRun('r0', 'done', { startedAt: ago(300 * MIN), endedAt: ago(240 * MIN), durationMs: 60 * MIN });
  addRun('r1', 'running');
  sess('s0', 'r0', { input: 1000, output: 500 }); sess('s1', 'r1', { input: 2000, output: 1000, cacheRead: 300 });
  const { code, body } = await get();
  assert.equal(code, 200);
  assert.equal(body.run.id, 'r1');
  assert.deepEqual(body.runs.map((r: any) => r.id), ['r1', 'r0']);
  assert.deepEqual(body.numbers, { runTokens: 3000, cacheReadPerItem: null, itemsDone: 2, itemsTotal: 4, durationMs: 60 * MIN, reworkItems: 1, buildingTokens: 4500, prevRunTokens: 1500 });
  assert.deepEqual(body.phases, [
    { id: 'm1', name: 'Fase satu', kind: 'Backend', done: 2, total: 3, wave: null },
    { id: 'm2', name: 'Fase dua', kind: 'UI', done: 0, total: 1, wave: null },
  ]);
  assert.equal(body.backlogError, null);
  const old = (await get('?run=r0')).body;
  assert.equal(old.run.id, 'r0'); assert.equal(old.numbers.runTokens, 1500); assert.equal(old.numbers.prevRunTokens, null);
  assert.equal(old.numbers.durationMs, 60 * MIN); assert.equal(old.numbers.buildingTokens, 4500);
});

test('pemanggilan: gagal di atas lalu terbaru; saring agent dan fase; skill dari kunjungan tamu; events terbaru dulu', async () => {
  const { store, get, act, addRun, sess } = await setup();
  addRun('r1', 'running'); sess('s1', 'r1', { input: 1, output: 1 });
  act('x1', 'r1', 'be', 'done', 'a', ago(5 * MIN)); act('x2', 'r1', 'be', 'failed', 'c', ago(9 * MIN));
  act('x3', 'r1', 'fe', 'done', 'd', ago(1 * MIN)); act('x4', 'r1', 'qa', 'done', null, ago(2 * MIN));
  store.startGuestVisit({ id: 'g1', projectId: 'a', activityId: 'x3', agent: 'fe', skill: 'impeccable', startedAt: ago(MIN) });
  const all = (await get()).body;
  assert.deepEqual(all.invocations.map((i: any) => i.id), ['x2', 'x3', 'x4', 'x1']);
  assert.equal(all.invocations[1].skill, 'impeccable'); assert.equal(all.invocations[0].skill, null);
  assert.deepEqual((await get('?agent=be')).body.invocations.map((i: any) => i.id), ['x2', 'x1']);
  assert.deepEqual((await get('?phase=m2')).body.invocations.map((i: any) => i.id), ['x3']);
  assert.deepEqual((await get('?phase=m1&agent=be')).body.invocations.map((i: any) => i.id), ['x2', 'x1']);
  assert.deepEqual((await get('?phase=m1&agent=fe')).body.invocations, []);
  assert.ok(all.events.length > 0 && all.events.length <= 50);
  assert.ok(all.events.every((e: any, i: number, a: any[]) => !i || a[i - 1].at >= e.at));
});

test('backlog tidak ada atau rusak: phases null + backlogError; item 0/0; sesi lain = run desktop; data bolong', async () => {
  const none = await setup(null);
  none.addRun('r1', 'running'); none.addRun('d1', 'done', { endedAt: ago(MIN) }, 'desktop');
  none.store.addRunGap({ id: 'gap1', projectId: 'a', runId: null, fromAt: ago(30 * MIN), toAt: ago(20 * MIN) });
  const n = (await none.get()).body;
  assert.equal(n.phases, null); assert.equal(n.backlogError, 'tidak_ada');
  assert.equal(n.numbers.itemsDone, 0); assert.equal(n.numbers.itemsTotal, 0);
  assert.deepEqual(n.otherSessions.map((r: any) => r.id), ['d1']);
  assert.deepEqual(n.gaps, [{ id: 'gap1', runId: null, fromAt: ago(30 * MIN), toAt: ago(20 * MIN) }]);
  const bad = await setup('{ rusak');
  assert.equal((await bad.get()).body.backlogError, 'rusak'); assert.equal((await bad.get()).body.phases, null);
});

test('galat: gedung tidak ada 404, run asing 404, query ekstra 400; runs maks 50', async () => {
  const { get, addRun } = await setup();
  assert.equal((await get('', 'zzz')).code, 404);
  assert.equal((await get('?run=nope')).code, 404);
  assert.equal((await get('?foo=1')).code, 400);
  assert.equal((await get('?agent=')).code, 400);
  const empty = await get();
  assert.equal(empty.code, 200); assert.equal(empty.body.run, null); assert.equal(empty.body.numbers.runTokens, 0);
  for (let i = 0; i < 55; i++) addRun(`r${i}`, 'done', { startedAt: ago((100 - i) * MIN), endedAt: ago(1) });
  assert.equal((await get()).body.runs.length, 50);
});
