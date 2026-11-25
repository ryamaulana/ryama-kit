// Logika murni tampilan: web/src/app/lib/ (PRD F4, F5).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyEvent, emptyState, allowedActions } from '../web/src/app/lib/runState.js';
import { formatTokens, formatDuration, countTokens } from '../web/src/app/lib/format.js';
import { chatItems } from '../web/src/app/lib/chatItems.js';
import { agentStates } from '../web/src/app/lib/agentStates.js';
import { railLayout } from '../web/src/app/lib/railLayout.js';

const any = (x: unknown) => x as any;

test('applyEvent: pesan dan activity diganti per id, run diganti, tool ditambah', () => {
  let s = emptyState();
  s = applyEvent(s, { type: 'message', data: any({ id: 'a', state: 'pending' }) });
  s = applyEvent(s, { type: 'message', data: any({ id: 'b', state: null }) });
  s = applyEvent(s, { type: 'message', data: any({ id: 'a', state: 'answered' }) });
  assert.deepEqual(s.messages.map((m) => `${m.id}:${m.state}`), ['a:answered', 'b:null']);
  s = applyEvent(s, { type: 'activity', data: any({ id: 'x', status: 'running' }) });
  s = applyEvent(s, { type: 'activity', data: any({ id: 'x', status: 'done' }) });
  s = applyEvent(s, { type: 'run', data: any({ status: 'done' }) });
  s = applyEvent(s, { type: 'tool', data: any({ name: 'Write' }) });
  assert.equal(s.run?.status, 'done');
  assert.equal(s.tools.length, 1);
  assert.deepEqual(s.activities.map((a) => a.status), ['done']);
});

test('allowedActions: Jeda saat jalan, Lanjut saat dijeda, run berakhir hanya boleh pesan bila punya sesi', () => {
  assert.deepEqual(allowedActions('running'), { pause: true, resume: false, stop: true, message: true });
  assert.deepEqual(allowedActions('paused'), { pause: false, resume: true, stop: true, message: true });
  assert.equal(allowedActions('done', 'sess-1').message, true);
  assert.equal(allowedActions('failed', null).message, false);
});

test('format: token id-ID ringkas dan countTokens tanpa cache baca', () => {
  assert.equal(formatTokens(78400), '78,4 rb');
  assert.equal(formatTokens(950), '950');
  assert.equal(formatDuration(45_000), '45 dtk');
  assert.equal(formatDuration(125_000), '2 mnt 5 dtk');
  assert.equal(formatDuration(3_900_000), '1 j 5 mnt');
  assert.equal(countTokens({ input: 10, output: 20, cacheWrite: 5 }), 35);
});

const msg = (id: string, kind: string, state: string | null, at: string, answer: unknown = null) =>
  any({ id, runId: 'r', kind, text: '', createdAt: at, state, answer, questions: null, tool: null, answeredAt: null, sentOnResume: false });
const tool = (name: string, at: string) => any({ name, summary: name, subagent: false, at });

test('chatItems: langkah alat berurutan digabung, kartu terjawab ringkas, urut waktu', () => {
  const items = chatItems(
    [msg('m1', 'agent', null, '2026-01-01T00:00:00Z'),
     msg('q1', 'question', 'answered', '2026-01-01T00:00:05Z', { from: 'dashboard', answers: { 'Warna?': 'Biru' }, decision: null, reason: null }),
     msg('p1', 'permission', 'pending', '2026-01-01T00:00:09Z'),
     msg('p0', 'permission', 'answered', '2026-01-01T00:00:08Z', { from: 'dashboard', answers: null, decision: 'deny', reason: 'jangan' })],
    [tool('Read', '2026-01-01T00:00:01Z'), tool('Write', '2026-01-01T00:00:02Z'), tool('Bash', '2026-01-01T00:00:06Z')],
  );
  assert.deepEqual(items.map((i) => i.type), ['message', 'steps', 'card', 'steps', 'card', 'card']);
  assert.equal(any(items[1]).tools.length, 2);
  assert.equal(any(items[2]).summary, 'Warna? → Biru');
  assert.equal(any(items[4]).summary, 'Ditolak: jangan');
  assert.equal(any(items[5]).status, 'pending');
});

