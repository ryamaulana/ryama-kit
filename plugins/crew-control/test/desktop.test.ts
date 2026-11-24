// Seam: POST /hook/desktop + jawaban dashboard (antarmuka HTTP, jaringan sungguhan, Store :memory:, claude tiruan hanya untuk sesi Harness).
// Menangkap: penjaga hook (header, payload), sesi Harness tidak dobel, run desktop per session_id (judul, proyek, kapasitas, token dari
//   transkrip, agent), izin/pertanyaan ditahan dan dijawab dashboard, dijawab di desktop lebih dulu, Stop, berkas plugin.
// Terlewat: bentuk payload Claude Code versi lain dan perilaku nyata aplikasi desktop (uji tangan pemilik).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { FreeFlow } from '../src/conductor/free-flow.js';
import { DESKTOP_HOOK_EVENTS, DesktopHookResponse, type Message, type Run } from '../src/contract/index.js';
import { Harness } from '../src/harness/index.js';
import { createApp } from '../src/server.js';
import { Store } from '../src/store/index.js';
import { FAKE, tmpProject, waitFor } from './helpers.js';

async function freePort() {
  const s = http.createServer();
  await new Promise<void>((r) => s.listen(0, '127.0.0.1', r));
  const port = (s.address() as { port: number }).port;
  await new Promise((r) => s.close(r));
  return port;
}

