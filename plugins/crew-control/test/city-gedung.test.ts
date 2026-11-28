// Seam: GET /api/buildings/:id lewat HTTP inject; data dari Store (:memory:) + team.json fullstack-dev yang asli.
// Menangkap: lantai dari tim + lobi (urutan, belum bekerja), status lantai, 3 agent paralel = 3 lantai bekerja, penghuni/tamu, fase, antre, canStart/canDelete, firstFloor, 404/410.
// Terlewat: penulisan data oleh Harness (tes lain), tampilan, rumus meter.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import Fastify from 'fastify';
import { buildingRoutes } from '../src/routes/buildings.js';
import { createCatalog } from '../src/teams/catalog.js';
import { Store } from '../src/store/index.js';
import type { Message, Run } from '../src/contract/index.js';

const NOW = new Date('2026-11-28T12:00:00Z');
const ago = (ms: number) => new Date(NOW.getTime() - ms).toISOString();
const MIN = 60_000;
const Z = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 };
const NODES = ['prd', 'ux', 'architect', 'backlog', 'pemeriksa-backlog', 'be', 'ui-designer', 'fe', 'qa', 'ui-critic', 'cyber'];

const run = (id: string, project: string, status: Run['status'], extra: Partial<Run> = {}): Run => ({
  id, project, projectName: 'x', prompt: 'x', model: null, origin: 'dashboard', status, reason: null, lastLog: null,
  sessionId: null, pending: 0, tokens: null, startedAt: ago(5 * MIN), endedAt: null, durationMs: null, ...extra,
});
const setup = async (maxRuns = 2) => {
  const store = new Store(':memory:');
  const catalog = createCatalog([path.resolve(import.meta.dirname, '..', '..')]);
  const app = Fastify();
  await app.register(buildingRoutes, { store, catalog, maxRuns, now: () => NOW });
  store.saveProject({ id: 'a', path: '/w/a', name: 'a', teamId: null, batchSize: null, lastCommandId: null, lastActivityAt: ago(MIN) });
  store.markFullstack('a');
  const get = async (id = 'a') => { const r = await app.inject({ method: 'GET', url: `/api/buildings/${id}` }); return { code: r.statusCode, body: r.json() }; };
  const act = (id: string, runId: string, agent: string, status: 'running' | 'done' | 'failed', itemKey: string | null = null) =>
    store.saveActivity({ id, runId, sessionId: 's', agent, inTeam: true, itemKey, round: 0, status, startedAt: ago(MIN), endedAt: null, modelUsed: null, toolCount: 0, files: [], tokens: Z });
  return { store, get, act };
};
const floor = (b: any, agent: string) => b.floors.find((f: any) => f.agent === agent);

test('gedung baru tanpa run: lobi + lantai urut tim, semua belum bekerja, bisa Mulai dan Hapus', async () => {
  const { get } = await setup();
  const { code, body } = await get();
  assert.equal(code, 200);
  assert.deepEqual(body.floors.map((f: any) => f.agent).slice(0, 12), ['orkestrator', ...NODES]); // agent di luar flow (pemeta-kode) = lantai baru di atasnya
  assert.deepEqual(body.floors.map((f: any) => f.order), body.floors.map((_: any, i: number) => i));
  assert.ok(body.floors.slice(1).every((f: any) => f.status === 'belum_bekerja' && !f.items.length));
  assert.equal(body.run, null); assert.equal(body.phase, null); assert.equal(body.queued, null);
  assert.deepEqual(body.canStart, { ok: true, reason: null }); assert.deepEqual(body.canDelete, { ok: true, reason: null });
  assert.equal(body.firstFloor, 'orkestrator');
});

