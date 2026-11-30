// Seam: Harness + POST /api/runs/:id/messages/:mid/answer terhadap claude tiruan.
// Nilai harapan dari TEMUAN 2026-11-30: selalu setujui dimatikan (tidak bisa dibatalkan); always -> 400 rule_not_allowed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HarnessError } from '../src/harness/index.js';
import { projectId } from '../src/projects.js';
import { createApp } from '../src/server.js';
import { setupHarness, tmpProject, waitFor } from './helpers.js';

const terminal = (s: string) => ['done', 'failed', 'stopped', 'disconnected'].includes(s);
const thrown = (f: () => unknown) => { try { f(); } catch (e) { return e as HarnessError; } throw new Error('tidak melempar'); };

test('always ditolak di /api/runs/:id/messages/:mid/answer juga untuk perintah tak berisiko; izinkan/tolak sekali jalan dan tidak diingat', async (t) => {
  const h = await setupHarness(); t.after(h.close);
  const { root, dir } = tmpProject();
  const app = createApp({ store: h.store, harness: h.harness, workRoot: root, maxRuns: 3 });
  t.after(() => app.close());
  const post = (runId: string, mid: string, decision: string) =>
    app.inject({ method: 'POST', url: `/api/runs/${runId}/messages/${mid}/answer`, headers: { host: '127.0.0.1' }, payload: { kind: 'permission', decision } });

  const r1 = h.harness.startRun({ projectDir: dir, prompt: '[izin]' });
  const p1 = await waitFor(() => h.find(r1.id, (m) => m.kind === 'permission'), 8000, 'izin');
  const no = await post(r1.id, p1.id, 'always');
  assert.equal(no.statusCode, 400);
  assert.equal(no.json().error.code, 'rule_not_allowed');
  assert.equal(h.store.getMessage(p1.id)!.state, 'pending');
  assert.equal((await post(r1.id, p1.id, 'allow')).statusCode, 200);
  await waitFor(() => terminal(h.run(r1.id).status));
  assert.equal(h.find(r1.id, (m) => m.kind === 'agent')?.text, 'izin:allow');

  const r2 = h.harness.startRun({ projectDir: dir, prompt: '[izin]' });
  const p2 = await waitFor(() => h.find(r2.id, (m) => m.kind === 'permission'), 8000, 'ditanya lagi');
  assert.equal((await post(r2.id, p2.id, 'deny')).statusCode, 200);
  await waitFor(() => terminal(h.run(r2.id).status));
  assert.equal(h.find(r2.id, (m) => m.kind === 'agent')?.text, 'izin:deny:Ditolak pemilik.');
  assert.equal(h.store.listRules(projectId(dir), true).length, 0);
});

test('aturan lama yang tersimpan tidak lagi menyetujui otomatis dan tidak dihapus', async (t) => {
  const h = await setupHarness(); t.after(h.close);
  const { root, dir } = tmpProject();
  const pid = projectId(dir);
  // Format aturan lama yang cocok dengan permintaan fake-claude [izin] (Write ke ../luar.txt).
  h.store.saveRule({ id: 'lama', projectId: pid, tool: 'Write', pattern: root, createdFrom: null, createdAt: '2026-11-01T00:00:00.000Z', revokedAt: null });

  const r = h.harness.startRun({ projectDir: dir, prompt: '[izin]' });
  const p = await waitFor(() => h.find(r.id, (m) => m.kind === 'permission'), 8000, 'tetap ditanya');
  assert.equal(p.state, 'pending');
  h.harness.answer(r.id, p.id, { kind: 'permission', decision: 'deny' });
  await waitFor(() => terminal(h.run(r.id).status));
  assert.equal(h.find(r.id, (m) => m.kind === 'agent')?.text, 'izin:deny:Ditolak pemilik.');
  assert.equal(h.store.listRules(pid).length, 1);
});

test('always untuk kategori berisiko ditolak rule_not_allowed; permintaan tetap menunggu', async (t) => {
  const h = await setupHarness(); t.after(h.close);
  const { dir } = tmpProject();
  const r = h.harness.startRun({ projectDir: dir, prompt: '[izin-bahaya]' });
  const p = await waitFor(() => h.find(r.id, (m) => m.kind === 'permission'), 8000, 'izin');
  const e = thrown(() => h.harness.answer(r.id, p.id, { kind: 'permission', decision: 'always' }));
  assert.equal(e.code, 'rule_not_allowed');
  assert.equal(e.status, 400);
  assert.equal(h.store.listRules(projectId(dir)).length, 0);
  assert.equal(h.store.getMessage(p.id)!.state, 'pending');
  h.harness.answer(r.id, p.id, { kind: 'permission', decision: 'deny' });
  await waitFor(() => terminal(h.run(r.id).status));
  assert.equal(h.find(r.id, (m) => m.kind === 'agent')?.text, 'bahaya:deny');
});
