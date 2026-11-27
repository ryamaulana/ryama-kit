import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../src/contract/index.js';
import { readdirSync } from 'node:fs';

const waiting = {
  id: 'w1', buildingId: 'b1', buildingName: 'Toko', runId: 'r1', floor: 'orkestrator', kind: 'izin', createdAt: '2026-01-01T00:00:00Z',
  state: 'menunggu', permission: { tool: 'Bash', summary: 'npm test', why: 'jalankan tes', canAlways: true },
};

test('WaitingList menerima item sah dan menolak field ekstra / kind asing', () => {
  assert.ok(C.WaitingList.safeParse({ items: [waiting], expired: [] }).success);
  assert.ok(C.WaitingList.safeParse({ items: [{ ...waiting, kind: 'desain', permission: undefined, design: { gate: null, question: 'ok?', images: [{ n: 1, name: 'a.png' }] } }], expired: [] }).success);
  assert.ok(!C.WaitingList.safeParse({ items: [{ ...waiting, x: 1 }], expired: [] }).success);
  assert.ok(!C.WaitingList.safeParse({ items: [{ ...waiting, kind: 'lain' }], expired: [] }).success);
  assert.ok(!C.WaitingList.safeParse({ items: [] }).success);
});

test('AnswerWaiting: union strict', () => {
  const ok: unknown[] = [
    { kind: 'izin', decision: 'always' }, { kind: 'izin', decision: 'deny', reason: 'tidak' },
    { kind: 'keputusan', answers: { 'Pilih?': 'A', 'Banyak?': ['x', 'y'] } },
    { kind: 'desain', verdict: 'setuju' }, { kind: 'desain', verdict: 'ubah', note: 'lebih terang' },
  ];
  for (const b of ok) assert.ok(C.AnswerWaiting.safeParse(b).success, JSON.stringify(b));
  const bad: unknown[] = [
    { kind: 'izin', decision: 'maybe' }, { kind: 'izin', decision: 'allow', extra: 1 },
    { kind: 'izin', decision: 'deny', reason: 'x'.repeat(1001) },
    { kind: 'desain', verdict: 'ubah' }, { kind: 'desain', verdict: 'ubah', note: '  ' }, { kind: 'desain', verdict: 'ubah', note: 'x'.repeat(2001) },
    { kind: 'desain', verdict: 'setuju', note: 'x' }, { kind: 'keputusan', answers: { q: [] } }, { kind: 'keputusan' }, { kind: 'question' }, {},
  ];
  for (const b of bad) assert.ok(!C.AnswerWaiting.safeParse(b).success, JSON.stringify(b));
});

test('StartRun: prompt 1..8000 (trim), model opsional, strict', () => {
  assert.ok(C.StartRun.safeParse({ prompt: 'halo' }).success);
  assert.ok(C.StartRun.safeParse({ prompt: 'x'.repeat(8000), model: 'haiku' }).success);
  for (const b of [{ prompt: '' }, { prompt: '   ' }, { prompt: 'x'.repeat(8001) }, { prompt: 'a', model: 'gpt' }, { prompt: 'a', z: 1 }, {}])
    assert.ok(!C.StartRun.safeParse(b).success, JSON.stringify(b));
});

test('RunBrief membawa resumeCommand; CommandSuggestion', () => {
  const brief = { id: 'r', status: 'running', origin: 'dashboard', sessionId: 's1', startedAt: 't', endedAt: null, tokens: null, resumeCommand: 'claude --resume s1' };
  assert.equal(C.RunBrief.parse(brief).resumeCommand, 'claude --resume s1');
  assert.ok(C.CommandSuggestion.safeParse({ name: '/clear', description: 'd', argumentHint: null, terminalOnly: true }).success);
  assert.ok(!C.CommandSuggestion.safeParse({ name: '/x' }).success);
});

test('Message memuat kolom agent dan design (opsional, null = lobi)', () => {
  const m = { id: 'm', runId: 'r', kind: 'question', text: 't', createdAt: 't', state: 'pending', questions: null, tool: null, answer: null, answeredAt: null, sentOnResume: false };
  assert.ok(C.Message.safeParse(m).success);
  const r = C.Message.parse({ ...m, agent: 'ui-designer', design: { dir: 'docs/desain', gate: 'hifi' } });
  assert.equal(r.agent, 'ui-designer');
  assert.equal(r.design?.gate, 'hifi');
  assert.ok(!C.Message.safeParse({ ...m, design: { dir: 'x', gate: 'zzz' } }).success);
});

test('kode galat baru punya status HTTP dan ada di ErrorCode', () => {
  const want: Record<string, number> = {
    building_hidden: 410, run_active: 409, already_answered: 409, expired: 410, not_expired: 409, rule_not_allowed: 400,
    terminal_only_command: 400, project_busy: 409, already_started: 409, no_active_run: 409, no_subscription: 404,
    report_unavailable: 404, too_many_streams: 429, file_too_large: 413, not_png: 415,
  };
  for (const [k, v] of Object.entries(want)) {
    assert.equal((C.ERROR_STATUS as Record<string, number>)[k], v, k);
    assert.ok(C.ErrorCode.safeParse(k).success, k);
  }
});

test('barrel mengekspor skema dari setiap berkas kontrak', () => {
  const need = ['WaitingList', 'AnswerWaiting', 'CommandSuggestion', 'StartRun', 'RunBrief', 'City', 'Building', 'BuildingDetail', 'EnergyReport', 'Meter', 'LiveEvent', 'Settings', 'StartRunRequest', 'Message', 'ApiError'];
  for (const n of need) assert.ok(n in C, n);
  assert.equal(readdirSync(new URL('../src/contract', import.meta.url)).filter((f) => f.endsWith('.ts')).length, 19);
});
