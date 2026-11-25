import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseFilters, withParams, apiQuery, buildMetrics, itemRows, drillLinks, milestoneSeries } from '../web/src/app/lib/kitHealth.js';
import { formatTokens } from '../web/src/app/lib/format.js';

test('saringan dibaca dari URL, nilai tak sah jatuh ke bawaan', () => {
  const f = parseFilters('?proyek=p1&rentang=7&urut=tokens&arah=asc&hal=3&drill=agents');
  assert.deepEqual([f.project, f.range, f.dir, f.page, f.drill], ['p1', '7', 'asc', 3, 'agents']);
  const bad = parseFilters('?rentang=9999&urut=x&hal=-2');
  assert.deepEqual([bad.range, bad.sort, bad.page], ['30', 'tokens', 1]);
});

test('withParams membuang bawaan dan mengembalikan ke halaman 1 saat saringan berubah', () => {
  assert.equal(withParams('?hal=4', { proyek: 'p1' }), '?proyek=p1');
  assert.equal(withParams('?proyek=p1&hal=4', { hal: 5 }), '?proyek=p1&hal=5');
  assert.equal(withParams('?rentang=7', { rentang: '30' }), '');
});

test('apiQuery: rentang N hari, project/team hanya bila dipilih', () => {
  const now = Date.parse('2026-11-09T00:00:00Z');
  const q = new URLSearchParams(apiQuery(parseFilters('?rentang=7&proyek=p1'), now, { page: '2' }));
  assert.equal(q.get('from'), '2026-11-02T00:00:00.000Z');
  assert.deepEqual([q.get('project'), q.get('team'), q.get('page')], ['p1', null, '2']);
});

test('enam angka berurutan; tanpa data = null, basis < 5 = teks kecil tanpa persen', () => {
  const kh = { metrics: [{ id: 'tokensPerItem', value: 1000, base: 3, previous: null, changePct: null, partial: false, flagged: false }], byAgent: [{ agent: 'be', tokens: 5, share: null, flagged: false }] };
  const m = buildMetrics(kh as never);
  assert.equal(m.length, 6);
  assert.equal(m[0]!.smallBase, 'dari 3 item');
  assert.equal(m[1]!.value, null);
  assert.equal(m[5]!.value, null);
  assert.equal(m[5]!.smallBase, 'data masih sedikit');
});

test('tabel item: retry = percobaan - 1; saringan teks pada halaman', () => {
  const res = { total: 60, items: [{ projectId: 'p', itemKey: 'kh01', runId: 'r', agents: ['be', 'fe'], tokens: 2000, durationMs: 1, attempts: 3, done: true }, { projectId: 'p', itemKey: 'zz9', runId: 'r', agents: ['qa'], tokens: 1, durationMs: 1, attempts: 1, done: true }] };
  const all = itemRows(res, (id) => `/proyek/${id}`, { origin: 'semua', query: '' });
  assert.equal(all.total, 60); assert.equal(all.rows[0]!.retry, 2); assert.equal(all.rows[0]!.href, '/proyek/p');
  const q = itemRows(res, () => null, { origin: 'semua', query: 'KH' });
  assert.equal(q.total, 1); assert.equal(q.rows[0]!.href, '#');
});

test('drill: tautan ke proyek run, ?pesan= untuk pesan, null bila proyek tak dikenal', () => {
  const d = { rows: [{ label: 'a', value: 30 * 60_000, runId: 'r1', messageId: 'm1' }, { label: 'b', value: 1, runId: 'r2' }] };
  const l = drillLinks('waitMs', d, (r) => (r === 'r1' ? 'p1' : null));
  assert.equal(l[0]!.href, '/proyek/p1?pesan=m1'); assert.equal(l[0]!.value, '30 mnt'); assert.equal(l[1]!.href, null);
});

test('angka batch dari API: token per milestone, revisi (persen/jumlah), melar, menunggu = ownerWaitMs', () => {
  const b = { previous: null, changePct: null, flagged: false, partial: false };
  const kh = { byAgent: [], metrics: [
    { id: 'tokensPerMilestone', value: 50_000, base: 2, ...b }, { id: 'ownerWaitMs', value: 120_000, base: 1, ...b }, { id: 'waitMs', value: 999, base: 1, ...b },
    { id: 'revisions', value: 12.5, base: 8, ...b }, { id: 'backlogGrowth', value: 2, base: 3, ...b, flagged: true },
  ] };
  const m = buildMetrics(kh as never);
  assert.equal(m[1]!.value, formatTokens(50_000)); assert.equal(m[2]!.value, '2 mnt');
  assert.equal(m[3]!.value, '12,5%'); assert.equal(m[4]!.value, '2 item'); assert.equal(m[4]!.flagged, true);
});

test('milestoneSeries: satu garis per jenis, titik di dalam rentang', () => {
  const kh = { tokensPerMilestone: [{ milestoneId: 'a', kind: 'UI', tokens: 10 }, { milestoneId: 'b', kind: 'BE', tokens: 20 }, { milestoneId: 'c', kind: 'UI', tokens: 30 }] };
  const s = milestoneSeries(kh as never, 0, 400);
  assert.deepEqual(s.map((x) => [x.kind, x.points.length]), [['ui', 2], ['be', 1]]);
  assert.ok(s.flatMap((x) => x.points).every((p) => p.date > 0 && p.date < 400));
  assert.deepEqual(milestoneSeries({ tokensPerMilestone: [] } as never, 0, 1), []);
});