const FLOW = {
  nodes: ['prd', 'ux', 'architect', 'backlog', 'ui-designer', 'fe', 'be', 'ui-critic', 'qa', 'cyber'],
  edges: [['prd', 'ux'], ['ux', 'architect'], ['architect', 'backlog'], ['backlog', 'ui-designer'], ['ui-designer', 'fe'],
    ['ui-designer', 'be'], ['fe', 'ui-critic'], ['be', 'qa'], ['ui-critic', 'qa'], ['qa', 'cyber']] as [string, string][],
};
const team = (ids: string[], flow = FLOW) => any({
  id: 't', name: 'T', valid: true, commands: [], orchestrator: { id: '', label: '' }, milestoneKinds: [], flow,
  agents: ids.map((id) => ({ id, name: id, role: '', model: null, skills: [], tools: [] })),
});
const act = (agent: string, status: string, round = 1, inTeam = true) =>
  ({ id: `${agent}${round}`, agent, inTeam, round, status: status as any, startedAt: `2026-01-01T00:00:0${round}Z` });

test('agentStates: enam status dan urutan Butuh kamu, Gagal, Jalan, lalu menurut alur', () => {
  const t = team(FLOW.nodes);
  const rows = agentStates(t, [act('prd', 'done'), act('ux', 'done'), act('architect', 'failed'), act('backlog', 'running'), act('ui-designer', 'running')],
    [any({ kind: 'question', state: 'pending', agent: 'ui-designer' })], any({ status: 'needs_owner' }));
  const by = Object.fromEntries(rows.map((r) => [r.id, r.status]));
  assert.deepEqual([by.prd, by.architect, by.backlog, by['ui-designer'], by.fe], ['done', 'failed', 'running', 'needs_owner', 'idle']);
  assert.deepEqual(rows.map((r) => r.id), ['ui-designer', 'architect', 'backlog', 'prd', 'ux', 'fe', 'be', 'ui-critic', 'qa', 'cyber']);
  assert.equal(agentStates(t, [act('prd', 'done')], [], any({ status: 'done' })).find((r) => r.id === 'fe')?.status, 'skipped');
});

test('agentStates: agent di luar tim ikut tampil terakhir, putaran = putaran terbanyak', () => {
  const rows = agentStates(team(['prd', 'ux']), [act('ux', 'done', 1), act('ux', 'running', 3), act('tamu', 'done', 2, false)], [], any({ status: 'running' }));
  assert.deepEqual(rows.map((r) => [r.id, r.inTeam, r.round]), [['ux', true, 3], ['prd', true, 0], ['tamu', false, 2]]);
});

const overlap = (a: any, b: any) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
test('railLayout: simpul tidak saling menimpa untuk alur tim dan 12 agent, pada beberapa lebar', () => {
  const ids = Array.from({ length: 12 }, (_, i) => `a${i}`);
  const twelve = { nodes: ids, edges: ids.slice(1).map((id, i) => [ids[i]!, id] as [string, string]).concat([['a2', 'a5'], ['a1', 'a9']]) };
  for (const flow of [FLOW, twelve, { nodes: ids, edges: [] }])
    for (const width of [320, 900, 2400]) {
      const { nodes } = railLayout(flow, width);
      assert.equal(nodes.length, flow.nodes.length);
      for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) assert.ok(!overlap(nodes[i], nodes[j]), `${nodes[i]!.id}/${nodes[j]!.id} @${width}`);
      assert.ok(nodes.every((n) => n.x >= 0 && n.y >= 0 && n.x + n.w <= Math.max(width, 168)), `muat lebar ${width}`);
    }
  assert.doesNotThrow(() => railLayout({ nodes: ['a', 'b'], edges: [['a', 'b'], ['b', 'a']] }, 900));
});

import { parseTheme, applyTheme } from '../web/src/app/lib/theme.js';
import { destForPath, isSoon } from '../web/src/app/lib/nav.js';
import { api, ApiError } from '../web/src/app/api.js';