test('tiga agent paralel = tiga lantai bekerja dengan item; run aktif mengunci Mulai dan Hapus dengan alasan', async () => {
  const { store, get, act } = await setup();
  store.saveRun(run('r1', '/w/a', 'running', { sessionId: 'sess-1' }), { projectId: 'a', origin: 'dashboard' });
  act('x1', 'r1', 'be', 'running', 'be-gedung'); act('x2', 'r1', 'fe', 'running', 'fe-kota'); act('x3', 'r1', 'ux', 'running');
  const { body } = await get();
  const working = body.floors.filter((f: any) => f.status === 'bekerja').map((f: any) => f.agent);
  assert.deepEqual(working, ['ux', 'be', 'fe']);
  assert.equal(body.workingFloors, 3);
  assert.deepEqual(floor(body, 'be').items, ['be-gedung']); assert.deepEqual(floor(body, 'ux').items, [null]);
  assert.equal(floor(body, 'be').since, ago(MIN));
  assert.equal(floor(body, 'orkestrator').status, 'diam');
  assert.equal(body.run.resumeCommand, 'claude --resume sess-1');
  assert.equal(body.canStart.ok, false); assert.match(body.canStart.reason, /run/);
  assert.equal(body.canDelete.ok, false); assert.match(body.canDelete.reason, /run aktif/);
  assert.equal(body.firstFloor, 'fe'); // tanpa menunggu/gagal: lantai bekerja teratas (urutan tertinggi)
});

test('lantai gagal, lantai selesai = diam, lobi bekerja saat tak ada subagent', async () => {
  const { store, get, act } = await setup();
  store.saveRun(run('r1', '/w/a', 'running'), { projectId: 'a', origin: 'dashboard' });
  act('x1', 'r1', 'qa', 'failed', 'qa-1'); act('x2', 'r1', 'prd', 'done');
  const { body } = await get();
  assert.equal(floor(body, 'qa').status, 'gagal'); assert.deepEqual(floor(body, 'qa').items, ['qa-1']);
  assert.equal(floor(body, 'prd').status, 'diam');
  assert.equal(floor(body, 'orkestrator').status, 'bekerja');
  assert.equal(body.firstFloor, 'qa');
});

test('menunggu: lantai peminta berstatus menunggu dan menjadi lantai pertama (mengalahkan gagal)', async () => {
  const { store, get, act } = await setup();
  store.saveRun(run('r1', '/w/a', 'needs_owner', { pending: 1 }), { projectId: 'a', origin: 'dashboard' });
  act('x1', 'r1', 'qa', 'failed'); act('x2', 'r1', 'be', 'running', 'be-1');
  const m = { id: 'm1', runId: 'r1', agent: 'be', kind: 'question', text: '', createdAt: ago(MIN), state: 'pending', questions: [{ question: 'Q?', header: null, multiSelect: false, options: [{ label: 'A', description: null }] }], tool: null, answer: null, answeredAt: null, sentOnResume: false } as unknown as Message;
  store.saveMessage(m);
  const { body } = await get();
  assert.equal(body.waiting, 1);
  assert.equal(floor(body, 'be').status, 'menunggu');
  assert.equal(body.firstFloor, 'be');
});

test('penghuni dan tamu per lantai; tamu hanya yang masih berkunjung dengan jumlah panggilan', async () => {
  const { store, get } = await setup();
  store.addResidentLoad('a', 'be', 'tdd', ago(2 * MIN)); store.addResidentLoad('a', 'be', 'tdd', ago(MIN));
  store.startGuestVisit({ id: 'g1', projectId: 'a', activityId: null, agent: 'be', skill: 'diagnosing-bugs', startedAt: ago(9 * MIN) });
  store.endGuestVisit('g1', ago(8 * MIN));
  store.startGuestVisit({ id: 'g2', projectId: 'a', activityId: null, agent: 'be', skill: 'diagnosing-bugs', startedAt: ago(MIN) });
  const { body } = await get();
  assert.deepEqual(floor(body, 'be').residents, [{ skill: 'tdd', loadCount: 2, lastLoadedAt: ago(MIN) }]);
  assert.deepEqual(floor(body, 'be').guests, [{ skill: 'diagnosing-bugs', since: ago(MIN), callCount: 2 }]);
  assert.deepEqual(floor(body, 'fe').guests, []);
});

