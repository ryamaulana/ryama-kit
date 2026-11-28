import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createBacklogPort, ITEM_ID } from '../src/backlog/index.js';

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'bk-'));
const cfg = { file: 'docs/backlog.json', cli: ['node', '{home}/.claude/skills/backlog.js'] };
const write = (dir: string, db: unknown) => { fs.mkdirSync(path.join(dir, 'docs'), { recursive: true }); fs.writeFileSync(path.join(dir, 'docs/backlog.json'), JSON.stringify(db)); };

test('snapshot: tanpa berkas = null; backlog lama tanpa milestone = satu milestone "Backlog"', () => {
  const dir = tmp(), port = createBacklogPort({ home: dir });
  assert.equal(port.snapshot(dir, cfg), null);
  write(dir, { project: 'P', items: [{ id: 'a', title: 'A', status: 'todo' }, { id: 'b', title: 'B', status: 'done' }] });
  const s = port.snapshot(dir, cfg)!;
  assert.deepEqual(s.milestones, [{ id: 'backlog', name: 'Backlog', kind: 'Backlog' }]);
  assert.deepEqual(s.items.map((i) => i.milestone), ['backlog', 'backlog']);
});

test('snapshot: milestone eksplisit dipertahankan; berkas rusak dan path keluar ditolak', () => {
  const dir = tmp(), port = createBacklogPort({ home: dir });
  write(dir, { milestones: [{ id: 'm1', name: 'UI', kind: 'UI' }], items: [{ id: 'a', title: 'A', status: 'todo', milestone: 'm1' }] });
  assert.equal(port.snapshot(dir, cfg)!.items[0]!.milestone, 'm1');
  const outside = ['../x.json', 'docs/../../x.json', path.resolve(dir, '..', 'x.json'), '/etc/x.json', ...(process.platform === 'win32' ? ['C:\\x.json', 'Z:\\x.json', '\\\\srv\\share\\x.json'] : [])];
  for (const file of outside) assert.throws(() => port.snapshot(dir, { ...cfg, file }), /di luar folder/, file);
  fs.writeFileSync(path.join(dir, 'docs/backlog.json'), '{rusak');
  assert.throws(() => port.snapshot(dir, cfg), /rusak/);
});

test('diff: tambah, hapus, perubahan status', () => {
  const port = createBacklogPort();
  const mk = (items: [string, string][]) => ({ project: '', milestones: [], items: items.map(([id, status]) => ({ id, title: id, status, milestone: 'backlog' })) });
  assert.deepEqual(port.diff(mk([['a', 'todo'], ['b', 'todo']]), mk([['a', 'done'], ['c', 'todo']])),
    { added: ['c'], removed: ['b'], changed: [{ id: 'a', from: 'todo', to: 'done' }] });
});

test('id item: regex kontrak', () => {
  for (const ok of ['a', 'f1-x', '0a', 'a'.repeat(64)]) assert.ok(ITEM_ID.test(ok), ok);
  for (const bad of ['', '-a', 'A', 'a b', 'a;rm', 'a'.repeat(65), '../x']) assert.ok(!ITEM_ID.test(bad), bad);
});

test('apply: argv tepat, cwd proyek; op tidak sah ditolak sebelum menjalankan apa pun', () => {
  const dir = tmp(); const calls: { cmd: string; args: string[]; cwd: string }[] = [];
  const port = createBacklogPort({ home: dir, exec: (cmd, args, cwd) => { calls.push({ cmd, args, cwd }); } });
  const r = port.apply(dir, cfg, [
    { op: 'add', id: 'x1', title: 'Judul; rm -rf /', needs: ['a', 'b'], milestone: 'm1', origin: 'ditambah', fixOf: 'a', park: true },
    { op: 'set', ids: ['x1'], model: 'opus' },
  ]);
  assert.deepEqual(r, { applied: 2, queued: 0 });
  const file = path.resolve(dir, 'docs/backlog.json'), script = path.resolve(dir, '.claude/skills/backlog.js');
  assert.equal(calls[0]!.cmd, 'node'); assert.equal(calls[0]!.cwd, dir);
  assert.deepEqual(calls[0]!.args, [script, 'add', '--id', 'x1', '--title', 'Judul; rm -rf /', '--needs', 'a,b', '--milestone', 'm1', '--origin', 'ditambah', '--fix-of', 'a', '--park', '--file', file]);
  assert.deepEqual(calls[1]!.args, [script, 'set', 'x1', '--model', 'opus', '--file', file]);
  const n = calls.length;
  assert.throws(() => port.apply(dir, cfg, [{ op: 'retry', id: 'ok' }, { op: 'retry', id: 'Bad;id' }]));
  assert.throws(() => port.apply(dir, cfg, [{ op: 'reject', id: 'ok', reason: '--file x' }]));
  assert.equal(calls.length, n);
});