test('parseTheme: kunjungan pertama atau nilai asing = ikut sistem; light/dark diingat', () => {
  assert.equal(parseTheme(null), 'system');
  assert.equal(parseTheme('biru'), 'system');
  assert.equal(parseTheme('dark'), 'dark');
  assert.equal(parseTheme('light'), 'light');
});

test('applyTheme: system menghapus atribut, selain itu memasangnya', () => {
  const attrs = new Map<string, string>();
  const root = { setAttribute: (k: string, v: string) => void attrs.set(k, v), removeAttribute: (k: string) => void attrs.delete(k) };
  applyTheme(root, 'dark');
  assert.equal(attrs.get('data-theme'), 'dark');
  applyTheme(root, 'system');
  assert.equal(attrs.has('data-theme'), false);
});

test('rel: Riwayat dan Kesehatan kit bertanda segera; destForPath memetakan rute UX 4', () => {
  assert.equal(isSoon('riwayat'), true);
  assert.equal(isSoon('kesehatan'), false);
  assert.equal(isSoon('baru'), false);
  assert.equal(isSoon('proyek'), false);
  assert.equal(destForPath('/'), 'proyek');
  assert.equal(destForPath('/proyek/abc/review'), 'proyek');
  assert.equal(destForPath('/riwayat/banding'), 'riwayat');
  assert.equal(destForPath('/nyasar'), null);
});

test('api: galat seragam jadi ApiError; jaringan putus jadi network; sukses mengembalikan isi', async () => {
  const real = globalThis.fetch;
  try {
    globalThis.fetch = (async () => new Response(JSON.stringify({ error: { code: 'project_busy', message: 'Sibuk', details: { activeRunId: 'r1' } } }), { status: 409 })) as typeof fetch;
    await assert.rejects(api('POST', '/api/x'), (e: ApiError) => e instanceof ApiError && e.status === 409 && e.code === 'project_busy' && e.details?.activeRunId === 'r1');
    globalThis.fetch = (async () => { throw new TypeError('down'); }) as typeof fetch;
    await assert.rejects(api('GET', '/api/x'), (e: ApiError) => e.code === 'network');
    globalThis.fetch = (async () => new Response(JSON.stringify({ ok: true }))) as typeof fetch;
    assert.deepEqual(await api('GET', '/api/health'), { ok: true });
  } finally { globalThis.fetch = real; }
});

import { parsePrefs, rememberRun, pickId, pickCommand, validatePrompt, startNotice, parseDraft } from '../web/src/app/lib/newRun.js';

test('newRun: prefs rusak kembali ke bawaan, bidang sah dipertahankan', () => {
  assert.deepEqual(parsePrefs('bukan json'), { folder: undefined, model: undefined, team: undefined, recent: [], cmds: {} });
  const p = parsePrefs(JSON.stringify({ folder: '/a', model: 5, recent: ['/a', 3], cmds: { '/a': 'x', '/b': 1 } }));
  assert.equal(p.folder, '/a'); assert.equal(p.model, undefined); assert.deepEqual(p.recent, ['/a']); assert.deepEqual(p.cmds, { '/a': 'x' });
});
test('newRun: rememberRun menaruh folder terbaru di depan, tanpa duplikat, maks 5', () => {
  let p = parsePrefs(null);
  for (const f of ['/1', '/2', '/3', '/4', '/5', '/6', '/2']) p = rememberRun(p, { folder: f, model: 'opus', team: 't', commandId: 'c' });
  assert.deepEqual(p.recent, ['/2', '/6', '/5', '/4', '/3']);
});
test('newRun: pickId dan pickCommand', () => {
  assert.equal(pickId('opus', ['sonnet', 'opus']), 'opus');
  assert.equal(pickId('gone', ['sonnet', 'opus'], 'opus'), 'opus');
  assert.equal(pickId('gone', ['sonnet', 'opus']), 'sonnet');
  const cmds = [{ id: 'ide', kind: 'session' as const }, { id: 'bk', kind: 'backlog' as const }];
  assert.equal(pickCommand(cmds, 'bk', false), 'bk');
  assert.equal(pickCommand(cmds, 'hilang', true), 'bk');
  assert.equal(pickCommand(cmds, null, false), 'ide');
});
test('newRun: validatePrompt, draf, dan galat mulai', () => {
  assert.equal(validatePrompt('  ', true), 'Tulis dulu apa yang mau dikerjakan.');
  assert.equal(validatePrompt('', false), null);
  assert.equal(parseDraft('x'.repeat(20001)).length, 20000);
  const busy = startNotice({ status: 409, code: 'project_busy', message: 'm', details: { activeRunId: 'r1' } }, {});
  assert.deepEqual(busy.action, { label: 'Buka run', href: '/proyek/r1' });
  assert.match(startNotice({ status: 409, code: 'capacity', message: 'm', details: { activeRunIds: ['a', 'b'] } }, {}).message, /^Sudah 2 run/);
  assert.equal(startNotice({ status: 400, code: 'project_not_found', message: 'm' }, {}).folderGone, true);
});

