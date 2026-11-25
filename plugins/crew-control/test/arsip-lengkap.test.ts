// Seam: Store.runArchive di atas data hasil Harness/BacklogFlow nyata dengan `claude` tiruan (batch, pertanyaan, izin, Stop,
// restart server, jeda limit), basis data v1 lama setelah migrasi, dan pemindaian kode sumber untuk jalur hapus/pangkas.
// Harapan dari ARCHITECTURE 5 (data model) dan F12: run lama dapat dibuka lengkap kelak; tidak ada data hilang.
// Menangkap: celah event/pesan/sesi/status pada arsip, kehilangan data saat restart/migrasi, SQL atau fs yang menghapus data.
// Terlewat: layar F12 (belum ada, fase 2); volume besar.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { createBacklogPort } from '../src/backlog/index.js';
import { Conductor } from '../src/conductor/index.js';
import { BacklogFlow } from '../src/conductor/backlog-flow.js';
import { FreeFlow } from '../src/conductor/free-flow.js';
import { Harness } from '../src/harness/index.js';
import { projectId } from '../src/projects.js';
import { Store } from '../src/store/index.js';
import { FAKE, tmpProject, waitFor } from './helpers.js';

const terminal = (s: string) => ['done', 'failed', 'stopped', 'disconnected'].includes(s);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const tmpDb = () => path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'cc-arsip-')), 'data', 'crew.db');

function fakeClock() {
  let now = 0, id = 0;
  const timers = new Map<number, { at: number; fn: () => void }>();
  return {
    setTimeout: (fn: () => void, ms: number) => { timers.set(++id, { at: now + ms, fn }); return id; },
    clearTimeout: (h: unknown) => { timers.delete(h as number); },
    advance(ms: number) { now += ms; for (const [k, t] of [...timers]) if (t.at <= now) { timers.delete(k); t.fn(); } },
  };
}

// Harness + claude tiruan di atas Store berkas (bukan memori) supaya restart server bisa ditiru.
async function boot(file: string, clock?: ReturnType<typeof fakeClock>) {
  const store = new Store(file);
  let harness!: Harness;
  const hookServer = http.createServer((req, res) => {
    let body = '';
    req.on('data', (c) => (body += c));
    req.on('end', async () => {
      const out = await harness.hook(req.url!.split('/').pop()!, JSON.parse(body || '{}'));
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify(out));
    });
  });
  await new Promise<void>((r) => hookServer.listen(0, '127.0.0.1', r));
  const port = (hookServer.address() as { port: number }).port;
  harness = new Harness({ store, hookBaseUrl: `http://127.0.0.1:${port}`, bin: process.execPath, binArgs: [FAKE], stopSoftMs: 3000, stopKillMs: 6000, maxRuns: 6, ...(clock ? { clock } : {}) });
  new FreeFlow({ harness, graceMs: 150 });
  return { store, harness, close: () => { harness.shutdown(); hookServer.close(); } };
}

