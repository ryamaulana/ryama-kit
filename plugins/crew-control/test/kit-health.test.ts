// Seam: metricsBasic(store, filter) di atas Store ':memory:' yang diisi lewat save* (sessions + agent_activity + runs).
// Menangkap: token (input+output+cacheWrite), median item selesai, giliran, kerja vs menunggu, 10 terlama, pembanding, basis < 5, null;
// terlewat: data nyata dari Harness (dites di usage-harness.test.ts) dan format API (kh02).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Store } from '../src/store/index.js';
import { metricsBasic } from '../src/kit-health.js';
import type { Run } from '../src/contract/index.js';

const M = 60_000;
const tok = (input: number, output = 0, cacheWrite = 0, cacheRead = 0) => ({ input, output, cacheRead, cacheWrite });

function seed(): Store {
  const s = new Store(':memory:');
  const run = (id: string, projectId: string, teamId: string, title: string) => s.saveRun({
    id, project: `/p/${projectId}`, projectName: projectId, prompt: 'p', model: null, origin: 'dashboard', status: 'done', reason: null, lastLog: null,
    sessionId: null, pending: 0, tokens: null, startedAt: '2026-10-01T00:00:00Z', endedAt: null, durationMs: null,
  } as Run, { projectId, teamId, title });
  run('R1', 'P1', 'fullstack', 'Lanjut backlog');
  run('R2', 'P1', 'fullstack', 'Perbaiki login');
  run('R3', 'P2', 'lain', 'Audit');
  run('Rold', 'P1', 'fullstack', 'Lama');
  run('Rold2', 'P1', 'fullstack', 'Lama 2');
  const ses = (id: string, runId: string, startedAt: string, endedAt: string | null, tokens: ReturnType<typeof tok>) =>
    s.saveSession({ id, runId, batchId: null, kind: 'turn', startedAt, endedAt, end: endedAt ? 'normal' : null, modelUsed: null, tokens });
  // Periode 2026-11-01..2026-11-11
  ses('S1', 'R1', '2026-11-02T10:00:00Z', '2026-11-02T10:30:00Z', tok(100, 50, 50, 1000)); // 200 (cacheRead tidak dihitung)
  ses('S2', 'R1', '2026-11-02T11:00:00Z', '2026-11-02T11:20:00Z', tok(200, 100)); // 300, jeda 30 mnt
  ses('S3', 'R2', '2026-11-03T09:00:00Z', '2026-11-03T09:10:00Z', tok(100));
  ses('S4', 'R2', '2026-11-03T09:40:00Z', null, tok(50)); // masih jalan, jeda 30 mnt
  ses('S5', 'R3', '2026-11-05T08:00:00Z', '2026-11-05T09:00:00Z', tok(400));
  // Periode sebelumnya 2026-10-22..2026-11-01
  ses('S6', 'R1', '2026-10-31T23:00:00Z', '2026-10-31T23:30:00Z', tok(100));
  ses('S7', 'Rold', '2026-10-25T10:00:00Z', '2026-10-25T10:45:00Z', tok(500));
  ses('S8', 'Rold', '2026-10-25T11:00:00Z', '2026-10-25T11:15:00Z', tok(300)); // jeda 15 mnt
  ses('S9', 'Rold2', '2026-10-26T10:00:00Z', '2026-10-26T10:10:00Z', tok(50));
  ses('S10', 'Rold2', '2026-10-26T10:10:00Z', '2026-10-26T10:20:00Z', tok(50));
  let n = 0;
  const act = (runId: string, sessionId: string, agent: string, itemKey: string | null, status: 'running' | 'done' | 'failed', startedAt: string, endedAt: string | null, tokens: ReturnType<typeof tok>) =>
    s.saveActivity({ id: `a${++n}`, runId, sessionId, agent, inTeam: true, itemKey, round: 1, status, startedAt, endedAt, modelUsed: null, toolCount: 0, files: [], tokens });
  act('R1', 'S1', 'be', 'i1', 'done', '2026-11-02T10:00:00Z', '2026-11-02T10:20:00Z', tok(60, 40, 0, 999));
  act('R1', 'S1', 'ui', 'i2', 'done', '2026-11-02T10:05:00Z', '2026-11-02T10:25:00Z', tok(60));
  act('R1', 'S1', 'review', null, 'done', '2026-11-02T10:25:00Z', '2026-11-02T10:28:00Z', tok(10));
  act('R1', 'S2', 'be', 'i3', 'failed', '2026-11-02T11:00:00Z', '2026-11-02T11:05:00Z', tok(40));
  act('R1', 'S2', 'be', 'i3', 'done', '2026-11-02T11:05:00Z', '2026-11-02T11:15:00Z', tok(80));
  act('R2', 'S3', 'qa', 'i4', 'done', '2026-11-03T09:00:00Z', '2026-11-03T09:05:00Z', tok(20));
  act('R2', 'S4', 'fe', 'i5', 'running', '2026-11-03T09:40:00Z', null, tok(30));
  act('R3', 'S5', 'be', 'i1', 'done', '2026-11-05T08:00:00Z', '2026-11-05T08:50:00Z', tok(300)); // i1 proyek lain
  [40, 50, 60, 70, 80].forEach((t, k) => act('Rold', 'S7', 'be', `j${k}`, 'done', `2026-10-25T10:0${k}:00Z`, `2026-10-25T10:0${k + 1}:00Z`, tok(t)));
  return s;
}

