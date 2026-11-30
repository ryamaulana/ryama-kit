// Seam: plugin waitingRoutes lewat HTTP inject, data dari Store (:memory:) yang diisi seperti Harness/DesktopSessions menulisnya.
// Menangkap: gabungan dua sumber, klasifikasi izin/keputusan/desain, lantai, kedaluwarsa, tersembunyi bila dijawab di terminal, dismiss 409/204, filter building.
// Terlewat: penulisan pesan oleh Harness/DesktopSessions sungguhan, push, answer dan image (item lain).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import Fastify from 'fastify';
import { waitingRoutes } from '../src/routes/waiting.js';
import { Store } from '../src/store/index.js';
import type { Message, Run } from '../src/contract/index.js';
import { tmpProject } from './helpers.js';

const at = (s: number) => new Date(Date.UTC(2026, 10, 1, 0, 0, s)).toISOString();
const run = (id: string, project: string, status: Run['status'], origin: Run['origin']): Run => ({
  id, project, projectName: path.basename(project), prompt: 'x', model: null, origin, status, reason: null, lastLog: null,
  sessionId: null, pending: 0, tokens: null, startedAt: at(0), endedAt: null, durationMs: null,
});
const msg = (id: string, runId: string, p: Partial<Message>): Message => ({
  id, runId, kind: 'question', text: '', createdAt: at(1), state: 'pending', questions: null, tool: null, answer: null,
  answeredAt: null, sentOnResume: false, ...p,
});
const q = (question: string, header: string | null = null) => ({ question, header, multiSelect: false, options: [{ label: 'A', description: null }] });

async function setup() {
  const store = new Store(':memory:');
  const app = Fastify();
  await app.register(waitingRoutes, { store });
  return { store, app };
}
const get = async (app: Awaited<ReturnType<typeof setup>>['app'], url = '/api/waiting') => (await app.inject({ method: 'GET', url })).json();

test('menggabungkan harness dan desktop, mengklasifikasi izin, keputusan, desain, dan menyertakan lantai', async () => {
  const { store, app } = await setup();
  const { dir } = tmpProject('gedung');
  const exp = path.join(dir, 'docs', 'desain', 'ekspor', 'lofi');
  fs.mkdirSync(exp, { recursive: true });
  fs.writeFileSync(path.join(exp, 'b-kota.png'), 'x'); fs.writeFileSync(path.join(exp, 'a-lift.png'), 'x'); fs.writeFileSync(path.join(exp, 'catatan.txt'), 'x');
  store.saveRun(run('r1', dir, 'needs_owner', 'dashboard'), { projectId: 'b1', origin: 'dashboard' });
  store.saveRun(run('r2', dir, 'needs_owner', 'desktop'), { projectId: 'b1', origin: 'desktop' });
  store.saveMessage(msg('m-izin', 'r1', { kind: 'permission', createdAt: at(1), text: 'Izin', tool: { name: 'Edit', summary: 'src/a.ts', why: 'ubah' }, agent: 'be' }));
  store.saveMessage(msg('m-ask', 'r2', { createdAt: at(2), questions: [q('Pakai Postgres atau SQLite?')] }));
  store.saveMessage(msg('m-des', 'r1', { createdAt: at(3), questions: [q('Setujui lo-fi?\nEkspor: docs/desain/ekspor/lofi/', 'Gerbang desain')] }));

  const body = await get(app);
  assert.deepEqual(body.items.map((i: { id: string }) => i.id), ['m-izin', 'm-ask', 'm-des']);
  const [izin, ask, des] = body.items;
  assert.equal(izin.kind, 'izin'); assert.equal(izin.floor, 'be'); assert.equal(izin.permission.tool, 'Edit');
  assert.equal(izin.buildingId, 'b1'); assert.equal(izin.buildingName, 'gedung'); assert.equal(izin.state, 'menunggu');
  assert.equal(ask.kind, 'keputusan'); assert.equal(ask.floor, 'orkestrator'); assert.equal(ask.design, undefined);
  assert.equal(des.kind, 'desain'); assert.equal(des.design.gate, 'lofi');
  assert.deepEqual(des.design.images, [{ n: 0, name: 'a-lift.png' }, { n: 1, name: 'b-kota.png' }]);
  assert.deepEqual(body.expired, []);
});

