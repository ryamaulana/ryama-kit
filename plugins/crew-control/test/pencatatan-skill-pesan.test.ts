// Seam: DesktopSessions.handle (hook desktop) + observeSkills/withAsker (dipakai Harness.hook dan onControlRequest), Store :memory:, Skills tiruan perekam.
// Menangkap: PreToolUse Skill -> skill-call (lantai agent / lobi), Stop sesi -> session-end, SubagentStop -> agent-stop dengan transkrip subagent,
//   pesan izin/keputusan menyimpan agent peminta dan design {dir,gate}, orkestrator = agent null.
// Terlewat: pemasangan di server.ts dan pencarian berkas agent milik plugin (uji tangan / item wiring).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { Harness, observeSkills, withAsker } from '../src/harness/index.js';
import { DesktopSessions } from '../src/desktop.js';
import { Store } from '../src/store/index.js';
import type { Skills } from '../src/skills/index.js';
import { FAKE, tmpProject } from './helpers.js';

function setup() {
  const { root, dir } = tmpProject('app');
  const store = new Store(':memory:');
  const events: any[] = [];
  const skills: Skills = { observe: (e) => { events.push(e); }, residentsOf: () => [], guestsNow: () => [] };
  const harness = new Harness({ store, hookBaseUrl: 'http://127.0.0.1:1', bin: process.execPath, binArgs: [FAKE], maxRuns: 1 });
  const d = new DesktopSessions({ store, harness, workRoot: root, skills, agentFileOf: (t) => `/agents/${t.split(':').pop()}.md` });
  const hook = (b: Record<string, unknown>, signal?: AbortSignal) => d.handle({ cwd: dir, session_id: 's1', transcript_path: '/t/-p/s1.jsonl', ...b } as any, signal);
  return { dir, store, events, d, hook };
}

test('PreToolUse Skill: tamu di lantai agent bila ada agent_id, di lobi bila orkestrator; akhir giliran memicu session-end', async () => {
  const s = setup();
  await s.hook({ hook_event_name: 'SessionStart' });
  await s.hook({ hook_event_name: 'PreToolUse', tool_name: 'Skill', tool_use_id: 'u1', tool_input: { skill: 'plug:alpha' }, agent_id: 'a1' });
  await s.hook({ hook_event_name: 'PreToolUse', tool_name: 'Skill', tool_use_id: 'u2', tool_input: { skill: 'beta' } });
  await s.hook({ hook_event_name: 'PreToolUse', tool_name: 'Read', tool_use_id: 'u3', tool_input: {} });
  await s.hook({ hook_event_name: 'PostToolUse', tool_name: 'Skill', tool_use_id: 'u1' });
  const calls = s.events.filter((e) => e.type === 'skill-call');
  assert.deepEqual(calls.map((e) => [e.skill, e.callId, e.useId]), [['plug:alpha', 'a1', 'u1'], ['beta', null, 'u2']]);
  assert.equal(calls[0].buildingId, calls[1].buildingId);
  assert.equal(s.events.filter((e) => e.type !== 'skill-call').length, 0); // alat Skill selesai bukan akhir pemanggilan
  await s.hook({ hook_event_name: 'Stop' });
  assert.deepEqual(s.events.filter((e) => e.type === 'session-end').map((e) => [e.session, e.buildingId]), [['s1', calls[0].buildingId]]);
});

test('SubagentStop memicu agent-stop dengan berkas agent dan transkrip subagent; agent_id berbahaya diabaikan', async () => {
  const s = setup();
  await s.hook({ hook_event_name: 'SessionStart' });
  await s.hook({ hook_event_name: 'SubagentStart', agent_id: 'a1', agent_type: 'fullstack-dev:be' });
  await s.hook({ hook_event_name: 'SubagentStop', agent_id: 'a1', agent_type: 'fullstack-dev:be' });
  await s.hook({ hook_event_name: 'SubagentStop', agent_id: '../x', agent_type: 'be' });
  const stops = s.events.filter((e) => e.type === 'agent-stop');
  assert.equal(stops.length, 1);
  assert.equal(stops[0].callId, 'a1');
  assert.equal(stops[0].agentFile, '/agents/be.md');
  assert.equal(stops[0].transcriptPath, path.join('/t/-p', 's1', 'subagents', 'agent-a1.jsonl'));
});

test('izin dari subagent menyimpan agent peminta; dari orkestrator null; notifier tetap satu pesan per izin', async () => {
  const s = setup();
  await s.hook({ hook_event_name: 'SessionStart' });
  await s.hook({ hook_event_name: 'SubagentStart', agent_id: 'a1', agent_type: 'fullstack-dev:be' });
  const ac = new AbortController();
  const p1 = s.hook({ hook_event_name: 'PermissionRequest', tool_name: 'Bash', tool_input: { command: 'ls' }, agent_id: 'a1' }, ac.signal);
  const p2 = s.hook({ hook_event_name: 'PermissionRequest', tool_name: 'Bash', tool_input: { command: 'pwd' } }, ac.signal);
  const run = s.store.listRuns()[0];
  const ms = s.store.listMessages(run.id).filter((m) => m.kind === 'permission');
  assert.deepEqual(ms.map((m) => [m.tool!.summary, m.agent ?? null]).sort(), [['ls', 'be'], ['pwd', null]]);
  ac.abort(); await Promise.all([p1, p2]);
  assert.equal(s.store.listMessages(run.id).filter((m) => m.kind === 'permission').length, 2);
});

test('pertanyaan gerbang desain menyimpan design {dir,gate}; pertanyaan biasa tanpa design', () => {
  const { dir } = setup();
  const q = (header: string, question: string) => ({
    id: 'm', runId: 'r', kind: 'question' as const, text: question, createdAt: '', state: 'pending' as const, answer: null, answeredAt: null, sentOnResume: false, tool: null,
    questions: [{ header, question, multiSelect: false, options: [] }],
  });
  const hi = withAsker(q('Gerbang desain', 'Setujui hi-fi?\nEkspor: docs/desain/ekspor/hifi'), dir, 'ui-designer');
  assert.equal(hi.agent, 'ui-designer');
  assert.deepEqual(hi.design, { dir: 'docs/desain/ekspor/hifi', gate: 'hifi' });
  const lo = withAsker(q('Gerbang desain', 'Setujui lo-fi?\nEkspor: docs/desain/ekspor/lofi'), dir, null);
  assert.equal(lo.design?.gate, 'lofi');
  assert.equal(lo.agent, null);
  const plain = withAsker(q('Pilihan', 'Pakai React?'), dir, 'be');
  assert.equal(plain.design ?? null, null);
});

test('observeSkills tanpa ledger tidak melempar', () => {
  assert.doesNotThrow(() => observeSkills(undefined, { buildingId: 'b', projectDir: '/p', transcript: null }, { hook_event_name: 'SubagentStop', agent_id: 'a' }));
});
