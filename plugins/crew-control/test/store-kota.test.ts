// Seam: Store (antarmuka publik, berkas SQLite nyata). Menangkap: migrasi aditif DB lama, petak terkecil, sembunyi/munculkan, penghuni, tamu, bolong, antre FIFO.
// Terlewat: pemanggil nyata (hook/Conductor) dan bus event.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { Store, type ProjectRow } from '../src/store/index.js';

const tmp = () => path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'cc-kota-')), 'k.db');
const proj = (id: string): ProjectRow => ({ id, path: `C:\\${id}`, name: id, teamId: null, batchSize: null, lastCommandId: null, lastActivityAt: null });
const mk = (...ids: string[]) => { const s = new Store(':memory:'); ids.forEach((i) => s.saveProject(proj(i))); return s; };

test('DB v4 berisi data tetap utuh setelah migrasi ke v5, gedung lama bawaan lobi tanpa petak', () => {
  const file = tmp();
  const s0 = new Store(file); s0.saveProject(proj('a')); s0.setSetting('x', '1'); s0.close();
  const db = new DatabaseSync(file);
  // mundurkan ke bentuk v4: buang tabel/kolom v5
  db.exec('DROP TABLE residents; DROP TABLE guest_visits; DROP TABLE run_gaps; DROP TABLE run_queue; DROP INDEX projects_plot; PRAGMA user_version = 4;');
  db.exec('ALTER TABLE projects DROP COLUMN kind; ALTER TABLE projects DROP COLUMN plot; ALTER TABLE projects DROP COLUMN hidden_at; ALTER TABLE messages DROP COLUMN agent; ALTER TABLE messages DROP COLUMN design; ALTER TABLE agent_activity DROP COLUMN transcript_path; ALTER TABLE agent_activity DROP COLUMN agent_type;');
  db.close();
  const s = new Store(file);
  assert.equal(s.getProject('a')?.name, 'a');
  assert.equal(s.getSetting('x'), '1');
  assert.deepEqual(s.projectCity('a'), { kind: 'lobi', plot: null, hiddenAt: null });
  s.close();
  const raw = new DatabaseSync(file);
  assert.equal((raw.prepare('PRAGMA user_version').get() as any).user_version, 5);
  raw.close();
});

test('petak: bebas terkecil, tetap sekali diberikan, tetap walau disembunyikan', () => {
  const s = mk('a', 'b', 'c', 'd');
  assert.equal(s.assignPlot('a'), 1);
  assert.equal(s.assignPlot('b'), 2);
  assert.equal(s.assignPlot('c'), 3);
  assert.equal(s.assignPlot('a'), 1);
  assert.equal(s.assignPlot('nope'), undefined);
  s.hideProject('b');
  assert.equal(s.projectCity('b')?.plot, 2);
  assert.equal(s.assignPlot('d'), 4);
});

test('petak mengisi lubang terkecil bila ada nomor kosong', () => {
  const file = tmp();
  const t = new Store(file);
  ['a', 'b', 'c'].forEach((i) => t.saveProject(proj(i)));
  t.assignPlot('a'); t.assignPlot('c'); // 1, 2
  t.close();
  const db = new DatabaseSync(file); db.prepare("UPDATE projects SET plot = 5 WHERE id = 'c'").run(); db.close();
  const u = new Store(file);
  assert.equal(u.assignPlot('b'), 2);
  u.close();
});

test('sembunyikan lalu munculkan; kind naik ke fullstack dan tidak turun', () => {
  const s = mk('a');
  s.hideProject('a', '2026-01-01T00:00:00.000Z');
  assert.equal(s.projectCity('a')?.hiddenAt, '2026-01-01T00:00:00.000Z');
  s.unhideProject('a');
  assert.equal(s.projectCity('a')?.hiddenAt, null);
  s.markFullstack('a');
  s.saveProject({ ...proj('a'), name: 'baru' }); // simpan ulang tidak menurunkan
  assert.equal(s.projectCity('a')?.kind, 'fullstack');
});

