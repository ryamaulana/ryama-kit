// Seam: HTTP GET /api/milestones/:id, POST approve, POST fixes lewat server sungguhan (CLI backlog asli, claude tiruan, repo git sementara).
// Menangkap: bentuk Review (item perbaikan di depan, bukti, noEvidence, ringkasan, pembanding), milestone_not_ready / already_answered,
// milestone berikutnya diusulkan, perbaikan -> item origin perbaikan + putaran + kembali ready_review, validasi catatan.
// Tidak menangkap: tampilan review di UI; perilaku CLI backlog selain `add`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { Harness } from '../src/harness/index.js';
import { FreeFlow } from '../src/conductor/free-flow.js';
import { createApp } from '../src/server.js';
import { Store } from '../src/store/index.js';
import { projectId } from '../src/projects.js';
import { FAKE, tmpProject, waitFor } from './helpers.js';

const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(20)]);
const git = (dir: string, ...a: string[]) => execFileSync('git', a, { cwd: dir, stdio: 'pipe' });
const T = (n: number) => ({ input: n, output: n, cacheRead: n, cacheWrite: n });
const MS = (o: Record<string, unknown>) => ({ projectId: '', backlogKey: 'ui', name: 'UI', kind: 'UI', status: 'ready_review', reviewRound: 0, runId: null, initialItemCount: 2,
  proposedAt: null, approvedAt: null, runningAt: null, readyReviewAt: null, acceptedAt: null, ...o }) as any;

async function setup() {
  const { root, dir } = tmpProject('app');
  git(dir, 'init', '-q'); git(dir, 'config', 'user.email', 't@t.id'); git(dir, 'config', 'user.name', 'T');
  fs.mkdirSync(path.join(dir, 'docs/bukti/i1'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'docs/bukti/i1/a.png'), PNG);
  fs.writeFileSync(path.join(dir, 'docs/bukti/i1/bukti.json'), JSON.stringify({ item: 'i1', entries: [
    { kind: 'image', path: 'docs/bukti/i1/a.png', caption: 'Ada.' }, { kind: 'image', path: 'docs/bukti/i1/hilang.png', caption: 'Hilang.' }] }));
  const backlog = { milestones: [{ id: 'ui', name: 'UI', kind: 'UI' }, { id: 'api', name: 'API', kind: 'API' }],
    items: [{ id: 'i1', title: 'Layar 1', status: 'done', milestone: 'ui' }, { id: 'i2', title: 'Layar 2', status: 'done', milestone: 'ui' },
      { id: 'e1', title: 'Endpoint', status: 'todo', milestone: 'api' }] };
  fs.writeFileSync(path.join(dir, 'docs/backlog.json'), JSON.stringify(backlog));
  const store = new Store(':memory:');
  const pid = projectId(dir);
  store.saveProject({ id: pid, path: dir, name: 'app', teamId: null, batchSize: null, lastCommandId: null, lastActivityAt: null });
  const run = { id: 'run1', project: dir, projectName: 'app', prompt: 'Lanjut backlog', model: null, origin: 'dashboard', status: 'ready_review', reason: null, lastLog: null,
    sessionId: null, pending: 0, tokens: null, startedAt: '2026-01-01T00:00:00.000Z', endedAt: null, durationMs: null } as any;
  store.saveRun(run, { projectId: pid, origin: 'dashboard' });
  store.saveMilestone(MS({ id: 'ms1', projectId: pid, runId: 'run1' }));
  const item = (k: string, t: string) => store.saveItem({ projectId: pid, itemKey: k, milestoneId: 'ms1', title: t, agent: 'fe', type: null, status: 'done', attempts: 1, origin: 'asli',
    fixOf: null, firstSeenAt: '2026-01-01T00:00:00.000Z', doneAt: null, doneBatchId: null, tokens: T(0) });
  item('i1', 'Layar 1'); item('i2', 'Layar 2');
  const batch = (id: string, mid: string, n: number, runId: string, k: number, hash: string | null) => store.saveBatch({ id, runId, milestoneId: mid, number: n, sessionId: null, itemKeys: ['i1'],
    commitHash: hash, commitError: null, startedAt: '2026-01-01T00:00:00.000Z', endedAt: new Date(Date.parse('2026-01-01T00:00:00.000Z') + k * 1000).toISOString(), tokens: T(k), result: null });
  batch('b1', 'ms1', 1, 'run1', 10, 'abc'); batch('b2', 'ms1', 2, 'run1', 5, null);
  const harness = new Harness({ store, hookBaseUrl: 'http://127.0.0.1:1', bin: process.execPath, binArgs: [FAKE], maxRuns: 2 });
  new FreeFlow({ harness, graceMs: 150 }); // menutup sesi yang diam, seperti main.ts
  const app = createApp({ store, harness, workRoot: root, maxRuns: 2, teamDirs: [path.join(import.meta.dirname, '..', '..')] }); // plugin tim asli: template perintah backlog dari team.json
  await app.listen({ port: 0, host: '127.0.0.1' }); // port 0 langsung: probe lalu close memicu EADDRINUSE saat paralel
  const port = (app.server.address() as { port: number }).port;
  const call = async (method: string, url: string, body?: unknown) => {
    const r = await fetch(`http://127.0.0.1:${port}${url}`, { method, headers: { 'content-type': 'application/json' }, body: method === 'GET' ? undefined : JSON.stringify(body ?? {}) });
    return { status: r.status, j: (await r.json()) as any };
  };
  const backlogOf = () => JSON.parse(fs.readFileSync(path.join(dir, 'docs/backlog.json'), 'utf8'));
  return { dir, pid, store, call, backlogOf, batch, close: async () => { harness.shutdown(); await app.close(); } };
}

