// Seam: meterOf / runEnergy (src/energy/meter.ts) di atas Store ':memory:' yang diisi lewat save*.
// Menangkap: cache read per item, porsi orkestrator, porsi kerja ulang, status hemat/normal/boros tepat di ambang dan 1,2x
// (termasuk ambang bawaan 2,04 jt), status = terburuk, tanpa_data tanpa item selesai, item run lain tidak terhitung.
// Terlewat: sumber data nyata dari Harness/hook (dites di suite masing-masing) dan laporan per fase (item lain).
// Nilai harapan dihitung tangan dari ARCHITECTURE 5 "Rumus energi" dan UX 6.4 "Status meter".
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Store } from '../src/store/index.js';
import { meterOf, runEnergy } from '../src/energy/meter.js';
import type { Run } from '../src/contract/index.js';

const tk = (input: number, output = 0, cacheRead = 0, cacheWrite = 0) => ({ input, output, cacheRead, cacheWrite });
const T = { cacheReadPerItem: 1000, orchestratorShare: 20 };
const at = '2026-11-01T10:00:00.000Z';
const run = (id: string): Run => ({
  id, project: '/p/x', projectName: 'x', prompt: 'p', model: 'opus', origin: 'dashboard', status: 'running', reason: null, lastLog: null,
  sessionId: null, pending: 0, tokens: null, startedAt: at, endedAt: null, durationMs: null,
});

interface Scene {
  cacheRead: number; sessionTokens: number; // token sesi = input (definisi countTokens: input + output + cacheWrite)
  items: { key: string; done?: boolean; origin?: 'asli' | 'perbaikan' | 'ditambah'; fixOf?: string; tokens?: number }[];
}
function scene(sc: Scene, runId = 'R1', s = new Store(':memory:')) {
  s.saveRun(run(runId), { projectId: 'P1', origin: 'dashboard' });
  s.saveSession({ id: `S-${runId}`, runId, batchId: null, kind: 'batch', startedAt: at, endedAt: null, end: null, modelUsed: 'opus', tokens: tk(sc.sessionTokens, 0, sc.cacheRead, 0) });
  sc.items.forEach((i, n) => {
    s.saveItem({ projectId: 'P1', itemKey: i.key, milestoneId: 'M1', title: i.key, agent: 'be', type: 'be', status: i.done === false ? 'in_progress' : 'done', attempts: 1, origin: i.origin ?? 'asli', fixOf: i.fixOf ?? null, firstSeenAt: at, doneAt: at, doneBatchId: null, tokens: tk(0) });
    s.saveActivity({ id: `A-${runId}-${n}`, runId, sessionId: `S-${runId}`, agent: 'be', inTeam: true, itemKey: i.key, round: 1, status: 'done', startedAt: at, endedAt: at, modelUsed: 'sonnet', toolCount: 1, files: [], tokens: tk(i.tokens ?? 0) });
  });
  return s;
}

test('tanpa item selesai: tanpa_data, cache read per item kosong, total token tetap ada', () => {
  const s = scene({ cacheRead: 5000, sessionTokens: 300, items: [] });
  assert.deepEqual(meterOf(s, 'R1', T), { status: 'tanpa_data', cacheReadPerItem: null, orchestratorShare: 100, totalTokens: 300 });
});

test('item belum selesai tidak dihitung: tetap tanpa_data', () => {
  const s = scene({ cacheRead: 5000, sessionTokens: 100, items: [{ key: 'a', done: false, tokens: 50 }] });
  assert.equal(meterOf(s, 'R1', T).status, 'tanpa_data');
  assert.equal(meterOf(s, 'R1', T).cacheReadPerItem, null);
});

test('run tidak dikenal: tanpa_data dengan nol token', () => {
  assert.deepEqual(meterOf(new Store(':memory:'), 'nope', T), { status: 'tanpa_data', cacheReadPerItem: null, orchestratorShare: null, totalTokens: 0 });
});

test('tepat di ambang (cache 1000/item, orkestrator 20%) = hemat', () => {
  const s = scene({ cacheRead: 2000, sessionTokens: 100, items: [{ key: 'a', tokens: 40 }, { key: 'b', tokens: 40 }] });
  assert.deepEqual(meterOf(s, 'R1', T), { status: 'hemat', cacheReadPerItem: 1000, orchestratorShare: 20, totalTokens: 100 });
});

test('cache read tepat 1,2x ambang = normal; satu di atasnya = boros', () => {
  const normal = scene({ cacheRead: 2400, sessionTokens: 100, items: [{ key: 'a', tokens: 40 }, { key: 'b', tokens: 40 }] });
  assert.equal(meterOf(normal, 'R1', T).status, 'normal');
  assert.equal(meterOf(normal, 'R1', T).cacheReadPerItem, 1200);
  const boros = scene({ cacheRead: 2402, sessionTokens: 100, items: [{ key: 'a', tokens: 40 }, { key: 'b', tokens: 40 }] });
  assert.equal(meterOf(boros, 'R1', T).status, 'boros');
  assert.equal(meterOf(boros, 'R1', T).cacheReadPerItem, 1201);
});

