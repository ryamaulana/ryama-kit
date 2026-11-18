// Seam: metricsBatch(store, filter) dan kitHealth/healthDrill (keluaran gabungan) di atas Store ':memory:' yang diisi lewat save*.
// Menangkap: token per milestone (sesi batch, ulang limit, fallback token batch, sebagian), waktu menunggu pemilik (total, median, jenis
// pesan, batal/tertunda), revisi berulang %, backlog melar %, ambang UX 6.3, basis < 5 tanpa persen, null, saringan proyek/tim.
// Terlewat: data nyata dari Conductor/BacklogFlow (dites di suite masing-masing) dan tampilan angka di layar (fe).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Store } from '../src/store/index.js';
import { healthDrill, kitHealth, metricsBasic, metricsBatch } from '../src/kit-health.js';
import { KitHealth, type Message, type Run } from '../src/contract/index.js';

const M = 60_000;
const tk = (input: number) => ({ input, output: 0, cacheRead: 0, cacheWrite: 0 });

function seed(): Store {
  const s = new Store(':memory:');
  const run = (id: string, projectId: string, teamId: string) => s.saveRun({
    id, project: `/p/${projectId}`, projectName: projectId, prompt: 'p', model: null, origin: 'dashboard', status: 'done', reason: null, lastLog: null,
    sessionId: null, pending: 0, tokens: null, startedAt: '2026-10-01T00:00:00Z', endedAt: null, durationMs: null,
  } as Run, { projectId, teamId, title: id });
  s.saveProject({ id: 'P1', path: '/p/P1', name: 'P1', teamId: 'fullstack', batchSize: null, lastCommandId: null, lastActivityAt: null });
  run('R1', 'P1', 'fullstack'); run('R2', 'P2', 'lain'); run('Rold', 'P1', 'fullstack');
  const ses = (id: string, runId: string, batchId: string | null, at: string, tokens: number) =>
    s.saveSession({ id, runId, batchId, kind: batchId ? 'batch' : 'turn', startedAt: at, endedAt: at.replace(':00:00Z', ':30:00Z'), end: 'normal', modelUsed: null, tokens: tk(tokens) });
  ses('S1', 'R1', 'B1', '2026-11-02T10:00:00Z', 1000);
  ses('S2', 'R1', 'B2', '2026-11-02T12:00:00Z', 300);
  ses('S3', 'R1', 'B2', '2026-11-02T14:00:00Z', 200); // ulang setelah limit, batch sama
  ses('S4', 'R1', 'B3', '2026-11-06T10:00:00Z', 600);
  ses('S6', 'Rold', 'B6', '2026-10-27T10:00:00Z', 800);
  ses('S7', 'R2', null, '2026-11-06T10:00:00Z', 50);
  const ms = (id: string, runId: string, kind: string, initial: number, status: 'running' | 'accepted', acceptedAt: string | null) =>
    s.saveMilestone({ id, projectId: 'P1', backlogKey: id, name: `Milestone ${id}`, kind, status, reviewRound: 0, runId, initialItemCount: initial, proposedAt: null, approvedAt: null, runningAt: null, readyReviewAt: null, acceptedAt });
  ms('M1', 'R1', 'fase', 4, 'accepted', '2026-11-05T12:00:00Z');
  ms('M2', 'R1', 'fase', 2, 'accepted', '2026-11-08T12:00:00Z');
  ms('M3', 'R1', 'audit', 0, 'accepted', '2026-11-09T12:00:00Z'); // backlog lama: item awal tak diketahui
  ms('M4', 'R1', 'fase', 3, 'running', null);
  ms('M5', 'Rold', 'fase', 5, 'accepted', '2026-10-28T12:00:00Z');
  const batch = (id: string, runId: string, milestoneId: string, number: number, tokens: number) =>
    s.saveBatch({ id, runId, milestoneId, number, sessionId: null, itemKeys: [], commitHash: null, commitError: null, startedAt: '2026-11-02T10:00:00Z', endedAt: '2026-11-02T11:00:00Z', tokens: tk(tokens) });
  batch('B1', 'R1', 'M1', 1, 1); batch('B2', 'R1', 'M1', 2, 1); // token batch diabaikan bila ada sesi batch
  batch('B3', 'R1', 'M2', 3, 0); batch('B5', 'R1', 'M2', 4, 0); // B5 tanpa sesi dan tanpa token: sebagian
  batch('B4', 'R1', 'M3', 5, 900); // tanpa sesi: token batch dipakai
  batch('B7', 'R1', 'M4', 6, 5000);
  batch('B6', 'Rold', 'M5', 1, 0);
  const item = (key: string, milestoneId: string, origin: 'asli' | 'perbaikan' | 'ditambah', attempts: number, agent: string | null, fixOf: string | null = null) =>
    s.saveItem({ projectId: 'P1', itemKey: key, milestoneId, title: key, agent, type: null, status: 'done', attempts, origin, fixOf, firstSeenAt: '2026-11-01T00:00:00Z', doneAt: null, doneBatchId: null, tokens: tk(0) });
  item('a1', 'M1', 'asli', 1, 'be'); item('a2', 'M1', 'asli', 2, 'fe'); item('a3', 'M1', 'asli', 1, 'be'); item('a4', 'M1', 'asli', 1, 'ui');
  item('a3-fix1', 'M1', 'perbaikan', 1, 'be', 'a3'); item('a3-fix2', 'M1', 'perbaikan', 2, 'be', 'a3');
  item('x1', 'M1', 'ditambah', 1, 'be'); item('x2', 'M1', 'ditambah', 0, 'be'); // attempts 0 pada item done: sebagian
  item('b1', 'M2', 'asli', 1, 'be'); item('b2', 'M2', 'asli', 1, 'be'); item('x3', 'M2', 'ditambah', 3, 'fe');
  item('m4', 'M4', 'asli', 5, 'be');
  item('o1', 'M5', 'asli', 1, 'be'); item('o2', 'M5', 'asli', 2, 'be'); item('o3', 'M5', 'asli', 1, 'be'); item('o4', 'M5', 'asli', 1, 'be'); item('o5', 'M5', 'ditambah', 1, 'be');
  const msg = (id: string, runId: string, kind: string, created: string, mins: number | null, state: Message['state'] = 'answered', from: 'dashboard' | 'agent' = 'dashboard') =>
    s.saveMessage({
      id, runId, kind: kind as Message['kind'], text: `teks ${id}`, createdAt: created, state: mins === null ? state : state, questions: null, tool: null,
      answer: mins === null ? null : { from, answers: null, decision: null, reason: null },
      answeredAt: mins === null ? null : new Date(Date.parse(created) + mins * M).toISOString(), sentOnResume: false,
    } as Message);
  msg('q1', 'R1', 'question', '2026-11-02T10:00:00Z', 10);
  msg('q2', 'R1', 'permission', '2026-11-02T11:00:00Z', 50);
  msg('q3', 'R1', 'milestone', '2026-11-03T09:00:00Z', 40);
  msg('q4', 'R1', 'decision', '2026-11-03T10:00:00Z', 20);
  msg('q5', 'R1', 'question', '2026-11-04T08:00:00Z', 60);
  msg('q6', 'R1', 'question', '2026-11-04T10:00:00Z', null, 'pending'); // masih menunggu: sebagian
  msg('q7', 'R1', 'permission', '2026-11-04T11:00:00Z', 5, 'cancelled', 'agent'); // dibatalkan claude
  msg('q8', 'R1', 'agent', '2026-11-04T12:00:00Z', 7);
  msg('q9', 'R1', 'question', '2026-10-31T23:50:00Z', 15); // periode sebelumnya
  msg('r1', 'Rold', 'question', '2026-10-27T10:00:00Z', 25);
  msg('z1', 'R2', 'question', '2026-11-06T10:00:00Z', 100);
  return s;
}