// Arsip tanpa celah: event berurutan tanpa lubang, rantai status utuh, semua pesan/sesi/aktivitas dari event ada di arsip.
function assertComplete(store: Store, runId: string) {
  const a = store.runArchive(runId)!;
  assert.ok(a, `arsip ${runId}`);
  const seqs = a.events.map((e) => e.seq);
  assert.deepEqual(seqs, [...seqs].sort((x, y) => x - y), 'seq naik');
  assert.equal(new Set(seqs).size, seqs.length, 'seq unik');
  assert.ok(a.events.every((e) => e.runId === runId));
  assert.equal(a.events.length, store.eventsAfter(runId, 0, 1_000_000).length, 'tidak ada event terpangkas');
  // rantai status: from pertama null, tiap from = to sebelumnya, to terakhir = status akhir run
  const st = a.events.filter((e) => e.type === 'status').map((e) => e.data as { from: string | null; to: string });
  assert.ok(st.length >= 1); assert.equal(st[0].from, null);
  for (let i = 1; i < st.length; i++) assert.equal(st[i].from, st[i - 1].to, `rantai status ${i}`);
  assert.equal(st.at(-1)!.to, a.run.status);
  // setiap pesan yang pernah muncul di aliran event ada di arsip, dengan keadaan terakhirnya
  const evMsgs = new Map<string, { state: string | null }>();
  for (const e of a.events) if (e.type === 'message') evMsgs.set((e.data as { id: string }).id, e.data as { state: string | null });
  assert.deepEqual([...evMsgs.keys()].sort(), a.messages.map((m) => m.id).sort(), 'pesan event = pesan arsip');
  for (const m of a.messages) assert.equal(evMsgs.get(m.id)!.state, m.state, `state akhir pesan ${m.id}`);
  assert.deepEqual(a.messages, store.listMessages(runId));
  // acuan silang
  const sids = new Set(a.sessions.map((s) => s.id));
  for (const x of a.activities) assert.ok(sids.has(x.sessionId), `aktivitas ${x.id} punya sesi`);
  for (const b of a.batches) for (const s of a.sessions.filter((s) => s.batchId === b.id)) assert.equal(s.runId, runId);
  const sum = a.sessions.reduce((n, s) => n + s.tokens.input + s.tokens.output + s.tokens.cacheRead + s.tokens.cacheWrite, 0);
  const t = a.tokens.total;
  assert.equal(t.input + t.output + t.cacheRead + t.cacheWrite, sum, 'token total = jumlah sesi');
  return a;
}

test('DK02-1 run berisi pertanyaan, izin, dan Stop: arsip lengkap dan tetap identik setelah server restart', async (t) => {
  const file = tmpDb();
  const b = await boot(file);
  const dirs = [tmpProject().dir, tmpProject().dir, tmpProject().dir];
  // pertanyaan
  const q = b.harness.startRun({ projectDir: dirs[0], prompt: '[tanya]' });
  const qm = await waitFor(() => b.store.listMessages(q.id).find((m) => m.kind === 'question'), 8000, 'pertanyaan');
  b.harness.answer(q.id, qm.id, { kind: 'question', answers: { 'Warna favorit?': 'Biru' } });
  await waitFor(() => terminal(b.store.getRun(q.id)!.status), 8000, 'tanya selesai');
  // izin: dalam folder otomatis, luar folder ditanyakan lalu ditolak
  const p = b.harness.startRun({ projectDir: dirs[1], prompt: '[izin]' });
  const pm = await waitFor(() => b.store.listMessages(p.id).find((m) => m.kind === 'permission' && m.state === 'pending'), 8000, 'izin');
  b.harness.answer(p.id, pm.id, { kind: 'permission', decision: 'deny', reason: 'jangan' });
  await waitFor(() => terminal(b.store.getRun(p.id)!.status), 8000, 'izin selesai');
  // Stop
  const s = b.harness.startRun({ projectDir: dirs[2], prompt: '[stop]' });
  await waitFor(() => b.store.eventsAfter(s.id, 0).some((e) => e.type === 'tool'), 8000, 'alat jalan');
  b.harness.stop(s.id);
  await waitFor(() => terminal(b.store.getRun(s.id)!.status), 10000, 'stopped');

  const aq = assertComplete(b.store, q.id), ap = assertComplete(b.store, p.id), as = assertComplete(b.store, s.id);
  assert.equal(aq.run.status, 'done');
  const ans = aq.messages.find((m) => m.kind === 'question')!;
  assert.equal(ans.state, 'answered'); assert.equal(ans.answer?.answers?.['Warna favorit?'], 'Biru'); assert.ok(ans.answeredAt);
  assert.ok(aq.sessions.length >= 1);
  const perm = ap.messages.find((m) => m.kind === 'permission')!;
  assert.equal(perm.state, 'answered'); assert.equal(perm.answer?.decision, 'deny'); assert.equal(perm.answer?.reason, 'jangan');
  assert.ok(ap.events.some((e) => e.type === 'tool'), 'langkah alat tersimpan');
  assert.equal(as.run.status, 'stopped');
  assert.ok(as.events.some((e) => e.type === 'tool'));
  assert.ok(as.sessions.length >= 1 && as.sessions.every((x) => x.endedAt), 'sesi Stop punya waktu berakhir');
  assert.ok(as.run.endedAt && as.durationMs !== null);

  // restart: tutup semuanya, buka berkas yang sama; arsip harus identik byte demi byte
  const ids = [q.id, p.id, s.id];
  const before = ids.map((id) => JSON.stringify(b.store.runArchive(id)));
  b.close(); b.store.close();
  const store2 = new Store(file); t.after(() => store2.close());
  assert.equal(store2.markDisconnected(), 0, 'run selesai tidak disentuh restart');
  assert.deepEqual(ids.map((id) => JSON.stringify(store2.runArchive(id))), before);
  for (const id of ids) assertComplete(store2, id);
});

