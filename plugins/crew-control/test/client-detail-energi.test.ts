// Pemetaan murni Detail gedung dan Laporan energi: respons API (sesuai kontrak) -> props layar.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BuildingDetail, EnergyReport } from '../src/contract/index.js';
import { keDetailProps } from '../client/src/app/hooks/useDetail.js';
import { keLaporanProps } from '../client/src/app/hooks/useEnergy.js';
import { faseTerboros } from '../client/src/ui/screens/LaporanEnergi/contoh.js';

const meter = { status: 'boros', cacheReadPerItem: 2900000, orchestratorShare: 24, totalTokens: 18400000 } as const;
const run = (id: string, status = 'done') => ({ id, status, origin: 'dashboard', sessionId: null, startedAt: '2026-11-28T10:02:00Z', endedAt: null, tokens: { input: 1000, output: 500, cacheRead: 9999, cacheWrite: 500 }, resumeCommand: null });
const gedung = {
  id: 'g1', name: 'kebun-data', displayName: 'Kebun Data', path: '/x', kind: 'fullstack', plot: 1, light: 'aktif', waiting: 0, oldestWaitingAt: null, failed: false, gap: false,
  workingFloors: 0, meter, runStatus: null, lastActivityAt: null, floors: [], run: null, phase: null, queued: null, commandDraft: '',
  canStart: { ok: true, reason: null }, canDelete: { ok: true, reason: null }, firstFloor: null,
};
const detail = (o: object = {}) => BuildingDetail.parse({
  building: gedung, runs: [run('r2', 'running'), run('r1')], run: run('r2', 'running'),
  numbers: { runTokens: 18400000, cacheReadPerItem: 2900000, itemsDone: 7, itemsTotal: 12, durationMs: 5040000, reworkItems: 2, buildingTokens: 212000000, prevRunTokens: null },
  waiting: [], phases: [{ id: 'm1', name: 'M1', kind: 'x', done: 8, total: 8, wave: null }, { id: 'm3', name: 'M3 Backend', kind: 'x', done: 7, total: 12, wave: 1 }],
  backlogError: null, invocations: [], events: [], otherSessions: [], gaps: [], ...o,
});

test('detail: angka run, baseline, item, durasi, kerja ulang, total gedung', () => {
  const p = keDetailProps(detail());
  assert.equal(p.gedung, 'Kebun Data');
  assert.equal(p.runId, 'r2');
  assert.equal(p.runBerjalan, true);
  assert.match(p.runs[0].label, /berjalan/);
  assert.doesNotMatch(p.runs[1].label, /berjalan/);
  assert.deepEqual([p.angka.tokenRun, p.angka.tokenSebelumnya, p.angka.itemSelesai, p.angka.itemTotal], ['18,4 jt', 'tanpa data', 7, 12]);
  assert.deepEqual([p.angka.fase, p.angka.durasi, p.angka.kerjaUlang, p.angka.tokenGedung], ['M3 Backend', '1 j 24 mnt', 2, '212 jt']);
  assert.equal(p.energi, 'boros');
  assert.deepEqual(p.backlog.map((b) => [b.nama, b.selesai, b.total]), [['M1', 8, 8], ['M3 Backend', 7, 12]]);
});

test('detail: backlog rusak dan tidak ada dibedakan; tanpa apa pun = kosong', () => {
  assert.equal(keDetailProps(detail({ backlogError: 'rusak', phases: null })).backlogRusak, true);
  const tak = keDetailProps(detail({ backlogError: 'tidak_ada', phases: null }));
  assert.equal(tak.backlogRusak, false);
  assert.equal(tak.keadaan, 'kosong');
  assert.equal(keDetailProps(detail({ backlogError: 'tidak_ada', phases: null, events: [{ at: '2026-11-28T10:00:00Z', agent: 'fe', text: 'mulai' }] })).keadaan, 'siap');
});

test('detail: pemanggilan memakai urutan dan status server; kejadian memuat nama agent', () => {
  const p = keDetailProps(detail({
    invocations: [
      { id: 'b', agent: 'fe', skill: null, startedAt: '2026-11-28T10:20:00Z', endedAt: null, item: null, model: null, tokens: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 }, toolCount: 0, status: 'bekerja' },
      { id: 'a', agent: 'be', skill: 't1', startedAt: '2026-11-28T10:00:00Z', endedAt: '2026-11-28T10:10:00Z', item: 'be-x', model: 'claude-opus-4', tokens: { input: 10, output: 5, cacheRead: 0, cacheWrite: 0 }, toolCount: 3, status: 'selesai' },
    ],
    events: [{ at: '2026-11-28T10:20:00Z', agent: 'fe', text: 'mulai' }, { at: '2026-11-28T10:21:00Z', agent: null, text: 'server mulai' }],
  }), Date.parse('2026-11-28T10:25:00Z'));
  assert.deepEqual(p.panggilan.map((x) => [x.id, x.status, x.durasi, x.item]), [['b', 'bekerja', '5 mnt', 'tanpa item'], ['a', 'selesai', '10 mnt', 'be-x']]);
  assert.deepEqual(p.kejadian.map((k) => k.teks), ['fe: mulai', 'server mulai']);
});

