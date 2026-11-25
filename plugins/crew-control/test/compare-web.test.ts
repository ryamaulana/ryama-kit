import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCompareIds, diffText, toMetrics, differsOf, isLive } from '../web/src/app/lib/compare.js';

const stats = (o: Record<string, unknown>) => ({ runId: 'x', title: 't', tokens: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 }, durationMs: 0, itemsDone: 0, tokensPerItem: null, ownerWaitMs: 0, batches: 0, ...o }) as never;

test('a dan b dari URL; kosong, satu, atau sama = tidak valid', () => {
  assert.deepEqual(parseCompareIds('?a=r1&b=r2'), { a: 'r1', b: 'r2' });
  for (const s of ['', '?a=r1', '?b=r2', '?a=r1&b=r1', '?a=&b=r2']) assert.equal(parseCompareIds(s), null);
});

test('selisih B - A: tanda, persen dibulatkan, A=0 tanpa persen, nol, null', () => {
  const f = (n: number) => `${n}`;
  assert.equal(diffText(100, 143, f), '+43 (+43%)');
  assert.equal(diffText(412, 156, f), '-256 (-62%)');
  assert.equal(diffText(0, 5, f), '+5');
  assert.equal(diffText(7, 7, f), '0');
  assert.equal(diffText(null, 7, f), null);
  assert.equal(diffText(10, 20, f, false), '+10');
});

test('metrik: total = masuk + keluar + cache tulis (cache baca terpisah); selisih B - A; item tanpa persen', () => {
  const a = stats({ tokens: { input: 40000, output: 20000, cacheRead: 2310000, cacheWrite: 352000 }, durationMs: 8040000, itemsDone: 24, batches: 5 });
  const b = stats({ tokens: { input: 17000, output: 8000, cacheRead: 740000, cacheWrite: 131000 }, durationMs: 3780000, itemsDone: 9, batches: 2 });
  const m = Object.fromEntries(toMetrics(a, b).map((x) => [x.id, x]));
  assert.equal(m.total.total, true);
  assert.equal(m.total.diff, '-256 rb (-62%)'.replace(/ /g, ' '));
  assert.equal(m.cacheRead.note, 'tidak masuk total');
  assert.equal(m.items.diff, '-15');
  assert.equal(m.batches.diff, '-3');
  assert.equal(m.duration.diff, '-1 j 11 mnt');
  assert.equal(m.perItem.a, null);
  assert.equal(m.perItem.diff, null);
});

test('tidak setara: bidang yang beda mengikuti alasan server; setara = kosong', () => {
  assert.deepEqual(differsOf({ comparable: true, reason: null }), []);
  assert.deepEqual(differsOf({ comparable: false, reason: 'Beda tim: angka tidak setara.' }), ['team']);
  assert.deepEqual(differsOf({ comparable: false, reason: 'Beda tim dan perintah: angka tidak setara.' }), ['team', 'command']);
});

test('data tak tercatat: token/item/batch null jadi null (tampil "-"), bukan 0; selisih ikut null', () => {
  const a = stats({ tokens: null, itemsDone: null, batches: null, durationMs: null });
  const b = stats({ itemsDone: 6, batches: 2 });
  const m = Object.fromEntries(toMetrics(a, b).map((x) => [x.id, x]));
  for (const id of ['input', 'total', 'duration', 'items', 'batches']) { assert.equal(m[id].a, null, id); assert.equal(m[id].diff, null, id); }
  assert.equal(m.items.b, '6');
});

test('run belum selesai ditandai untuk label "Masih jalan"', () => {
  for (const s of ['running', 'needs_owner', 'paused', 'limit_paused', 'ready_review'] as const) assert.equal(isLive(s), true, s);
  for (const s of ['done', 'failed', 'stopped', 'disconnected'] as const) assert.equal(isLive(s), false, s);
});
