// Seam: GET /api/buildings/:id/energy lewat Fastify inject (src/routes/energy.ts) + readLaporan (cache per mtime) dengan CLI backlog.js asli.
// Menangkap: angka fase sama dengan keluaran `backlog.js laporan --json` pada fixture, token per fase dan per lantai (terbesar top),
//   porsi orkestrator/kerja ulang, run pembanding (prev), patokan GSD null, hasBacklog false tanpa backlog, 422 report_unavailable, 404/400, cache per mtime.
// Terlewat: pendaftaran rute di server.ts (item lain) dan pembagi fase bila satu fase dikerjakan di beberapa run.
// Nilai harapan dihitung tangan dari fixture (komentar di scene) dan dari keluaran CLI yang dijalankan terpisah.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import Fastify from 'fastify';
import { Store } from '../src/store/index.js';
import { energyRoutes } from '../src/routes/energy.js';
import { readLaporan } from '../src/energy/backlog-laporan.js';
import type { Run } from '../src/contract/index.js';

const CLI = path.resolve(import.meta.dirname, '../../../skills/backlog/backlog.js');
const cfg = { file: 'docs/backlog.json', cli: ['node', CLI] };
const tk = (input: number, output = 0, cacheRead = 0, cacheWrite = 0) => ({ input, output, cacheRead, cacheWrite });
const at = (m: number) => `2026-11-01T10:${String(m).padStart(2, '0')}:00.000Z`;
const run = (id: string, startedAt: string, dir: string): Run => ({
  id, project: dir, projectName: 'x', prompt: 'p', model: 'opus', origin: 'dashboard', status: 'done', reason: null, lastLog: null,
  sessionId: `sess-${id}`, pending: 0, tokens: null, startedAt, endedAt: null, durationMs: null,
});
const backlogJson = {
  project: 'x', milestones: [{ id: 'm1', name: 'Backend', kind: 'Backend' }, { id: 'm2', name: 'UI', kind: 'UI' }],
  items: [
    { id: 'a', title: 'A', status: 'done', milestone: 'm1', agent: 'be', attempts: 1, startedAt: '2026-11-01T10:00:00.000Z', finishedAt: '2026-11-01T10:10:00.000Z' },
    { id: 'b', title: 'B', status: 'done', milestone: 'm1', agent: 'fe', attempts: 2, startedAt: '2026-11-01T10:05:00.000Z', finishedAt: '2026-11-01T10:20:00.000Z' },
    { id: 'c', title: 'C', status: 'done', milestone: 'm2', agent: 'be', attempts: 1, startedAt: '2026-11-01T11:00:00.000Z', finishedAt: '2026-11-01T11:30:00.000Z' },
  ],
};

function tmpProject(withBacklog = true) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'energi-'));
  if (withBacklog) { fs.mkdirSync(path.join(dir, 'docs')); fs.writeFileSync(path.join(dir, cfg.file), JSON.stringify(backlogJson)); }
  return dir;
}

