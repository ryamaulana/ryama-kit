// Seam: Store.runArchive(runId) + fungsi metrik di src/store/archive.ts, di atas Store ':memory:' yang diisi lewat save*.
// Menangkap: kelengkapan arsip (sesi, pesan semua jenis, event status/alat/aktivitas/batch/milestone, token per sesi dan agent, durasi,
// status akhir, bukti/milestone/item), run desktop dan run done yang dilanjut, angka metrik (hitung tangan).
// Terlewat: data nyata dari Harness/Conductor (dites di suite masing-masing); tidak ada rute/layar.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Store } from '../src/store/index.js';
import { itemsAdded, ownerWaitMs, revisions, tokensPerItem } from '../src/store/archive.js';
import type { Message, Run } from '../src/contract/index.js';

const tk = (input: number, output = 0, cacheRead = 0, cacheWrite = 0) => ({ input, output, cacheRead, cacheWrite });
const baseRun = (id: string, over: Partial<Run> = {}): Run => ({
  id, project: '/p/x', projectName: 'x', prompt: `prompt ${id}`, model: 'opus', origin: 'dashboard', status: 'running', reason: null, lastLog: null,
  sessionId: null, pending: 0, tokens: null, startedAt: '2026-11-01T10:00:00.000Z', endedAt: null, durationMs: null, ...over,
});
const day = (hm: string) => `2026-11-01T${hm}.000Z`;
const msg = (id: string, kind: string, created: string, answered: string | null): Message => ({
  id, runId: 'R1', kind: kind as Message['kind'], text: kind, createdAt: day(created), state: answered ? 'answered' : null, questions: null, tool: null,
  answer: answered ? { from: 'dashboard', answers: null, decision: 'allow', reason: null } : null, answeredAt: answered ? day(answered) : null, sentOnResume: false,
});

function seed() {
  const s = new Store(':memory:');
  s.saveRun(baseRun('R1'), { projectId: 'P1', teamId: 'fullstack', commandId: 'run', title: 'Lanjut backlog', origin: 'dashboard' });
  s.saveSession({ id: 'S1', runId: 'R1', batchId: null, kind: 'batch', startedAt: day('10:00:00'), endedAt: day('10:30:00'), end: 'limit', modelUsed: 'opus', tokens: tk(100, 50, 1000, 20) });
  s.saveSession({ id: 'S2', runId: 'R1', batchId: null, kind: 'continue', startedAt: day('12:00:00'), endedAt: day('12:10:00'), end: 'normal', modelUsed: 'opus', tokens: tk(10, 5, 0, 1) });
  s.saveMilestone({ id: 'M1', projectId: 'P1', backlogKey: 'ms1', name: 'Fase 2', kind: 'fase', status: 'running', reviewRound: 0, runId: 'R1', initialItemCount: 2, proposedAt: null, approvedAt: null, runningAt: null, readyReviewAt: null, acceptedAt: null });
  s.saveBatch({ id: 'B1', runId: 'R1', milestoneId: 'M1', number: 1, sessionId: 'S1', itemKeys: ['a', 'b'], commitHash: null, commitError: null, startedAt: day('10:00:00'), endedAt: day('10:30:00'), tokens: tk(1), result: { done: ['a'], failed: ['b'], added: ['c'] } });
  const item = (itemKey: string, origin: 'asli' | 'perbaikan' | 'ditambah', fixOf: string | null) => s.saveItem({ projectId: 'P1', itemKey, milestoneId: 'M1', title: itemKey, agent: 'fe', type: null, status: 'done', attempts: 1, origin, fixOf, firstSeenAt: day('10:00:00'), doneAt: null, doneBatchId: null, tokens: tk(0) });
  item('a', 'asli', null); item('b', 'asli', null); item('c', 'ditambah', null); item('a-fix', 'perbaikan', 'a');
  s.saveItem({ projectId: 'P1', itemKey: 'lain', milestoneId: null, title: 'lain', agent: null, type: null, status: 'todo', attempts: 0, origin: 'asli', fixOf: null, firstSeenAt: day('10:00:00'), doneAt: null, doneBatchId: null, tokens: tk(0) });
  s.saveEvidence({ id: 'E1', projectId: 'P1', itemKey: 'a', kind: 'image', path: 'docs/bukti/a/x.png', caption: 'x', size: 1, present: true, checkedAt: day('11:00:00') });
  const act = (id: string, agent: string, itemKey: string, status: 'done' | 'failed', tokens: ReturnType<typeof tk>) =>
    s.saveActivity({ id, runId: 'R1', sessionId: 'S1', agent, inTeam: true, itemKey, round: 1, status, startedAt: day('10:05:00'), endedAt: day('10:10:00'), modelUsed: 'sonnet', toolCount: 3, files: [], tokens });
  act('t1', 'fe', 'a', 'failed', tk(100, 20, 999, 5)); // item a: 100+20+5 = 125 (cacheRead tidak dihitung)
  act('t2', 'fe', 'a', 'done', tk(50, 10)); // item a total 185
  act('t3', 'be', 'b', 'done', tk(30)); // b = 30
  s.saveMessage(msg('m1', 'agent', '10:01:00', null));
  s.saveMessage(msg('m2', 'question', '10:02:00', '10:12:00'));
  s.saveMessage(msg('m3', 'permission', '10:03:00', '10:03:30'));
  s.saveMessage(msg('m4', 'owner', '10:04:00', null));
  s.saveMessage(msg('m5', 'system', '10:05:00', null));
  s.saveMessage(msg('m6', 'question', '10:20:00', null));
  s.addTool('R1', { name: 'Bash', summary: 'npm test', subagent: false, at: day('10:06:00'), toolUseId: 'u1', agent: 'fe' });
  s.saveRun(baseRun('R1', { status: 'limit_paused', reason: 'Batas pemakaian tercapai' }));
  s.saveRun(baseRun('R1', { status: 'done', reason: null, endedAt: day('12:10:00'), durationMs: 7_800_000 }));
  return s;
}

