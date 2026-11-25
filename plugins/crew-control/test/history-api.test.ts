// Seam: HTTP GET /api/runs (saringan, kursor), GET /api/compare, DELETE /api/runs/:id lewat server sungguhan (app.inject, Store memori).
// Menangkap: saringan proyek/status/tim/q/origin, urutan terbaru dulu, kursor tanpa duplikat/lompat, isi baris (model, milestone n/N, token, durasi),
// run selesai tidak berstatus running, angka banding (token 4 jenis, item, token per item, tunggu pemilik, batch), comparable + alasan, galat 400/404,
// hapus (204, run_active, hanya data dashboard: proyek, milestone, item, bukti tetap). Tidak menangkap: tampilan, kinerja data besar.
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
const ids = (b: { runs: { id: string }[] }) => b.runs.map((r) => r.id);

test('GET /api/runs: terbaru dulu, isi baris, run selesai tidak berstatus running', async (t) => {
  const s = setup(); t.after(s.close);
  const { status, body } = await s.call('GET', '/api/runs');
  assert.equal(status, 200);
  assert.deepEqual(ids(body), ['r5', 'r4', 'r3', 'r2', 'r1']);
  assert.equal(body.nextCursor, null);
  const r1 = body.runs.find((r: { id: string }) => r.id === 'r1');
  assert.equal(r1.model, 'opus');
  assert.equal(r1.title, 'Lanjut backlog fase 1');
  assert.equal(r1.durationMs, 600_000);
  assert.deepEqual(r1.tokens, { input: 1200, output: 600, cacheRead: 9000, cacheWrite: 300 });
  assert.deepEqual(r1.milestone, { id: 'm1', name: 'Fase 1', done: 2, total: 3 });
  assert.equal(r1.batchNo, 2);
  assert.equal(r1.projectId, s.A);
  assert.equal(body.runs.find((r: { id: string }) => r.id === 'r3').status, 'done'); // tersimpan running, tapi sudah berakhir
  assert.equal(body.runs.find((r: { id: string }) => r.id === 'r5').status, 'needs_owner');
  assert.equal(body.runs.find((r: { id: string }) => r.id === 'r5').milestone, null);
});

test('GET /api/runs: saringan proyek (id atau path), status, tim, q, origin', async (t) => {
  const s = setup(); t.after(s.close);
  const g = async (qs: string) => { const r = await s.call('GET', `/api/runs?${qs}`); assert.equal(r.status, 200, qs); return ids(r.body); };
  assert.deepEqual(await g(`project=${s.B}`), ['r4']);
  assert.deepEqual(await g(`project=${encodeURIComponent(s.dirB)}`), ['r4']);
  assert.deepEqual(await g('status=failed'), ['r2']);
  assert.deepEqual(await g('status=done'), ['r4', 'r3', 'r1']); // r3 dihitung selesai
  assert.deepEqual(await g('status=running'), []);
  assert.deepEqual(await g('team=t2'), ['r2']);
  assert.deepEqual(await g('origin=desktop'), ['r2']);
  assert.deepEqual(await g('q=login'), ['r2']); // judul
  assert.deepEqual(await g('q=PROMPT%20r4'), ['r4']); // prompt, tanpa beda huruf
  assert.deepEqual(await g('q=100%25'), ['r4']); // % dibaca harfiah, bukan pola LIKE
  assert.deepEqual(await g('q=%25'), ['r4']);
  assert.deepEqual(await g(`project=${s.A}&status=done&team=t1`), ['r3', 'r1']);
});

test('GET /api/runs: id proyek dari papan (folder belum tersimpan) dan id tak dikenal memberi daftar kosong, bukan galat path', async (t) => {
  const s = setup(); t.after(s.close);
  const dirG = path.join(path.dirname(s.dirA), 'gamma'); fs.mkdirSync(dirG);
  const gid = projectId(dirG);
  for (const id of [gid, 'abcdef123456']) {
    const r = await s.call('GET', `/api/runs?project=${id}`);
    assert.equal(r.status, 200, id);
    assert.deepEqual(r.body.runs, []);
  }
  const bad = await s.call('GET', `/api/runs?project=${encodeURIComponent(path.join(path.dirname(s.dirA), 'tidak-ada'))}`);
  assert.equal(bad.status, 400); // path absolut tetap divalidasi (PathError)
});