test('applyEvent: langkah alat mulai + hasil digabung per toolUseId, waktu mulai tetap', () => {
  const a = { name: 'Bash', summary: 'echo hai', subagent: true, agent: 'be', toolUseId: 'B1', status: 'running' as const };
  let s = applyEvent(emptyState(), { type: 'tool', data: { ...a, at: '2026-11-05T00:00:01.000Z' } } as any);
  s = applyEvent(s, { type: 'tool', data: { ...a, at: '2026-11-05T00:00:03.000Z', status: 'done', result: 'hai' } } as any);
  s = applyEvent(s, { type: 'tool', data: { name: 'Read', summary: 'x', subagent: false, at: '2026-11-05T00:00:04.000Z' } } as any);
  assert.equal(s.tools.length, 2);
  assert.deepEqual([s.tools[0].status, s.tools[0].result, s.tools[0].at], ['done', 'hai', '2026-11-05T00:00:01.000Z']);
});

import { topBarStatusText } from '../web/src/app/lib/answers.js';
import { phaseOf, topBarStats, agentRows, backoffMs, sessionTeam, isDesktopRun } from '../web/src/app/lib/projectScreen.js';

test('phaseOf: terminal = stopped, jeda = paused, ada pending = ask', () => {
  assert.equal(phaseOf(any({ status: 'done', pending: 0 })), 'stopped');
  assert.equal(phaseOf(any({ status: 'limit_paused', pending: 0 })), 'paused');
  assert.equal(phaseOf(any({ status: 'running', pending: 2 })), 'ask');
  assert.equal(phaseOf(any({ status: 'running', pending: 0 })), 'run');
});

test('topBarStats: token tanpa cache baca, durasi berjalan dari startedAt, milestone + batch', () => {
  const r = any({ tokens: { input: 1000, output: 2000, cacheRead: 99999, cacheWrite: 500 }, durationMs: null, startedAt: '2026-01-01T00:00:00Z', pending: 1, milestone: { name: 'UI', done: 7, total: 24 }, batchNo: 2 });
  const s = topBarStats(r, Date.parse('2026-01-01T00:02:05Z'));
  assert.equal(s.tokens, '3,5 rb token');
  assert.equal(s.duration, '2 mnt 5 dtk');
  assert.equal(s.waiting, 1);
  assert.deepEqual(s.milestone, { name: 'UI', done: 7, total: 24, batch: 'batch 2' });
  assert.equal(topBarStats(any({ ...r, tokens: null, milestone: null }), 0).tokens, undefined);
});

test('agentRows: status tampilan, putaran > 1, item dari activity terbaru', () => {
  const rows = agentRows(
    [{ id: 'fe', name: 'fe', status: 'running', round: 3, inTeam: true }, { id: 'qa', name: 'qa', status: 'idle', round: 0, inTeam: true }],
    any([{ agent: 'fe', startedAt: '1', itemKey: 'a' }, { agent: 'fe', startedAt: '2', itemKey: 'b' }]),
  );
  assert.deepEqual(rows[0], { id: 'fe', name: 'fe', status: 'run', statusText: 'Jalan · putaran 3', item: 'b', rounds: 3 });
  assert.equal(rows[1]!.status, 'ready');
});

test('backoffMs: naik dua kali lipat, maksimum 15 detik', () => {
  assert.deepEqual([0, 1, 3, 10].map(backoffMs), [1000, 2000, 8000, 15000]);
});

