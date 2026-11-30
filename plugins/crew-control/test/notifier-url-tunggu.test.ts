// Seam: startNotifier (Store :memory:, PushSender tiruan) dibandingkan dengan GET /api/waiting (route nyata lewat inject).
// Menangkap: bentuk url, kesamaan id dengan daftar menunggu, kebocoran isi. Terlewat: web-push nyata, ketukan di HP, gulir halaman ke #id.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import Fastify from 'fastify';
import { Store } from '../src/store/index.js';
import { startNotifier, type PushPayload } from '../src/notifier/index.js';
import { waitingRoutes } from '../src/routes/waiting.js';
import type { Run, WaitingList } from '../src/contract/index.js';

const run: Run = {
  id: 'r1', project: 'C:\\rahasia\\toko', projectName: 'Toko', prompt: 'PROMPT-RAHASIA', model: 'sonnet', origin: 'dashboard', status: 'running', reason: null, lastLog: null,
  sessionId: null, pending: 0, tokens: null, startedAt: '2026-01-01T00:00:00.000Z', endedAt: null, durationMs: null,
};
const msg = (id: string, kind: string, extra: object) => ({
  id, runId: 'r1', kind, text: 'TEKS-RAHASIA', createdAt: '2026-01-01T00:00:01.000Z', state: 'pending', questions: null, tool: null, answer: null, answeredAt: null, sentOnResume: false, ...extra,
}) as any;

async function kirim(isi: (store: Store) => void) {
  const store = new Store(':memory:');
  const sent: PushPayload[] = [];
  store.saveRun(run, { projectId: 'p1' });
  store.savePushSub({ endpoint: 'https://fcm.googleapis.com/a', keys: { p256dh: 'a', auth: 'b' }, label: 'hp', createdAt: 't', lastOkAt: null, failures: 0 });
  const n = startNotifier(store, { async send(_s, p) { sent.push(p); } });
  isi(store);
  await n.idle();
  n.stop();
  const app = Fastify();
  await app.register(waitingRoutes, { store });
  const waiting = (await app.inject('/api/waiting')).json() as WaitingList;
  await app.close();
  return { sent, waiting };
}

test('url push izin dan pertanyaan = /tunggu#<id> yang sama dengan id di GET /api/waiting', async () => {
  const { sent, waiting } = await kirim((s) => {
    s.saveMessage(msg('izin/1 a', 'permission', { tool: { name: 'Bash', summary: 'PERINTAH-RAHASIA', why: 'ALASAN-RAHASIA' } }));
    s.saveMessage(msg('tanya-2', 'question', { questions: [{ question: 'SOAL-RAHASIA', header: 'h', multiSelect: false, options: [{ label: 'OPSI-RAHASIA', description: 'd' }] }] }));
  });
  assert.equal(waiting.items.length, 2);
  assert.deepEqual(sent.map((p) => p.url), ['/tunggu#izin%2F1%20a', '/tunggu#tanya-2']);
  assert.deepEqual(sent.map((p) => decodeURIComponent(p.url.split('#')[1]!)).sort(), waiting.items.map((i) => i.id).sort());
  for (const p of sent) {
    assert.deepEqual(Object.keys(p).sort(), ['body', 'resolve', 'tag', 'title', 'url']);
    assert.doesNotMatch(JSON.stringify(p), /RAHASIA|rahasia/);
  }
});

test('pemicu tanpa item di daftar menunggu (milestone, decision, status run) membuka /tunggu tanpa #', async () => {
  const { sent, waiting } = await kirim((s) => {
    s.saveMessage(msg('ms-1', 'milestone', {}));
    s.saveMessage(msg('dc-1', 'decision', {}));
    s.saveRun({ ...run, status: 'failed', reason: 'ALASAN-RAHASIA' }, { projectId: 'p1' });
  });
  assert.equal(waiting.items.length, 0);
  assert.deepEqual(sent.map((p) => p.url), ['/tunggu', '/tunggu', '/tunggu']);
});
