// Logika murni klien: urutan daftar HP (UX 6.1) dan format angka.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { urutHp } from '../client/src/app/lib/urut-hp.js';
import { formatToken, formatUmur, umurDari } from '../client/src/app/lib/format.js';

const g = (id: string, o: Record<string, unknown> = {}) =>
  ({ id, waiting: 0, oldestWaitingAt: null, failed: false, workingFloors: 0, light: 'diam', meter: { status: 'normal' }, ...o }) as never;
const ids = (xs: { id: string }[]) => xs.map((x) => x.id);

test('urutHp: menunggu > gagal > boros > bekerja > diam > mati', () => {
  const hasil = urutHp([
    g('mati', { light: 'mati' }), g('diam'), g('kerja', { workingFloors: 2, light: 'aktif' }),
    g('boros', { meter: { status: 'boros' } }), g('gagal', { failed: true }), g('tunggu', { waiting: 1, oldestWaitingAt: '2026-11-28T10:00:00Z' }),
  ] as never[]);
  assert.deepEqual(ids(hasil as never), ['tunggu', 'gagal', 'boros', 'kerja', 'diam', 'mati']);
});

test('urutHp: antar gedung menunggu, yang terlama dulu', () => {
  const hasil = urutHp([
    g('baru', { waiting: 1, oldestWaitingAt: '2026-11-28T10:10:00Z' }), g('lama', { waiting: 3, oldestWaitingAt: '2026-11-28T09:00:00Z' }),
  ] as never[]);
  assert.deepEqual(ids(hasil as never), ['lama', 'baru']);
});

test('urutHp: tidak mengubah array asal dan stabil untuk yang setara', () => {
  const asal = [g('a'), g('b'), g('c')] as never[];
  assert.deepEqual(ids(urutHp(asal) as never), ['a', 'b', 'c']);
  assert.equal(asal.length, 3);
});

test('formatToken: jt dengan koma desimal, ribuan bertitik', () => {
  assert.equal(formatToken(2_040_000), '2,04 jt');
  assert.equal(formatToken(3_000_000), '3 jt');
  assert.equal(formatToken(123_456), '123.456');
  assert.equal(formatToken(0), '0');
});

test('formatUmur: mnt dan jam', () => {
  assert.equal(formatUmur(30_000), 'baru saja');
  assert.equal(formatUmur(12 * 60_000), '12 mnt');
  assert.equal(formatUmur(125 * 60_000), '2 j 5 mnt');
  assert.equal(formatUmur(120 * 60_000), '2 j');
});

test('umurDari: null untuk waktu kosong atau rusak', () => {
  const sekarang = Date.parse('2026-11-28T10:12:00Z');
  assert.equal(umurDari('2026-11-28T10:00:00Z', sekarang), '12 mnt');
  assert.equal(umurDari(null, sekarang), null);
  assert.equal(umurDari('bukan-tanggal', sekarang), null);
});
