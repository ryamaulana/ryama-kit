// Seam: BacklogFlow (start / approve / change / stop) di atas Store + Harness dengan `claude` tiruan + backlog.json sementara.
// Bukti lewat Store (run, pesan, milestone), bukan internal BacklogFlow. ARCHITECTURE 7.B langkah 1-3.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { createBacklogPort } from '../src/backlog/index.js';
import { Conductor, type ConductorError } from '../src/conductor/index.js';
import { BacklogFlow } from '../src/conductor/backlog-flow.js';
import { GitError } from '../src/git.js';
import { projectId } from '../src/projects.js';
import { setupHarness, tmpProject, waitFor } from './helpers.js';

const cfg = { file: 'docs/backlog.json', cli: ['node', '{home}/.claude/skills/backlog/backlog.js'] };
const write = (dir: string, db: unknown, name = 'backlog.json') => {
  fs.mkdirSync(path.join(dir, 'docs'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'docs', name), JSON.stringify(db));
};
const thrown = (f: () => unknown) => { try { f(); } catch (e) { return e as ConductorError; } throw new Error('tidak melempar'); };
const TWO = {
  milestones: [{ id: 'ui', name: 'UI', kind: 'UI' }, { id: 'api', name: 'API', kind: 'API' }],
  items: [
    { id: 'a', title: 'Layar A', status: 'done', milestone: 'ui' },
    { id: 'b', title: 'Layar B', status: 'todo', milestone: 'ui' },
    { id: 'c', title: 'Layar C', status: 'parked', milestone: 'ui' },
    { id: 'd', title: 'Layar D', status: 'running', milestone: 'ui' },
    { id: 'e', title: 'Endpoint E', status: 'todo', milestone: 'api' },
  ],
};

// Template perintah backlog tim (sama dengan plugins/fullstack-dev/crew/team.json); tim lain memberi template sendiri.
const TEMPLATE = '/fullstack-dev:run {batchSize} --crew --milestone {milestone}{note}';
async function setup(o: { batchSize?: number; template?: string; commit?: (dir: string, message: string) => { hash: string } | GitError } = {}) {
  const h = await setupHarness({ maxRuns: 3 });
  const conductor = new Conductor({ store: h.store, harness: h.harness, maxRuns: 2 });
  // CLI backlog tiruan: hanya `decide <id> --answer <teks>` (perilaku backlog.js: item checkpoint -> done + evidence)
  const cli: string[][] = [];
  const exec = (_cmd: string, args: string[]) => {
    cli.push(args.slice(1));
    const [op, id, , answer, , file] = args.slice(1);
    if (op !== 'decide') throw new Error('op tidak dikenal');
    const db = JSON.parse(fs.readFileSync(file, 'utf8'));
    Object.assign(db.items.find((i: { id: string }) => i.id === id), { status: 'done', evidence: 'Keputusan pemilik: ' + answer });
    fs.writeFileSync(file, JSON.stringify(db));
  };
  // sessionActive sama dengan server.ts: tulis saat sesi proyek berjalan diantrekan
  const port = createBacklogPort({ allowedRoots: [path.join(os.homedir(), '.claude', 'skills', 'backlog')], exec, sessionActive: (d) => !!h.harness.activeRunId(d) });
  const flow = new BacklogFlow({ store: h.store, harness: h.harness, conductor, port, config: () => cfg, template: () => 'template' in o ? o.template : TEMPLATE, batchSize: () => o.batchSize ?? 5, commit: o.commit });
  const prompts: string[] = [];
  const startSession = h.harness.startSession.bind(h.harness);
  h.harness.startSession = ((id: string, prompt: string) => { prompts.push(prompt); return startSession(id, prompt); }) as typeof h.harness.startSession;
  const { dir } = tmpProject('app');
  const start = () => flow.start({ projectDir: dir, model: 'sonnet', meta: { teamId: 't', commandId: 'backlog', title: 'Jalankan backlog' } });
  const proposal = (runId: string) => h.messages(runId).find((m) => (m.kind as string) === 'milestone' && m.state === 'pending') as any;
  return { ...h, conductor, flow, port, dir, start, proposal, pid: projectId(dir), cli, prompts };
}

