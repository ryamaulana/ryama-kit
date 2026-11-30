import { test } from 'node:test';
import assert from 'node:assert/strict';
import { City, Building, BuildingDetail, EnergyReport, RunBrief, Floor } from '../src/contract/city.js';
import { Settings, EnergySettingsRequest } from '../src/contract/settings.js';
import { LiveEvent } from '../src/contract/live.js';
import { ENERGY_DEFAULTS, WASTE_FACTOR, INACTIVE_DAYS, FLOOR_STATUS_LABEL, TERMINAL_ONLY_COMMANDS } from '../src/contract/constants.js';

const meter = { status: 'hemat', cacheReadPerItem: 1000, orchestratorShare: 10, totalTokens: 5 };
const run = { id: 'r1', status: 'running', origin: 'dashboard', sessionId: 's1', startedAt: '2026-01-01T00:00:00Z', endedAt: null, tokens: { input: 1, output: 2, cacheRead: 3, cacheWrite: 4 }, resumeCommand: 'claude --resume s1' };
const floor = { agent: 'be', label: 'Backend', order: 1, status: 'bekerja', items: ['t1', null], since: null, residents: [{ skill: 'tdd', loadCount: 1, lastLoadedAt: 'x' }], guests: [{ skill: 'ux', since: 'y', callCount: 2 }] };
const summary = { id: 'p1', name: 'a', displayName: 'A', path: '/a', kind: 'fullstack', plot: 1, light: 'aktif', waiting: 0, oldestWaitingAt: null, failed: false, gap: false, workingFloors: 1, meter, runStatus: 'running', lastActivityAt: null };
const building = { ...summary, floors: [floor], run, phase: { name: 'f', kind: 'build', done: 1, total: 2, wave: null }, queued: null, commandDraft: '', canStart: { ok: true, reason: null }, canDelete: { ok: false, reason: 'run aktif' }, firstFloor: 'be' };
const num = { value: 1, prev: null, threshold: 2, gsd: null };
const phase = { phaseId: 'f', name: 'F', status: 'tanpa_data', tokens: 1, cacheReadPerItem: null, orchestratorShare: null, reworkShare: null, items: 2, durationMs: 1000, avgPerItemMs: 500, parallel: null, added: 0, retried: 1 };
const energy = { run, compareRun: null, runs: [run], hasBacklog: true, meter, numbers: { cacheReadPerItem: num, orchestratorShare: num, reworkShare: num, totalTokens: num }, phases: [phase], floors: [{ phaseId: 'f', rows: [{ agent: 'be', tokens: 1, share: 0.5, top: true }] }], sessions: [{ id: 's1', tokens: 1 }] };
const detail = { building, runs: [run], run, numbers: { runTokens: 1, cacheReadPerItem: null, itemsDone: 1, itemsTotal: 2, durationMs: null, reworkItems: 0, buildingTokens: 9, prevRunTokens: null }, waiting: [], phases: null, backlogError: 'tidak_ada', invocations: [], events: [], otherSessions: [], gaps: [] };
const city = { totals: { waiting: 0, oldestWaitingAt: null, working: 1, wasteful: 0, queued: 0, expired: 0 }, buildings: [summary], plotCount: 4, generatedAt: 'z' };
const settings = { energy: { cacheReadPerItem: 2040000, orchestratorShare: 20 }, defaults: { cacheReadPerItem: 2040000, orchestratorShare: 20 }, maxRuns: { value: 3, editable: false, source: 'CREW_MAX_RUNS' }, pushPublicKey: null };

type S = { safeParse: (x: unknown) => { success: boolean } };
const cases: [string, S, object][] = [
  ['City', City, city], ['Building', Building, building], ['BuildingDetail', BuildingDetail, detail], ['EnergyReport', EnergyReport, energy],
  ['RunBrief', RunBrief, run], ['Floor', Floor, floor], ['Settings', Settings, settings],
];
for (const [name, s, ok] of cases) {
  test(`${name}: contoh sah lolos, kolom asing ditolak`, () => {
    assert.ok(s.safeParse(ok).success);
    assert.equal(s.safeParse({ ...ok, asing: 1 }).success, false);
  });
}
test('batas dilanggar ditolak', () => {
  assert.equal(BuildingDetail.safeParse({ ...detail, runs: Array(51).fill(run) }).success, false);
  assert.equal(BuildingDetail.safeParse({ ...detail, events: Array(51).fill({ at: 'a', agent: null, text: 't' }) }).success, false);
  assert.equal(Floor.safeParse({ ...floor, status: 'tidur' }).success, false);
  assert.equal(Building.safeParse({ ...building, light: 'redup' }).success, false);
  assert.equal(Settings.safeParse({ ...settings, maxRuns: { ...settings.maxRuns, editable: true } }).success, false);
  assert.equal(EnergyReport.safeParse({ ...energy, numbers: { ...energy.numbers, totalTokens: { ...num, gsd: 3 } } }).success, false);
});
test('pengaturan energi: batas 1..1e9 dan 1..100', () => {
  assert.ok(EnergySettingsRequest.safeParse({ cacheReadPerItem: 1e9, orchestratorShare: 100 }).success);
  for (const bad of [{ cacheReadPerItem: 0, orchestratorShare: 20 }, { cacheReadPerItem: 1e9 + 1, orchestratorShare: 20 }, { cacheReadPerItem: 1.5, orchestratorShare: 20 }, { cacheReadPerItem: 5, orchestratorShare: 0 }, { cacheReadPerItem: 5, orchestratorShare: 101 }, { cacheReadPerItem: 5, orchestratorShare: 5, x: 1 }])
    assert.equal(EnergySettingsRequest.safeParse(bad).success, false);
});
test('LiveEvent: changed dan hello sah, lainnya ditolak', () => {
  assert.ok(LiveEvent.safeParse({ type: 'changed', buildingIds: ['a'], waiting: true, city: false }).success);
  assert.ok(LiveEvent.safeParse({ type: 'hello', serverStartedAt: 't' }).success);
  assert.equal(LiveEvent.safeParse({ type: 'changed', buildingIds: [], waiting: true }).success, false);
  assert.equal(LiveEvent.safeParse({ type: 'hello', serverStartedAt: 't', x: 1 }).success, false);
  assert.equal(LiveEvent.safeParse({ type: 'bye' }).success, false);
});
test('konstanta sesuai arsitektur', () => {
  assert.deepEqual({ ...ENERGY_DEFAULTS }, { cacheReadPerItem: 2040000, orchestratorShare: 20 });
  assert.equal(WASTE_FACTOR, 1.2);
  assert.equal(INACTIVE_DAYS, 7);
  assert.deepEqual(Object.keys(FLOOR_STATUS_LABEL).sort(), ['bekerja', 'belum_bekerja', 'diam', 'gagal', 'menunggu']);
  assert.ok((TERMINAL_ONLY_COMMANDS as readonly string[]).includes('/clear'));
});
test('PhaseEnergy: kolom perbandingan, null, dan kolom asing/kurang', () => {
  const ok = (p: object) => EnergyReport.safeParse({ ...energy, phases: [p] }).success;
  assert.ok(ok(phase));
  assert.ok(ok({ ...phase, cacheReadPerItem: 5, reworkShare: 0.25, parallel: 3 }));
  assert.equal(ok({ ...phase, asing: 1 }), false);
  assert.equal(ok({ ...phase, orchestratorShare: 0.2 }), false);
  assert.equal(ok({ ...phase, items: 1.5 }), false);
  const { retried, ...kurang } = phase;
  assert.equal(ok(kurang), false);
});