test('apply: cli bukan node atau skrip di luar akar tepercaya ditolak; galat CLI diteruskan', () => {
  const dir = tmp(), port = createBacklogPort({ home: dir, allowedRoots: [dir], exec: () => { throw Object.assign(new Error('x'), { stderr: 'ERROR: id sudah ada: a' }); } });
  assert.throws(() => port.apply(dir, { ...cfg, cli: ['sh', '-c', 'x'] }, [{ op: 'retry', id: 'a' }]), /node/);
  assert.throws(() => port.apply(dir, { ...cfg, cli: ['node', path.resolve(dir, '..', 'evil.js')] }, [{ op: 'retry', id: 'a' }]), /tepercaya/);
  assert.throws(() => port.apply(dir, cfg, [{ op: 'retry', id: 'a' }]), /id sudah ada/);
});

test('apply: saat sesi berjalan diantrekan, flush menjalankan berurutan setelah sesi selesai', () => {
  const dir = tmp(); let active = true; const calls: string[][] = [];
  const port = createBacklogPort({ home: dir, sessionActive: () => active, exec: (_c, a) => { calls.push(a); } });
  assert.deepEqual(port.apply(dir, cfg, [{ op: 'retry', id: 'a' }]), { applied: 0, queued: 1 });
  assert.deepEqual(port.apply(dir, cfg, [{ op: 'unpark', id: 'b' }]), { applied: 0, queued: 1 });
  assert.equal(calls.length, 0); assert.equal(port.pending(dir), 2);
  active = false;
  assert.deepEqual(port.flush(dir, cfg), { applied: 2, queued: 0 });
  assert.deepEqual(calls.map((a) => a[1]), ['retry', 'unpark']); assert.equal(port.pending(dir), 0);
});

test('apply [SEC]: skrip hanya dari folder plugin (~/.claude/skills, ~/.claude/plugins); rumah, traversal, absolut, bukan folder plugin ditolak', () => {
  const home = tmp(); const calls: string[] = [];
  const port = createBacklogPort({ home, exec: (_c, a) => { calls.push(a[0]!); } });
  const use = (script: string) => port.apply(home, { ...cfg, cli: ['node', script] }, [{ op: 'retry', id: 'a' }]);
  use('{home}/.claude/skills/backlog/backlog.js');
  use('{home}/.claude/plugins/cache/kit/skills/backlog/backlog.js');
  assert.deepEqual(calls, [path.join(home, '.claude', 'skills', 'backlog', 'backlog.js'), path.join(home, '.claude', 'plugins', 'cache', 'kit', 'skills', 'backlog', 'backlog.js')]);
  const bad = [
    '{home}/evil.js', '{home}/.claude/evil.js', '{home}/.claude/settings.js', '{home}/.claude/projects/x/evil.js', // folder rumah dan ~/.claude di luar skills/plugins
    '{home}/.claude/skills/../evil.js', '{home}/.claude/skills/backlog/../../../evil.js', // traversal
    '{home}/.claude/skills-evil/x.js', '{home}/.claude/pluginsx.js', '{home}/.claude/skills', // awalan mirip, akar itu sendiri
    '/etc/evil.js', '/tmp/evil.js', 'evil.js', // absolut POSIX, relatif (terhadap cwd server)
    // Windows: traversal backslash, drive lain, UNC (di POSIX backslash bukan pemisah)
    ...(process.platform === 'win32' ? ['{home}\\.claude\\plugins\\..\\..\\evil.js', 'C:\\Windows\\evil.js', 'Z:\\evil.js', '\\\\srv\\share\\evil.js'] : []),
  ];
  for (const s of bad) assert.throws(() => use(s), /tepercaya/, s);
  assert.equal(calls.length, 2);
});