test('DK02-2 restart saat run hidup: Terputus, pertanyaan menggantung dibatalkan (bukan dihapus), semua jejak tetap ada', async (t) => {
  const file = tmpDb();
  const b = await boot(file);
  const { dir } = tmpProject();
  const r = b.harness.startRun({ projectDir: dir, prompt: '[tanya]' });
  const qm = await waitFor(() => b.store.listMessages(r.id).find((m) => m.kind === 'question' && m.state === 'pending'), 8000, 'pertanyaan menunggu');
  const msgsBefore = b.store.listMessages(r.id).length;
  const eventsBefore = b.store.eventsAfter(r.id, 0, 1_000_000).length;
  // server mati mendadak: tidak ada shutdown, berkas dibuka proses baru
  const store2 = new Store(file); t.after(() => { store2.close(); b.close(); });
  assert.equal(store2.markDisconnected(), 1);
  const a = assertComplete(store2, r.id);
  assert.equal(a.run.status, 'disconnected');
  assert.ok(a.run.reason && a.run.endedAt);
  assert.ok(a.messages.length >= msgsBefore, 'tidak ada pesan hilang');
  const cancelled = a.messages.find((m) => m.id === qm.id)!;
  assert.equal(cancelled.state, 'cancelled'); assert.equal(cancelled.text, qm.text);
  assert.ok(a.events.length >= eventsBefore, 'tidak ada event hilang');
  const st = a.events.filter((e) => e.type === 'status').map((e) => (e.data as { to: string }).to);
  assert.equal(st.at(-1), 'disconnected'); assert.ok(st.includes('needs_owner'));
});

test('DK02-3 jeda limit: run limit_paused lalu lanjut (sesi sama), arsip memuat seluruh rantai status dan pesan sistem', async (t) => {
  process.env.FAKE_LIMIT_EPOCH = String(Math.ceil(Date.now() / 1000) + 600);
  const clock = fakeClock();
  const b = await boot(tmpDb(), clock); t.after(b.close);
  const { dir } = tmpProject();
  const r = b.harness.startRun({ projectDir: dir, prompt: '[limit]' });
  await waitFor(() => b.store.getRun(r.id)!.status === 'limit_paused', 8000, 'limit_paused');
  await sleep(200);
  const mid = assertComplete(b.store, r.id); // arsip utuh juga saat run sedang dijeda
  assert.equal(mid.run.status, 'limit_paused');
  const sid = b.store.getRun(r.id)!.sessionId!;
  clock.advance(700_000);
  await waitFor(() => terminal(b.store.getRun(r.id)!.status), 8000, 'selesai setelah limit');
  const a = assertComplete(b.store, r.id);
  assert.equal(a.run.status, 'done');
  const chain = a.events.filter((e) => e.type === 'status').map((e) => (e.data as { to: string }).to);
  assert.deepEqual(chain.filter((x, i) => chain[i - 1] !== x), ['running', 'limit_paused', 'running', 'done']);
  assert.ok(a.messages.some((m) => m.kind === 'system' && /Batas pemakaian/.test(m.text)));
  assert.ok(a.sessions.some((x) => x.id === sid), 'sesi yang kena limit tercatat');
  assert.ok(a.events.length > mid.events.length && mid.events.every((e) => a.events.some((x) => x.seq === e.seq)), 'event sebelum jeda tetap ada');
});