test('GET review: item, bukti, noEvidence, ringkasan, pembanding milestone accepted sejenis; 404', async (t) => {
  const s = await setup(); t.after(s.close);
  s.store.saveMilestone(MS({ id: 'old', projectId: s.pid, backlogKey: 'lama', name: 'Lama', status: 'accepted', runId: 'run0', acceptedAt: '2026-01-01T00:00:00.000Z' }));
  s.store.saveMilestone(MS({ id: 'beda', projectId: s.pid, backlogKey: 'x', kind: 'API', status: 'accepted', runId: 'run0', acceptedAt: '2026-02-01T00:00:00.000Z' }));
  s.batch('p1', 'old', 1, 'run0', 20, null); // run0 tidak ada di Store; hanya batch yang dibaca
  const r = await s.call('GET', '/api/milestones/ms1');
  assert.equal(r.status, 200);
  assert.deepEqual(r.j.items.map((i: any) => [i.item.id, i.noEvidence, i.evidence.length]), [['i1', false, 2], ['i2', true, 0]]);
  assert.deepEqual(r.j.items[0].evidence.map((e: any) => e.present), [true, false]);
  // 2 batch: token 4 jenis (10*4 + 5*4 = 60), durasi 10 dtk + 5 dtk, 1 commit; pembanding = milestone UI accepted (bukan API): 20*4 token, 20 dtk
  assert.deepEqual(r.j.summary, { items: 2, noEvidence: 1, missing: 1, tokens: 60, durationMs: 15000, commits: 1, files: 0, previous: { tokens: 80, durationMs: 20000 } });
  assert.deepEqual([r.j.milestone.id, r.j.project.name, r.j.batches.length], ['ms1', 'app', 2]);
  assert.equal((await s.call('GET', '/api/milestones/tidak-ada')).j.error.code, 'not_found');
});

test('approve: accepted; milestone berikutnya diusulkan di run yang sama; jawaban kedua already_answered; belum siap = milestone_not_ready', async (t) => {
  const s = await setup(); t.after(s.close);
  s.store.saveMilestone(MS({ id: 'ms2', projectId: s.pid, backlogKey: 'api', name: 'API', kind: 'API', status: 'proposed', runId: null }));
  const early = await s.call('POST', '/api/milestones/ms2/approve');
  assert.deepEqual([early.status, early.j.error.code], [409, 'milestone_not_ready']);
  const r = await s.call('POST', '/api/milestones/ms1/approve');
  assert.equal(r.status, 200); assert.equal(r.j.status, 'accepted'); assert.ok(r.j.acceptedAt);
  const run = s.store.getRun('run1')!;
  assert.deepEqual([run.status, run.pending], ['needs_owner', 1]);
  const prop = (s.store.listMessages('run1') as any[]).find((m) => m.kind === 'milestone' && m.state === 'pending');
  assert.equal(prop.proposal.name, 'API');
  const again = await s.call('POST', '/api/milestones/ms1/approve');
  assert.deepEqual([again.status, again.j.error.code], [409, 'already_answered']);
  assert.equal((await s.call('POST', '/api/milestones/tidak-ada/approve')).status, 404);
});

