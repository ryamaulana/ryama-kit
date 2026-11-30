// Seam: DesktopSessions.handle(hookBody) + Store :memory: (listActivities dan subscribeAll untuk perubahan live).
// Menangkap: itemKey terisi dari alat pertama yang menyentuh .wt/<id>/ sebelum SubagentStop, perubahan live terkirim,
//   folder paket bukan item, ITEM di prompt menang. Terlewat: payload nyata Claude Code, pengiriman SSE ke browser.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DesktopSessions } from '../src/desktop.js';
import { Harness } from '../src/harness/index.js';
import { Store } from '../src/store/index.js';
import { FAKE, tmpProject } from './helpers.js';

async function setup(prompt?: string) {
  const { root, dir } = tmpProject('app');
  const store = new Store(':memory:');
  const harness = new Harness({ store, hookBaseUrl: 'http://127.0.0.1:1', bin: process.execPath, binArgs: [FAKE], maxRuns: 1 });
  const d = new DesktopSessions({ store, harness, workRoot: root });
  const hook = (b: Record<string, unknown>) => d.handle({ session_id: 'w1', cwd: fs.realpathSync(dir), ...b } as any);
  await hook({ hook_event_name: 'SessionStart' });
  await hook({ hook_event_name: 'SubagentStart', agent_id: 'a1', agent_type: 'fullstack-dev:be', ...(prompt ? { prompt } : {}) });
  const runId = store.listRuns()[0]!.id;
  const live: (string | null)[] = []; // dipotret saat dikirim: objek aktivitas bisa berubah sesudahnya
  store.subscribeAll((e) => { if (e.type === 'activity') live.push((e.data as { itemKey: string | null }).itemKey); });
  const tool = (tool_name: string, tool_input: Record<string, unknown>) =>
    hook({ hook_event_name: 'PreToolUse', agent_id: 'a1', tool_name, tool_input });
  return { tool, live, item: () => store.listActivities(runId)[0]!.itemKey };
}

const kasus: [string, string, Record<string, unknown>][] = [
  ['Write', 'ui-kota', { file_path: 'D:\\repo\\.wt\\ui-kota\\src\\a.ts' }],
  ['Read', 'be-login', { file_path: '/repo/.wt/be-login/src/a.ts' }],
  ['Grep', 'be-cari', { pattern: 'x', path: '/repo/.wt/be-cari/src' }],
  ['Bash', 'be-uji', { command: 'cd /d/repo/.wt/be-uji/plugins && npm test' }],
];
for (const [name, id, input] of kasus) {
  test(`${name} pertama di .wt/<id>/ mengisi itemKey dan mengirim perubahan live selagi agent bekerja`, async () => {
    const s = await setup();
    await s.tool(name, input);
    assert.equal(s.item(), id);
    assert.equal(s.live.at(-1), id);
  });
}

test('folder .wt/paket/ bukan item: id diambil dari alat berikutnya, lalu tidak berganti', async () => {
  const s = await setup();
  await s.tool('Read', { file_path: '/repo/.wt/paket/be-a.md' });
  assert.equal(s.item(), null);
  await s.tool('Edit', { file_path: '/repo/.wt/be-a/x.ts' });
  await s.tool('Read', { file_path: '/repo/.wt/be-lain/x.ts' });
  assert.equal(s.item(), 'be-a');
});

test('ITEM di prompt menang atas path worktree', async () => {
  const s = await setup('ITEM be-asli [be]');
  await s.tool('Read', { file_path: '/repo/.wt/be-lain/x.ts' });
  assert.equal(s.item(), 'be-asli');
});