test('perintah sesi datang dari template tim: tim kedua memakai templatenya sendiri; tim tanpa template = galat jelas', async (t) => {
  const s = await setup({ template: '/tim-lain:run {batchSize} --crew --milestone {milestone}{note}' }); t.after(s.close);
  write(s.dir, TWO); write(s.dir, TWO, 'backlog.next.json');
  const run = s.start();
  s.flow.change(run.id, '[ubah-backlog] ganti urutan');
  assert.equal(s.prompts[0], '/tim-lain:backlog Ubah usulan milestone ui: [ubah-backlog] ganti urutan');
  await waitFor(() => s.store.getRun(run.id)!.status === 'needs_owner', 8000, 'sesi Ubah selesai');
  s.flow.approve(run.id, s.proposal(run.id).id);
  assert.equal(s.prompts[1], '/tim-lain:run 5 --crew --milestone ui');

  const n = await setup({ template: undefined }); t.after(n.close);
  write(n.dir, TWO);
  const r2 = n.start();
  const e = thrown(() => n.flow.change(r2.id, 'x'));
  assert.equal(e.code, 'no_backlog'); assert.equal(n.prompts.length, 0);
});

test('antrean tulis: perubahan backlog saat sesi berjalan diantrekan, lalu diterapkan begitu sesi selesai (tidak hilang)', async (t) => {
  const s = await setup(); t.after(s.close);
  write(s.dir, TWO); write(s.dir, TWO, 'backlog.next.json'); // sesi Ubah tiruan menyalin backlog.next.json
  const run = s.start();
  s.flow.change(run.id, '[ubah-backlog] sesi singkat');
  assert.ok(s.harness.activeRunId(s.dir), 'sesi berjalan');
  assert.deepEqual(s.port.apply(s.dir, cfg, [{ op: 'decide', id: 'b', answer: 'Pakai opsi A' }]), { applied: 0, queued: 1 });
  assert.equal(s.cli.length, 0);
  await waitFor(() => s.store.getRun(run.id)!.status === 'needs_owner', 8000, 'sesi selesai');
  assert.deepEqual(s.cli, [['decide', 'b', '--answer', 'Pakai opsi A', '--file', path.resolve(s.dir, 'docs/backlog.json')]]);
  assert.equal(s.port.pending(s.dir), 0);
  const b = JSON.parse(fs.readFileSync(path.join(s.dir, 'docs/backlog.json'), 'utf8')).items.find((i: { id: string }) => i.id === 'b');
  assert.equal(b.status, 'done');
});

test('start: tanpa backlog atau tanpa item tersisa = 409 no_backlog, tidak ada run', async (t) => {
  const s = await setup(); t.after(s.close);
  let e = thrown(s.start);
  assert.equal(e.code, 'no_backlog'); assert.equal(e.status, 409);
  write(s.dir, { items: [{ id: 'a', title: 'A', status: 'done' }, { id: 'b', title: 'B', status: 'rejected' }] });
  e = thrown(s.start);
  assert.equal(e.code, 'no_backlog');
  assert.equal(s.store.listRuns().length, 0);
});

test('start: milestone proposed menjadi pesan milestone di Chat, run needs_owner tanpa sesi', async (t) => {
  const s = await setup(); t.after(s.close);
  write(s.dir, TWO); write(s.dir, TWO, 'backlog.next.json');
  const run = s.start();
  assert.equal(run.status, 'needs_owner');
  assert.equal(run.sessionId, null);
  assert.equal(run.pending, 1);
  assert.equal(s.store.getRun(run.id)!.status, 'needs_owner');
  assert.equal(s.store.listSessions(run.id).length, 0);
  const m = s.proposal(run.id);
  assert.ok(m, 'pesan milestone');
  assert.equal(m.source, 'backlog');
  assert.equal(m.proposal.name, 'UI');
  assert.deepEqual(m.proposal.items, [{ id: 'b', title: 'Layar B' }, { id: 'd', title: 'Layar D' }]); // done dan parked tidak
  const ms = s.store.getMilestone(m.proposal.milestoneId)!;
  assert.deepEqual([ms.backlogKey, ms.name, ms.kind, ms.status, ms.runId, ms.projectId], ['ui', 'UI', 'UI', 'proposed', run.id, s.pid]);
  assert.equal(m.ref.milestoneId, ms.id);
  assert.equal(s.conductor.activeRunId(s.dir), run.id); // run tertahan memegang proyek
});