test('arsip run dashboard lengkap', () => {
  const a = seed().runArchive('R1')!;
  assert.equal(a.run.prompt, 'prompt R1');
  assert.equal(a.run.model, 'opus');
  assert.equal(a.teamId, 'fullstack'); assert.equal(a.title, 'Lanjut backlog');
  assert.deepEqual(a.sessions.map((x) => [x.id, x.kind, x.end]), [['S1', 'batch', 'limit'], ['S2', 'continue', 'normal']]);
  assert.deepEqual(a.messages.map((m) => m.kind).sort(), ['agent', 'owner', 'permission', 'question', 'question', 'system']);
  const types = new Set(a.events.map((e) => e.type));
  for (const t of ['run', 'message', 'tool', 'status', 'activity', 'batch', 'milestone']) assert.ok(types.has(t as never), t);
  assert.deepEqual(a.events.filter((e) => e.type === 'status').map((e) => [(e.data as any).from, (e.data as any).to, (e.data as any).reason]),
    [[null, 'running', null], ['running', 'limit_paused', 'Batas pemakaian tercapai'], ['limit_paused', 'done', null]]);
  assert.equal(a.run.status, 'done'); assert.equal(a.durationMs, 7_800_000);
  assert.deepEqual(a.tokens.total, tk(110, 55, 1000, 21));
  assert.deepEqual(a.tokens.perSession.S2, tk(10, 5, 0, 1));
  assert.deepEqual(a.tokens.perAgent.fe, tk(150, 30, 999, 5));
  assert.deepEqual(a.tokens.perAgent.be, tk(30));
  assert.deepEqual(a.milestones.map((m) => m.id), ['M1']);
  assert.deepEqual(a.items.map((i) => i.itemKey).sort(), ['a', 'a-fix', 'b', 'c']); // 'lain' bukan milik run ini
  assert.deepEqual(a.evidence.map((e) => e.id), ['E1']);
  assert.equal(new Store(':memory:').runArchive('nope'), undefined);
});

test('arsip run desktop dan run selesai yang dilanjut', () => {
  const s = new Store(':memory:');
  s.saveRun(baseRun('D1', { origin: 'desktop' }), { projectId: 'P1', origin: 'desktop', title: 'Sesi terminal' });
  s.saveSession({ id: 'DS1', runId: 'D1', batchId: null, kind: 'desktop', startedAt: day('10:00:00'), endedAt: day('10:20:00'), end: 'normal', modelUsed: 'opus', tokens: tk(7, 3) });
  s.saveRun(baseRun('D1', { origin: 'desktop', status: 'done', endedAt: day('10:20:00') }));
  // run selesai lalu dilanjut lewat Chat: sesi baru kind=continue, status kembali running lalu done
  s.saveSession({ id: 'DS2', runId: 'D1', batchId: null, kind: 'continue', startedAt: day('11:00:00'), endedAt: day('11:05:00'), end: 'normal', modelUsed: 'opus', tokens: tk(2, 1) });
  s.saveRun(baseRun('D1', { origin: 'desktop', status: 'running' }));
  s.saveRun(baseRun('D1', { origin: 'desktop', status: 'done', endedAt: day('11:05:00') }));
  const a = s.runArchive('D1')!;
  assert.equal(a.origin, 'desktop');
  assert.deepEqual(a.sessions.map((x) => [x.id, x.kind]), [['DS1', 'desktop'], ['DS2', 'continue']]);
  assert.deepEqual(a.tokens.total, tk(9, 4));
  assert.equal(a.durationMs, 65 * 60_000); // mulai sampai akhir terakhir
  assert.deepEqual(a.events.filter((e) => e.type === 'status').map((e) => (e.data as any).to), ['running', 'done', 'running', 'done']);
});

test('bahan metrik dihitung dari data tersimpan', () => {
  const a = seed().runArchive('R1')!;
  assert.deepEqual(tokensPerItem(a), { a: 185, b: 30 });
  assert.equal(ownerWaitMs(a), 10 * 60_000 + 30_000); // m2 10 mnt + m3 30 dtk; m6 belum dijawab; agent/owner/system tidak dihitung
  assert.deepEqual(itemsAdded(a), ['c']);
  assert.equal(revisions(a), 1);
});
