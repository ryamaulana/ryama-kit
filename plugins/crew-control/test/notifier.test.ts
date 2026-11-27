// Seam: startNotifier(store, sender) lewat Store nyata (:memory:) dan PushSender tiruan.
// Menangkap: pemicu benar/salah, dedupe, resolved_at + push selesaikan, hapus langganan 410. Terlewat: web-push nyata (nt02), timeout 10 dtk.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Store } from '../src/store/index.js';
import { startNotifier, type PushPayload, type PushSender } from '../src/notifier/index.js';
import type { Run } from '../src/contract/index.js';

const run = (status: Run['status'] = 'running', reason: string | null = null): Run => ({
  id: 'r1', project: 'C:\\p', projectName: 'Toko', prompt: 'x', model: 'sonnet', origin: 'dashboard', status, reason, lastLog: null,
  sessionId: null, pending: 0, tokens: null, startedAt: '2026-01-01T00:00:00.000Z', endedAt: null, durationMs: null,
});
const msg = (id: string, kind: string, state: string | null) => ({
  id, runId: 'r1', kind, text: 'Pilih warna?', createdAt: 't', state, questions: null, tool: null, answer: null, answeredAt: null, sentOnResume: false,
}) as any;
const sub = (endpoint: string) => ({ endpoint, keys: { p256dh: 'a', auth: 'b' }, label: 'hp', createdAt: 't', lastOkAt: null, failures: 0 });

function setup(fail: Record<string, number> = {}) {
  const store = new Store(':memory:');
  const sent: PushPayload[] = [];
  const sender: PushSender = { async send(s, p) { if (fail[s.endpoint]) throw Object.assign(new Error('x'), { statusCode: fail[s.endpoint] }); sent.push(p); } };
  store.saveRun(run(), { projectId: 'p1' });
  store.savePushSub(sub('https://fcm.googleapis.com/a'));
  const n = startNotifier(store, sender);
  return { store, sent, n };
}

test('pesan pending memicu sekali; disimpan ulang tidak mengirim lagi; payload sesuai kontrak', async () => {
  const { store, sent, n } = setup();
  for (const k of ['question', 'permission', 'milestone', 'decision']) store.saveMessage(msg('m-' + k, k, 'pending'));
  store.saveMessage(msg('m-question', 'question', 'pending'));
  store.saveMessage(msg('a1', 'agent', null)); store.saveMessage(msg('o1', 'owner', 'sent')); store.saveMessage(msg('s1', 'system', null));
  await n.idle();
  assert.equal(sent.length, 4);
  for (const p of sent) assert.ok(!JSON.stringify(p).includes('Pilih warna?'), 'teks pesan bocor');
  assert.deepEqual(sent[0], { title: 'Butuh kamu · Toko', body: 'Toko · Pertanyaan', url: '/proyek/p1?m=m-question', tag: 'msg:m-question', resolve: false });
  n.stop();
});

test('dijawab: resolved_at terisi dan push selesaikan bertag sama, sekali saja', async () => {
  const { store, sent, n } = setup();
  store.saveMessage(msg('q1', 'question', 'pending'));
  store.saveMessage(msg('q1', 'question', 'answered'));
  store.saveMessage(msg('q1', 'question', 'answered'));
  await n.idle();
  assert.equal(sent.length, 2);
  assert.equal(sent[1].resolve, true); assert.equal(sent[1].tag, 'msg:q1');
  assert.ok(store.getNotification('msg:q1')!.resolvedAt);
  store.saveMessage(msg('z', 'question', 'answered')); // tak pernah dipicu: tidak ada push
  await n.idle();
  assert.equal(sent.length, 2);
  n.stop();
});

test('status run: ready_review/failed/disconnected/limit_paused memicu; done/running/stopped tidak; duplikat tidak', async () => {
  const { store, sent, n } = setup();
  for (const s of ['needs_owner', 'ready_review', 'ready_review', 'running', 'done', 'stopped'] as const) store.saveRun(run(s), { projectId: 'p1' });
  store.saveRun(run('failed', 'Gagal tes'));
  store.saveRun(run('disconnected', 'Putus'));
  store.saveRun(run('limit_paused', 'Batas'));
  await n.idle();
  assert.deepEqual(sent.map((p) => p.body), ['Toko · Siap ditinjau', 'Toko · Gagal', 'Toko · Terputus', 'Toko · Batas tercapai']);
  for (const p of sent) assert.ok(!/Gagal tes|"Putus"|"Batas"/.test(JSON.stringify(p)), 'alasan bocor');
  assert.equal(sent[0].url, '/proyek/p1');
  n.stop();
});

test('batch selesai dan commit bukan pemicu', async () => {
  const { store, sent, n } = setup();
  store.saveBatch({ id: 'b1', runId: 'r1', milestoneId: null, number: 1, sessionId: null, itemKeys: ['a'], commitHash: 'abc', commitError: null, startedAt: 't', endedAt: 't2', tokens: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 } });
  await n.idle();
  assert.equal(sent.length, 0);
  n.stop();
});

test('langganan 410 ditandai mati dan dilewati, galat lain menambah failures; stop() berhenti memicu', async () => {
  const { store, sent, n } = setup({ 'https://dead.push.services.mozilla.com/x': 410, 'https://flaky.push.apple.com/y': 500 });
  store.savePushSub(sub('https://dead.push.services.mozilla.com/x'));
  store.savePushSub(sub('https://flaky.push.apple.com/y'));
  store.saveMessage(msg('q1', 'permission', 'pending'));
  await n.idle();
  assert.equal(sent.length, 1);
  assert.deepEqual(store.listPushSubs().map((s) => [s.endpoint, s.failures]), [['https://fcm.googleapis.com/a', 0], ['https://dead.push.services.mozilla.com/x', 5], ['https://flaky.push.apple.com/y', 1]]);
  n.stop();
  store.saveMessage(msg('q2', 'question', 'pending'));
  await n.idle();
  assert.equal(sent.length, 1);
});