/*
 Run R1 (terbaru): sesi input 1000, cacheRead 4100. Aktivitas: a be 100 tok/cache 3000 (perbaikan), b fe 300/1000, c be 50/100; total agen 450.
 Hitung tangan: cache per item 4100/3 = 1366,67; orkestrator (1000-450)/1000 = 55%; kerja ulang 100/450 = 22,22%.
 Fase m1: token 400, cache 4000 / item laporan 2 = 2000 (> 1,2 x 1000) boros; lantai fe 300 = 75% top, be 100 = 25%. Fase m2: 50 tok, 100/1 = 100 hemat.
 Run R2 (lebih lama, pembanding): sesi input 200, cacheRead 500, aktivitas a 100 tok cache 500: cache 500/1, orkestrator 50%.
*/
function seed(dir: string) {
  const s = new Store(':memory:');
  s.setSetting('energy.cache_read_per_item', '1000');
  s.setSetting('energy.orchestrator_share', '20');
  s.saveProject({ id: 'P1', path: dir, name: 'x', teamId: null, batchSize: null, lastCommandId: null, lastActivityAt: null });
  for (const [k, ms, orig] of [['a', 'm1', 'perbaikan'], ['b', 'm1', 'asli'], ['c', 'm2', 'asli']] as const) {
    s.saveItem({ projectId: 'P1', itemKey: k, milestoneId: null, title: k, agent: 'be', type: 'be', status: 'done', attempts: 1, origin: orig, fixOf: null, firstSeenAt: at(0), doneAt: at(1), doneBatchId: null, tokens: tk(0) });
    void ms;
  }
  const sess = (rid: string, input: number, cacheRead: number) => s.saveSession({ id: `S-${rid}`, runId: rid, batchId: null, kind: 'batch', startedAt: at(0), endedAt: null, end: null, modelUsed: 'opus', tokens: tk(input, 0, cacheRead) });
  const act = (rid: string, n: number, agent: string, itemKey: string, tokens: ReturnType<typeof tk>) =>
    s.saveActivity({ id: `A-${rid}-${n}`, runId: rid, sessionId: `S-${rid}`, agent, inTeam: true, itemKey, round: 1, status: 'done', startedAt: at(0), endedAt: at(1), modelUsed: 'sonnet', toolCount: 1, files: [], tokens });
  s.saveRun(run('R2', at(1), dir), { projectId: 'P1', origin: 'dashboard' });
  sess('R2', 200, 500); act('R2', 0, 'be', 'a', tk(100, 0, 500));
  s.saveRun(run('R1', at(30), dir), { projectId: 'P1', origin: 'dashboard' });
  sess('R1', 1000, 4100); act('R1', 0, 'be', 'a', tk(100, 0, 3000)); act('R1', 1, 'fe', 'b', tk(300, 0, 1000)); act('R1', 2, 'be', 'c', tk(50, 0, 100));
  return s;
}
async function app(s: Store, cli = cfg) {
  const a = Fastify();
  await a.register(energyRoutes, { store: s, backlog: cli });
  return a;
}
const get = async (a: Awaited<ReturnType<typeof app>>, url: string) => { const r = await a.inject({ method: 'GET', url }); return { status: r.statusCode, body: r.json() }; };

test('angka fase sama dengan keluaran backlog.js laporan --json; token per fase dan lantai terbesar ditandai', async () => {
  const dir = tmpProject();
  const cli = JSON.parse(execFileSync('node', [CLI, 'laporan', '--json', '--file', path.join(dir, cfg.file)], { encoding: 'utf8' }));
  const { status, body } = await get(await app(seed(dir)), '/api/buildings/P1/energy');
  assert.equal(status, 200);
  assert.equal(body.hasBacklog, true);
  assert.equal(body.run.id, 'R1');
  assert.deepEqual(body.phases.map((p: { phaseId: string }) => p.phaseId), cli.fase.map((f: { fase: string }) => f.fase));
  const [m1, m2] = body.phases;
  assert.deepEqual([m1.name, m1.tokens, m1.cacheReadPerItem, m1.status], ['Backend', 400, 4000 / cli.fase[0].item, 'boros']);
  assert.equal(cli.fase[0].item, 2);
  assert.deepEqual([m2.name, m2.tokens, m2.cacheReadPerItem, m2.status], ['UI', 50, 100, 'hemat']);
  assert.deepEqual(body.floors, [
    { phaseId: 'm1', rows: [{ agent: 'fe', tokens: 300, share: 75, top: true }, { agent: 'be', tokens: 100, share: 25, top: false }] },
    { phaseId: 'm2', rows: [{ agent: 'be', tokens: 50, share: 100, top: true }] },
  ]);
});

test('kolom PhaseEnergy lengkap dari laporan; cache read per item hanya item selesai pada run itu', async () => {
  const dir = tmpProject();
  const cli = JSON.parse(execFileSync('node', [CLI, 'laporan', '--json', '--file', path.join(dir, cfg.file)], { encoding: 'utf8' }));
  const a = await app(seed(dir));
  const [m1, m2] = (await get(a, '/api/buildings/P1/energy')).body.phases;
  const f = cli.fase;
  assert.deepEqual([m1.items, m1.durationMs, m1.avgPerItemMs, m1.added, m1.retried], [f[0].item, f[0].total, f[0].rata, f[0].tambahan, f[0].ulang]);
  assert.equal(m1.parallel, f[0].par > 0 ? f[0].par : null);
  assert.ok(f[0].par > 0 && f[0].total > 0);
  assert.equal(m1.orchestratorShare, null);
  assert.equal(m1.reworkShare, 25); // a perbaikan 100 dari 400 token
  assert.equal(m2.reworkShare, 0);
  assert.equal(m2.cacheReadPerItem, 100);
  // R2 hanya mengerjakan item a (fase m1): pembagi 1, bukan 2 item laporan
  const r2 = (await get(a, '/api/buildings/P1/energy?run=R2')).body.phases;
  assert.equal(r2[0].cacheReadPerItem, 500);
  // m2 tidak dipanggil di R2: tetap tampil, token 0, tanpa data
  assert.deepEqual([r2.length, r2[1].tokens, r2[1].status, r2[1].cacheReadPerItem], [2, 0, 'tanpa_data', null]);
});