const RANGE = { from: '2026-11-01T00:00:00Z', to: '2026-11-11T00:00:00Z' };

test('angka dasar periode penuh, dihitung tangan, dengan pembanding', () => {
  const m = metricsBasic(seed(), RANGE);
  assert.deepEqual(m.previousRange, { from: '2026-10-22T00:00:00.000Z', to: '2026-11-01T00:00:00.000Z' });
  assert.deepEqual(m.turns, { value: 5, previous: 5, changePct: 0, basis: 5, flagged: false });
  assert.deepEqual(m.tokensTotal, { value: 1050, previous: 1000, changePct: 5, basis: 5, flagged: false });
  assert.deepEqual(m.workMs, { value: 120 * M, previous: 110 * M, changePct: 9.1, basis: 5, flagged: false });
  assert.deepEqual(m.waitMs, { value: 60 * M, previous: 15 * M, changePct: 300, basis: 5, flagged: false });
  // item selesai: 20, 60, 100, 120 (i3 gagal+ulang), 300 -> median 100; sebelumnya 40..80 -> 60; 100 > 1,5 x 60
  assert.deepEqual(m.tokensPerItem, { value: 100, previous: 60, changePct: 66.7, basis: 5, flagged: true });
  assert.equal(m.agentBasis, 8);
  assert.deepEqual(m.agents.map((a) => [a.agent, a.tokens, a.share, a.flagged]), [
    ['be', 520, 0.8125, true], ['ui', 60, 0.09375, false], ['fe', 30, 0.046875, false], ['qa', 20, 0.03125, false], ['review', 10, 0.015625, false],
  ]);
  assert.deepEqual(m.longestItems.map((i) => [i.projectId, i.itemKey, i.runId, i.durationMs, i.tokens, i.agents]), [
    ['P2', 'i1', 'R3', 50 * M, 300, ['be']], ['P1', 'i1', 'R1', 20 * M, 100, ['be']], ['P1', 'i2', 'R1', 20 * M, 60, ['ui']],
    ['P1', 'i3', 'R1', 15 * M, 120, ['be']], ['P1', 'i4', 'R2', 5 * M, 20, ['qa']],
  ]);
  assert.deepEqual(m.longestRuns.map((r) => [r.runId, r.projectId, r.title, r.durationMs, r.turns, r.tokens]), [
    ['R3', 'P2', 'Audit', 60 * M, 1, 400], ['R1', 'P1', 'Lanjut backlog', 50 * M, 2, 500], ['R2', 'P1', 'Perbaiki login', 10 * M, 2, 150],
  ]);
});

test('saringan proyek: basis < 5 tanpa persen dan tidak ditandai', () => {
  const m = metricsBasic(seed(), { ...RANGE, projectId: 'P1' });
  assert.deepEqual(m.turns, { value: 4, previous: 5, changePct: null, basis: 4, flagged: false });
  assert.deepEqual(m.tokensPerItem, { value: 80, previous: 60, changePct: null, basis: 4, flagged: false }); // median 20,60,100,120
  assert.equal(m.workMs.value, 60 * M);
});

test('saringan tim dan basis agent < 5: bagian null', () => {
  const m = metricsBasic(seed(), { ...RANGE, teamId: 'lain' });
  assert.equal(m.turns.value, 1);
  assert.equal(m.previousRange.from, '2026-10-22T00:00:00.000Z');
  assert.equal(m.turns.previous, null);
  assert.deepEqual(m.agents, [{ agent: 'be', tokens: 300, share: null, flagged: false }]);
});

test('tanpa data: null (belum ada data), bukan 0', () => {
  const m = metricsBasic(seed(), { from: '2027-01-01T00:00:00Z', to: '2027-01-31T00:00:00Z' });
  for (const k of ['turns', 'tokensTotal', 'workMs', 'waitMs', 'tokensPerItem'] as const) assert.deepEqual(m[k], { value: null, previous: null, changePct: null, basis: 0, flagged: false }, k);
  assert.deepEqual([m.agents, m.longestItems, m.longestRuns, m.agentBasis], [[], [], [], 0]);
});

test('saringan tidak sah ditolak', () => {
  const s = seed();
  assert.throws(() => metricsBasic(s, { from: 'kemarin', to: RANGE.to }), RangeError);
  assert.throws(() => metricsBasic(s, { from: RANGE.to, to: RANGE.from }), RangeError);
});