const RANGE = { from: '2026-11-01T00:00:00Z', to: '2026-11-11T00:00:00Z' };

test('angka batch periode penuh, dihitung tangan, dengan pembanding dan ambang', () => {
  const b = metricsBatch(seed(), RANGE);
  // M1 = 1000 + 300 + 200, M2 = 600 (+ B5 kosong), M3 = 900 (token batch); rata-rata 1000. Sebelumnya M5 = 800.
  assert.deepEqual(b.tokensPerMilestone, { value: 1000, previous: 800, changePct: null, basis: 3, flagged: false, partial: true });
  assert.deepEqual(b.milestones.map((m) => [m.milestoneId, m.kind, m.tokens]), [['M1', 'fase', 1500], ['M2', 'fase', 600], ['M3', 'audit', 900]]);
  // tunggu: 10, 20, 40, 50, 60 (R1) + 100 (R2) = 280 mnt, median 45 > 30. Sebelumnya 15 + 25, median 20, basis 2.
  assert.deepEqual(b.ownerWaitMs, { value: 280 * M, previous: 40 * M, changePct: null, basis: 6, flagged: false, partial: true });
  assert.deepEqual(b.ownerWaitMedianMs, { value: 45 * M, previous: 20 * M, changePct: null, basis: 6, flagged: true, partial: true });
  // revisi: a2 (retry), a3 (2 perbaikan), x3 (retry) dari 9 item bukan-perbaikan = 33,3%; sebelumnya o2 dari 5 = 20%.
  assert.deepEqual(b.revisions, { value: 33.3, previous: 20, changePct: 66.5, basis: 9, flagged: true, partial: true });
  assert.deepEqual(b.revisionsByAgent, [{ agent: 'fe', revisions: 2 }, { agent: 'be', revisions: 1 }]);
  // melar: (2 + 1) ditambah / (4 + 2) item awal = 50%; M3 (item awal 0) tidak dihitung -> sebagian. Sebelumnya 1/5 = 20%.
  assert.deepEqual(b.backlogGrowth, { value: 50, previous: 20, changePct: 150, basis: 6, flagged: true, partial: true });
});