test('judul Gerbang desain tanpa baris Ekspor, atau Ekspor di luar proyek, tetap tampil sebagai keputusan', async () => {
  const { store, app } = await setup();
  const { dir } = tmpProject('gedung');
  store.saveRun(run('r1', dir, 'needs_owner', 'dashboard'), { projectId: 'b1' });
  store.saveMessage(msg('a', 'r1', { createdAt: at(1), questions: [q('Setuju?', 'Gerbang desain')] }));
  store.saveMessage(msg('b', 'r1', { createdAt: at(2), questions: [q('Setuju?\nEkspor: ../../etc/', 'Gerbang desain')] }));
  const body = await get(app);
  assert.deepEqual(body.items.map((i: { kind: string }) => i.kind), ['keputusan', 'keputusan']);
});

test('sesi mati: item jadi kedaluwarsa; dijawab di terminal hilang; filter building', async () => {
  const { store, app } = await setup();
  const { dir } = tmpProject('gedung');
  const { dir: dir2 } = tmpProject('lain');
  store.saveRun(run('live', dir, 'needs_owner', 'desktop'), { projectId: 'b1' });
  store.saveRun(run('dead', dir, 'disconnected', 'desktop'), { projectId: 'b1' });
  store.saveRun(run('other', dir2, 'needs_owner', 'dashboard'), { projectId: 'b2' });
  const tool = { name: 'Bash', summary: 'ls', why: 'w' };
  store.saveMessage(msg('hidup', 'live', { kind: 'permission', tool }));
  store.saveMessage(msg('mati', 'dead', { kind: 'permission', tool }));
  store.saveMessage(msg('cancel-sistem', 'dead', { kind: 'permission', tool, state: 'cancelled', answer: { from: 'system', answers: null, decision: null, reason: null } }));
  store.saveMessage(msg('terminal', 'live', { kind: 'permission', tool, state: 'cancelled', answer: { from: 'desktop', answers: null, decision: null, reason: null } }));
  store.saveMessage(msg('dijawab', 'live', { kind: 'permission', tool, state: 'answered', answer: { from: 'dashboard', answers: null, decision: 'allow', reason: null } }));
  store.saveMessage(msg('lain', 'other', { kind: 'permission', tool }));

  const all = await get(app);
  assert.deepEqual(all.items.map((i: { id: string }) => i.id).sort(), ['hidup', 'lain']);
  assert.deepEqual(all.expired.map((i: { id: string }) => i.id).sort(), ['cancel-sistem', 'mati']);
  assert.ok(all.expired.every((i: { state: string }) => i.state === 'kedaluwarsa'));
  const b1 = await get(app, '/api/waiting?building=b1');
  assert.deepEqual(b1.items.map((i: { id: string }) => i.id), ['hidup']);
  assert.equal((await app.inject({ method: 'GET', url: '/api/waiting?x=1' })).statusCode, 400);
});

test('dismiss: 409 not_expired untuk yang menunggu, 204 untuk kedaluwarsa lalu hilang, 404 tak dikenal', async () => {
  const { store, app } = await setup();
  const { dir } = tmpProject('gedung');
  store.saveRun(run('live', dir, 'needs_owner', 'desktop'), { projectId: 'b1' });
  store.saveRun(run('dead', dir, 'failed', 'desktop'), { projectId: 'b1' });
  const tool = { name: 'Bash', summary: 'ls', why: 'w' };
  store.saveMessage(msg('hidup', 'live', { kind: 'permission', tool }));
  store.saveMessage(msg('mati', 'dead', { kind: 'permission', tool }));
  const post = (id: string) => app.inject({ method: 'POST', url: `/api/waiting/${id}/dismiss`, payload: {} });

  const r409 = await post('hidup');
  assert.equal(r409.statusCode, 409); assert.equal(r409.json().error.code, 'not_expired');
  assert.equal((await post('tidak-ada')).statusCode, 404);
  assert.equal((await post('mati')).statusCode, 204);
  const body = await get(app);
  assert.deepEqual(body.expired, []); assert.deepEqual(body.items.map((i: { id: string }) => i.id), ['hidup']);
});

test('canAlways selalu false, juga untuk run dashboard dengan perintah tak berisiko', async () => {
  const { store, app } = await setup();
  const { dir } = tmpProject('gedung');
  store.saveRun(run('r1', dir, 'needs_owner', 'dashboard'), { projectId: 'b1', origin: 'dashboard' });
  store.saveMessage(msg('aman', 'r1', { kind: 'permission', tool: { name: 'Bash', summary: 'cat ../catatan.txt', why: 'baca' } }));
  assert.equal((await get(app)).items[0].permission.canAlways, false);
});
