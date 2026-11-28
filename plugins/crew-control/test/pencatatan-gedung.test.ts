// Seam: DesktopSessions.handle(hookBody) + Store :memory: + StopRegistry (antarmuka publik, tanpa HTTP).
// Menangkap: gedung dari SessionStart (satu folder = satu gedung, plot sekali, hidden_at kosong), item per pemanggilan agent,
//   kenaikan kind ke fullstack, hook sesudah stop dijawab continue:false lewat registry. Terlewat: payload nyata Claude Code, persistensi transcript_path/agent_type (butuh store).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { StopRegistry } from '../src/conductor/stop.js';
import { DesktopSessions } from '../src/desktop.js';
import { Harness } from '../src/harness/index.js';
import { projectId } from '../src/projects.js';
import { Store } from '../src/store/index.js';
import { FAKE, tmpProject } from './helpers.js';

function setup() {
  const { root, dir } = tmpProject('app');
  const store = new Store(':memory:');
  const harness = new Harness({ store, hookBaseUrl: 'http://127.0.0.1:1', bin: process.execPath, binArgs: [FAKE], maxRuns: 1 });
  const stops = new StopRegistry();
  const d = new DesktopSessions({ store, harness, workRoot: root, stops });
  const mk = (n: string) => { const p = path.join(root, n); fs.mkdirSync(p, { recursive: true }); return fs.realpathSync(p); };
  return { root, dir: fs.realpathSync(dir), store, d, stops, mk, hook: (b: Record<string, unknown>) => d.handle(b as any) };
}

test('SessionStart: gedung dibuat sekali per folder nyata, plot sekali, hidden_at dikosongkan', async () => {
  const s = setup();
  const a = s.dir, b = s.mk('lain');
  await s.hook({ session_id: 's1', hook_event_name: 'SessionStart', cwd: a });
  await s.hook({ session_id: 's2', hook_event_name: 'SessionStart', cwd: a });
  assert.equal(s.store.listProjects().length, 1);
  const id = projectId(a);
  assert.deepEqual(s.store.projectCity(id), { kind: 'lobi', plot: 1, hiddenAt: null });
  await s.hook({ session_id: 's3', hook_event_name: 'SessionStart', cwd: b });
  assert.equal(s.store.projectCity(projectId(b))!.plot, 2);
  s.store.hideProject(id, '2026-11-01T00:00:00Z');
  await s.hook({ session_id: 's1', hook_event_name: 'SessionStart', cwd: a }); // sesi lama dimulai lagi
  assert.deepEqual(s.store.projectCity(id), { kind: 'lobi', plot: 1, hiddenAt: null });
});

test('SessionStart di luar CREW_WORK_ROOT tidak membuat gedung', async () => {
  const s = setup();
  const out = fs.realpathSync(fs.mkdtempSync(path.join(path.dirname(s.root), 'luar-')));
  await s.hook({ session_id: 'o1', hook_event_name: 'SessionStart', cwd: out });
  assert.equal(s.store.listProjects().length, 0);
});

test('SubagentStart: item dari ITEM/.wt atau null, kind naik ke fullstack hanya untuk agent tim', async () => {
  const s = setup();
  await s.hook({ session_id: 'a1', hook_event_name: 'SessionStart', cwd: s.dir });
  const id = projectId(s.dir);
  const start = (agent_id: string, agent_type: string, prompt?: string) =>
    s.hook({ session_id: 'a1', hook_event_name: 'SubagentStart', agent_id, agent_type, ...(prompt ? { prompt } : {}) });
  await start('x1', 'Explore', 'cari sesuatu');
  assert.equal(s.store.projectCity(id)!.kind, 'lobi');
  await start('x2', 'fullstack-dev:be', 'ITEM be-login [be]\nkerjakan');
  await start('x3', 'ui-designer-kit:ui-designer', ['Folder kerja: D:', 'r', '.wt', 'ui-kota', 'plugins'].join(String.fromCharCode(92)));
  const acts = s.store.listActivities(s.store.listRuns()[0]!.id);
  assert.deepEqual(acts.map((a) => [a.agent, a.itemKey]), [['Explore', null], ['be', 'be-login'], ['ui-designer', 'ui-kota']]);
  assert.equal(s.store.projectCity(id)!.kind, 'fullstack');
  await s.hook({ session_id: 'a2', hook_event_name: 'SessionStart', cwd: s.dir });
  assert.equal(s.store.projectCity(id)!.kind, 'fullstack'); // tidak turun lagi
});

test('stop lewat registry: hook berikutnya dijawab continue:false', async () => {
  const s = setup();
  await s.hook({ session_id: 'k1', hook_event_name: 'SessionStart', cwd: s.dir });
  const run = s.store.listRuns()[0]!;
  assert.equal(s.stops.stop(run.id)!.status, 'stopped');
  assert.deepEqual(await s.hook({ session_id: 'k1', hook_event_name: 'PostToolUse', tool_name: 'Bash' }), { continue: false, stopReason: 'Dihentikan dari Crew Control' });
});

test('SubagentStart menyimpan transcriptPath dan agentType (dibaca ulang dari store); tanpa keduanya null', async () => {
  const s = setup();
  await s.hook({ session_id: 't1', hook_event_name: 'SessionStart', cwd: s.dir });
  await s.hook({ session_id: 't1', hook_event_name: 'SubagentStart', agent_id: 'y1', agent_type: 'fullstack-dev:be', transcript_path: '/tmp/t1.jsonl', prompt: 'ITEM be-x [be]' });
  await s.hook({ session_id: 't1', hook_event_name: 'SubagentStart', agent_id: 'y2' });
  const acts = s.store.listActivities(s.store.listRuns()[0]!.id);
  assert.deepEqual(acts.map((a) => [a.agent, a.agentType, a.transcriptPath]), [['be', 'fullstack-dev:be', '/tmp/t1.jsonl'], ['general-purpose', null, '/tmp/t1.jsonl']]);
});

test('SessionStart sesi baru pada gedung tersembunyi memunculkannya lagi', async () => {
  const s = setup();
  await s.hook({ session_id: 'h1', hook_event_name: 'SessionStart', cwd: s.dir });
  const id = projectId(s.dir);
  s.store.hideProject(id, '2026-11-01T00:00:00Z');
  assert.notEqual(s.store.projectCity(id)!.hiddenAt, null);
  await s.hook({ session_id: 'h2', hook_event_name: 'SessionStart', cwd: s.dir });
  assert.equal(s.store.projectCity(id)!.hiddenAt, null);
});