test('start: backlog lama tanpa milestone = satu usulan "Backlog" berisi semua item tersisa', async (t) => {
  const s = await setup(); t.after(s.close);
  write(s.dir, { items: [{ id: 'x', title: 'X', status: 'todo' }, { id: 'y', title: 'Y', status: 'done' }, { id: 'z', title: 'Z', status: 'failed' }] });
  const m = s.proposal(s.start().id);
  assert.equal(m.proposal.name, 'Backlog');
  assert.deepEqual(m.proposal.items.map((i: any) => i.id), ['x', 'z']);
});

test('approve: milestone running, run running, pesan terjawab; jawaban kedua 409 already_answered', async (t) => {
  const s = await setup(); t.after(s.close);
  write(s.dir, TWO); write(s.dir, TWO, 'backlog.next.json');
  const run = s.start();
  const m = s.proposal(run.id);
  const res = s.flow.approve(run.id, m.id);
  assert.equal(res.state, 'answered');
  assert.equal(res.answer!.from, 'dashboard');
  assert.ok(res.answeredAt);
  const ms = s.store.getMilestone(m.proposal.milestoneId)!;
  assert.equal(ms.status, 'running');
  assert.ok(ms.approvedAt && ms.runningAt);
  assert.equal(ms.initialItemCount, 2);
  const r = s.store.getRun(run.id)!;
  assert.equal(r.status, 'running'); assert.equal(r.pending, 0);
  assert.equal(thrown(() => s.flow.approve(run.id, m.id)).code, 'already_answered');
  assert.equal(thrown(() => s.flow.approve(run.id, 'tidak-ada')).code, 'not_found');
});

test('hanya satu milestone running/ready_review per proyek', async (t) => {
  const s = await setup(); t.after(s.close);
  write(s.dir, TWO); write(s.dir, TWO, 'backlog.next.json');
  const run = s.start();
  const m = s.proposal(run.id);
  s.store.saveMilestone({ id: 'lain', projectId: s.pid, backlogKey: 'lama', name: 'Lama', kind: 'UI', status: 'ready_review', reviewRound: 0, runId: null,
    initialItemCount: 1, proposedAt: null, approvedAt: null, runningAt: null, readyReviewAt: null, acceptedAt: null });
  const e = thrown(() => s.flow.approve(run.id, m.id));
  assert.equal(e.status, 409);
  assert.equal(s.store.getMilestone(m.proposal.milestoneId)!.status, 'proposed');
  assert.equal(s.store.getRun(run.id)!.status, 'needs_owner');
  assert.equal(s.store.getMessage(m.id)!.state, 'pending');
});

test('change (Ubah): sesi singkat agent backlog, snapshot dibaca ulang, usulan baru menggantikan yang lama', async (t) => {
  const s = await setup(); t.after(s.close);
  write(s.dir, TWO); write(s.dir, TWO, 'backlog.next.json');
  write(s.dir, { ...TWO, milestones: [{ id: 'ui-kecil', name: 'UI inti', kind: 'UI' }, ...TWO.milestones],
    items: [...TWO.items, { id: 'f', title: 'Layar F', status: 'todo', milestone: 'ui-kecil' }] }, 'backlog.next.json');
  const run = s.start();
  const old = s.proposal(run.id);
  assert.ok(s.flow.holds(run.id));
  const owner = s.flow.change(run.id, '[ubah-backlog] pecah UI jadi lebih kecil');
  assert.equal(owner.kind, 'owner');
  assert.equal(s.store.getRun(run.id)!.status, 'running'); // sesi singkat berjalan
  assert.ok(s.store.getRun(run.id)!.sessionId);
  assert.equal(s.flow.holds(run.id), false);
  await waitFor(() => s.store.getRun(run.id)!.status === 'needs_owner', 8000, 'run kembali needs_owner');
  const r = s.store.getRun(run.id)!;
  assert.equal(r.sessionId, null); // tanpa sesi lagi: tidak memakai kapasitas, bertahan saat restart
  assert.equal(r.pending, 1);
  assert.equal(s.store.getMessage(old.id)!.state, 'cancelled');
  const m = s.proposal(run.id);
  assert.equal(m.proposal.name, 'UI inti');
  assert.deepEqual(m.proposal.items, [{ id: 'f', title: 'Layar F' }]);
  assert.equal(s.store.listSessions(run.id).length, 1);
  assert.ok(s.flow.holds(run.id));
  assert.ok(!s.messages(run.id).some((x) => x.text === 'Run selesai.'));
});

