// Seam: HTTP DELETE /api/runs/:id lewat server sungguhan (app.inject, Store memori).
// Menangkap: hapus (204, run_active, 404, badan strict, hanya data dashboard: proyek, milestone, item, bukti tetap). Tidak menangkap: tampilan.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { Harness } from '../src/harness/index.js';
import { createApp } from '../src/server.js';
import { Store } from '../src/store/index.js';
import { projectId } from '../src/projects.js';
import type { Run } from '../src/contract/index.js';
import { FAKE, tmpProject } from './helpers.js';

const T0 = Date.parse('2026-03-01T10:00:00.000Z');
const at = (min: number) => new Date(T0 + min * 60_000).toISOString();
const ZERO = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 };

function setup() {
  const { root, dir: dirA } = tmpProject('alfa');
  const dirB = path.join(root, 'beta'); fs.mkdirSync(dirB);
  const A = projectId(dirA), B = projectId(dirB);
  const store = new Store(':memory:');
  for (const [id, p, n] of [[A, dirA, 'alfa'], [B, dirB, 'beta']] as const) store.saveProject({ id, path: p, name: n, teamId: null, batchSize: null, lastCommandId: null, lastActivityAt: null });
  const run = (id: string, dir: string, o: Partial<Run> & { team?: string; cmd?: string; title?: string }): Run => {
    const { team, cmd, title, ...rest } = o;
    const r: Run = { id, project: dir, projectName: path.basename(dir), prompt: `prompt ${id}`, model: 'sonnet', origin: 'dashboard', status: 'done', reason: null, lastLog: null,
      sessionId: null, pending: 0, tokens: null, startedAt: at(0), endedAt: null, durationMs: null, ...rest };
    store.saveRun(r, { projectId: projectId(dir), teamId: team ?? 't1', commandId: cmd ?? 'c1', title: title ?? `judul ${id}`, origin: r.origin });
    return r;
  };
  // Proyek alfa: r1 (selesai, ada milestone/sesi/batch), r2 (gagal, desktop, tim t2), r3 (running tapi sudah berakhir), r5 (aktif)
  run('r1', dirA, { startedAt: at(0), endedAt: at(10), durationMs: 600_000, model: 'opus', title: 'Lanjut backlog fase 1' });
  run('r2', dirA, { startedAt: at(60), endedAt: at(61), durationMs: 60_000, status: 'failed', origin: 'desktop', team: 't2', cmd: 'c2', title: 'Perbaiki login' });
  run('r3', dirA, { startedAt: at(120), endedAt: at(125), durationMs: 300_000, status: 'running', title: 'Run macet' });
  run('r4', dirB, { startedAt: at(180), endedAt: at(190), durationMs: 600_000, title: 'Beta 100% aman', team: 't1', cmd: 'c1' });
  run('r5', dirA, { startedAt: at(240), status: 'needs_owner', pending: 1, title: 'Sedang jalan' });
  // r1: dua sesi, batch dengan 2 item selesai, milestone 2 dari 3, satu pertanyaan dijawab 30 dtk
  store.saveSession({ id: 's1', runId: 'r1', batchId: null, kind: 'batch', startedAt: at(0), endedAt: at(5), end: 'normal', modelUsed: 'opus', tokens: { input: 1000, output: 500, cacheRead: 9000, cacheWrite: 300 } });
  store.saveSession({ id: 's2', runId: 'r1', batchId: null, kind: 'batch', startedAt: at(5), endedAt: at(10), end: 'normal', modelUsed: 'opus', tokens: { input: 200, output: 100, cacheRead: 0, cacheWrite: 0 } });
  store.saveBatch({ id: 'b1', runId: 'r1', milestoneId: 'm1', number: 1, sessionId: 's1', itemKeys: ['i1', 'i2'], commitHash: 'abc', commitError: null, startedAt: at(0), endedAt: at(5), tokens: ZERO, result: { done: ['i1', 'i2'], failed: [], added: [] } });
  store.saveBatch({ id: 'b2', runId: 'r1', milestoneId: 'm1', number: 2, sessionId: 's2', itemKeys: ['i3'], commitHash: null, commitError: null, startedAt: at(5), endedAt: at(10), tokens: ZERO, result: { done: [], failed: [], added: [] } });
  store.saveMilestone({ id: 'm1', projectId: A, backlogKey: 'ms1', name: 'Fase 1', kind: 'ui', status: 'running', reviewRound: 0, runId: 'r1', initialItemCount: 3, proposedAt: null, approvedAt: null, runningAt: at(0), readyReviewAt: null, acceptedAt: null });
  for (const [k, st] of [['i1', 'done'], ['i2', 'done'], ['i3', 'todo']] as const)
    store.saveItem({ projectId: A, itemKey: k, milestoneId: 'm1', title: k, agent: null, type: null, status: st, attempts: 1, origin: 'asli', fixOf: null, firstSeenAt: at(0), doneAt: null, doneBatchId: null, tokens: ZERO });
  store.saveEvidence({ id: 'ev1', projectId: A, itemKey: 'i1', kind: 'summary', path: 'docs/bukti/i1/a.md', caption: 'Ok.', size: 1, present: true, checkedAt: at(0) });
  store.saveMessage({ id: 'mq', runId: 'r1', kind: 'permission', text: 'Boleh?', createdAt: at(1), state: 'answered', questions: null, tool: null, answer: { from: 'dashboard', answers: null, decision: 'allow', reason: null }, answeredAt: new Date(T0 + 60_000 + 30_000).toISOString(), sentOnResume: false });
  // r4: tanpa item selesai
  store.saveSession({ id: 's4', runId: 'r4', batchId: null, kind: 'turn', startedAt: at(180), endedAt: at(190), end: 'normal', modelUsed: null, tokens: { input: 10, output: 20, cacheRead: 5, cacheWrite: 0 } });

  const harness = new Harness({ store, hookBaseUrl: 'http://127.0.0.1:1', bin: process.execPath, binArgs: [FAKE], maxRuns: 1 });
  const app = createApp({ store, harness, workRoot: root, maxRuns: 1 });
  const call = async (method: 'GET' | 'DELETE', url: string, payload?: unknown) => {
    const r = await app.inject({ method, url, headers: { 'content-type': 'application/json' }, ...(method === 'DELETE' ? { payload: JSON.stringify(payload ?? {}) } : {}) });
    return { status: r.statusCode, body: r.body ? JSON.parse(r.body) : null };
  };
  return { store, call, A, B, dirA, dirB, close: async () => { harness.shutdown(); await app.close(); } };
}
test('DELETE /api/runs/:id: 204 menghapus data dashboard saja; run aktif ditolak; tidak ada = 404', async (t) => {
  const s = setup(); t.after(s.close);
  const active = await s.call('DELETE', '/api/runs/r5');
  assert.equal(active.status, 409);
  assert.equal(active.body.error.code, 'run_active');
  assert.ok(s.store.getRun('r5'));
  assert.equal((await s.call('DELETE', '/api/runs/r5', { x: 1 })).status, 400); // badan harus {}
  const del = await s.call('DELETE', '/api/runs/r1');
  assert.equal(del.status, 204);
  assert.equal(s.store.getRun('r1'), undefined);
  assert.deepEqual([s.store.listMessages('r1').length, s.store.listSessions('r1').length, s.store.listBatches('r1').length, s.store.eventsAfter('r1', 0).length], [0, 0, 0, 0]);
  assert.equal((await s.call('GET', '/api/runs/r1')).status, 404);
  assert.equal((await s.call('DELETE', '/api/runs/r1')).status, 404);
  assert.deepEqual(s.store.listRuns().map((r) => r.id).sort(), ['r2', 'r3', 'r4', 'r5']);
  // data proyek (milestone, item, bukti) dan run lain tetap
  assert.ok(s.store.getProject(s.A));
  assert.ok(s.store.getMilestone('m1'));
  assert.equal(s.store.listItems(s.A).length, 3);
  assert.equal(s.store.listEvidence(s.A).length, 1);
  assert.equal(s.store.listSessions('r4').length, 1);
});