test('DK02-4 batch penuh dengan limit di tengah dan item ditambah: arsip memuat batch, sesi, item, milestone, tanpa celah', async (t) => {
  const file = tmpDb();
  const h = await boot(file);
  const conductor = new Conductor({ store: h.store, harness: h.harness, maxRuns: 2 });
  const flow = new BacklogFlow({
    store: h.store, harness: h.harness, conductor, port: createBacklogPort({ exec: () => { throw new Error('tak dipakai'); } }),
    config: () => ({ file: 'docs/backlog.json', cli: ['node', 'x'] }), template: () => '/fullstack-dev:run {batchSize} --crew --milestone {milestone}{note}', batchSize: () => 3,
  });
  t.after(() => { h.close(); });
  const { dir } = tmpProject('app');
  const git = (a: string[]) => execFileSync('git', a, { cwd: dir, encoding: 'utf8', stdio: 'pipe' });
  git(['init', '-q']); git(['config', 'user.email', 'a@b.id']); git(['config', 'user.name', 'T']);
  fs.mkdirSync(path.join(dir, 'docs'));
  const items = Array.from({ length: 3 }, (_, i) => ({ id: `i${i + 1}`, title: `Layar ${i + 1}`, status: 'todo', milestone: 'ui' }));
  fs.writeFileSync(path.join(dir, 'docs', 'backlog.json'), JSON.stringify({ milestones: [{ id: 'ui', name: 'UI', kind: 'UI' }], items }));
  fs.writeFileSync(path.join(dir, 'docs', 'fake-plan.json'), JSON.stringify([
    { limit: Math.floor(Date.now() / 1000) - 120 }, // sesi pertama kena limit lalu batch diulang
    { add: [{ id: 'n1', title: 'Tambahan', status: 'todo', milestone: 'ui' }] }, // batch diulang: menambah item
  ]));
  const run = flow.start({ projectDir: dir, model: 'sonnet', meta: { teamId: 't', commandId: 'backlog', title: 'Jalankan backlog' } });
  const prop = h.store.listMessages(run.id).find((m) => (m.kind as string) === 'milestone' && m.state === 'pending')!;
  flow.approve(run.id, prop.id);
  await waitFor(() => h.store.listBatches(run.id).length >= 2 && !h.store.listBatches(run.id).some((x) => !x.endedAt) && h.store.getRun(run.id)!.status !== 'running', 40000, 'dua batch selesai');
  const a = assertComplete(h.store, run.id);
  assert.ok(a.batches.length >= 2, 'minimal dua batch (item ditambah = batch lanjutan)');
  assert.deepEqual(a.batches.map((x) => x.number), a.batches.map((_, i) => i + 1), 'nomor batch berurutan');
  assert.ok(a.batches.every((x) => x.endedAt && x.result), 'tiap batch punya hasil dan waktu berakhir');
  assert.ok(a.batches[0].result!.added.includes('n1'), 'item ditambah tercatat di hasil batch');
  assert.ok(a.sessions.length >= 3, 'sesi limit + sesi ulang + sesi batch berikut');
  assert.ok(a.sessions.some((x) => x.end === 'limit'));
  assert.ok(a.items.some((x) => x.itemKey === 'n1' && x.origin === 'ditambah'));
  assert.deepEqual(['i1', 'i2', 'i3'].filter((k) => !a.items.some((x) => x.itemKey === k)), [], 'semua item asli ada di arsip');
  assert.equal(a.milestones.length, 1);
  for (const x of a.batches) assert.ok(a.events.some((e) => e.type === 'batch' && (e.data as { id: string }).id === x.id), `event batch ${x.id}`);
  assert.ok(a.events.some((e) => e.type === 'milestone'));
  assert.ok(a.messages.some((m) => (m.kind as string) === 'milestone' && m.state === 'answered'), 'usulan milestone terjawab tersimpan');
  assert.equal(a.projectId, projectId(dir));
  // restart server pada arsip yang sudah lengkap: identik
  const snap = JSON.stringify(a);
  h.close(); h.store.close();
  const s2 = new Store(file); t.after(() => s2.close());
  assert.equal(JSON.stringify(s2.runArchive(run.id)), snap);
});