import { parseMapView, buildTimeline } from '../web/src/app/lib/mapView.js';
test('parseMapView: bawaan grafik; timeline diingat; nilai asing = grafik', () => {
  assert.equal(parseMapView(null), 'graph');
  assert.equal(parseMapView('timeline'), 'timeline');
  assert.equal(parseMapView('x'), 'graph');
});

import { groupBoard } from '../web/src/app/lib/projectList.js';
test('daftar proyek: urutan perlu diurus, Lanjutkan hanya pada gagal, siap review tidak tampil (F11)', () => {
  const base = { path: '/x', origin: 'dashboard', milestone: null, activeAgents: [], tokens: null, durationMs: null, limitResetAt: null, reason: null, oldestPendingAt: null, pending: 0 } as const;
  const mk = (o: object) => ({ ...base, relPath: 'a', lastActivityAt: '2026-01-01T10:00:00Z', latestRunId: 'r', ...o }) as never;
  const g = groupBoard({
    totals: { needsOwner: 2, readyReview: 5, active: 1, maxRuns: 1, failed: 1, limitPaused: 0, earliestReset: null },
    projects: [
      mk({ id: 'bad', name: 'bad', status: 'failed', reason: 'x' }),
      mk({ id: 'new', name: 'new', status: 'needs_owner', pending: 1, oldestPendingAt: '2026-01-02T00:00:00Z' }),
      mk({ id: 'old', name: 'old', status: 'needs_owner', pending: 1, oldestPendingAt: '2026-01-01T00:00:00Z' }),
      mk({ id: 'rr', name: 'rr', status: 'ready_review' }),
    ],
  });
  assert.deepEqual(g.attention.map((r) => r.id), ['old', 'new', 'bad']);
  assert.equal(g.attention[2]!.canResume, true);
  assert.equal(g.attention[0]!.canResume, undefined);
  assert.equal(g.totals.readyReview, 0);
  assert.deepEqual(g.quiet.map((r) => r.id), ['rr']);
});

test('toDetailData: agent belum jalan menampilkan definisi, tanpa token dan durasi', async () => {
  const { toDetailData } = await import('../web/src/app/lib/agentDetail.js');
  const row = { id: 'fe', name: 'fe', status: 'ready' as const };
  const base = { definition: { id: 'fe', name: 'fe', role: 'Frontend', model: 'sonnet', skills: ['tdd'], tools: ['Read'] }, inTeam: true, modelDeclared: 'sonnet', modelUsed: null, rounds: [], steps: [], files: [], tokens: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 }, durationMs: 0, evidence: [] };
  const idle = toDetailData(row, any(base));
  assert.equal(idle.role, 'Frontend'); assert.deepEqual(idle.skills, ['tdd']);
  assert.equal(idle.modelUsed, undefined); assert.equal(idle.tokens, undefined);
  const ran = toDetailData(row, any({ ...base, modelUsed: 'opus', durationMs: 65000, tokens: { input: 10, output: 5, cacheRead: 999, cacheWrite: 5 }, files: ['a.ts'] }));
  assert.equal(ran.modelUsed, 'opus'); assert.equal(ran.tokens, '20'); assert.equal(ran.duration, '1 mnt 5 dtk'); assert.deepEqual(ran.files, [{ path: 'a.ts', change: 'ubah' }]);
});

import { newTriggers, snapshot, tabTitle, parseSound, notifyMessage } from '../web/src/app/lib/notify.js';
const proj = (o: object) => any({ id: 'p1', name: 'Alfa', pending: 0, oldestPendingAt: null, status: 'running', latestRunId: 'r1', ...o });

test('notify: muatan pertama tanpa pemicu; pertanyaan baru memicu sekali, polling berikutnya tidak mengulang', () => {
  assert.deepEqual(newTriggers(null, [proj({ pending: 2 })]), []);
  const a = [proj({ pending: 1 })];
  const t = newTriggers(snapshot([proj({})]), a);
  assert.deepEqual(t, [{ projectId: 'p1', kind: 'pending' }]);
  assert.deepEqual(newTriggers(snapshot(a), a), []);
  assert.deepEqual(newTriggers(snapshot(a), [proj({ pending: 0 })]), []); // dijawab: tidak berbunyi
});

