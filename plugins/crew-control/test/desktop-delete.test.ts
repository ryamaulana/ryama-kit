// Seam: POST /hook/desktop + DELETE /api/runs/:id lewat app.inject (HTTP, Store :memory:).
// Menangkap: hook setelah DELETE run desktop hidup tidak 500 (sesi dibuang, run baru), tahanan dilepas {}, items.done_batch_id tidak menggantung.
// Terlewat: perilaku nyata aplikasi desktop dan balapan DELETE yang tepat di tengah satu hook.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Harness } from '../src/harness/index.js';
import { createApp } from '../src/server.js';
import { Store } from '../src/store/index.js';
import { tmpProject } from './helpers.js';

const ZERO = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 };

function setup() {
  const { root, dir } = tmpProject('app');
  const store = new Store(':memory:');
  const harness = new Harness({ store, hookBaseUrl: 'http://127.0.0.1:1' });
  const app = createApp({ store, harness, workRoot: root, maxRuns: 1 });
  const hook = (body: Record<string, unknown>) => app.inject({
    method: 'POST', url: '/hook/desktop', remoteAddress: '127.0.0.1',
    headers: { host: '127.0.0.1:4780', 'content-type': 'application/json', 'x-crew-hook': '1' },
    payload: JSON.stringify({ cwd: dir, ...body }),
  });
  const del = (id: string) => app.inject({ method: 'DELETE', url: `/api/runs/${id}`, headers: { host: '127.0.0.1:4780', 'content-type': 'application/json' }, payload: '{}' });
  return { store, hook, del, dir, close: async () => { harness.shutdown(); await app.close(); } };
}

test('hook setelah DELETE run desktop done: 200, run baru dibuat, tanpa TypeError', async (t) => {
  const s = setup(); t.after(s.close);
  assert.equal((await s.hook({ session_id: 'd1', hook_event_name: 'SessionStart' })).statusCode, 200);
  assert.equal((await s.hook({ session_id: 'd1', hook_event_name: 'Stop' })).statusCode, 200);
  const old = s.store.listRuns()[0]!;
  assert.equal(old.status, 'done');
  assert.equal((await s.del(old.id)).statusCode, 204);
  assert.equal(s.store.listRuns().length, 0);
  for (const ev of ['PreToolUse', 'Stop', 'SessionEnd']) {
    const r = await s.hook({ session_id: 'd1', hook_event_name: ev, tool_name: 'Read', tool_input: {} });
    assert.equal(r.statusCode, 200, ev);
  }
  // SessionEnd tanpa sesi tidak membuat run; PreToolUse pertama membuatnya.
  const runs = s.store.listRuns();
  assert.equal(runs.length, 1);
  assert.notEqual(runs[0]!.id, old.id);
});

test('tahanan izin dilepas {} bila run terhapus, slot kembali', async (t) => {
  const s = setup(); t.after(s.close);
  await s.hook({ session_id: 'd2', hook_event_name: 'SessionStart' });
  const held = s.hook({ session_id: 'd2', hook_event_name: 'PermissionRequest', tool_name: 'Bash', tool_input: { command: 'ls' } });
  while (!s.store.listRuns().some((r) => r.pending === 1)) await new Promise((r) => setTimeout(r, 5));
  const run = s.store.listRuns()[0]!;
  s.store.deleteRun(run.id); // jalur kasus tepi: run terhapus saat tahanan masih ada
  const r = await s.hook({ session_id: 'd2', hook_event_name: 'PreToolUse', tool_name: 'Read', tool_input: {} });
  assert.equal(r.statusCode, 200);
  const h = await held;
  assert.equal(h.statusCode, 200);
  assert.deepEqual(h.json(), {});
});

test('deleteRun melepas done_batch_id item yang menunjuk batch run itu', async (t) => {
  const s = setup(); t.after(s.close);
  await s.hook({ session_id: 'd3', hook_event_name: 'SessionStart' });
  await s.hook({ session_id: 'd3', hook_event_name: 'Stop' });
  const run = s.store.listRuns()[0]!;
  s.store.saveBatch({ id: 'b-x', runId: run.id, milestoneId: null, number: 1, sessionId: null, itemKeys: ['i1'], commitHash: null, commitError: null, startedAt: run.startedAt, endedAt: run.startedAt, tokens: ZERO, result: null });
  s.store.saveItem({ projectId: 'p-x', itemKey: 'i1', milestoneId: null, title: 'T', agent: 'be', type: 'be', status: 'done', attempts: 1, origin: 'asli', fixOf: null, firstSeenAt: run.startedAt, doneAt: run.startedAt, doneBatchId: 'b-x', tokens: ZERO });
  assert.equal((await s.del(run.id)).statusCode, 204);
  const item = s.store.listItems('p-x')[0]!;
  assert.equal(item.doneBatchId, null);
  assert.equal(item.status, 'done');
});