test('DK02-5 basis data v1 lama tetap terbaca utuh setelah migrasi, tanpa baris hilang', () => {
  const file = tmpDb();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const raw = new DatabaseSync(file);
  raw.exec(`
    CREATE TABLE runs (id TEXT PRIMARY KEY, project TEXT NOT NULL, status TEXT NOT NULL, started_at TEXT NOT NULL, json TEXT NOT NULL);
    CREATE INDEX runs_project ON runs(project, started_at DESC);
    CREATE TABLE messages (id TEXT PRIMARY KEY, run_id TEXT NOT NULL, created_at TEXT NOT NULL, json TEXT NOT NULL);
    CREATE INDEX messages_run ON messages(run_id, created_at);
    CREATE TABLE events (seq INTEGER PRIMARY KEY AUTOINCREMENT, run_id TEXT NOT NULL, type TEXT NOT NULL, at TEXT NOT NULL, json TEXT NOT NULL);
    CREATE INDEX events_run ON events(run_id, seq);
    PRAGMA user_version = 1;`);
  const mkRun = (id: string, status: string, prompt: string) => ({ id, project: '/lama/proyek', projectName: 'proyek', prompt, model: null, status, reason: null, lastLog: null, sessionId: 'sess-' + id, pending: 0, tokens: { input: 5, output: 2, cacheRead: 1, cacheWrite: 0 }, startedAt: '2026-05-01T08:00:00.000Z', endedAt: '2026-05-01T08:05:00.000Z', durationMs: 300000 });
  const runs = [mkRun('V1A', 'done', 'prompt lama A'), mkRun('V1B', 'failed', 'prompt lama B')];
  let nEvents = 0;
  const insEv = raw.prepare('INSERT INTO events (run_id, type, at, json) VALUES (?,?,?,?)');
  for (const r of runs) {
    raw.prepare('INSERT INTO runs (id, project, status, started_at, json) VALUES (?,?,?,?,?)').run(r.id, r.project, r.status, r.startedAt, JSON.stringify(r));
    // pesan gaya v1: tanpa field kind/state/answeredAt
    for (const n of [1, 2]) {
      const m = { id: `${r.id}-m${n}`, runId: r.id, text: `pesan ${n} ${r.id}`, createdAt: `2026-05-01T08:0${n}:00.000Z`, sentOnResume: false };
      raw.prepare('INSERT INTO messages (id, run_id, created_at, json) VALUES (?,?,?,?)').run(m.id, r.id, m.createdAt, JSON.stringify(m));
      insEv.run(r.id, 'message', m.createdAt, JSON.stringify(m)); nEvents++;
    }
    insEv.run(r.id, 'tool', '2026-05-01T08:03:00.000Z', JSON.stringify({ name: 'Bash', summary: 'npm test', subagent: false, at: '2026-05-01T08:03:00.000Z' })); nEvents++;
    insEv.run(r.id, 'run', r.endedAt, JSON.stringify(r)); nEvents++;
  }
  const count = (db: DatabaseSync, tb: string) => (db.prepare(`SELECT COUNT(*) AS n FROM ${tb}`).get() as { n: number }).n;
  const before = { runs: count(raw, 'runs'), messages: count(raw, 'messages'), events: count(raw, 'events') };
  assert.deepEqual(before, { runs: 2, messages: 4, events: nEvents });
  raw.close();

  const store = new Store(file);
  for (const r of runs) {
    const a = store.runArchive(r.id)!;
    assert.ok(a, `arsip ${r.id}`);
    assert.equal(a.run.prompt, r.prompt); assert.equal(a.run.status, r.status);
    assert.equal(a.run.sessionId, r.sessionId); assert.deepEqual(a.run.tokens, r.tokens);
    assert.equal(a.durationMs, 300000);
    assert.equal(a.origin, 'dashboard');
    assert.deepEqual(a.messages.map((m) => m.text), [`pesan 1 ${r.id}`, `pesan 2 ${r.id}`]);
    assert.deepEqual(a.events.map((e) => e.type), ['message', 'message', 'tool', 'run']);
    assert.deepEqual(a.sessions, []); assert.deepEqual(a.batches, []); assert.deepEqual(a.items, []);
  }
  assert.equal(store.listRuns().length, 2);
  store.close();
  const after = new DatabaseSync(file);
  assert.ok((after.prepare('PRAGMA user_version').get() as { user_version: number }).user_version >= 4, 'migrasi sampai versi terbaru');
  assert.deepEqual({ runs: count(after, 'runs'), messages: count(after, 'messages'), events: count(after, 'events') }, before, 'jumlah baris tidak berubah');
  const row = after.prepare("SELECT json FROM runs WHERE id = 'V1A'").get() as { json: string };
  assert.equal(JSON.parse(row.json).prompt, 'prompt lama A', 'json lama tidak diubah');
  after.close();
  const again = new Store(file); // membuka ulang (migrasi idempoten) tidak mengubah apa pun
  assert.equal(again.runArchive('V1A')!.messages.length, 2);
  again.close();
});