const REAL = path.join(os.homedir(), '.claude/skills/backlog/backlog.js');
test('terpadu: backlog.js asli menambah item ber-milestone, snapshot membacanya', { skip: !fs.existsSync(REAL) }, () => {
  const dir = tmp(), port = createBacklogPort({ allowedRoots: [path.join(os.homedir(), '.claude', 'skills', 'backlog')] });
  const real = { file: 'docs/backlog.json', cli: ['node', '{home}/.claude/skills/backlog/backlog.js'] };
  write(dir, { version: 1, project: 'T', milestones: [{ id: 'm1', name: 'M', kind: 'UI' }], items: [] });
  port.apply(dir, real, [{ op: 'add', id: 'n1', title: 'Baru', milestone: 'm1', origin: 'ditambah' }]);
  const it = port.snapshot(dir, real)!.items[0]!;
  assert.equal(it.id, 'n1'); assert.equal(it.milestone, 'm1'); assert.equal(it.origin, 'ditambah');
  assert.throws(() => port.apply(dir, real, [{ op: 'add', id: 'n1', title: 'Dobel' }]), /id sudah ada/);
});

// Tautan: junction di Windows (tanpa hak admin), symlink di POSIX.
const LINK = process.platform === 'win32' ? 'junction' : 'dir';
test('allowedRoots mengikuti realpath: tautan masuk root diizinkan, tautan keluar root ditolak', () => {
  const base = tmp(), root = path.join(base, 'skills'), kit = path.join(base, 'kit'), evil = path.join(base, 'evil');
  for (const d of [root, kit, evil]) fs.mkdirSync(d);
  fs.writeFileSync(path.join(kit, 'backlog.js'), ''); fs.writeFileSync(path.join(evil, 'backlog.js'), '');
  // target di dalam root lewat tautan di dalam root
  fs.mkdirSync(path.join(root, 'real')); fs.writeFileSync(path.join(root, 'real', 'backlog.js'), '');
  fs.symlinkSync(path.join(root, 'real'), path.join(root, 'inlink'), LINK);
  // root itu sendiri berupa tautan ke folder kit
  const rootLink = path.join(base, 'rootlink'); fs.symlinkSync(kit, rootLink, LINK);
  fs.symlinkSync(evil, path.join(root, 'outlink'), LINK);
  const calls: string[][] = [];
  const mk = (r: string) => createBacklogPort({ home: base, allowedRoots: [r], exec: (_c, a) => { calls.push(a); } });
  const c = (s: string) => ({ file: 'docs/backlog.json', cli: ['node', s] });
  const op = [{ op: 'retry', id: 'a' }];
  const dir = tmp();
  mk(root).apply(dir, c(path.join(root, 'inlink', 'backlog.js')), op);
  mk(rootLink).apply(dir, c(path.join(kit, 'backlog.js')), op); // root tautan, skrip di target asli
  assert.equal(calls.length, 2);
  assert.throws(() => mk(root).apply(dir, c(path.join(root, 'outlink', 'backlog.js')), op), /di luar folder tepercaya/);
  assert.throws(() => mk(rootLink).apply(dir, c(path.join(evil, 'backlog.js')), op), /di luar folder tepercaya/);
  assert.equal(calls.length, 2);
});

test('flush: antrean yang gagal dicatat ke log, tidak dibuang diam-diam', () => {
  const dir = tmp(), logs: string[] = [], orig = console.error;
  const port = createBacklogPort({ home: dir, allowedRoots: [dir], sessionActive: () => true, exec: () => { throw new Error('boom'); } });
  port.apply(dir, cfg, [{ op: 'retry', id: 'a' }]);
  console.error = (m: string) => { logs.push(String(m)); };
  try { assert.throws(() => port.flush(dir, { file: cfg.file, cli: ['node', path.join(dir, 'b.js')] }), /boom/); } finally { console.error = orig; }
  assert.equal(logs.length, 1); assert.match(logs[0]!, /antrean gagal.*boom.*"retry"/);
});
