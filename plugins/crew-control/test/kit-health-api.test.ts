// Seam: HTTP GET /api/kit-health, /items, /drill/:metric lewat server sungguhan, data lewat Store.
// Menangkap: bentuk kontrak, saringan proyek/tim, bawaan 30 hari, urut + halaman 50, baris drill dengan runId/itemKey, 400/404.
// Terlewat: perhitungan angka (kit-health.test.ts) dan angka batch/milestone/review (kh01b).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { Harness } from '../src/harness/index.js';
import { createApp } from '../src/server.js';
import { Store } from '../src/store/index.js';
import { HealthDrill, HealthItems, KitHealth, type Run } from '../src/contract/index.js';
import { FAKE, tmpProject } from './helpers.js';

const tok = (input: number) => ({ input, output: 0, cacheRead: 0, cacheWrite: 0 });
const NOW = Date.now(); // satu jam acuan: Date.now() per panggilan membuat selisih 1 ms (tes flaky)
const T = (d: number) => new Date(NOW - d * 86_400_000).toISOString(); // d hari lalu

async function setup(nItems = 3) {
  const { root } = tmpProject('app');
  const store = new Store(':memory:');
  const harness = new Harness({ store, hookBaseUrl: 'http://127.0.0.1:1', bin: process.execPath, binArgs: [FAKE], maxRuns: 1 });
  const run = (id: string, projectId: string, teamId: string) => store.saveRun({
    id, project: `/p/${projectId}`, projectName: projectId, prompt: 'p', model: null, origin: 'dashboard', status: 'done', reason: null, lastLog: null,
    sessionId: null, pending: 0, tokens: null, startedAt: T(5), endedAt: null, durationMs: null,
  } as Run, { projectId, teamId, title: `Run ${id}` });
  run('R1', 'P1', 'fullstack'); run('R2', 'P2', 'lain');
  store.saveSession({ id: 'S1', runId: 'R1', batchId: null, kind: 'turn', startedAt: T(5), endedAt: T(5 - 1 / 24), end: 'normal', modelUsed: null, tokens: tok(100) });
  store.saveSession({ id: 'S2', runId: 'R1', batchId: null, kind: 'turn', startedAt: T(5 - 3 / 24), endedAt: T(5 - 4 / 24), end: 'normal', modelUsed: null, tokens: tok(50) });
  store.saveSession({ id: 'S3', runId: 'R2', batchId: null, kind: 'turn', startedAt: T(2), endedAt: T(2 - 1 / 24), end: 'normal', modelUsed: null, tokens: tok(70) });
  let n = 0;
  const act = (runId: string, sessionId: string, agent: string, itemKey: string, tokens: number, at: number) => store.saveActivity({
    id: `a${++n}`, runId, sessionId, agent, inTeam: true, itemKey, round: 1, status: 'done', startedAt: T(at), endedAt: T(at - 0.01), modelUsed: null, toolCount: 0, files: [], tokens: tok(tokens),
  });
  for (let i = 0; i < nItems; i++) act('R1', 'S1', 'be', `i${String(i).padStart(3, '0')}`, 10 * (i + 1), 5);
  act('R2', 'S3', 'ui', 'x1', 5, 2);
  store.saveRun({ ...({ id: 'Rold' } as Run), project: '/p/P1', projectName: 'P1', prompt: 'p', model: null, origin: 'dashboard', status: 'done', reason: null, lastLog: null, sessionId: null, pending: 0, tokens: null, startedAt: T(60), endedAt: null, durationMs: null } as Run, { projectId: 'P1', teamId: 'fullstack', title: 'Lama' });
  store.saveSession({ id: 'S9', runId: 'Rold', batchId: null, kind: 'turn', startedAt: T(60), endedAt: T(60), end: 'normal', modelUsed: null, tokens: tok(9999) });
  const app = createApp({ store, harness, workRoot: root, maxRuns: 1 });
  const srv = http.createServer();
  await new Promise<void>((r) => srv.listen(0, '127.0.0.1', r));
  const port = (srv.address() as { port: number }).port;
  await new Promise((r) => srv.close(r));
  await app.listen({ port, host: '127.0.0.1' });
  const get = async (url: string) => { const r = await fetch(`http://127.0.0.1:${port}${url}`); return { status: r.status, body: (await r.json()) as any }; };
  return { get, close: async () => { harness.shutdown(); await app.close(); } };
}

