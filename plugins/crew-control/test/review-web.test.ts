import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fixesBody, statusOf, summaryOf, toReviewItems } from '../web/src/app/lib/review.js';

const ev = (id: string, path = 'docs/bukti/a/x.png') => ({ id, itemKey: 'a', kind: 'image', path, caption: 'cap', size: 1, present: true });
const it = (id: string, evidence: unknown[], noEvidence = false) => ({ item: { id, title: id, status: 'done', agent: 'fe', origin: 'asli', fixOf: null }, isFix: false, notes: [], evidence, noEvidence });
const r: any = {
  milestone: { status: 'ready_review', acceptedAt: null, reviewRound: 0, name: 'M' },
  items: [it('a', [ev('e1')]), it('b', [], true), it('c', [ev('e3', 'p/hilang.png')])],
  batches: [{ id: 'b1', number: 1, commitHash: 'abcdef123456', itemKeys: ['a', 'b'] }],
  summary: { items: 3, noEvidence: 1, missing: 1, tokens: 1500, durationMs: 60000, commits: 1, files: 4, previous: null },
};

test('item tanpa bukti dan bukti hilang tampil di kartu dan di ringkasan', () => {
  const { batches } = toReviewItems(r, new Map([['e1', { kind: 'image', src: 's', alt: 'a' } as any]]));
  assert.equal(batches[0]!.items[1]!.evidence.kind, 'none');
  assert.deepEqual(batches[1]!.items[0]!.evidence, { kind: 'missing', path: 'p/hilang.png' });
  assert.match(summaryOf(r).rest, /^1 tanpa bukti · 1 berkas hilang/);
  assert.equal(batches[0]!.commit, 'abcdef1');
});

test('catatan kosong tidak dikirim; status dari milestone atau hasil kirim', () => {
  assert.deepEqual(fixesBody({ a: ' ganti warna ', b: '  ' }).notes, [{ itemId: 'a', note: 'ganti warna' }]);
  assert.equal(statusOf(r, null), 'ready');
  assert.equal(statusOf(r, 'sent'), 'sent');
  assert.equal(statusOf({ milestone: { status: 'accepted' } } as any, null), 'approved');
});