test('penghuni: muatan skill bertambah per (gedung, agent, skill)', () => {
  const s = mk('a');
  s.addResidentLoad('a', 'be', 'tdd', '2026-01-01T00:00:00.000Z');
  s.addResidentLoad('a', 'be', 'tdd', '2026-01-02T00:00:00.000Z');
  s.addResidentLoad('a', 'fe', 'tdd', '2026-01-02T00:00:00.000Z');
  assert.deepEqual(s.listResidents('a'), [
    { projectId: 'a', agent: 'be', skill: 'tdd', loadCount: 2, lastLoadedAt: '2026-01-02T00:00:00.000Z' },
    { projectId: 'a', agent: 'fe', skill: 'tdd', loadCount: 1, lastLoadedAt: '2026-01-02T00:00:00.000Z' },
  ]);
});

test('tamu: mulai terbuka, selesai sekali; activityId null untuk orkestrator', () => {
  const s = mk('a');
  s.startGuestVisit({ id: 'g1', projectId: 'a', activityId: null, agent: 'orkestrator', skill: 'tdd', startedAt: '2026-01-01T00:00:00.000Z' });
  s.startGuestVisit({ id: 'g2', projectId: 'a', activityId: 'act1', agent: 'be', skill: 'x', startedAt: '2026-01-01T00:01:00.000Z' });
  assert.equal(s.listGuestVisits('a', true).length, 2);
  assert.equal(s.endGuestVisit('g1', '2026-01-01T00:02:00.000Z'), true);
  assert.equal(s.endGuestVisit('g1', '2026-01-01T00:09:00.000Z'), false);
  assert.deepEqual(s.listGuestVisits('a', true).map((v) => v.id), ['g2']);
  assert.equal(s.listGuestVisits('a').find((v) => v.id === 'g1')?.endedAt, '2026-01-01T00:02:00.000Z');
});

test('rentang bolong disimpan urut waktu per gedung', () => {
  const s = mk('a', 'b');
  s.addRunGap({ id: 'r2', projectId: 'a', runId: null, fromAt: '2026-01-02T00:00:00.000Z', toAt: '2026-01-02T01:00:00.000Z' });
  s.addRunGap({ id: 'r1', projectId: 'a', runId: 'run1', fromAt: '2026-01-01T00:00:00.000Z', toAt: '2026-01-01T01:00:00.000Z' });
  s.addRunGap({ id: 'r3', projectId: 'b', runId: null, fromAt: '2026-01-01T00:00:00.000Z', toAt: '2026-01-01T00:30:00.000Z' });
  assert.deepEqual(s.listRunGaps('a').map((g) => g.id), ['r1', 'r2']);
});

test('antre: FIFO, yang mulai atau batal keluar dari antrean, tidak bisa dua kali', () => {
  const s = mk('a', 'b');
  const t = (n: number) => `2026-01-01T00:00:0${n}.000Z`;
  s.enqueueRun({ id: 'q2', projectId: 'a', prompt: 'dua', model: null, createdAt: t(2) });
  s.enqueueRun({ id: 'q1', projectId: 'b', prompt: 'satu', model: 'sonnet', createdAt: t(1) });
  s.enqueueRun({ id: 'q3', projectId: 'a', prompt: 'tiga', model: null, createdAt: t(2) }); // waktu sama: urut sisip
  assert.deepEqual(s.listQueuedRuns().map((q) => q.id), ['q1', 'q2', 'q3']);
  assert.deepEqual(s.listQueuedRuns('a').map((q) => q.id), ['q2', 'q3']);
  assert.equal(s.markQueuedStarted('q1', 'run9'), true);
  assert.equal(s.markQueuedStarted('q1', 'run10'), false);
  assert.equal(s.cancelQueuedRun('q2', t(5)), true);
  assert.equal(s.cancelQueuedRun('q1', t(5)), false);
  assert.deepEqual(s.listQueuedRuns().map((q) => q.id), ['q3']);
});

test('settings energi dan heartbeat: bawaan, bisa diubah, nilai rusak kembali ke bawaan', () => {
  const s = mk();
  assert.deepEqual(s.getEnergyThresholds(), { cacheReadPerItem: 2040000, orchestratorShare: 20 });
  s.setSetting('energy.orchestrator_share', '35');
  s.setSetting('energy.cache_read_per_item', 'abc');
  assert.deepEqual(s.getEnergyThresholds(), { cacheReadPerItem: 2040000, orchestratorShare: 35 });
  assert.equal(s.getHeartbeat(), undefined);
  s.setHeartbeat('2026-01-01T00:00:00.000Z');
  assert.equal(s.getHeartbeat(), '2026-01-01T00:00:00.000Z');
});
