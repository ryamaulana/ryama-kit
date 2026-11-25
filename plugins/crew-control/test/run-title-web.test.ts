// Judul run seragam di Riwayat, Run lama, dan Banding (PRD F12, FIX 2).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runTitle } from '../web/src/app/lib/runTitle.js';
import { runTitle as archiveTitle } from '../web/src/app/lib/archiveRun.js';
import { toHistoryRow } from '../web/src/app/lib/history.js';
import { toCompareRun } from '../web/src/app/lib/compare.js';

const run = (o: object = {}) => ({ id: 'r', projectId: 'p', projectName: 'p', status: 'done', startedAt: '2026-01-01T00:00:00.000Z', durationMs: 1, tokens: null, model: null, milestone: null, prompt: '/fullstack-dev:run', title: 'Lanjut backlog', ...o }) as never;

test('run yang sama berjudul sama di Riwayat, Banding, dan Run lama', () => {
  const r = run();
  assert.equal(toHistoryRow(r, undefined).title, 'Lanjut backlog');
  assert.equal(toCompareRun(r, undefined, 'T', 'c').title, 'Lanjut backlog');
  assert.equal(archiveTitle(r), 'Lanjut backlog');
});

test('tanpa judul jatuh ke prompt, dipotong 80 huruf, sama di semua layar', () => {
  const r = run({ title: '  ', prompt: 'x'.repeat(100) });
  const want = 'x'.repeat(80);
  assert.equal(runTitle(r), want);
  assert.equal(toHistoryRow(r, undefined).title, want);
  assert.equal(toCompareRun(r, undefined, 'T', 'c').title, want);
});