test('GET /api/kit-health: bawaan 30 hari, bentuk kontrak, saringan proyek dan tim', async () => {
  const s = await setup();
  try {
    const all = await s.get('/api/kit-health');
    assert.equal(all.status, 200);
    KitHealth.parse(all.body);
    assert.equal(all.body.metrics.find((m: any) => m.id === 'tokensTotal').value, 220); // sesi 60 hari lalu di luar rentang
    assert.equal(all.body.metrics.find((m: any) => m.id === 'turns').value, 3);
    assert.equal(Date.parse(all.body.range.to) - Date.parse(all.body.range.from), 30 * 86_400_000);
    assert.equal(all.body.waitByProject[0].projectId, 'P1');
    assert.equal(all.body.waitByProject[0].waitMs, 2 * 3600_000); // S1 selesai T-4j23j, S2 mulai T-4j21j
    const p = await s.get('/api/kit-health?project=P2');
    assert.equal(p.body.metrics.find((m: any) => m.id === 'tokensTotal').value, 70);
    const t = await s.get('/api/kit-health?team=fullstack');
    assert.equal(t.body.metrics.find((m: any) => m.id === 'tokensTotal').value, 150);
    const empty = await s.get('/api/kit-health?project=NONE');
    assert.equal(empty.body.metrics.find((m: any) => m.id === 'tokensTotal').value, null); // "belum ada data", bukan 0
  } finally { await s.close(); }
});

test('rentang tidak sah atau saringan berlebih ditolak 400 berformat galat', async () => {
  const s = await setup();
  try {
    for (const q of ['from=bukan-tanggal', 'from=2026-02-01T00:00:00Z&to=2026-01-01T00:00:00Z', `project=${'x'.repeat(201)}`]) {
      const r = await s.get(`/api/kit-health?${q}`);
      assert.equal(r.status, 400, q);
      assert.equal(r.body.error.code, 'invalid_request');
    }
    assert.equal((await s.get('/api/kit-health/items?sort=password')).status, 400);
    assert.equal((await s.get('/api/kit-health/items?page=0')).status, 400);
  } finally { await s.close(); }
});

test('GET /items: urut, 50 per halaman, total', async () => {
  const s = await setup(60);
  try {
    const p1 = await s.get('/api/kit-health/items?sort=itemKey&dir=asc');
    HealthItems.parse(p1.body);
    assert.equal(p1.body.total, 61); // 60 item P1 + x1
    assert.equal(p1.body.items.length, 50);
    assert.equal(p1.body.items[0].itemKey, 'i000');
    const p2 = await s.get('/api/kit-health/items?sort=itemKey&dir=asc&page=2');
    assert.equal(p2.body.items.length, 11);
    const top = await s.get('/api/kit-health/items?sort=tokens&dir=desc');
    assert.equal(top.body.items[0].itemKey, 'i059');
    assert.equal(top.body.items[0].tokens, 600);
    const fil = await s.get('/api/kit-health/items?project=P2');
    assert.deepEqual(fil.body.items.map((i: any) => [i.projectId, i.itemKey, i.runId, i.tokens]), [['P2', 'x1', 'R2', 5]]);
  } finally { await s.close(); }
});

test('GET /drill/:metric: baris dengan runId/itemKey, 404 untuk angka tak dikenal', async () => {
  const s = await setup();
  try {
    const d = await s.get('/api/kit-health/drill/tokensPerItem');
    HealthDrill.parse(d.body);
    assert.deepEqual(d.body.rows[0], { label: 'P1/i002', value: 30, runId: 'R1', itemKey: 'i002' });
    assert.equal(d.body.rows.length, 4);
    const w = await s.get('/api/kit-health/drill/waitMs');
    assert.equal(w.body.rows[0].runId, 'R1');
    assert.equal(w.body.rows[0].value, 2 * 3600_000);
    const a = await s.get('/api/kit-health/drill/agents');
    assert.deepEqual(a.body.rows[0], { label: 'be', value: 60, runId: 'R1' });
    assert.deepEqual((await s.get('/api/kit-health/drill/revisions')).body, { rows: [] }); // menunggu kh01b
    const bad = await s.get('/api/kit-health/drill/nope');
    assert.equal(bad.status, 404);
    assert.equal(bad.body.error.code, 'not_found');
  } finally { await s.close(); }
});
