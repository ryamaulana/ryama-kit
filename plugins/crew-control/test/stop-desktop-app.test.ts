// Seam: createApp penuh: POST /hook/desktop (sesi terminal) lalu POST /api/buildings/:id/stop.
// Menangkap: DesktopSessions yang tidak terdaftar di Conductor.stops (202 stopping padahal run tetap running).
// Terlewat: Claude Code asli yang membaca continue=false.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/server.js';
import { Harness } from '../src/harness/index.js';
import { Store } from '../src/store/index.js';
import { projectId } from '../src/projects.js';
import { FAKE, tmpProject } from './helpers.js';

test('Hentikan sesi terminal: run berhenti dan hook berikutnya dijawab continue=false', async (t) => {
  const { root, dir } = tmpProject('menara');
  const store = new Store(':memory:');
  const harness = new Harness({ store, hookBaseUrl: 'http://127.0.0.1:1', bin: process.execPath, binArgs: [FAKE], maxRuns: 1 });
  const app = createApp({ store, harness, workRoot: root, maxRuns: 1 });
  t.after(async () => { harness.shutdown(); await app.close(); });
  const post = (url: string, payload: object) => app.inject({ method: 'POST', url, payload, headers: { 'content-type': 'application/json', 'x-crew-hook': '1' } });
  const hook = async (hook_event_name: string, extra: object = {}) => {
    const r = await post('/hook/desktop', { session_id: 'sess-terminal', hook_event_name, cwd: dir, ...extra });
    assert.equal(r.statusCode, 200, r.body);
    return r.json();
  };
  const tool = { tool_name: 'Read', tool_input: { file_path: 'a.ts' } };

  await hook('SessionStart');
  await hook('PreToolUse', tool);
  const { run } = store.listActiveRuns()[0]!;
  assert.equal(run.origin, 'desktop');

  const r = await post(`/api/buildings/${projectId(dir)}/stop`, {});
  assert.equal(r.statusCode, 202, r.body);
  assert.notEqual(store.getRun(run.id)!.status, 'running');
  assert.equal(store.getRun(run.id)!.status, 'stopped');
  assert.equal((await hook('PreToolUse', tool)).continue, false);
  assert.equal(store.getRun(run.id)!.status, 'stopped');
});