async function setup() {
  const { root, dir } = tmpProject('app');
  const store = new Store(':memory:');
  const port = await freePort();
  const harness = new Harness({ store, hookBaseUrl: `http://127.0.0.1:${port}`, bin: process.execPath, binArgs: [FAKE], maxRuns: 1 });
  new FreeFlow({ harness, graceMs: 150 });
  const tdir = path.join(root, 'transkrip', '-proj'); // akar transkrip tiruan: <root>/<proyek>/<sesi>.jsonl
  fs.mkdirSync(tdir, { recursive: true });
  const teamDir = path.join(root, 'tim');
  fs.cpSync(path.join(import.meta.dirname, 'fixtures/teams/tiruan'), path.join(teamDir, 'tiruan'), { recursive: true });
  const app = createApp({ store, harness, workRoot: root, maxRuns: 1, teamDirs: [teamDir], transcriptRoot: path.join(root, 'transkrip') });
  await app.listen({ port, host: '127.0.0.1' });
  const base = `http://127.0.0.1:${port}`;
  const json = async (method: string, url: string, body?: unknown, headers: Record<string, string> = {}) => {
    const r = await fetch(base + url, { method, headers: { 'content-type': 'application/json', ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
    return { status: r.status, body: (await r.json()) as any };
  };
  let n = 0;
  const hook = (body: Record<string, unknown>, signal?: AbortSignal) =>
    fetch(`${base}/hook/desktop`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-crew-hook': '1' }, body: JSON.stringify({ cwd: dir, ...body }), signal })
      .then(async (r) => ({ status: r.status, body: (await r.json()) as any }));
  const runOf = (sid: string): Run => store.listRuns().find((r) => r.sessionId === sid)!;
  const messages = (id: string): Message[] => store.listMessages(id);
  const close = async () => { harness.shutdown(); await app.close(); };
  return { root, dir, tdir, store, harness, json, hook, runOf, messages, close, uid: () => `desk-${++n}` };
}

test('berkas plugin: plugin.json dan hooks.json valid, 9 hook HTTP loopback ber-header, timeout pendek kecuali izin', () => {
  const plugin = JSON.parse(fs.readFileSync('.claude-plugin/plugin.json', 'utf8'));
  assert.equal(plugin.name, 'crew-control');
  const { hooks } = JSON.parse(fs.readFileSync('hooks/hooks.json', 'utf8'));
  assert.deepEqual(Object.keys(hooks).sort(), [...DESKTOP_HOOK_EVENTS].sort());
  for (const [event, groups] of Object.entries<any>(hooks)) {
    const h = groups[0].hooks.find((x: any) => x.type === 'http');
    assert.ok(h, `${event}: hook http ada`);
    assert.equal(h.url, 'http://127.0.0.1:4780/hook/desktop');
    assert.equal(h.headers['X-Crew-Hook'], '1');
    if (event === 'PermissionRequest') assert.ok(h.timeout >= 600, 'izin ditahan sampai dijawab');
    else assert.ok(h.timeout <= 3, `${event}: server mati tidak boleh menahan Claude Code`);
  }
  const start = hooks.SessionStart[0].hooks.find((x: any) => x.type === 'command');
  assert.match(start.command, /hooks\/start-server\.cjs/);
  assert.ok(fs.existsSync('hooks/start-server.cjs'));
});

test('penjaga: tanpa X-Crew-Hook 403 forbidden_hook, payload rusak 400, kejadian tak dikenal {} tanpa catatan', async (t) => {
  const s = await setup(); t.after(s.close);
  const noHeader = await s.json('POST', '/hook/desktop', { session_id: 'x1', hook_event_name: 'Stop', cwd: s.dir });
  assert.equal(noHeader.status, 403);
  assert.equal(noHeader.body.error.code, 'forbidden_hook');
  assert.equal((await s.hook({ session_id: '../../etc', hook_event_name: 'Stop' })).status, 400);
  assert.equal((await s.hook({ hook_event_name: 'Stop' })).status, 400);
  const unknown = await s.hook({ session_id: 'x2', hook_event_name: 'Notification' });
  assert.deepEqual([unknown.status, unknown.body], [200, {}]);
  assert.equal(s.store.listRuns().length, 0);
  // peer non-loopback (Tailscale) ditolak walau header benar
  const app = (await import('../src/server.js')).createApp({ store: s.store, harness: new Harness({ store: s.store, hookBaseUrl: 'http://127.0.0.1:1' }), workRoot: s.root, maxRuns: 1 });
  t.after(() => app.close());
  const r = await app.inject({ method: 'POST', url: '/hook/desktop', payload: '{}', remoteAddress: '100.101.102.103', headers: { host: 'localhost:4780', 'content-type': 'application/json', 'x-crew-hook': '1' } });
  assert.equal(r.json().error.code, 'forbidden_peer');
});

test('sesi milik Harness dijawab {} dan tidak dicatat (tidak dobel)', async (t) => {
  const s = await setup(); t.after(s.close);
  const own = s.harness.startRun({ projectDir: s.dir, prompt: '[tanya]' }); // sesi dashboard sungguhan, menunggu jawaban
  assert.ok(own.sessionId && s.harness.isOwnSession(own.sessionId));
  const before = s.store.listRuns().length;
  for (const ev of ['SessionStart', 'UserPromptSubmit', 'PreToolUse', 'PermissionRequest', 'Stop', 'SessionEnd']) {
    const r = await s.hook({ session_id: own.sessionId, hook_event_name: ev, prompt: 'x', tool_name: 'Bash', tool_input: { command: 'ls' } });
    assert.deepEqual([r.status, r.body], [200, {}], ev);
  }
  assert.equal(s.store.listRuns().length, before);
  assert.equal(s.store.listRuns().filter((r) => r.origin === 'desktop').length, 0);
  assert.equal(s.messages(own.id).filter((m) => m.kind === 'permission').length, 0);
});

test('sesi desktop: satu run per session_id, judul dari prompt, proyek dari cwd, tidak memakai kapasitas atau proyek', async (t) => {
  const s = await setup(); t.after(s.close);
  const sid = s.uid();
  assert.deepEqual((await s.hook({ session_id: sid, hook_event_name: 'SessionStart', source: 'startup', model: 'claude-opus-4-7' })).body, {});
  await s.hook({ session_id: sid, hook_event_name: 'UserPromptSubmit', prompt: 'Perbaiki halaman login yang error saat refresh' });
  await s.hook({ session_id: sid, hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_use_id: 'tu1', tool_input: { command: 'npm test' } });
  await s.hook({ session_id: sid, hook_event_name: 'PostToolUse', tool_name: 'Bash', tool_use_id: 'tu1', tool_input: { command: 'npm test' }, tool_response: { stdout: 'ok' } });
  const runs = s.store.listRuns();
  assert.equal(runs.length, 1);
  const run = runs[0]!;
  assert.deepEqual([run.origin, run.status, run.project, run.model, run.sessionId], ['desktop', 'running', s.dir, 'claude-opus-4-7', sid]);
  assert.equal(run.prompt, 'Perbaiki halaman login yang error saat refresh');
  const detail = (await s.json('GET', `/api/runs/${run.id}`)).body;
  assert.equal(detail.run.origin, 'desktop');
  const steps = s.store.eventsAfter(run.id, 0).filter((e) => e.type === 'tool').map((e) => e.data as any);
  assert.deepEqual(steps.map((x) => [x.name, x.status, x.toolUseId, x.agent]), [['Bash', 'running', 'tu1', 'orkestrator'], ['Bash', 'done', 'tu1', 'orkestrator']]);
  // proyek tercatat dan dasbor tidak menghitung sesi desktop sebagai run aktif (kapasitas 1, proyek tidak terkunci)
  const board = (await s.json('GET', '/api/projects')).body;
  assert.equal(board.projects.find((p: any) => p.path === s.dir).origin, 'desktop');
  const started = await s.json('POST', '/api/runs', { project: s.dir, teamId: 'tiruan', commandId: 'bebas', prompt: 'x' });
  assert.equal(started.status, 201, JSON.stringify(started.body)); // maxRuns 1 dan folder sama, tetap bisa mulai
  // sesi kedua di folder yang sama = run kedua; Stop (giliran selesai) = Selesai
  const desk = () => s.store.listRuns().filter((r) => r.origin === 'desktop').length;
  const sid2 = s.uid();
  await s.hook({ session_id: sid2, hook_event_name: 'UserPromptSubmit', prompt: 'lain' });
  assert.equal(desk(), 2);
  await s.hook({ session_id: sid, hook_event_name: 'Stop', last_assistant_message: 'Sudah diperbaiki.' });
  assert.equal(s.runOf(sid).status, 'done');
  assert.ok(s.messages(run.id).some((m) => m.kind === 'agent' && m.text === 'Sudah diperbaiki.'));
  await s.hook({ session_id: sid, hook_event_name: 'UserPromptSubmit', prompt: 'lanjut' }); // pemilik mengetik lagi: run yang sama hidup lagi
  assert.deepEqual([desk(), s.runOf(sid).status, s.runOf(sid).endedAt], [2, 'running', null]);
  await s.hook({ session_id: sid, hook_event_name: 'SessionEnd', reason: 'other' });
  assert.equal(s.runOf(sid).status, 'done');
});

test('cwd di luar folder kerja tetap tampil dengan path asli; tanpa cwd tidak dicatat', async (t) => {
  const s = await setup(); t.after(s.close);
  const outside = tmpProject('lain').dir;
  await s.hook({ session_id: 'out-1', hook_event_name: 'UserPromptSubmit', prompt: 'x', cwd: outside });
  assert.equal(s.runOf('out-1').project, outside);
  assert.equal(s.store.listProjects().length, 0);
  const none = await s.hook({ session_id: 'out-2', hook_event_name: 'UserPromptSubmit', cwd: null });
  assert.deepEqual(none.body, {});
  assert.equal(s.runOf('out-2'), undefined);
});

test('token dan model dari transkrip tervalidasi; agent muncul dan selesai; path di luar akar diabaikan', async (t) => {
  const s = await setup(); t.after(s.close);
  const sid = s.uid();
  const main = path.join(s.tdir, `${sid}.jsonl`);
  const line = (o: object) => JSON.stringify(o) + '\n';
  fs.writeFileSync(main, line({ type: 'assistant', timestamp: '2026-11-01T10:00:00Z', message: { id: 'm1', model: 'claude-opus-4-7', usage: { input_tokens: 5, output_tokens: 10, cache_read_input_tokens: 100, cache_creation_input_tokens: 20 }, content: [] } }));
  fs.mkdirSync(path.join(s.tdir, sid, 'subagents'), { recursive: true });
  fs.writeFileSync(path.join(s.tdir, sid, 'subagents', 'agent-a1b2.jsonl'), line({ type: 'assistant', timestamp: '2026-11-01T10:00:05Z', message: { id: 'm9', model: 'claude-sonnet-5-5', usage: { input_tokens: 1, output_tokens: 2, cache_read_input_tokens: 0, cache_creation_input_tokens: 3 }, content: [{ type: 'tool_use', id: 'x', name: 'Read', input: {} }] } }));

  await s.hook({ session_id: sid, hook_event_name: 'UserPromptSubmit', prompt: 'kerja', transcript_path: main });
  await s.hook({ session_id: sid, hook_event_name: 'SubagentStart', agent_id: 'a1b2', agent_type: 'fullstack-dev:be' });
  await s.hook({ session_id: sid, hook_event_name: 'PreToolUse', agent_id: 'a1b2', tool_name: 'Write', tool_use_id: 'w1', tool_input: { file_path: '/p/a.ts' } });
  let acts = s.store.listActivities(s.runOf(sid).id);
  assert.deepEqual(acts.map((a) => [a.agent, a.status, a.toolCount, a.files]), [['be', 'running', 1, ['/p/a.ts']]]);
  await s.hook({ session_id: sid, hook_event_name: 'SubagentStop', agent_id: 'a1b2', agent_type: 'fullstack-dev:be', transcript_path: main });
  acts = s.store.listActivities(s.runOf(sid).id);
  assert.equal(acts[0]!.status, 'done');
  assert.deepEqual(acts[0]!.tokens, { input: 1, output: 2, cacheRead: 0, cacheWrite: 3 });
  assert.equal(acts[0]!.modelUsed, 'sonnet-5-5');
  const run = s.runOf(sid);
  assert.deepEqual(run.tokens, { input: 6, output: 12, cacheRead: 100, cacheWrite: 23 });
  assert.equal(run.model, 'opus-4-7'); // tanpa model di SessionStart: dari transkrip (model dengan token terbanyak)

  const evil = s.uid();
  const outside = path.join(s.root, 'rahasia.jsonl');
  fs.copyFileSync(main, outside);
  await s.hook({ session_id: evil, hook_event_name: 'Stop', transcript_path: outside });
  assert.equal(s.runOf(evil).tokens, null);
});

const askBash = (sid: string) => ({ session_id: sid, hook_event_name: 'PermissionRequest', tool_name: 'Bash', tool_input: { command: 'git push origin main' } });
const decisionOf = (body: any) => body.hookSpecificOutput.decision;

test('izin ditahan sampai dashboard menjawab: Setujui, Tolak dengan alasan, jawaban pertama menang', async (t) => {
  const s = await setup(); t.after(s.close);
  const sid = s.uid();
  await s.hook({ session_id: sid, hook_event_name: 'UserPromptSubmit', prompt: 'push' });
  const run = s.runOf(sid);
  let settled = false;
  const held = s.hook(askBash(sid)).then((r) => { settled = true; return r; });
  const msg = await waitFor(() => s.messages(run.id).find((m) => m.kind === 'permission' && m.state === 'pending'), 3000, 'pesan izin');
  assert.deepEqual([msg.tool?.name, msg.tool?.summary], ['Bash', 'git push origin main']);
  assert.deepEqual([s.runOf(sid).status, s.runOf(sid).pending], ['needs_owner', 1]);
  await new Promise((r) => setTimeout(r, 150));
  assert.equal(settled, false, 'koneksi hook ditahan');

  const ans = await s.json('POST', `/api/runs/${run.id}/messages/${msg.id}/answer`, { kind: 'permission', decision: 'allow' });
  assert.equal(ans.status, 200);
  assert.equal(ans.body.answer.from, 'dashboard');
  const res = await held;
  assert.deepEqual(DesktopHookResponse.parse(res.body), { hookSpecificOutput: { hookEventName: 'PermissionRequest', decision: { behavior: 'allow' } } });
  assert.deepEqual([s.runOf(sid).status, s.runOf(sid).pending], ['running', 0]);
  const again = await s.json('POST', `/api/runs/${run.id}/messages/${msg.id}/answer`, { kind: 'permission', decision: 'deny' });
  assert.deepEqual([again.status, again.body.error.code, again.body.error.details.answeredFrom], [409, 'already_answered', 'dashboard']);

  const held2 = s.hook(askBash(sid));
  const msg2 = await waitFor(() => s.messages(run.id).find((m) => m.kind === 'permission' && m.state === 'pending'), 3000, 'pesan izin 2');
  assert.equal((await s.json('POST', `/api/runs/${run.id}/messages/${msg2.id}/answer`, { kind: 'permission', decision: 'always' })).body.error.code, 'rule_not_allowed');
  await s.json('POST', `/api/runs/${run.id}/messages/${msg2.id}/answer`, { kind: 'permission', decision: 'deny', reason: 'jangan push' });
  assert.deepEqual(decisionOf((await held2).body), { behavior: 'deny', message: 'Ditolak pemilik: jangan push' });
});

test('AskUserQuestion: jawaban dashboard kembali sebagai updatedInput.answers; jawaban kurang ditolak 400', async (t) => {
  const s = await setup(); t.after(s.close);
  const sid = s.uid();
  const input = { questions: [{ question: 'Warna favorit?', header: 'Warna', multiSelect: false, options: [{ label: 'Merah' }, { label: 'Biru' }] }] };
  const held = s.hook({ session_id: sid, hook_event_name: 'PermissionRequest', tool_name: 'AskUserQuestion', tool_input: input });
  const run = await waitFor(() => s.runOf(sid), 3000, 'run');
  const msg = await waitFor(() => s.messages(run.id).find((m) => m.kind === 'question' && m.state === 'pending'), 3000, 'pertanyaan');
  assert.equal(msg.questions?.[0]?.options[1]?.label, 'Biru');
  const bad = await s.json('POST', `/api/runs/${run.id}/messages/${msg.id}/answer`, { kind: 'question', answers: { 'Lain?': 'x' } });
  assert.deepEqual([bad.status, bad.body.error.code], [400, 'invalid_answer']);
  assert.equal((await s.json('POST', `/api/runs/${run.id}/messages/${msg.id}/answer`, { kind: 'question', answers: { 'Warna favorit?': 'Biru' } })).status, 200);
  assert.deepEqual(decisionOf((await held).body), { behavior: 'allow', updatedInput: { ...input, answers: { 'Warna favorit?': 'Biru' } } });
});

test('dijawab di desktop lebih dulu: koneksi ditutup -> pesan answered from desktop dalam < 2 dtk', async (t) => {
  const s = await setup(); t.after(s.close);
  const sid = s.uid();
  const ac = new AbortController();
  const held = s.hook(askBash(sid), ac.signal).catch(() => null);
  const run = await waitFor(() => s.runOf(sid), 3000, 'run');
  const msg = await waitFor(() => s.messages(run.id).find((m) => m.state === 'pending'), 3000, 'pesan izin');
  const t0 = Date.now();
  ac.abort();
  await held;
  const done = await waitFor(() => s.messages(run.id).find((m) => m.id === msg.id && m.state === 'answered'), 2000, 'terjawab dari desktop');
  assert.ok(Date.now() - t0 < 2000);
  assert.equal(done.answer?.from, 'desktop');
  assert.deepEqual([s.runOf(sid).status, s.runOf(sid).pending], ['running', 0]);
  const late = await s.json('POST', `/api/runs/${run.id}/messages/${msg.id}/answer`, { kind: 'permission', decision: 'allow' });
  assert.deepEqual([late.status, late.body.error.code, late.body.error.details.answeredFrom], [409, 'already_answered', 'desktop']);
});

test('Stop: yang tertahan ditolak, run Dihentikan, hook berikutnya continue:false, idempoten; mengetik lagi = run baru', async (t) => {
  const s = await setup(); t.after(s.close);
  const sid = s.uid();
  await s.hook({ session_id: sid, hook_event_name: 'UserPromptSubmit', prompt: 'kerja lama' });
  const run = s.runOf(sid);
  const held = s.hook(askBash(sid));
  const msg = await waitFor(() => s.messages(run.id).find((m) => m.state === 'pending'), 3000, 'pesan izin');
  const stopped = await s.json('POST', `/api/runs/${run.id}/stop`, {});
  assert.deepEqual([stopped.status, stopped.body.status], [200, 'stopped']);
  const res = DesktopHookResponse.parse((await held).body);
  assert.equal((res as any).hookSpecificOutput.decision.behavior, 'deny');
  assert.equal(s.store.getMessage(msg.id)?.state, 'cancelled');
  const next = await s.hook({ session_id: sid, hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command: 'ls' } });
  assert.deepEqual(next.body, { continue: false, stopReason: 'Dihentikan dari Crew Control' });
  assert.deepEqual((await s.hook(askBash(sid))).body, { continue: false, stopReason: 'Dihentikan dari Crew Control' });
  assert.equal((await s.json('POST', `/api/runs/${run.id}/stop`, {})).status, 200); // idempoten
  assert.equal(s.store.getRun(run.id)?.status, 'stopped');
  assert.equal(s.store.listRuns().length, 1, 'kejadian setelah Stop tidak membuat run');
  await s.hook({ session_id: sid, hook_event_name: 'UserPromptSubmit', prompt: 'mulai lagi' });
  assert.equal(s.store.listRuns().length, 2);
  assert.deepEqual((await s.hook({ session_id: sid, hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: {} })).body, {});
});

test('konkurensi: beberapa koneksi tertahan sekaligus, masing-masing dijawab sendiri; Stop menolak semua yang tersisa', async (t) => {
  const s = await setup(); t.after(s.close);
  const sid = s.uid(), other = s.uid();
  await s.hook({ session_id: sid, hook_event_name: 'UserPromptSubmit', prompt: 'paralel' });
  const run = s.runOf(sid);
  const ac = new AbortController();
  const q = { questions: [{ question: 'Pakai port berapa?', options: [{ label: '3000' }, { label: '8080' }] }] };
  const hq = s.hook({ session_id: sid, hook_event_name: 'PermissionRequest', tool_name: 'AskUserQuestion', tool_input: q });
  const hA = s.hook(askBash(sid), ac.signal).catch(() => null);
  const hB = s.hook({ ...askBash(sid), tool_input: { command: 'rm -rf dist' } });
  const hC = s.hook({ ...askBash(sid), tool_input: { command: 'npm publish' } });
  const hOther = s.hook(askBash(other)); // sesi lain tidak ikut terhenti
  const pend = () => s.messages(run.id).filter((m) => m.state === 'pending');
  await waitFor(() => pend().length === 4 || undefined, 3000, '4 tertahan');
  assert.deepEqual([s.runOf(sid).status, s.runOf(sid).pending], ['needs_owner', 4]);
  const byCmd = (c: string) => pend().find((m) => m.tool?.summary === c)!;
  const qm = pend().find((m) => m.kind === 'question')!;
  const a = byCmd('git push origin main'), c = byCmd('npm publish');

  await s.json('POST', `/api/runs/${run.id}/messages/${qm.id}/answer`, { kind: 'question', answers: { 'Pakai port berapa?': '8080' } });
  assert.deepEqual(decisionOf((await hq).body).updatedInput.answers, { 'Pakai port berapa?': '8080' });
  assert.deepEqual([s.runOf(sid).status, s.runOf(sid).pending], ['needs_owner', 3]);

  ac.abort(); await hA;
  await waitFor(() => s.store.getMessage(a.id)?.state === 'answered' || undefined, 2000, 'A dijawab di desktop');
  assert.equal(s.store.getMessage(a.id)?.answer?.from, 'desktop');
  assert.equal(s.runOf(sid).pending, 2);

  await s.json('POST', `/api/runs/${run.id}/messages/${c.id}/answer`, { kind: 'permission', decision: 'deny', reason: 'jangan rilis' });
  assert.deepEqual(decisionOf((await hC).body), { behavior: 'deny', message: 'Ditolak pemilik: jangan rilis' });
  assert.equal(s.runOf(sid).pending, 1);

  assert.equal((await s.json('POST', `/api/runs/${run.id}/stop`, {})).body.status, 'stopped');
  assert.equal(decisionOf((await hB).body).behavior, 'deny');
  assert.equal(pend().length, 0);
  assert.deepEqual((await s.hook({ session_id: sid, hook_event_name: 'PostToolUse', tool_name: 'Bash' })).body, { continue: false, stopReason: 'Dihentikan dari Crew Control' });
  // sesi lain masih menunggu dan bisa dijawab
  const om = await waitFor(() => s.messages(s.runOf(other).id).find((m) => m.state === 'pending'), 3000, 'izin sesi lain');
  await s.json('POST', `/api/runs/${s.runOf(other).id}/messages/${om.id}/answer`, { kind: 'permission', decision: 'allow' });
  assert.deepEqual(decisionOf((await hOther).body), { behavior: 'allow' });
});

test('sesi desktop tidak bisa dikirimi pesan; SessionEnd melepas izin yang masih tertahan', async (t) => {
  const s = await setup(); t.after(s.close);
  const sid = s.uid();
  const held = s.hook(askBash(sid));
  const run = await waitFor(() => s.runOf(sid), 3000, 'run');
  await waitFor(() => s.messages(run.id).find((m) => m.state === 'pending'), 3000, 'pesan izin');
  const chat = await s.json('POST', `/api/runs/${run.id}/messages`, { text: 'halo' });
  assert.equal(chat.body.error.code, 'desktop_no_prompt');
  await s.hook({ session_id: sid, hook_event_name: 'SessionEnd', reason: 'logout' });
  assert.deepEqual((await held).body, {});
  assert.equal(s.runOf(sid).status, 'done');
  assert.ok(s.messages(run.id).every((m) => m.state !== 'pending'));
});

// Payload per jenis hook, bentuk seperti yang dikirim Claude Code (bidang umum + bidang khusus kejadian + bidang yang tidak dipakai).
// Nilai harapan dari kriteria F10 / ARCHITECTURE 7.G, bukan dari kode.
test('payload per jenis hook: 9 kejadian, jawaban sesuai kontrak, efek per kejadian', async (t) => {
  const s = await setup(); t.after(s.close);
  const sid = s.uid();
  const transcript = path.join(s.tdir, `${sid}.jsonl`);
  fs.writeFileSync(transcript, JSON.stringify({ type: 'assistant', timestamp: '2026-11-01T10:00:00Z', message: { id: 'm1', model: 'claude-sonnet-4-6', usage: { input_tokens: 7, output_tokens: 3, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 }, content: [] } }) + '\n');
  const common = { session_id: sid, transcript_path: transcript, permission_mode: 'default' };
  const prompt = 'Tambahkan validasi email di formulir pendaftaran\nlalu jalankan tes unit untuk modul auth dan perbaiki yang gagal';
  const send = async (ev: string, extra: Record<string, unknown> = {}) => {
    const r = await s.hook({ ...common, hook_event_name: ev, ...extra });
    assert.equal(r.status, 200, `${ev}: ${JSON.stringify(r.body)}`);
    return DesktopHookResponse.parse(r.body); // jawaban selalu sah menurut kontrak
  };
  const run = () => s.runOf(sid);
  const tools = () => s.store.eventsAfter(run().id, 0).filter((e) => e.type === 'tool').map((e) => e.data as any);

  assert.deepEqual(await send('SessionStart', { source: 'startup', model: 'claude-sonnet-4-6' }), {});
  assert.deepEqual([run().origin, run().status, run().model, s.store.runMeta(run().id)?.title], ['desktop', 'running', 'claude-sonnet-4-6', 'Sesi desktop']);
  assert.equal(s.store.getSession(sid)?.kind, 'desktop');

  assert.deepEqual(await send('UserPromptSubmit', { prompt }), {});
  assert.equal(run().prompt, prompt);
  assert.equal(s.store.runMeta(run().id)?.title, prompt.slice(0, 80));
  assert.equal(s.store.runMeta(run().id)?.title?.length, 80);

  assert.deepEqual(await send('PreToolUse', { tool_name: 'Read', tool_use_id: 'toolu_01', tool_input: { file_path: `${s.dir}/src/form.ts` } }), {});
  assert.deepEqual(await send('PostToolUse', { tool_name: 'Read', tool_use_id: 'toolu_01', tool_input: { file_path: `${s.dir}/src/form.ts` }, tool_response: { type: 'text', file: { content: 'x' } } }), {});
  assert.deepEqual(tools().map((x) => [x.name, x.status, x.toolUseId]), [['Read', 'running', 'toolu_01'], ['Read', 'done', 'toolu_01']]);
  assert.match(tools()[1].result, /content/);

  const held = send('PermissionRequest', { tool_name: 'Bash', tool_input: { command: 'npm test', description: 'Jalankan tes' }, permission_suggestions: [{ type: 'addRules' }] });
  const msg = await waitFor(() => s.messages(run().id).find((m) => m.kind === 'permission' && m.state === 'pending'), 3000, 'izin');
  assert.equal(run().status, 'needs_owner');
  await s.json('POST', `/api/runs/${run().id}/messages/${msg.id}/answer`, { kind: 'permission', decision: 'allow' });
  assert.deepEqual(await held, { hookSpecificOutput: { hookEventName: 'PermissionRequest', decision: { behavior: 'allow' } } });
  assert.equal(run().status, 'running');

  assert.deepEqual(await send('SubagentStart', { agent_id: 'f00d', agent_type: 'Explore' }), {});
  assert.deepEqual(s.store.listActivities(run().id).map((a) => [a.agent, a.status]), [['Explore', 'running']]);
  assert.deepEqual(await send('SubagentStop', { agent_id: 'f00d', agent_type: 'Explore', agent_transcript_path: transcript, stop_hook_active: false }), {});
  assert.deepEqual(s.store.listActivities(run().id).map((a) => [a.agent, a.status]), [['Explore', 'done']]);

  assert.deepEqual(await send('Stop', { stop_hook_active: false, last_assistant_message: 'Validasi email ditambahkan, tes lulus.' }), {});
  assert.equal(run().status, 'done');
  assert.deepEqual(run().tokens, { input: 7, output: 3, cacheRead: 0, cacheWrite: 0 });
  assert.equal(run().model, 'claude-sonnet-4-6', 'model dari SessionStart tidak ditimpa transkrip');
  assert.ok(s.messages(run().id).some((m) => m.kind === 'agent' && m.text === 'Validasi email ditambahkan, tes lulus.'));

  assert.deepEqual(await send('UserPromptSubmit', { prompt: 'Sekarang rapikan pesan galatnya' }), {});
  assert.equal(s.store.runMeta(run().id)?.title, prompt.slice(0, 80), 'judul tetap dari prompt pertama');
  assert.deepEqual(await send('SessionEnd', { reason: 'prompt_input_exit' }), {});
  assert.deepEqual([run().status, s.store.getSession(sid)?.end, typeof s.store.getSession(sid)?.endedAt], ['done', 'normal', 'string']);
  assert.equal(s.store.listRuns().length, 1, 'satu run untuk seluruh sesi');
});

test('payload di luar batas ditolak 400 tanpa dicatat; transkrip dicari dari session_id bila path tidak dikirim', async (t) => {
  const s = await setup(); t.after(s.close);
  for (const bad of [
    { session_id: 'b1', hook_event_name: 'PreToolUse', tool_name: 'x'.repeat(201) },
    { session_id: 'b2', hook_event_name: 'SessionStart', model: 'm'.repeat(201) },
    { session_id: 'b3', hook_event_name: 'UserPromptSubmit', cwd: 'C:/' + 'd'.repeat(1000) },
    { session_id: 'b4', hook_event_name: 'x'.repeat(51) },
    { session_id: 'b'.repeat(101), hook_event_name: 'Stop' },
  ]) {
    const r = await s.hook(bad);
    assert.equal(r.status, 400, JSON.stringify(bad).slice(0, 80));
    assert.ok(r.body.error?.code);
  }
  assert.equal(s.store.listRuns().length, 0);
  const sid = s.uid();
  fs.writeFileSync(path.join(s.tdir, `${sid}.jsonl`), JSON.stringify({ type: 'assistant', timestamp: '2026-11-01T10:00:00Z', message: { id: 'm1', model: 'claude-opus-4-7', usage: { input_tokens: 2, output_tokens: 4, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 }, content: [] } }) + '\n');
  await s.hook({ session_id: sid, hook_event_name: 'UserPromptSubmit', prompt: 'x' });
  await s.hook({ session_id: sid, hook_event_name: 'Stop' });
  assert.deepEqual([s.runOf(sid).tokens, s.runOf(sid).model], [{ input: 2, output: 4, cacheRead: 0, cacheWrite: 0 }, 'opus-4-7']);
});

test('sesi Harness: 9 kejadian dijawab {}, hook terlambat setelah prosesnya berhenti tetap diabaikan', async (t) => {
  const s = await setup(); t.after(s.close);
  const own = s.harness.startRun({ projectDir: s.dir, prompt: '[tanya]' });
  const sid = own.sessionId!;
  for (const ev of DESKTOP_HOOK_EVENTS) {
    const r = await s.hook({ session_id: sid, hook_event_name: ev, prompt: 'x', tool_name: 'Bash', tool_input: { command: 'ls' }, agent_id: 'a1', agent_type: 'be', last_assistant_message: 'x' });
    assert.deepEqual([r.status, r.body], [200, {}], ev);
  }
  s.harness.stop(own.id);
  await waitFor(() => !s.harness.isOwnSession(sid), 5000, 'proses Harness berhenti');
  for (const ev of ['SubagentStop', 'Stop', 'SessionEnd']) {
    assert.deepEqual((await s.hook({ session_id: sid, hook_event_name: ev })).body, {}, `${ev} terlambat`);
  }
  assert.equal(s.store.listRuns().filter((r) => r.origin === 'desktop').length, 0);
  assert.equal(s.store.listActivities(own.id).length, 0);
});