test('GET /api/runs: kursor melanjutkan tanpa duplikat; masukan salah = 400', async (t) => {
  const s = setup(); t.after(s.close);
  const p1 = (await s.call('GET', '/api/runs?limit=2')).body;
  assert.deepEqual(ids(p1), ['r5', 'r4']);
  assert.ok(p1.nextCursor);
  const p2 = (await s.call('GET', `/api/runs?limit=2&cursor=${encodeURIComponent(p1.nextCursor)}`)).body;
  assert.deepEqual(ids(p2), ['r3', 'r2']);
  const p3 = (await s.call('GET', `/api/runs?limit=2&cursor=${encodeURIComponent(p2.nextCursor)}`)).body;
  assert.deepEqual(ids(p3), ['r1']);
  assert.equal(p3.nextCursor, null);
  for (const qs of ['limit=0', 'limit=101', 'cursor=ngawur', 'status=aneh', 'origin=x', 'zzz=1']) {
    const r = await s.call('GET', `/api/runs?${qs}`);
    assert.equal(r.status, 400, qs);
    assert.equal(r.body.error.code, 'invalid_request');
  }
});

test('GET /api/compare: angka kedua run, comparable dan alasan', async (t) => {
  const s = setup(); t.after(s.close);
  const ok = await s.call('GET', '/api/compare?a=r1&b=r4');
  assert.equal(ok.status, 200);
  assert.deepEqual(ok.body.a, {
    runId: 'r1', title: 'Lanjut backlog fase 1', tokens: { input: 1200, output: 600, cacheRead: 9000, cacheWrite: 300 },
    durationMs: 600_000, itemsDone: 2, tokensPerItem: 1050, ownerWaitMs: 30_000, batches: 2,
  });
  assert.deepEqual(ok.body.b, {
    runId: 'r4', title: 'Beta 100% aman', tokens: { input: 10, output: 20, cacheRead: 5, cacheWrite: 0 },
    durationMs: 600_000, itemsDone: null, tokensPerItem: null, ownerWaitMs: 0, batches: null, // tanpa milestone/batch = tak tercatat
  });
  assert.equal(ok.body.comparable, true);
  assert.equal(ok.body.reason, null);
  // Item selesai sama dengan kolom milestone di Riwayat (2/3), meski item tak punya doneBatchId.
  const list = (await s.call('GET', '/api/runs')).body.runs.find((r: { id: string }) => r.id === 'r1');
  assert.equal(ok.body.a.itemsDone, list.milestone.done);
  // Run tanpa data sama sekali (r5): semua tak tercatat, bukan 0.
  const empty = (await s.call('GET', '/api/compare?a=r1&b=r5')).body.b;
  assert.deepEqual([empty.tokens, empty.itemsDone, empty.batches, empty.tokensPerItem], [null, null, null, null]);
  const diff = (await s.call('GET', '/api/compare?a=r1&b=r2')).body; // tim dan perintah beda
  assert.equal(diff.comparable, false);
  assert.match(diff.reason, /tim/i);
  assert.match(diff.reason, /perintah/i);
});

test('GET /api/compare: run tidak ada 404; a=b atau kosong 400', async (t) => {
  const s = setup(); t.after(s.close);
  const nf = await s.call('GET', '/api/compare?a=r1&b=hilang');
  assert.equal(nf.status, 404);
  assert.equal(nf.body.error.code, 'not_found');
  for (const qs of ['a=r1&b=r1', 'a=r1', 'b=r1', 'a=&b=r1', '']) {
    const r = await s.call('GET', `/api/compare?${qs}`);
    assert.equal(r.status, 400, qs);
    assert.equal(r.body.error.code, 'invalid_request');
  }
});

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
  assert.equal((await s.call('GET', '/api/compare?a=r1&b=r4')).status, 404);
  assert.equal((await s.call('DELETE', '/api/runs/r1')).status, 404);
  assert.deepEqual(ids((await s.call('GET', '/api/runs')).body), ['r5', 'r4', 'r3', 'r2']);
  // data proyek (milestone, item, bukti) dan run lain tetap
  assert.ok(s.store.getProject(s.A));
  assert.ok(s.store.getMilestone('m1'));
  assert.equal(s.store.listItems(s.A).length, 3);
  assert.equal(s.store.listEvidence(s.A).length, 1);
  assert.equal(s.store.listSessions('r4').length, 1);
});
