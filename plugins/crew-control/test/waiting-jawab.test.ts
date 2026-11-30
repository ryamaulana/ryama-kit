// Seam: plugin waitingJawabRoutes lewat HTTP inject; Harness/DesktopSessions diganti perekam jawaban, data di Store (:memory:).
// Menangkap: penyaluran ke sumber yang tepat, 404/409/410/400, terjemahan Setuju/Ubah+catatan, always selalu ditolak, kelola gambar (PNG, 10 MB, traversal, symlink).
// Terlewat: Harness/DesktopSessions sungguhan (diuji di answers.test/desktop.test), push, daftar (waiting-daftar.test).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import Fastify from 'fastify';
import { waitingJawabRoutes } from '../src/routes/waiting-jawab.js';
import { Store } from '../src/store/index.js';
import type { AnswerRequest, Message, Run } from '../src/contract/index.js';
import { tmpProject } from './helpers.js';

const at = (s: number) => new Date(Date.UTC(2026, 10, 1, 0, 0, s)).toISOString();
const run = (id: string, project: string, status: Run['status'], origin: Run['origin']): Run => ({
  id, project, projectName: path.basename(project), prompt: 'x', model: null, origin, status, reason: null, lastLog: null,
  sessionId: null, pending: 0, tokens: null, startedAt: at(0), endedAt: null, durationMs: null,
});
const msg = (id: string, runId: string, p: Partial<Message>): Message => ({
  id, runId, kind: 'question', text: '', createdAt: at(1), state: 'pending', questions: null, tool: null, answer: null,
  answeredAt: null, sentOnResume: false, ...p,
});
const q = (question: string, header: string | null = null) => ({ question, header, multiSelect: false, options: [{ label: 'A', description: null }] });
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(32)]);

async function setup() {
  const store = new Store(':memory:');
  const calls: { via: string; runId: string; id: string; body: AnswerRequest }[] = [];
  const rec = (via: string) => ({ answer: (runId: string, id: string, body: AnswerRequest) => { calls.push({ via, runId, id, body }); return store.getMessage(id)!; } });
  const desktopRuns = new Set<string>();
  const app = Fastify();
  await app.register(waitingJawabRoutes, { store, harness: rec('harness'), desktop: { ...rec('desktop'), owns: (r: string) => desktopRuns.has(r) } });
  const post = (id: string, body: unknown) => app.inject({ method: 'POST', url: `/api/waiting/${id}/answer`, payload: body as object });
  return { store, app, calls, desktopRuns, post };
}

test('izin/keputusan disalurkan ke Harness atau DesktopSessions menurut pemilik run, balasan {sent, buildingName}', async () => {
  const { store, calls, desktopRuns, post } = await setup();
  const { dir } = tmpProject('menara');
  store.saveRun(run('r1', dir, 'needs_owner', 'dashboard'), { projectId: 'b1', origin: 'dashboard' });
  store.saveRun(run('r2', dir, 'needs_owner', 'desktop'), { projectId: 'b1', origin: 'desktop' });
  desktopRuns.add('r2');
  store.saveMessage(msg('m1', 'r1', { kind: 'permission', tool: { name: 'Edit', summary: 'src/a.ts', why: 'ubah' } }));
  store.saveMessage(msg('m2', 'r2', { questions: [q('Pakai apa?')] }));

  const t0 = Date.now();
  const a = await post('m1', { kind: 'izin', decision: 'deny', reason: 'nanti dulu' });
  assert.equal(a.statusCode, 200); assert.deepEqual(a.json(), { sent: true, buildingName: 'menara' });
  const b = await post('m2', { kind: 'keputusan', answers: { 'Pakai apa?': ['A', 'B'] } });
  assert.equal(b.statusCode, 200);
  assert.ok(Date.now() - t0 < 3000);
  assert.deepEqual(calls, [
    { via: 'harness', runId: 'r1', id: 'm1', body: { kind: 'permission', decision: 'deny', reason: 'nanti dulu' } },
    { via: 'desktop', runId: 'r2', id: 'm2', body: { kind: 'question', answers: { 'Pakai apa?': ['A', 'B'] } } },
  ]);
});