test('approve: tanpa milestone berikutnya run selesai "Backlog habis"', async (t) => {
  const s = await setup(); t.after(s.close);
  const b = s.backlogOf(); b.items = b.items.filter((i: any) => i.milestone === 'ui'); fs.writeFileSync(path.join(s.dir, 'docs/backlog.json'), JSON.stringify(b));
  assert.equal((await s.call('POST', '/api/milestones/ms1/approve')).status, 200);
  assert.deepEqual([s.store.getRun('run1')!.status, s.store.getRun('run1')!.reason], ['done', 'Backlog habis']);
});

test('fixes: validasi; tiap catatan jadi item perbaikan; putaran + 1; batch jalan; kembali ready_review dengan item perbaikan di depan', async (t) => {
  const s = await setup(); t.after(s.close);
  const before = JSON.stringify(s.backlogOf());
  const bad: [unknown, number, string][] = [
    [{ notes: [] }, 400, 'invalid_request'], [{ notes: [{ itemId: 'i1', note: '--flag' }] }, 400, 'invalid_request'],
    [{ notes: [{ itemId: 'i1', note: 'x'.repeat(2001) }] }, 400, 'invalid_request'], [{ notes: [{ itemId: 'e1', note: 'bukan milestone ini' }] }, 400, 'item_not_in_milestone'],
    [{ notes: [{ itemId: 'i1', note: 'ok' }, { itemId: 'zzz', note: 'tidak ada' }] }, 400, 'item_not_in_milestone'],
  ];
  for (const [body, status, code] of bad) {
    const r = await s.call('POST', '/api/milestones/ms1/fixes', body);
    assert.deepEqual([r.status, r.j.error.code], [status, code]);
  }
  assert.equal(JSON.stringify(s.backlogOf()), before, 'tidak ada yang ditulis saat ditolak');
  const note = 'Tombol terlalu kecil; "naikkan" ke 44px, lalu\ndan beri jarak';
  const r = await s.call('POST', '/api/milestones/ms1/fixes', { notes: [{ itemId: 'i1', note }, { itemId: 'i2', note: 'Warna kontras' }] });
  assert.equal(r.status, 200);
  assert.equal(r.j.fixItems.length, 2);
  assert.ok(r.j.fixItems.every((i: any) => i.origin === 'perbaikan'));
  assert.deepEqual(r.j.fixItems.map((i: any) => i.fixOf), ['i1', 'i2']);
  assert.equal(r.j.milestone.reviewRound, 1);
  const fixes = s.backlogOf().items.filter((i: any) => i.origin === 'perbaikan');
  assert.deepEqual(fixes.map((i: any) => [i.fixOf, i.milestone]), [['i1', 'ui'], ['i2', 'ui']]);
  assert.equal(fixes[0].notes, note); // utuh: titik koma, kutip, koma, baris baru lewat argv
  await waitFor(() => s.store.getRun('run1')!.status === 'ready_review' && s.store.getMilestone('ms1')!.status === 'ready_review', 30000, 'kembali ready_review');
  assert.equal(s.store.getMilestone('ms1')!.reviewRound, 1);
  const rv = await s.call('GET', '/api/milestones/ms1');
  assert.deepEqual(rv.j.items.map((i: any) => [i.isFix, i.item.id.split('-fix')[0]]), [[true, 'i1'], [true, 'i2'], [false, 'i1'], [false, 'i2']]);
  assert.deepEqual(rv.j.items.find((i: any) => i.item.id === 'i1').notes, [note]);
  assert.equal(rv.j.items.find((i: any) => i.isFix).item.status, 'done');
  assert.equal((await s.call('POST', '/api/milestones/ms1/fixes', { notes: [{ itemId: 'i1', note: 'lagi' }] })).status, 200); // putaran 2 boleh
});

test('fixes: milestone yang belum siap review = milestone_not_ready', async (t) => {
  const s = await setup(); t.after(s.close);
  s.store.saveMilestone(MS({ id: 'ms1', projectId: s.pid, runId: 'run1', status: 'running' }));
  const r = await s.call('POST', '/api/milestones/ms1/fixes', { notes: [{ itemId: 'i1', note: 'x' }] });
  assert.deepEqual([r.status, r.j.error.code], [409, 'milestone_not_ready']);
});