// Pengecualian sempit: hanya fungsi deleteRun di queries3.ts, hanya untuk tabel data run (F12). Di luar itu DELETE tetap terlarang.
const RUN_TABLES = ['events', 'messages', 'sessions', 'batches', 'agent_activity', 'notifications'];
function stripDeleteRun(file: string, text: string): string {
  if (file !== 'queries3.ts') return text;
  const m = text.match(/export function deleteRun\([\s\S]*?\r?\n}\r?\n/);
  if (!m) return text;
  const body = m[0];
  const lists = [...body.matchAll(/for \(const t of \[([^\]]*)\]/g)];
  assert.equal(lists.length, 1, 'deleteRun: satu daftar tabel');
  assert.deepEqual(lists[0][1].split(',').map((x) => x.trim().replace(/'/g, '')), RUN_TABLES, 'deleteRun: tabel yang dihapus');
  const targets = [...body.matchAll(/DELETE\s+FROM\s+(\S+)/gi)].map((x) => x[1]);
  assert.deepEqual(targets.sort(), ['$' + '{t}', 'runs'].sort(), 'deleteRun: hanya tabel data run');
  assert.doesNotMatch(body, /DROP\s+TABLE|prune/i);
  return text.replace(body, '');
}

test('DK02-6 tidak ada jalur kode yang menghapus atau memangkas runs/messages/events', () => {
  const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src');
  const files: string[] = [];
  (function walk(d: string) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (/\.tsx?$/.test(e.name)) files.push(p); } })(root);
  assert.ok(files.length > 20);
  const bad: string[] = [];
  const sql = /\bDELETE\s+FROM\b|\bDROP\s+(TABLE|INDEX|VIEW|COLUMN|TRIGGER)\b|\bTRUNCATE\b|\bVACUUM\b|\bALTER\s+TABLE\s+\w+\s+(DROP|RENAME)\b|\bINSERT\s+OR\s+REPLACE\b|\bREPLACE\s+INTO\b/i;
  for (const f of files) {
    const rel = path.relative(root, f).replace(/\\/g, '/');
    stripDeleteRun(path.basename(f), fs.readFileSync(f, 'utf8')).split('\n').forEach((line, i) => {
      if (sql.test(line)) bad.push(`${rel}:${i + 1}: ${line.trim()}`);
      // berkas DB tidak dihapus/diubah nama oleh kode aplikasi; satu-satunya pengecualian: seed.ts membuat ulang berkas DEMO
      if (/\b(rmSync|unlinkSync|unlink|rmdirSync|renameSync)\b/.test(line) && rel !== 'seed.ts') bad.push(`${rel}:${i + 1}: ${line.trim()}`);
    });
  }
  assert.deepEqual(bad, []);
  // Event tidak dipangkas saat dibaca untuk arsip: tidak ada LIMIT tetap di jalur runArchive
  assert.match(fs.readFileSync(path.join(root, 'store', 'index.ts'), 'utf8'), /eventsAfter\(runId, 0, Number\.MAX_SAFE_INTEGER\)/);
  // seed hanya menimpa berkas demo yang diminta
  assert.match(fs.readFileSync(path.join(root, 'seed.ts'), 'utf8'), /rmSync\(f, \{ force: true \}\)/);
});
