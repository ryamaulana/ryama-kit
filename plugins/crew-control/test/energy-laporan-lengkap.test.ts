// Seam: GET /api/buildings/:id/energy (Fastify inject, energyRoutes) dengan CLI backlog.js asli, sesi terminal TANPA tabel items.
// Menangkap: status/cache per item fase dari docs/backlog.json (logika bersama meter.ts), kerja ulang fase dari origin backlog,
//   fase tanpa pemanggilan tetap tampil, lantai untuk setiap fase, pembanding bawaan = run sebelumnya.
// Terlewat: pemetaan klien (test/client-detail-energi.test.ts) dan rumus status (formula.ts, dites terpisah).
// Nilai harapan dihitung tangan dari fixture (komentar di bawah), ambang cache 1000 per item.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import Fastify from 'fastify';
import { Store } from '../src/store/index.js';
import { energyRoutes } from '../src/routes/energy.js';
import type { Run } from '../src/contract/index.js';

const CLI = path.resolve(import.meta.dirname, '../../../skills/backlog/backlog.js');
const cfg = { file: 'docs/backlog.json', cli: ['node', CLI] };
const tk = (input: number, cacheRead = 0) => ({ input, output: 0, cacheRead, cacheWrite: 0 });
const at = (m: number) => `2026-11-01T10:${String(m).padStart(2, '0')}:00.000Z`;
const item = (id: string, milestone: string, extra: object = {}) => ({ id, title: id.toUpperCase(), status: 'done', milestone, agent: 'be', attempts: 1, startedAt: at(0), finishedAt: at(10), ...extra });
const BACKLOG = {
  project: 'x', milestones: [{ id: 'm1', name: 'Backend', kind: 'Backend' }, { id: 'm2', name: 'UI', kind: 'UI' }, { id: 'm3', name: 'Rilis', kind: 'Rilis' }],
  items: [item('a', 'm1', { origin: 'perbaikan', fixOf: 'b' }), item('b', 'm1'), item('c', 'm2'), item('d', 'm3')],
};

/*
 Run terminal (origin desktop), tabel items kosong. R1 (terbaru): a be 100 tok/cache 3000, b fe 300/1000, c be 50/100; d (m3) tidak dipanggil.
 Fase m1: selesai a,b = 2 -> cache 4000/2 = 2000 > 1200 boros; kerja ulang a 100/400 = 25%; lantai fe 300 (75%, top), be 100 (25%).
 Fase m2: 100/1 = 100 hemat; lantai be 50 (100%, top). Fase m3: token 0, tanpa_data, lantai kosong.
 R2 (lebih lama): sesi 200 tok cache 500, aktivitas a 100 tok cache 500 -> cache per item 500/1.
*/
async function setup() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'energi-lengkap-'));
  fs.mkdirSync(path.join(dir, 'docs'));
  fs.writeFileSync(path.join(dir, cfg.file), JSON.stringify(BACKLOG));
  const s = new Store(':memory:');
  s.setSetting('energy.cache_read_per_item', '1000');
  s.saveProject({ id: 'P', path: dir, name: 'x', teamId: null, batchSize: null, lastCommandId: null, lastActivityAt: null });
  const run = (id: string, m: number): Run => ({ id, project: dir, projectName: 'x', prompt: 'p', model: null, origin: 'desktop', status: 'done', reason: null, lastLog: null,
    sessionId: `S-${id}`, pending: 0, tokens: null, startedAt: at(m), endedAt: null, durationMs: null });
  const sess = (rid: string, input: number, cacheRead: number) => s.saveSession({ id: `S-${rid}`, runId: rid, batchId: null, kind: 'turn', startedAt: at(0), endedAt: null, end: null, modelUsed: null, tokens: tk(input, cacheRead) });
  const act = (rid: string, n: number, agent: string, itemKey: string, t: ReturnType<typeof tk>) =>
    s.saveActivity({ id: `A-${rid}-${n}`, runId: rid, sessionId: `S-${rid}`, agent, inTeam: true, itemKey, round: 0, status: 'done', startedAt: at(0), endedAt: at(1), modelUsed: null, toolCount: 0, files: [], tokens: t });
  s.saveRun(run('R2', 1), { projectId: 'P', origin: 'desktop' });
  sess('R2', 200, 500); act('R2', 0, 'be', 'a', tk(100, 500));
  s.saveRun(run('R1', 30), { projectId: 'P', origin: 'desktop' });
  sess('R1', 1000, 4100); act('R1', 0, 'be', 'a', tk(100, 3000)); act('R1', 1, 'fe', 'b', tk(300, 1000)); act('R1', 2, 'be', 'c', tk(50, 100));
  assert.equal(s.listItems('P').length, 0);
  const a = Fastify();
  await a.register(energyRoutes, { store: s, backlog: cfg });
  return async (url: string) => { const r = await a.inject({ method: 'GET', url }); assert.equal(r.statusCode, 200, r.body); return r.json(); };
}

test('sesi terminal tanpa tabel items: status, cache per item, dan kerja ulang fase dari backlog.json', async () => {
  const body = await (await setup())('/api/buildings/P/energy');
  const [m1, m2] = body.phases;
  assert.deepEqual([m1.phaseId, m1.tokens, m1.cacheReadPerItem, m1.status, m1.reworkShare], ['m1', 400, 2000, 'boros', 25]);
  assert.deepEqual([m2.phaseId, m2.tokens, m2.cacheReadPerItem, m2.status, m2.reworkShare], ['m2', 50, 100, 'hemat', 0]);
});

test('fase tanpa pemanggilan tetap tampil dengan token 0 dan tanpa_data', async () => {
  const body = await (await setup())('/api/buildings/P/energy');
  assert.deepEqual(body.phases.map((p: { phaseId: string }) => p.phaseId), ['m1', 'm2', 'm3']);
  const m3 = body.phases[2];
  assert.deepEqual([m3.name, m3.tokens, m3.cacheReadPerItem, m3.status, m3.items], ['Rilis', 0, null, 'tanpa_data', 1]);
});

test('lantai dikirim untuk setiap fase', async () => {
  const body = await (await setup())('/api/buildings/P/energy');
  assert.deepEqual(body.floors, [
    { phaseId: 'm1', rows: [{ agent: 'fe', tokens: 300, share: 75, top: true }, { agent: 'be', tokens: 100, share: 25, top: false }] },
    { phaseId: 'm2', rows: [{ agent: 'be', tokens: 50, share: 100, top: true }] },
    { phaseId: 'm3', rows: [] },
  ]);
});

test('tanpa compare: pembanding bawaan = run sebelumnya; run tertua tanpa pembanding; compare eksplisit tetap dipakai', async () => {
  const get = await setup();
  const b = await get('/api/buildings/P/energy');
  assert.equal(b.compareRun?.id, 'R2');
  assert.deepEqual([b.numbers.totalTokens.prev, b.numbers.cacheReadPerItem.prev], [200, 500]);
  const old = await get('/api/buildings/P/energy?run=R2');
  assert.deepEqual([old.compareRun, old.numbers.totalTokens.prev], [null, null]);
  const ex = await get('/api/buildings/P/energy?run=R2&compare=R1');
  assert.deepEqual([ex.compareRun.id, ex.numbers.totalTokens.prev], ['R1', 1000]);
});