test('status: 404 tidak ada, 409 sudah dijawab, 410 kedaluwarsa (run selesai atau dibatalkan sistem), 410 bila sesi tidak aktif, 400 jenis salah/badan tidak valid', async () => {
  const { store, post, app } = await setup();
  const { dir } = tmpProject('g');
  store.saveRun(run('r1', dir, 'needs_owner', 'dashboard'), { projectId: 'b1' });
  store.saveRun(run('r2', dir, 'done', 'dashboard'), { projectId: 'b1' });
  const tool = { name: 'Edit', summary: 'src/a.ts', why: 'ubah' };
  store.saveMessage(msg('done', 'r1', { kind: 'permission', tool, state: 'answered', answer: { from: 'desktop', answers: null, decision: null, reason: null } }));
  store.saveMessage(msg('old', 'r2', { kind: 'permission', tool }));
  store.saveMessage(msg('sys', 'r1', { kind: 'permission', tool, state: 'cancelled', answer: { from: 'system', answers: null, decision: null, reason: null } }));
  store.saveMessage(msg('ok', 'r1', { kind: 'permission', tool }));
  const allow = { kind: 'izin', decision: 'allow' };
  assert.equal((await post('nope', allow)).statusCode, 404);
  const c = await post('done', allow);
  assert.equal(c.statusCode, 409); assert.equal(c.json().error.code, 'already_answered');
  for (const id of ['old', 'sys']) { const r = await post(id, allow); assert.equal(r.statusCode, 410); assert.equal(r.json().error.code, 'expired'); }
  assert.equal((await post('ok', { kind: 'keputusan', answers: { x: 'y' } })).json().error.code, 'wrong_kind');
  for (const bad of [{ kind: 'izin' }, { kind: 'izin', decision: 'allow', extra: 1 }, { kind: 'desain', verdict: 'ubah', note: '' }, []]) {
    assert.equal((await post('ok', bad)).statusCode, 400);
  }
  // sesi mati di lapisan bawah (HarnessError not_active) -> 410
  const app2 = Fastify();
  await app2.register(waitingJawabRoutes, { store, harness: { answer: () => { throw Object.assign(new Error('x'), { code: 'not_active', status: 409 }); } }, desktop: { answer: () => { throw 0; }, owns: () => false } });
  const r = await app2.inject({ method: 'POST', url: '/api/waiting/ok/answer', payload: allow });
  assert.equal(r.statusCode, 410); void app;
});

test('always: selalu ditolak 400 rule_not_allowed (berisiko, desktop, maupun aman); izinkan dan tolak sekali tetap jalan', async () => {
  const { store, calls, desktopRuns, post } = await setup();
  const { dir } = tmpProject('g');
  store.saveRun(run('r1', dir, 'needs_owner', 'dashboard'), { projectId: 'b1', origin: 'dashboard' });
  store.saveRun(run('r2', dir, 'needs_owner', 'desktop'), { projectId: 'b1', origin: 'desktop' });
  desktopRuns.add('r2');
  store.saveMessage(msg('risky', 'r1', { kind: 'permission', tool: { name: 'Bash', summary: 'rm -rf build', why: 'hapus' } }));
  store.saveMessage(msg('desk', 'r2', { kind: 'permission', tool: { name: 'Bash', summary: 'cat ../catatan.txt', why: 'tes' } }));
  store.saveMessage(msg('safe', 'r1', { kind: 'permission', tool: { name: 'Bash', summary: 'cat ../catatan.txt', why: 'tes' } }));
  for (const id of ['risky', 'desk', 'safe']) {
    const r = await post(id, { kind: 'izin', decision: 'always' });
    assert.equal(r.statusCode, 400); assert.equal(r.json().error.code, 'rule_not_allowed');
  }
  assert.equal(calls.length, 0);
  assert.equal((await post('risky', { kind: 'izin', decision: 'allow' })).statusCode, 200);
  assert.equal((await post('safe', { kind: 'izin', decision: 'deny' })).statusCode, 200);
  assert.deepEqual(calls.map((c) => c.body), [{ kind: 'permission', decision: 'allow' }, { kind: 'permission', decision: 'deny' }]);
});

test('desain: Setuju dan Ubah+catatan jadi jawaban atas pertanyaan yang sama', async () => {
  const { store, calls, post } = await setup();
  const { dir } = tmpProject('g');
  store.saveRun(run('r1', dir, 'needs_owner', 'dashboard'), { projectId: 'b1' });
  const qs = [q('Setujui lo-fi?\nEkspor: docs/desain/ekspor/lofi/', 'Gerbang desain')];
  store.saveMessage(msg('d1', 'r1', { questions: qs })); store.saveMessage(msg('d2', 'r1', { questions: qs }));
  assert.equal((await post('d1', { kind: 'desain', verdict: 'setuju' })).statusCode, 200);
  assert.equal((await post('d2', { kind: 'desain', verdict: 'ubah', note: 'tombol lebih besar' })).statusCode, 200);
  assert.deepEqual(calls.map((c) => c.body), [
    { kind: 'question', answers: { [qs[0].question]: 'Setuju' } },
    { kind: 'question', answers: { [qs[0].question]: 'Ubah: tombol lebih besar' } },
  ]);
  assert.equal((await post('d1', { kind: 'keputusan', answers: { a: 'b' } })).json().error.code, 'wrong_kind');
});