test('change ditolak bila run tidak sedang menunggu usulan; stop run tertahan melepas proyek', async (t) => {
  const s = await setup(); t.after(s.close);
  write(s.dir, TWO); write(s.dir, TWO, 'backlog.next.json');
  const run = s.start();
  s.flow.approve(run.id, s.proposal(run.id).id);
  assert.equal(thrown(() => s.flow.change(run.id, 'ubah')).code, 'run_not_active');
  const s2 = await setup(); t.after(s2.close);
  write(s2.dir, TWO);
  const r2 = s2.start();
  const m = s2.proposal(r2.id);
  const stopped = s2.flow.stop(r2.id);
  assert.equal(stopped.status, 'stopped');
  assert.equal(s2.store.getMessage(m.id)!.state, 'cancelled');
  assert.equal(s2.conductor.activeRunId(s2.dir), null);
});

// ---- Batch (ARCHITECTURE 7.B langkah 4): claude tiruan menjalankan `--crew --milestone` pada backlog tiruan + repo git sementara.
// docs/fake-plan.json = langkah per sesi batch ({ fail?, add?, limit? }); tanpa langkah = item terbuka milestone ditandai done.
const git = (dir: string, args: string[]) => execFileSync('git', args, { cwd: dir, encoding: 'utf8', stdio: 'pipe' }).trim();
const gitInit = (dir: string) => { git(dir, ['init', '-q']); git(dir, ['config', 'user.email', 'tes@contoh.id']); git(dir, ['config', 'user.name', 'Tes']); };
const plan = (dir: string, steps: unknown[]) => write(dir, steps, 'fake-plan.json');
const ui = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `i${i + 1}`, title: `Layar ${i + 1}`, status: 'todo', milestone: 'ui' }));
const MS = [{ id: 'ui', name: 'UI', kind: 'UI' }, { id: 'api', name: 'API', kind: 'API' }];
const keys = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => `i${a + i}`);

async function approved(s: Awaited<ReturnType<typeof setup>>) {
  const run = s.start();
  s.flow.approve(run.id, s.proposal(run.id).id);
  return run;
}