test('notify: run gagal/terhenti dan batas pemakaian memicu sekali per run', () => {
  const base = snapshot([proj({})]);
  const failed = [proj({ status: 'failed' })];
  assert.deepEqual(newTriggers(base, failed), [{ projectId: 'p1', kind: 'failed' }]);
  assert.deepEqual(newTriggers(snapshot(failed), failed), []);
  assert.deepEqual(newTriggers(base, [proj({ status: 'limit_paused' })]), [{ projectId: 'p1', kind: 'limit' }]);
  assert.deepEqual(newTriggers(base, [proj({ status: 'done' })]), []);
});

test('tabTitle: jumlah butuh kamu + proyek tertua menunggu; kosong = judul dasar; parseSound bawaan hidup', () => {
  assert.equal(tabTitle([proj({})]), 'Crew Control');
  const ps = [proj({ id: 'a', name: 'Alfa', pending: 1, oldestPendingAt: '2026-11-05T10:00' }), proj({ id: 'b', name: 'Beta', pending: 2, oldestPendingAt: '2026-11-05T09:00' })];
  assert.equal(tabTitle(ps), '(3) Butuh kamu · Beta');
  assert.equal(parseSound(null), true);
  assert.equal(parseSound('off'), false);
});

test('agentStates: satu pertanyaan tanpa atribusi = satu agent Jalan Butuh kamu, agent Jalan lain tetap Jalan', () => {
  const t = team(FLOW.nodes);
  const rows = agentStates(t, [act('ui-designer', 'running'), act('fe', 'running'), act('be', 'running')],
    [any({ kind: 'question', state: 'pending' })], any({ status: 'needs_owner' }));
  const by = Object.fromEntries(rows.map((r) => [r.id, r.status]));
  assert.deepEqual([by['ui-designer'], by.fe, by.be], ['needs_owner', 'running', 'running']);
});

import { flowStages } from '../web/src/app/lib/railLayout.js';
test('flowStages: fe dan be satu tahap, ui-critic ikut jalur atas fe', () => {
  const { stages, lanes } = flowStages({ nodes: ['ui', 'fe', 'be', 'crit', 'qa'], edges: [['ui', 'fe'], ['ui', 'be'], ['fe', 'crit'], ['be', 'qa'], ['crit', 'qa']] });
  assert.deepEqual(stages, [['ui'], ['fe', 'be'], ['crit'], ['qa']]);
  assert.equal(lanes.get('crit'), 0);
});

test('agentStates: orkestrator tampil sebagai baris yang bisa dipilih, di urutan pertama saat belum ada yang jalan', () => {
  const t = { ...team(['prd', 'ux']), orchestrator: { id: 'orkestrator', label: 'Orkestrator' } };
  const rows = agentStates(t, [], [], any({ status: 'running' }));
  assert.deepEqual(rows.map((r) => [r.id, r.name]), [['orkestrator', 'Orkestrator'], ['prd', 'prd'], ['ux', 'ux']]);
});

test('daftar proyek: sesi desktop diberi penanda fromDesktop (F10)', () => {
  const mk = (origin: string) => ({ id: origin, name: origin, relPath: 'a', path: '/x', origin, status: 'running', milestone: null, activeAgents: [], tokens: null, durationMs: null, limitResetAt: null, reason: null, oldestPendingAt: null, pending: 0, lastActivityAt: '2026-01-01T10:00:00Z', latestRunId: 'r' }) as never;
  const g = groupBoard({ totals: { needsOwner: 0, readyReview: 0, active: 2, maxRuns: 1, failed: 0, limitPaused: 0, earliestReset: null }, projects: [mk('desktop'), mk('dashboard')] });
  const by = Object.fromEntries(g.running.map((r) => [r.id, r.fromDesktop]));
  assert.deepEqual(by, { desktop: true, dashboard: undefined });
});

