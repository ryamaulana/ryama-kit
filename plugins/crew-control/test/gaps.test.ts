// Seam: recordStartupGap/startHeartbeat atas Store (:memory:) dengan jam tiruan.
// Menangkap: rentang bolong hanya untuk run desktop yang terbuka, tanpa duplikat, tanpa detak = tanpa rentang. Terlewat: proses server sungguhan.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { recordStartupGap, startHeartbeat } from '../src/gaps.js';
import { Store } from '../src/store/index.js';
import type { Run } from '../src/contract/index.js';

const run = (id: string, status: Run['status'], origin: Run['origin'], startedAt: string): Run => ({
  id, project: '/w/a', projectName: 'a', prompt: '', model: null, origin, status, reason: null, lastLog: null,
  sessionId: null, pending: 0, tokens: null, startedAt, endedAt: null, durationMs: null,
});
const setup = () => {
  const s = new Store(':memory:');
  s.saveProject({ id: 'a', path: '/w/a', name: 'a', teamId: null, batchSize: null, lastCommandId: null, lastActivityAt: null });
  return s;
};

test('run desktop terbuka mendapat rentang detak terakhir -> sekarang; dashboard dan run selesai tidak', () => {
  const s = setup();
  s.setHeartbeat('2026-11-28T10:00:00.000Z');
  s.saveRun(run('d1', 'running', 'desktop', '2026-11-28T09:00:00.000Z'), { projectId: 'a', origin: 'desktop' });
  s.saveRun(run('d2', 'done', 'desktop', '2026-11-28T09:00:00.000Z'), { projectId: 'a', origin: 'desktop' });
  s.saveRun(run('h1', 'running', 'dashboard', '2026-11-28T09:00:00.000Z'), { projectId: 'a', origin: 'dashboard' });
  s.saveRun(run('d3', 'needs_owner', 'desktop', '2026-11-28T10:30:00.000Z'), { projectId: 'a', origin: 'desktop' });
  const now = () => new Date('2026-11-28T11:00:00.000Z');
  assert.equal(recordStartupGap(s, now), 2);
  const g = s.listRunGaps('a');
  assert.deepEqual(g.map((x) => [x.runId, x.fromAt, x.toAt]).sort(), [
    ['d1', '2026-11-28T10:00:00.000Z', '2026-11-28T11:00:00.000Z'],
    ['d3', '2026-11-28T10:30:00.000Z', '2026-11-28T11:00:00.000Z'], // run mulai setelah detak: rentang dari mulai run
  ]);
  assert.equal(recordStartupGap(s, now), 0); // detak sudah maju: tidak ganda
  assert.equal(s.listRunGaps('a').length, 2);
});

test('start pertama (tanpa detak) tidak membuat rentang; startHeartbeat menulis detak langsung', () => {
  const s = setup();
  s.saveRun(run('d1', 'running', 'desktop', '2026-11-28T09:00:00.000Z'), { projectId: 'a', origin: 'desktop' });
  assert.equal(recordStartupGap(s, () => new Date('2026-11-28T11:00:00.000Z')), 0);
  assert.deepEqual(s.listRunGaps('a'), []);
  const stop = startHeartbeat(s, () => new Date('2026-11-28T12:00:00.000Z'));
  stop();
  assert.equal(s.getHeartbeat(), '2026-11-28T12:00:00.000Z');
});