test('detail: hanya item menunggu masuk Butuh kamu (kedaluwarsa dibuang)', () => {
  const w = (id: string, state: string) => ({ id, buildingId: 'g1', buildingName: 'kebun-data', runId: 'r2', floor: 'be', kind: 'izin', createdAt: '2026-11-28T10:00:00Z', state, permission: { tool: 'Bash', summary: 'npm test' } });
  const p = keDetailProps(detail({ waiting: [w('w1', 'menunggu'), w('w2', 'kedaluwarsa')] }), Date.parse('2026-11-28T10:03:00Z'));
  assert.equal(p.butuh.length, 1);
  assert.deepEqual([p.butuh[0].id, p.butuh[0].judul, p.butuh[0].perintah, p.butuh[0].waktu], ['w1', 'Meminta izin memakai alat Bash', 'npm test', '3 mnt lalu']);
});

const num = (value: number | null, prev: number | null, threshold: number | null) => ({ value, prev, threshold, gsd: null });
const fase = (phaseId: string, status: string, cache: number | null) => ({
  phaseId, name: phaseId.toUpperCase(), status, tokens: 7400000, cacheReadPerItem: cache, orchestratorShare: null, reworkShare: 9, items: 7, durationMs: 5040000, avgPerItemMs: 720000, parallel: 2, added: 1, retried: 2,
});
const laporan = (o: object = {}) => EnergyReport.parse({
  run: run('r2', 'running'), compareRun: run('r1'), runs: [run('r2', 'running'), run('r1')], hasBacklog: true, meter,
  numbers: { cacheReadPerItem: num(2900000, 1900000, 2040000), orchestratorShare: num(24, null, 20), reworkShare: num(9, 4, null), totalTokens: num(18400000, 16100000, null) },
  phases: [fase('m1', 'hemat', 1800000), fase('m3', 'boros', 2900000), fase('m4', 'tanpa_data', null)],
  floors: [
    { phaseId: 'm1', rows: [{ agent: 'fe', tokens: 900000, share: 60, top: true }] },
    { phaseId: 'm3', rows: [{ agent: 'lobi', tokens: 2300000, share: 31, top: true }, { agent: 'be', tokens: 2100000, share: 28, top: false }] },
    { phaseId: 'm4', rows: [] },
  ],
  sessions: [], ...o,
});

test('laporan: 4 angka run dengan ambang dan baseline; tanpa pembanding = undefined', () => {
  const p = keLaporanProps(laporan());
  assert.deepEqual([p.angka.cacheItem, p.angka.ambangCache, p.angka.sebelumCache], ['2,9 jt', '2,04 jt', '1,9 jt']);
  assert.deepEqual([p.angka.orkestrator, p.angka.ambangOrkestrator, p.angka.sebelumOrkestrator], ['24%', '20%', undefined]);
  assert.deepEqual([p.angka.kerjaUlang, p.angka.sebelumKerjaUlang, p.angka.totalToken, p.angka.sebelumTotal], ['9%', '4%', '18,4 jt', '16,1 jt']);
  assert.equal(p.energi, 'boros');
});

test('laporan: fase terboros dari server tetap yang terpilih bawaan di layar, lantainya terpetakan', () => {
  const p = keLaporanProps(laporan());
  assert.equal(faseTerboros(p.fase)?.id, 'm3');
  assert.deepEqual(p.lantai.m3.map((l) => [l.agent, l.token, l.porsi]), [['lobi', '2,3 jt', 31], ['be', '2,1 jt', 28]]);
  // Lantai setiap fase terpetakan, bukan hanya fase terboros; fase tanpa pemanggilan = daftar kosong.
  assert.deepEqual(Object.keys(p.lantai), ['m1', 'm3', 'm4']);
  assert.deepEqual(p.lantai.m1.map((l) => [l.agent, l.token, l.porsi]), [['fe', '900.000', 60]]);
  assert.deepEqual(p.lantai.m4, []);
  const kosongData = p.fase.find((f) => f.id === 'm4')!;
  assert.deepEqual([kosongData.status, kosongData.cache, kosongData.waktu], ['none', 'tanpa data', '1 j 24 mnt']);
});

test('laporan: tanpa backlog = kosong dengan token per sesi; floors kosong aman', () => {
  const p = keLaporanProps(laporan({ hasBacklog: false, phases: [], floors: [], sessions: [{ id: 'abcd1234', tokens: 4100000 }] }));
  assert.equal(p.keadaan, 'kosong');
  assert.deepEqual(p.lantai, {});
  assert.deepEqual(p.sesi, [{ id: 'abcd1234', nama: 'Sesi abcd', token: '4,1 jt' }]);
});