test('batch: 12 item ukuran 5 = 3 batch + 3 commit; diff, sesi, waktu, hash tersimpan; pesan "Batch n selesai"', async (t) => {
  const s = await setup({ batchSize: 5 }); t.after(s.close);
  gitInit(s.dir);
  write(s.dir, { milestones: MS, items: [...ui(12), { id: 'e', title: 'Endpoint E', status: 'todo', milestone: 'api' }] });
  const run = await approved(s);
  await waitFor(() => s.store.listBatches(run.id).filter((b) => b.endedAt).length === 3 && s.store.getRun(run.id)!.status !== 'running', 30000, '3 batch selesai');
  const bs = s.store.listBatches(run.id);
  assert.deepEqual(bs.map((b) => b.number), [1, 2, 3]);
  assert.deepEqual(bs.map((b) => b.itemKeys), [keys(1, 5), keys(6, 10), keys(11, 12)]);
  assert.deepEqual(bs.map((b) => b.result), [{ done: keys(1, 5), failed: [], added: [] }, { done: keys(6, 10), failed: [], added: [] }, { done: keys(11, 12), failed: [], added: [] }]);
  assert.deepEqual(git(s.dir, ['log', '--format=%s']).split('\n'), ['crew: ui batch 3 (i11, i12)', 'crew: ui batch 2 (i6, i7, i8, i9, i10)', 'crew: ui batch 1 (i1, i2, i3, i4, i5)']);
  assert.deepEqual(bs.map((b) => b.commitHash).reverse(), git(s.dir, ['rev-list', 'HEAD']).split('\n'));
  assert.ok(bs.every((b) => b.commitError === null && b.startedAt && b.endedAt && b.sessionId));
  assert.equal(new Set(bs.map((b) => b.sessionId)).size, 3); // sesi baru per batch
  const sessions = s.store.listSessions(run.id);
  assert.deepEqual(sessions.map((x) => [x.kind, x.batchId]), bs.map((b) => ['batch', b.id]));
  const sys = s.messages(run.id).filter((m) => m.kind === 'system').map((m) => m.text);
  for (const n of [1, 2, 3]) assert.ok(sys.some((x) => x.startsWith(`Batch ${n} selesai`)), `pesan batch ${n}`);
  const items = new Map(s.store.listItems(s.pid).map((i) => [i.itemKey, i]));
  assert.equal(items.get('i1')!.doneBatchId, bs[0].id);
  assert.equal(items.get('i12')!.doneBatchId, bs[2].id);
  assert.equal(items.get('i12')!.origin, 'asli');
  assert.equal(items.get('e')!.status, 'todo'); // milestone lain tidak tersentuh
  assert.equal(s.store.getRun(run.id)!.status, 'ready_review');
});

test('batch: item gagal dan item ditambah tercatat di diff; item mirror menyimpan asal (ditambah/perbaikan)', async (t) => {
  const s = await setup({ batchSize: 5 }); t.after(s.close);
  gitInit(s.dir);
  write(s.dir, { milestones: MS, items: ui(3) });
  plan(s.dir, [{ fail: ['i2'], add: [{ id: 'n1', title: 'Layar baru', status: 'todo', milestone: 'ui' }, { id: 'p1', title: 'Perbaiki 1', status: 'todo', milestone: 'ui', origin: 'perbaikan', fixOf: 'i1' }, { id: 'x1', title: 'Nanti', status: 'todo', milestone: 'api' }] }]);
  const run = await approved(s);
  await waitFor(() => s.store.listBatches(run.id)[0]?.endedAt && s.store.getRun(run.id)!.status !== 'running', 30000, 'batch selesai');
  const [b1] = s.store.listBatches(run.id);
  assert.deepEqual(b1.result, { done: ['i1', 'i3'], failed: ['i2'], added: ['n1', 'p1', 'x1'] });
  assert.deepEqual(b1.itemKeys, ['i1', 'i2', 'i3']);
  assert.match(git(s.dir, ['log', '--format=%s']), /crew: ui batch 1 \(i1, i2, i3\)/);
  const items = new Map(s.store.listItems(s.pid).map((i) => [i.itemKey, i]));
  assert.deepEqual([items.get('i1')!.origin, items.get('n1')!.origin, items.get('p1')!.origin, items.get('x1')!.origin], ['asli', 'ditambah', 'perbaikan', 'asli']);
  assert.equal(items.get('p1')!.fixOf, 'i1');
  assert.equal(items.get('i2')!.status, 'failed');
  assert.equal(items.get('n1')!.milestoneId, b1.milestoneId);
  assert.equal(s.store.getMilestone(b1.milestoneId!)!.initialItemCount, 3);
});

test('batch: limit di tengah batch = batch yang sama diulang di sesi baru (nomor sama, satu commit)', async (t) => {
  const s = await setup({ batchSize: 5 }); t.after(s.close);
  gitInit(s.dir);
  write(s.dir, { milestones: MS, items: ui(3) });
  plan(s.dir, [{ limit: Math.floor(Date.now() / 1000) - 120 }]); // jam reset sudah lewat: lanjut seketika
  const run = await approved(s);
  await waitFor(() => s.store.listBatches(run.id)[0]?.endedAt && s.store.getRun(run.id)!.status !== 'running', 30000, 'batch selesai setelah limit');
  assert.ok(s.messages(run.id).some((m) => m.kind === 'system' && m.text.startsWith('Batas pemakaian tercapai')));
  const bs = s.store.listBatches(run.id);
  assert.equal(bs.length, 1);
  assert.deepEqual(bs[0].result, { done: keys(1, 3), failed: [], added: [] });
  const sessions = s.store.listSessions(run.id);
  assert.equal(sessions.length, 2); // sesi limit + sesi ulang (sesi baru, bukan --resume)
  assert.ok(sessions.every((x) => x.batchId === bs[0].id && x.kind === 'batch'));
  assert.equal(bs[0].sessionId, sessions[1].id);
  assert.notEqual(sessions[0].id, sessions[1].id);
  assert.deepEqual(git(s.dir, ['log', '--format=%s']).split('\n'), ['crew: ui batch 1 (i1, i2, i3)']);
});