test('fase berjalan (nama, jenis, selesai/total, gelombang) dan commandDraft dari milestone pertama belum selesai', async () => {
  const { store, get } = await setup();
  store.saveRun(run('r1', '/w/a', 'running'), { projectId: 'a', origin: 'dashboard' });
  const ms = (id: string, key: string, status: any, runId: string | null) => store.saveMilestone({ id, projectId: 'a', backlogKey: key, name: `Fase ${key}`, kind: 'backend', status, reviewRound: 0, runId, initialItemCount: 0, proposedAt: null, approvedAt: null, runningAt: null, readyReviewAt: null, acceptedAt: null });
  ms('m1', 'fase-1', 'accepted', null); ms('m2', 'fase-2', 'running', 'r1');
  const item = (key: string, mid: string, status: string) => store.saveItem({ projectId: 'a', itemKey: key, milestoneId: mid, title: key, agent: 'be', type: null, status, attempts: 0, origin: 'asli', fixOf: null, firstSeenAt: ago(MIN), doneAt: null, doneBatchId: null, tokens: Z });
  item('i1', 'm1', 'done'); item('i2', 'm2', 'done'); item('i3', 'm2', 'todo'); item('i4', 'm2', 'todo');
  store.saveBatch({ id: 'b1', runId: 'r1', milestoneId: 'm2', number: 1, sessionId: null, itemKeys: [], commitHash: null, commitError: null, startedAt: ago(MIN), endedAt: null, tokens: Z });
  store.saveBatch({ id: 'b2', runId: 'r1', milestoneId: 'm2', number: 2, sessionId: null, itemKeys: [], commitHash: null, commitError: null, startedAt: ago(MIN), endedAt: null, tokens: Z });
  const { body } = await get();
  assert.deepEqual(body.phase, { name: 'Fase fase-2', kind: 'backend', done: 1, total: 3, wave: 2 });
  assert.match(body.commandDraft, /fase-2/);
});

test('antre: queued berisi posisi dan batas; Mulai tertutup dengan alasan', async () => {
  const { store, get } = await setup(2);
  store.saveProject({ id: 'b', path: '/w/b', name: 'b', teamId: null, batchSize: null, lastCommandId: null, lastActivityAt: null });
  store.enqueueRun({ id: 'q1', projectId: 'b', prompt: 'p', model: null, createdAt: ago(2 * MIN) });
  store.enqueueRun({ id: 'q2', projectId: 'a', prompt: 'p', model: null, createdAt: ago(MIN) });
  const { body } = await get();
  assert.deepEqual(body.queued, { id: 'q2', position: 2, running: 0, max: 2 });
  assert.equal(body.canStart.ok, false); assert.match(body.canStart.reason, /mengantre/);
});

test('gedung lobi: hanya lantai lobi; 404 tak dikenal; 410 setelah disembunyikan', async () => {
  const { store, get } = await setup();
  store.saveProject({ id: 'l', path: '/w/l', name: 'l', teamId: null, batchSize: null, lastCommandId: null, lastActivityAt: null });
  const lobi = await get('l');
  assert.equal(lobi.code, 200);
  assert.deepEqual(lobi.body.floors.map((f: any) => f.agent), ['orkestrator']);
  assert.equal(lobi.body.firstFloor, 'orkestrator'); assert.equal(lobi.body.commandDraft, '');
  const none = await get('zzz');
  assert.equal(none.code, 404); assert.equal(none.body.error.code, 'not_found');
  store.hideProject('l', ago(MIN));
  const hidden = await get('l');
  assert.equal(hidden.code, 410); assert.equal(hidden.body.error.code, 'building_hidden');
});