test('run done: bar atas "Selesai" (bukan Dihentikan) dan agentRows memuat jumlah pemanggilan', () => {
  assert.equal(topBarStatusText({ status: 'done', reason: null } as any, null), 'Selesai');
  const rows = agentRows(
    [{ id: 'be', name: 'be', status: 'done', round: 4, inTeam: false }, { id: 'fe', name: 'fe', status: 'done', round: 1, inTeam: false }] as any, []);
  assert.equal(rows.reduce((n, r) => n + (r.rounds ?? 0), 0), 5);
});

test('buildTimeline: dua agent berjalan bersamaan tumpang tindih di lajur berbeda; berurutan berbagi lajur', () => {
  const t = (m: number) => new Date(Date.UTC(2026, 0, 1, 10, m)).toISOString();
  const now = Date.parse(t(10));
  const r = buildTimeline([
    { id: 'a', agent: 'fe', round: 1, status: 'running', startedAt: t(0) },
    { id: 'b', agent: 'be', round: 1, status: 'done', startedAt: t(2), endedAt: t(6) },
    { id: 'c', agent: 'qa', round: 1, status: 'done', startedAt: t(7), endedAt: t(8) },
  ], now);
  const by = Object.fromEntries(r.bars.map((b) => [b.id, b]));
  assert.notEqual(by.a.lane, by.b.lane);
  assert.equal(by.c.lane, by.b.lane);
  assert.equal(r.lanes, 2);
  assert.equal(by.a.left, 0); assert.equal(by.a.width, 100);
  assert.equal(by.b.left, 20); assert.equal(by.b.width, 40);
  assert.equal(buildTimeline([], now).lanes, 0);
});

test('buildTimeline: run selesai (sesi desktop dibiarkan terbuka) tidak memakai now; rentang = aktivitas saja', () => {
  const t = (m: number) => new Date(Date.UTC(2026, 0, 1, 10, m)).toISOString();
  const later = Date.parse(t(0)) + 3 * 60 * 60 * 1000; // dibuka lagi 3 jam kemudian
  const r = buildTimeline([{ id: 'a', agent: 'be', round: 1, status: 'done', startedAt: t(0), endedAt: t(3) }], later);
  assert.equal(r.end - r.start, 3 * 60 * 1000);
  assert.equal(r.bars[0]!.width, 100);
});

test('notifyMessage: pemicu memberi pesan bernama proyek; tanpa pemicu atau batch selesai = null', () => {
  const base = snapshot([proj({})]);
  const now = [proj({ pending: 1 })];
  assert.deepEqual(notifyMessage(newTriggers(base, now), now), { title: 'Butuh kamu · Alfa', body: 'Alfa: ada pertanyaan menunggu jawabanmu.' });
  const done = [proj({ status: 'done' })];
  assert.equal(notifyMessage(newTriggers(base, done), done), null);
});

// ---- bk06: milestone, keputusan, riwayat batch (PRD F3) ----
import { panelItems, milestoneAnswer, decisionAnswer, batchDetail } from '../web/src/app/lib/answers.js';

const bmsg = (o: object) => any({ id: 'm', runId: 'r', source: 'backlog', createdAt: '2026-01-01T00:00:00Z', state: null, questions: null, tool: null, answer: null, ref: null, proposal: null, ...o });

test('panelItems: usulan milestone jadi kartu dengan judul item, setelah disetujui ringkas', () => {
  const proposal = { milestoneId: 'x', name: 'UI', items: [{ id: 'a', title: 'Layar A' }, { id: 'b', title: 'Layar B' }] };
  const [pending] = panelItems([bmsg({ kind: 'milestone', text: 't', state: 'pending', proposal })], []);
  assert.deepEqual(pending, { kind: 'milestone', id: 'm', from: 'orkestrator', name: 'UI', items: ['Layar A', 'Layar B'], resolved: undefined });
  const [done] = panelItems([bmsg({ kind: 'milestone', text: 't', state: 'answered', proposal, answer: { from: 'dashboard', answers: null, decision: null, reason: null } })], []);
  assert.equal((done as any).resolved.text, 'Milestone disetujui');
});

test('panelItems: keputusan checkpoint memuat id item; terjawab menampilkan jawaban', () => {
  const [p] = panelItems([bmsg({ kind: 'decision', text: 'Lanjut?', state: 'pending', ref: { itemId: 'bk05' } })], []);
  assert.equal((p as any).context, 'Item bk05');
  const [d] = panelItems([bmsg({ kind: 'decision', text: 'Lanjut?', state: 'answered', answer: { from: 'dashboard', answers: { 'Lanjut?': 'Ya' }, decision: null, reason: null } })], []);
  assert.equal((d as any).resolved.text, 'Dijawab: Ya');
});