// ---- Keputusan sesudah batch (ARCHITECTURE 7.B langkah 5-6, bk05). Urutan: commit gagal, gagal 2x, checkpoint, ready_review, backlog habis, batch berikutnya.
const settled = (s: Awaited<ReturnType<typeof setup>>, runId: string) => () => !s.store.listBatches(runId).some((b) => !b.endedAt) && s.store.getRun(runId)!.status !== 'running';
const chat = (s: Awaited<ReturnType<typeof setup>>, runId: string) => s.messages(runId).filter((m) => m.kind === 'system').map((m) => m.text);

test('langkah 5: commit gagal = run paused + alasan di Chat, batch berikutnya tidak jalan; Lanjut meneruskan batch', async (t) => {
  let n = 0;
  const s = await setup({ batchSize: 5, commit: () => (++n === 1 ? new GitError('conflict', 'Konflik di src/a.ts') : { hash: `h${n}` }) }); t.after(s.close);
  write(s.dir, { milestones: MS, items: ui(7) });
  const run = await approved(s);
  await waitFor(settled(s, run.id), 30000, 'batch 1 selesai');
  const r = s.store.getRun(run.id)!;
  assert.equal(r.status, 'paused');
  assert.match(r.reason!, /Commit gagal: Konflik di src\/a\.ts/);
  assert.equal(s.store.listBatches(run.id).length, 1);
  assert.equal(s.store.listBatches(run.id)[0].commitError, 'Konflik di src/a.ts');
  assert.ok(chat(s, run.id).some((x) => /dijeda.*Konflik di src\/a\.ts/.test(x)));
  assert.equal(s.flow.parked(run.id), true);
  s.flow.resume(run.id);
  await waitFor(() => s.store.getRun(run.id)!.status === 'ready_review', 30000, 'lanjut sampai siap review');
  assert.equal(s.store.listBatches(run.id).length, 2);
});

test('langkah 5: item gagal 2x = run failed dengan item, agent, alasan; tidak ada batch berikutnya', async (t) => {
  const s = await setup({ batchSize: 2 }); t.after(s.close); gitInit(s.dir);
  write(s.dir, { milestones: MS, items: ui(4).map((i) => (i.id === 'i2' ? { ...i, agent: 'fe' } : i)) });
  plan(s.dir, [{ fail: ['i2'], reason: 'tes e2e merah 2x' }]);
  const run = await approved(s);
  await waitFor(settled(s, run.id), 30000, 'batch selesai');
  const r = s.store.getRun(run.id)!;
  assert.equal(r.status, 'failed');
  assert.match(r.reason!, /i2/); assert.match(r.reason!, /fe/); assert.match(r.reason!, /tes e2e merah 2x/);
  assert.ok(chat(s, run.id).some((x) => x.startsWith('Run gagal.') && x.includes('i2') && x.includes('fe') && x.includes('tes e2e merah 2x')));
  assert.equal(s.store.listBatches(run.id).length, 1);
});

