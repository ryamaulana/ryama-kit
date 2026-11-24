import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseHistoryFilters, historySearch, runsQuery, runHref, toHistoryRow, compareHref, KIND } from '../web/src/app/lib/history.js';

test('saringan dibaca dari URL; status tak dikenal jatuh ke semua; URL bersih tanpa bawaan', () => {
  assert.deepEqual(parseHistoryFilters('?proyek=p1&status=failed&q=login'), { project: 'p1', status: 'failed', query: 'login' });
  assert.equal(parseHistoryFilters('?status=ngawur').status, 'semua');
  assert.equal(historySearch({ project: 'semua', status: 'semua', query: ' ' }), '');
  assert.equal(historySearch({ project: 'p1', status: 'done', query: 'a b' }), '?proyek=p1&status=done&q=a+b');
});

test('runsQuery meneruskan saringan dan kursor ke GET /api/runs', () => {
  const q = new URLSearchParams(runsQuery({ project: 'p1', status: 'done', query: ' x ' }, '2026-11-01T00:00:00.000Z~r1'));
  assert.deepEqual([q.get('project'), q.get('status'), q.get('q'), q.get('cursor')], ['p1', 'done', 'x', '2026-11-01T00:00:00.000Z~r1']);
  assert.equal(new URLSearchParams(runsQuery({ project: 'semua', status: 'semua', query: '' })).has('project'), false);
});

test('klik baris: hanya run terakhir proyek berstatus Selesai membuka Layar proyek', () => {
  const r = { id: 'r2', status: 'done' as const, projectId: 'p1' };
  assert.equal(runHref(r, 'r2'), '/proyek/p1');
  assert.equal(runHref(r, 'r9'), '/riwayat/r2');
  assert.equal(runHref({ ...r, status: 'failed' }, 'r2'), '/riwayat/r2');
});

test('run selesai tidak pernah berlabel Jalan; butuh kamu, siap review, jeda limit dipetakan', () => {
  assert.equal(KIND.done, 'done');
  assert.equal(KIND.running, 'running');
  assert.deepEqual([KIND.needs_owner, KIND.ready_review, KIND.limit_paused], ['waiting', 'review', 'limit']);
});

test('baris: token total tanpa cache baca, proyek per segmen, tanpa data = tanda strip', () => {
  const run = { id: 'r1', projectId: 'p1', projectName: 'toconnect', title: 'Lanjut backlog', prompt: 'x', model: null, status: 'done', startedAt: '2026-11-04T03:00:00.000Z', durationMs: 125000,
    tokens: { input: 1000, output: 500, cacheRead: 99999, cacheWrite: 500 }, milestone: { id: 'm', name: 'UI', done: 2, total: 3 } } as never;
  const row = toHistoryRow(run, { relPath: 'clients/toconnect', latestRunId: 'r1' });
  assert.deepEqual([row.project, row.duration, row.model, row.href], [['clients', 'toconnect'], '2 mnt 5 dtk', '—', '/proyek/p1']);
  assert.match(row.tokensExact!, /^2[.\s ]?000$/);
  assert.deepEqual(row.milestone, { name: 'UI', done: 2, total: 3 });
  const bare = toHistoryRow({ ...(run as object), tokens: null, durationMs: null } as never, undefined);
  assert.deepEqual([bare.tokens, bare.duration, bare.project], ['—', '—', ['toconnect']]);
});

test('Banding: A = run lebih lama; dua centangan menghasilkan a dan b', () => {
  assert.equal(compareHref(['new', 'old'], { old: '2026-11-01', new: '2026-11-05' }), '/riwayat/banding?a=old&b=new');
  assert.equal(compareHref(['x'], {}), '/riwayat/banding?a=x');
});