test('cache read sedikit di atas ambang = normal', () => {
  const s = scene({ cacheRead: 1001, sessionTokens: 100, items: [{ key: 'a', tokens: 80 }] });
  assert.equal(meterOf(s, 'R1', T).status, 'normal');
});

test('porsi orkestrator tepat 1,2x (24%) = normal; 25% = boros; status = terburuk', () => {
  const normal = scene({ cacheRead: 1000, sessionTokens: 100, items: [{ key: 'a', tokens: 76 }] });
  assert.deepEqual(meterOf(normal, 'R1', T), { status: 'normal', cacheReadPerItem: 1000, orchestratorShare: 24, totalTokens: 100 });
  const boros = scene({ cacheRead: 1000, sessionTokens: 100, items: [{ key: 'a', tokens: 75 }] });
  assert.equal(meterOf(boros, 'R1', T).status, 'boros');
  assert.equal(meterOf(boros, 'R1', T).orchestratorShare, 25);
  // cache boros + orkestrator hemat tetap boros
  const mix = scene({ cacheRead: 5000, sessionTokens: 100, items: [{ key: 'a', tokens: 90 }] });
  assert.equal(meterOf(mix, 'R1', T).status, 'boros');
});

test('ambang bawaan 2,04 jt: tepat 2.448.000 (1,2x) = normal, 2.448.001 = boros, 2.040.000 = hemat', () => {
  const D = { cacheReadPerItem: 2040000, orchestratorShare: 20 };
  const st = (cr: number) => meterOf(scene({ cacheRead: cr, sessionTokens: 100, items: [{ key: 'a', tokens: 90 }] }), 'R1', D).status;
  assert.equal(st(2040000), 'hemat');
  assert.equal(st(2448000), 'normal');
  assert.equal(st(2448001), 'boros');
});

test('ambang orkestrator pecahan (12,5%): 15% = normal tepat 1,2x', () => {
  const s = scene({ cacheRead: 100, sessionTokens: 200, items: [{ key: 'a', tokens: 170 }] });
  assert.equal(meterOf(s, 'R1', { cacheReadPerItem: 1000, orchestratorShare: 12.5 }).status, 'normal');
});

test('porsi kerja ulang = token item perbaikan / token item run (persen)', () => {
  const s = scene({ cacheRead: 300, sessionTokens: 100, items: [
    { key: 'a', tokens: 30 }, { key: 'b', tokens: 30 }, { key: 'a-fix', origin: 'perbaikan', tokens: 15 }, { key: 'b-fix', fixOf: 'b', tokens: 5 },
  ] });
  const e = runEnergy(s, 'R1', T);
  assert.equal(e.reworkShare, 25);
  assert.equal(e.itemsDone, 4);
  assert.equal(e.meter.cacheReadPerItem, 75);
});

test('tanpa token item: porsi kerja ulang kosong', () => {
  const s = scene({ cacheRead: 300, sessionTokens: 100, items: [{ key: 'a', tokens: 0 }] });
  assert.equal(runEnergy(s, 'R1', T).reworkShare, null);
});

test('item selesai di run lain tidak dihitung di run ini', () => {
  const s = scene({ cacheRead: 0, sessionTokens: 10, items: [{ key: 'old', tokens: 5 }] }, 'R0');
  scene({ cacheRead: 2000, sessionTokens: 100, items: [{ key: 'a', tokens: 80 }] }, 'R1', s);
  assert.equal(runEnergy(s, 'R1', T).itemsDone, 1);
  assert.equal(meterOf(s, 'R1', T).cacheReadPerItem, 2000);
});

test('item selesai lewat batch run (tanpa aktivitas) ikut terhitung', () => {
  const s = scene({ cacheRead: 3000, sessionTokens: 100, items: [{ key: 'a', tokens: 80 }] });
  s.saveItem({ projectId: 'P1', itemKey: 'b', milestoneId: 'M1', title: 'b', agent: 'be', type: 'be', status: 'done', attempts: 1, origin: 'asli', fixOf: null, firstSeenAt: at, doneAt: at, doneBatchId: 'B1', tokens: tk(0) });
  s.saveBatch({ id: 'B1', runId: 'R1', milestoneId: 'M1', number: 1, sessionId: 'S-R1', itemKeys: ['b'], commitHash: null, commitError: null, startedAt: at, endedAt: at, tokens: tk(0), result: { done: ['b'], failed: [], added: [] } });
  assert.equal(runEnergy(s, 'R1', T).itemsDone, 2);
  assert.equal(meterOf(s, 'R1', T).cacheReadPerItem, 1500);
});