test('langkah 5-6: checkpoint = pesan decision, item lain tetap jalan; jawaban diterapkan (backlog decide) di antara batch', async (t) => {
  const s = await setup({ batchSize: 5 }); t.after(s.close); gitInit(s.dir);
  write(s.dir, { milestones: MS, items: [
    { id: 'i1', title: 'Layar 1', status: 'todo', milestone: 'ui' },
    { id: 'k1', title: 'Pilih warna', status: 'todo', milestone: 'ui', checkpoint: 'Pakai warna biru?' },
    { id: 'i2', title: 'Layar 2', status: 'todo', milestone: 'ui', needs: ['k1'] },
    { id: 'i3', title: 'Layar 3', status: 'todo', milestone: 'ui' },
  ] });
  const run = await approved(s);
  await waitFor(() => s.store.getRun(run.id)!.status === 'needs_owner' && settled(s, run.id)(), 30000, 'menunggu keputusan');
  const dec = s.messages(run.id).filter((m) => (m.kind as string) === 'decision') as any[];
  assert.equal(dec.length, 1); // tidak ditanyakan ulang di batch berikutnya
  assert.equal(dec[0].state, 'pending');
  assert.equal(dec[0].text, 'Pakai warna biru?');
  assert.equal(dec[0].ref.itemId, 'k1');
  const [b1, b2] = s.store.listBatches(run.id);
  assert.deepEqual(b1.result!.done, ['i1', 'i3']); // item lain jalan
  assert.ok(b2 && dec[0].createdAt <= b2.startedAt); // batch berikutnya mulai sementara keputusan menunggu
  assert.equal(s.store.getRun(run.id)!.sessionId, null);
  assert.equal(s.store.getRun(run.id)!.pending, 1);
  assert.equal(s.cli.length, 0); // belum diterapkan sebelum dijawab
  // jawaban tidak sah ditolak di batas, sebelum dicatat
  assert.equal(thrown(() => s.flow.answerDecision(run.id, dec[0].id, '--hapus')).code, 'invalid_answer');
  assert.equal(thrown(() => s.flow.answerDecision(run.id, b1.id, 'Ya')).code, 'not_found');
  const ans = s.flow.answerDecision(run.id, dec[0].id, 'Ya, biru');
  assert.equal(ans.state, 'answered');
  assert.equal(thrown(() => s.flow.answerDecision(run.id, dec[0].id, 'Tidak')).code, 'already_answered');
  await waitFor(() => s.store.getRun(run.id)!.status === 'ready_review', 30000, 'siap review setelah keputusan');
  assert.deepEqual(s.cli, [['decide', 'k1', '--answer', 'Ya, biru', '--file', path.resolve(s.dir, 'docs/backlog.json')]]);
  const bs = s.store.listBatches(run.id);
  assert.deepEqual(bs.at(-1)!.result!.done, ['i2']);
  assert.equal(JSON.parse(fs.readFileSync(path.join(s.dir, 'docs/backlog.json'), 'utf8')).items.find((i: any) => i.id === 'k1').status, 'done');
});

test('langkah 5: semua item milestone selesai = ready_review (milestone + run); backlog habis = run done "Backlog habis"', async (t) => {
  const s = await setup({ batchSize: 5 }); t.after(s.close); gitInit(s.dir);
  write(s.dir, { milestones: MS, items: [...ui(2), { id: 'e', title: 'Endpoint E', status: 'todo', milestone: 'api' }] });
  const run = await approved(s);
  await waitFor(settled(s, run.id), 30000, 'siap review');
  assert.equal(s.store.getRun(run.id)!.status, 'ready_review');
  assert.equal(s.store.getMilestone(s.store.listBatches(run.id)[0].milestoneId!)!.status, 'ready_review');
  assert.ok(chat(s, run.id).some((x) => x === 'Milestone UI siap review.'));

  const s2 = await setup({ batchSize: 5 }); t.after(s2.close); gitInit(s2.dir);
  write(s2.dir, { milestones: MS, items: ui(2) });
  plan(s2.dir, [{ drop: ['i1', 'i2'] }]); // agent backlog menghapus semua item tersisa
  const run2 = await approved(s2);
  await waitFor(settled(s2, run2.id), 30000, 'backlog habis');
  const r2 = s2.store.getRun(run2.id)!;
  assert.equal(r2.status, 'done');
  assert.equal(r2.reason, 'Backlog habis');
  assert.ok(r2.endedAt);
  assert.ok(chat(s2, run2.id).includes('Backlog habis.'));
  assert.equal(s2.conductor.activeRunId(s2.dir), null);
});