test('keluaran kitHealth: angka dasar tidak berubah, angka batch dan masalah ditambahkan, lolos kontrak', () => {
  const s = seed(), kh = KitHealth.parse(kitHealth(s, RANGE)), basic = metricsBasic(s, RANGE);
  for (const id of ['tokensPerItem', 'tokensTotal', 'turns', 'workMs', 'waitMs'] as const) {
    const m = kh.metrics.find((x) => x.id === id)!;
    assert.deepEqual([m.value, m.base, m.previous, m.changePct, m.partial, m.flagged], [basic[id].value, basic[id].basis, basic[id].previous, basic[id].changePct, false, basic[id].flagged], id);
  }
  const rev = kh.metrics.find((x) => x.id === 'revisions')!;
  assert.deepEqual(rev, { id: 'revisions', value: 33.3, base: 9, previous: 20, changePct: 66.5, partial: true, flagged: true });
  assert.deepEqual(kh.issues.map((i) => i.metric).sort(), ['backlogGrowth', 'ownerWaitMedianMs', 'revisions']);
  assert.equal(kh.issues.find((i) => i.metric === 'backlogGrowth')!.link, '/kesehatan?drill=backlogGrowth');
  assert.deepEqual(kh.tokensPerMilestone, [{ milestoneId: 'M1', kind: 'fase', tokens: 1500 }, { milestoneId: 'M2', kind: 'fase', tokens: 600 }, { milestoneId: 'M3', kind: 'audit', tokens: 900 }]);
  assert.deepEqual(kh.revisionsByAgent, [{ agent: 'fe', revisions: 2 }, { agent: 'be', revisions: 1 }]);
});

test('basis < 5: persen diganti jumlah, tanpa perubahan %, tidak ditandai', () => {
  const b = metricsBatch(seed(), { from: '2026-11-07T00:00:00Z', to: '2026-11-09T00:00:00Z', projectId: 'P1' }); // hanya M2
  assert.deepEqual(b.backlogGrowth, { value: 1, previous: 2, changePct: null, basis: 2, flagged: false, partial: false }); // 1 dari 2 item awal; sebelumnya M1 = 2 dari 4
  assert.deepEqual(b.revisions, { value: 1, previous: 33.3, changePct: null, basis: 3, flagged: false, partial: false }); // x3 dari b1, b2, x3; sebelumnya M1 = 2 dari 6
  assert.equal(b.ownerWaitMedianMs.value, null); // R1 tanpa pertanyaan di rentang ini
  assert.equal(b.ownerWaitMs.value, null); // tanpa sesi dan tanpa pertanyaan di rentang: belum ada data
});

test('saringan tim, tanpa data = null, drill angka batch', () => {
  const s = seed();
  const lain = metricsBatch(s, { ...RANGE, teamId: 'lain' });
  assert.deepEqual([lain.ownerWaitMs.value, lain.ownerWaitMedianMs.value, lain.ownerWaitMs.basis, lain.ownerWaitMedianMs.flagged], [100 * M, 100 * M, 1, false]);
  assert.deepEqual([lain.tokensPerMilestone.value, lain.revisions.value, lain.backlogGrowth.value], [null, null, null]);
  const kosong = metricsBatch(s, { from: '2027-01-01T00:00:00Z', to: '2027-01-31T00:00:00Z' });
  for (const k of ['tokensPerMilestone', 'ownerWaitMs', 'ownerWaitMedianMs', 'revisions', 'backlogGrowth'] as const)
    assert.deepEqual(kosong[k], { value: null, previous: null, changePct: null, basis: 0, flagged: false, partial: false }, k);
  assert.throws(() => metricsBatch(s, { from: RANGE.to, to: RANGE.from }), RangeError);

  assert.deepEqual(healthDrill(s, 'tokensPerMilestone', RANGE).rows.map((r) => [r.milestoneId, r.value, r.runId]), [['M1', 1500, 'R1'], ['M3', 900, 'R1'], ['M2', 600, 'R1']]);
  assert.deepEqual(healthDrill(s, 'backlogGrowth', RANGE).rows.map((r) => [r.milestoneId, r.value]), [['M1', 2], ['M2', 1]]);
  assert.deepEqual(healthDrill(s, 'revisions', RANGE).rows.map((r) => [r.itemKey, r.value]), [['a3', 2], ['x3', 2], ['a2', 1]]);
  assert.deepEqual(healthDrill(s, 'ownerWaitMedianMs', RANGE).rows.slice(0, 2).map((r) => [r.messageId, r.runId, r.value]), [['z1', 'R2', 100 * M], ['q5', 'R1', 60 * M]]);
});
