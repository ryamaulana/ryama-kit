// Seam: Harness.startRun -> sesi berakhir -> token transkrip masuk Store (sesi, run, aktivitas, item). Lewat claude tiruan + fixture transkrip.
// Menangkap: baris sesi dibuat dan ditutup, token run = jumlah transkrip (bukan hanya giliran terakhir), agregasi per item; terlewat: format transkrip versi lain.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { setupHarness, tmpProject, waitFor } from './helpers.js';
import { projectId } from '../src/projects.js';

const fixture = path.resolve('test/fixtures/transcripts/-proj');
const ZERO = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 };

test('sesi berakhir: token transkrip tersimpan di sesi, run, aktivitas, dan item', async (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cc-usage-'));
  const h = await setupHarness({ transcriptRoot: root }); t.after(h.close);
  const { dir } = tmpProject();
  h.store.saveItem({ projectId: projectId(dir), itemKey: 'lp01-transkrip', milestoneId: null, title: 'x', agent: 'be', type: null, status: 'done', attempts: 1, origin: 'asli', fixOf: null, firstSeenAt: '2026-11-01T10:00:00Z', doneAt: null, doneBatchId: null, tokens: ZERO });
  const r = h.harness.startRun({ projectDir: dir, prompt: 'tes [ok]' });
  const id = r.sessionId!;
  fs.mkdirSync(path.join(root, 'p', id, 'subagents'), { recursive: true });
  fs.copyFileSync(path.join(fixture, 'sess1.jsonl'), path.join(root, 'p', `${id}.jsonl`));
  for (const n of fs.readdirSync(path.join(fixture, 'sess1', 'subagents'))) fs.copyFileSync(path.join(fixture, 'sess1', 'subagents', n), path.join(root, 'p', id, 'subagents', n));
  await waitFor(() => h.run(r.id).status === 'done', 8000, 'run selesai');

  const total = { input: 16, output: 92, cacheRead: 553, cacheWrite: 84 }; // dihitung tangan dari fixture (lihat transcripts.test.ts)
  assert.deepEqual(h.run(r.id).tokens, total);
  const s = h.store.getSession(id)!;
  assert.deepEqual([s.runId, s.end, s.modelUsed, !!s.endedAt], [r.id, 'normal', 'sonnet-5-5', true]);
  assert.deepEqual(s.tokens, total);
  const agent = h.store.listActivities(r.id).find((a) => a.itemKey === 'lp01-transkrip')!;
  assert.deepEqual(agent.tokens, { input: 10, output: 50, cacheRead: 450, cacheWrite: 60 });
  assert.deepEqual(h.store.listItems(projectId(dir))[0].tokens, agent.tokens);
});

test('tanpa transkrip: sesi tetap tercatat, token run tetap dari hasil claude', async (t) => {
  const h = await setupHarness({ transcriptRoot: fs.mkdtempSync(path.join(os.tmpdir(), 'cc-usage-')) }); t.after(h.close);
  const r = h.harness.startRun({ projectDir: tmpProject().dir, prompt: 'tes [ok]' });
  await waitFor(() => h.run(r.id).status === 'done', 8000, 'run selesai');
  assert.deepEqual(h.run(r.id).tokens, { input: 10, output: 5, cacheRead: 3, cacheWrite: 2 });
  assert.equal(h.store.getSession(r.sessionId!)!.end, 'normal');
});