test('isi jawaban milestone dan keputusan sesuai kontrak', () => {
  assert.deepEqual(milestoneAnswer(), { kind: 'milestone', decision: 'approve' });
  assert.deepEqual(decisionAnswer('  Ya '), { kind: 'decision', answer: 'Ya' });
});

test('pesan batch selesai: rincian item, commit, token, durasi dari batch bernomor sama', () => {
  const b = any({ number: 2, itemKeys: ['a', 'b'], commitHash: 'abcdef1234', commitError: null, startedAt: '2026-01-01T00:00:00Z', endedAt: '2026-01-01T00:02:05Z', tokens: { input: 1000, output: 2000, cacheRead: 9, cacheWrite: 500 } });
  const d = batchDetail('Batch 2 selesai: 2 selesai, 0 gagal, 0 ditambah.', [b])!;
  assert.deepEqual(d.map((x) => x.value), ['a, b', 'abcdef1', `${formatTokens(countTokens(b.tokens))} token`, '2 mnt 5 dtk']);
  assert.equal(batchDetail('Batch 3 selesai: x', [b]), undefined);
  const [sys] = panelItems([bmsg({ kind: 'system', source: 'system', text: 'Batch 2 selesai: ok.' })], [], new Set(), [b]);
  assert.equal((sys as any).variant, 'batch');
});

test('applyEvent: event batch diganti per id, milestone disimpan', () => {
  let s = applyEvent(emptyState(), { type: 'batch', data: any({ id: 'b1', endedAt: null }) });
  s = applyEvent(s, { type: 'batch', data: any({ id: 'b1', endedAt: 'x' }) });
  s = applyEvent(s, { type: 'milestone', data: any({ id: 'ms', status: 'running' }) });
  assert.equal(s.batches.length, 1); assert.equal(s.batches[0].endedAt, 'x'); assert.equal(s.milestone?.status, 'running');
});

test('sesi desktop (F10): tanpa milestone, tim sintetis = sesi utama + subagent, origin dikenali', () => {
  const run = { status: 'running', pending: 0, tokens: null, durationMs: 1000, startedAt: '2026-01-01T00:00:00Z', milestone: { name: 'M', done: 1, total: 2 }, batchNo: 1 } as any;
  assert.equal(topBarStats(run, 0, true).milestone, undefined);
  assert.equal(topBarStats(run, 0).milestone?.name, 'M');
  const t = sessionTeam([{ agent: 'Explore' }, { agent: 'orkestrator' }, { agent: 'Explore' }]);
  assert.deepEqual(t.flow, { nodes: ['orkestrator', 'Explore'], edges: [['orkestrator', 'Explore']] });
  const rows = agentStates(t as any, [{ id: 'a', agent: 'Explore', inTeam: false, round: 1, status: 'running', startedAt: 'x' }], [], { status: 'running' });
  assert.deepEqual(rows.map((r) => [r.id, r.name]), [['Explore', 'Explore'], ['orkestrator', 'sesi utama']]);
  assert.equal(isDesktopRun({ origin: 'desktop' }), true);
  assert.equal(isDesktopRun({ origin: 'dashboard' }), false);
});

import { displayPath } from '../web/src/app/lib/projectList.js';
test('sesi desktop: token tak tercatat tampil "–", path proyek satu format', () => {
  const run = { status: 'running', pending: 0, tokens: null, durationMs: 1000, startedAt: '2026-01-01T00:00:00Z' } as any;
  assert.equal(topBarStats(run, 0, true).tokens, '–');
  assert.equal(topBarStats(run, 0).tokens, undefined);
  assert.equal(displayPath('ryama-kit/plugins/crew-control'), 'ryama-kit › plugins › crew-control');
  assert.equal(displayPath(`a${String.fromCharCode(92)}b`), 'a › b');
  assert.equal(displayPath('a › b'), 'a › b');
});
