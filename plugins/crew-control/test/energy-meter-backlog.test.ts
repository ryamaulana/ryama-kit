// Seam 1: runEnergy (src/energy/meter.ts) dengan tabel items KOSONG dan docs/backlog.json nyata di folder proyek.
// Seam 2: cityView (Kota) + GET /api/buildings/:id/detail (Gedung di body.building, Detail di numbers) pada data yang sama.
// Menangkap: item selesai dan kerja ulang dibaca dari backlog.json dicocokkan dengan itemKey aktivitas run (sesi terminal dan Mulai baru),
// item selesai yang tidak disentuh run tidak dihitung, tanpa backlog tetap tanpa_data, tiga layar memberi status yang sama.
// Terlewat: laporan per fase (report.ts, di luar item ini) dan pengisian aktivitas oleh hook/Harness.
// Nilai harapan dihitung tangan dari ARCHITECTURE 5 "Rumus energi".
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import Fastify from 'fastify';
import { Store } from '../src/store/index.js';
import { runEnergy } from '../src/energy/meter.js';
import { cityView } from '../src/city/summary.js';
import { detailRoutes } from '../src/routes/detail.js';
import { createCatalog } from '../src/teams/catalog.js';
import type { Run } from '../src/contract/index.js';

const NOW = new Date('2026-11-28T12:00:00Z');
const at = '2026-11-28T11:00:00.000Z';
const tk = (input: number, cacheRead = 0) => ({ input, output: 0, cacheRead, cacheWrite: 0 });
const T = { cacheReadPerItem: 1000, orchestratorShare: 20 };
const BACKLOG = {
  project: 'x', milestones: [{ id: 'm1', name: 'Fase satu', kind: 'Backend' }],
  items: [
    { id: 'a', status: 'done', milestone: 'm1', origin: 'asli' },
    { id: 'b', status: 'done', milestone: 'm1', origin: 'asli' }, // selesai di run lain: tidak dihitung
    { id: 'c', status: 'done', milestone: 'm1', origin: 'perbaikan', fixOf: 'a' },
    { id: 'd', status: 'in_progress', milestone: 'm1', origin: 'asli' },
  ],
};

// Run terminal (desktop) atau Mulai baru (dashboard), tanpa baris tabel items sama sekali.
function setup(origin: 'desktop' | 'dashboard', backlog: object | null = BACKLOG) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'meter-bl-'));
  fs.mkdirSync(path.join(dir, 'docs'));
  if (backlog) fs.writeFileSync(path.join(dir, 'docs', 'backlog.json'), JSON.stringify(backlog));
  const store = new Store(':memory:');
  store.saveProject({ id: 'P', path: dir, name: 'p', teamId: null, batchSize: null, lastCommandId: null, lastActivityAt: at });
  store.markFullstack('P');
  const run: Run = { id: 'R', project: dir, projectName: 'p', prompt: 'x', model: null, origin, status: 'running', reason: null, lastLog: null,
    sessionId: 'S', pending: 0, tokens: null, startedAt: at, endedAt: null, durationMs: null };
  store.saveRun(run, { projectId: 'P', origin });
  // Sesi: 1000 token, cache read 3000. Agent: a 400, c 100, d 400 = 900 -> orkestrator 100/1000 = 10%.
  store.saveSession({ id: 'S', runId: 'R', batchId: null, kind: 'turn', startedAt: at, endedAt: null, end: null, modelUsed: null, tokens: tk(1000, 3000) });
  [['a', 400], ['c', 100], ['d', 400]].forEach(([key, n], i) =>
    store.saveActivity({ id: `A${i}`, runId: 'R', sessionId: 'S', agent: 'be', inTeam: true, itemKey: key as string, round: 0, status: 'done', startedAt: at, endedAt: at, modelUsed: null, toolCount: 0, files: [], tokens: tk(n as number) }));
  return { store, dir };
}

for (const origin of ['desktop', 'dashboard'] as const) {
  test(`${origin}: item selesai dan kerja ulang dari backlog.json + itemKey aktivitas, tanpa tabel items`, () => {
    const { store } = setup(origin);
    assert.equal(store.listItems('P').length, 0);
    const e = runEnergy(store, 'R', T);
    // Selesai di run ini: a dan c (b tidak disentuh, d belum selesai) -> 3000 / 2 = 1500 > 1,2 x 1000 -> boros.
    assert.equal(e.itemsDone, 2);
    assert.deepEqual(e.meter, { status: 'boros', cacheReadPerItem: 1500, orchestratorShare: 10, totalTokens: 1000 });
    // Kerja ulang: token c (100) / token item run (900) = 11,1%.
    assert.ok(Math.abs(e.reworkShare! - 100 * 100 / 900) < 1e-9);
  });
}

test('tanpa backlog.json dan tanpa tabel items: tetap tanpa_data', () => {
  const { store } = setup('desktop', null);
  const e = runEnergy(store, 'R', T);
  assert.equal(e.meter.status, 'tanpa_data');
  assert.equal(e.meter.cacheReadPerItem, null);
  assert.equal(e.itemsDone, 0);
});

test('backlog.json rusak: tanpa_data, tidak melempar', () => {
  const { store, dir } = setup('desktop', null);
  fs.writeFileSync(path.join(dir, 'docs', 'backlog.json'), '{rusak');
  assert.equal(runEnergy(store, 'R', T).meter.status, 'tanpa_data');
});

test('Kota, Gedung, dan Detail memberi status meter yang sama dari backlog.json', async () => {
  const { store } = setup('desktop');
  store.setSetting('energy.cache_read_per_item', '1000');
  const kota = cityView(store, NOW).buildings.find((b) => b.id === 'P')!;
  const app = Fastify();
  await app.register(detailRoutes, { store, catalog: createCatalog([path.resolve(import.meta.dirname, '..', '..')]), maxRuns: 2, backlogFile: 'docs/backlog.json', now: () => NOW });
  const r = await app.inject({ method: 'GET', url: '/api/buildings/P/detail' });
  assert.equal(r.statusCode, 200);
  const body = r.json();
  assert.equal(kota.meter.status, 'boros');
  assert.equal(body.building.meter.status, 'boros');
  assert.equal(kota.meter.cacheReadPerItem, 1500);
  assert.equal(body.numbers.cacheReadPerItem, 1500);
});