test('angka run: meter, porsi orkestrator, kerja ulang, total token, patokan GSD null, sesi', async () => {
  const { body } = await get(await app(seed(tmpProject())), '/api/buildings/P1/energy');
  assert.equal(body.meter.status, 'boros');
  assert.ok(Math.abs(body.numbers.cacheReadPerItem.value - 4100 / 3) < 1e-9);
  assert.equal(body.numbers.cacheReadPerItem.threshold, 1000);
  assert.equal(body.numbers.orchestratorShare.value, 55);
  assert.equal(body.numbers.orchestratorShare.threshold, 20);
  assert.ok(Math.abs(body.numbers.reworkShare.value - 100 * 100 / 450) < 1e-9);
  assert.equal(body.numbers.totalTokens.value, 1000);
  for (const n of Object.values(body.numbers) as { gsd: null }[]) assert.equal(n.gsd, null);
  assert.deepEqual(body.sessions, [{ id: 'S-R1', tokens: 1000 }]);
  assert.deepEqual(body.runs.map((r: { id: string }) => r.id), ['R1', 'R2']);
  assert.equal(body.run.resumeCommand, 'claude --resume sess-R1');
});

test('run pembanding: prev terisi dari run pembanding; run lain dipilih lewat ?run=', async () => {
  const a = await app(seed(tmpProject()));
  const { body } = await get(a, '/api/buildings/P1/energy?run=R1&compare=R2');
  assert.equal(body.compareRun.id, 'R2');
  assert.equal(body.numbers.cacheReadPerItem.prev, 500);
  assert.equal(body.numbers.orchestratorShare.prev, 50);
  assert.equal(body.numbers.totalTokens.prev, 200);
  const r2 = (await get(a, '/api/buildings/P1/energy?run=R2')).body;
  assert.equal(r2.run.id, 'R2');
  assert.equal(r2.numbers.cacheReadPerItem.value, 500);
});

test('tanpa backlog: hasBacklog false, tanpa fase dan lantai, angka run tetap ada', async () => {
  const { status, body } = await get(await app(seed(tmpProject(false))), '/api/buildings/P1/energy');
  assert.equal(status, 200);
  assert.equal(body.hasBacklog, false);
  assert.deepEqual([body.phases, body.floors], [[], []]);
  assert.equal(body.numbers.totalTokens.value, 1000);
});

test('CLI gagal: 422 report_unavailable tanpa detail galat', async () => {
  const { status, body } = await get(await app(seed(tmpProject()), { file: cfg.file, cli: ['node', path.join(os.tmpdir(), 'tidak-ada.js')] }), '/api/buildings/P1/energy');
  assert.equal(status, 422);
  assert.equal(body.error.code, 'report_unavailable');
  assert.ok(!/tidak-ada|at /.test(body.error.message));
});

test('gedung atau run tidak dikenal 404; query asing 400', async () => {
  const a = await app(seed(tmpProject()));
  assert.equal((await get(a, '/api/buildings/nope/energy')).status, 404);
  assert.equal((await get(a, '/api/buildings/P1/energy?run=nope')).status, 404);
  assert.equal((await get(a, '/api/buildings/P1/energy?compare=nope')).status, 404);
  assert.equal((await get(a, '/api/buildings/P1/energy?x=1')).status, 400);
});

test('cache per mtime: CLI jalan sekali sampai backlog.json berubah', () => {
  const dir = tmpProject();
  let calls = 0;
  const exec = (c: string, args: string[], cwd: string) => { calls++; return execFileSync(c, args, { cwd, encoding: 'utf8' }); };
  readLaporan(dir, cfg, { exec }); readLaporan(dir, cfg, { exec });
  assert.equal(calls, 1);
  const f = path.join(dir, cfg.file), t = new Date(Date.now() + 5000);
  fs.utimesSync(f, t, t);
  readLaporan(dir, cfg, { exec });
  assert.equal(calls, 2);
});