function designSetup() {
  return setup().then((s) => {
    const { dir } = tmpProject('g');
    const exp = path.join(dir, 'docs', 'desain', 'ekspor', 'lofi');
    fs.mkdirSync(exp, { recursive: true });
    s.store.saveRun(run('r1', dir, 'needs_owner', 'dashboard'), { projectId: 'b1' });
    s.store.saveMessage(msg('d', 'r1', { questions: [q('Setujui lo-fi?\nEkspor: docs/desain/ekspor/lofi/', 'Gerbang desain')] }));
    const get = (n: string | number) => s.app.inject({ method: 'GET', url: `/api/waiting/d/images/${n}` });
    return { ...s, dir, exp, get };
  });
}

test('gambar: PNG sah dikirim image/png + nosniff; indeks dari server', async () => {
  const { exp, get } = await designSetup();
  fs.writeFileSync(path.join(exp, 'a.png'), PNG); fs.writeFileSync(path.join(exp, 'b.png'), Buffer.concat([PNG, Buffer.from('b')]));
  const r = await get(1);
  assert.equal(r.statusCode, 200); assert.equal(r.headers['content-type'], 'image/png'); assert.equal(r.headers['x-content-type-options'], 'nosniff');
  assert.equal(r.rawPayload.length, PNG.length + 1);
  for (const n of ['2', '-1', '1.5', 'a.png', '..%2Fa.png', '%2e%2e', '99999999999']) assert.equal((await get(n)).statusCode, 404, n);
});

test('gambar: bukan PNG (magic bytes) 415, > 10 MB 413', async () => {
  const { exp, get } = await designSetup();
  fs.writeFileSync(path.join(exp, 'a.png'), 'bukan png sungguhan');
  const big = path.join(exp, 'b.png'); fs.writeFileSync(big, PNG); fs.truncateSync(big, 10 * 1024 * 1024 + 1);
  const a = await get(0); assert.equal(a.statusCode, 415); assert.equal(a.json().error.code, 'not_png');
  const b = await get(1); assert.equal(b.statusCode, 413); assert.equal(b.json().error.code, 'file_too_large');
});

test('gambar: traversal ditolak (Ekspor di luar docs/desain/ekspor, symlink keluar, .. di baris Ekspor, pesan bukan desain)', async () => {
  const { store, app, dir, exp, get } = await designSetup();
  const secret = path.join(path.dirname(dir), 'rahasia.png'); fs.writeFileSync(secret, PNG);
  let linked = true;
  try { fs.symlinkSync(secret, path.join(exp, 'link.png'), 'file'); } catch { linked = false; } // Windows tanpa hak symlink
  if (linked) assert.equal((await get(0)).statusCode, 404, 'symlink file keluar');
  // folder Ekspor symlink/junction ke luar
  const outDir = path.join(path.dirname(dir), 'luar'); fs.mkdirSync(outDir); fs.writeFileSync(path.join(outDir, 'x.png'), PNG);
  let dirLink = true;
  try { fs.symlinkSync(outDir, path.join(dir, 'docs', 'desain', 'ekspor', 'tembus'), 'junction'); } catch { dirLink = false; }
  // Ekspor di dalam proyek tetapi bukan di docs/desain/ekspor
  fs.mkdirSync(path.join(dir, 'src', 'img'), { recursive: true }); fs.writeFileSync(path.join(dir, 'src', 'img', 'y.png'), PNG);
  const qq = (e: string) => [q(`Setujui?\nEkspor: ${e}`, 'Gerbang desain')];
  const cases: [string, string][] = [['src/img', 'luar-docs'], ['docs/desain/ekspor/../../../src/img', 'dotdot']];
  if (dirLink) cases.push(['docs/desain/ekspor/tembus', 'junction']);
  for (const [e, id] of cases) {
    store.saveMessage(msg(id, 'r1', { questions: qq(e) }));
    const r = await app.inject({ method: 'GET', url: `/api/waiting/${id}/images/0` });
    assert.equal(r.statusCode, 404, id);
  }
  store.saveMessage(msg('biasa', 'r1', { questions: [q('Pakai apa?')] }));
  assert.equal((await app.inject({ method: 'GET', url: '/api/waiting/biasa/images/0' })).statusCode, 404);
  assert.equal((await app.inject({ method: 'GET', url: '/api/waiting/tidak-ada/images/0' })).statusCode, 404);
});
