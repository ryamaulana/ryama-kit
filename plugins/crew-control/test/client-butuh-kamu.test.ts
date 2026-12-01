// Logika murni jawab: pemetaan pilihan layar ke badan jawaban strict (AnswerWaiting) dan item API -> item laci.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AnswerWaiting } from '../src/contract/index.js';
import { bentukJawaban, keItemLaci, urlGambar } from '../client/src/app/lib/jawab.js';

const izin = { kind: 'izin' as const };
const keputusan = { kind: 'keputusan' as const, questions: [{ question: 'Pilih penyimpanan?', header: null, multiSelect: false, options: [{ label: 'SQLite', description: null }] }] };
const desain = { kind: 'desain' as const };

test('izin: Izinkan -> allow, Tolak -> deny, lolos skema strict', () => {
  for (const [aksi, decision] of [['izinkan', 'allow'], ['tolak', 'deny']] as const) {
    const b = bentukJawaban(izin, aksi);
    assert.deepEqual(b, { kind: 'izin', decision });
    assert.ok(AnswerWaiting.safeParse(b).success);
  }
});

test('keputusan: opsi terpilih dipetakan ke teks pertanyaan; tanpa pilihan -> tidak dikirim', () => {
  const b = bentukJawaban(keputusan, 'kirim', 'SQLite');
  assert.deepEqual(b, { kind: 'keputusan', answers: { 'Pilih penyimpanan?': 'SQLite' } });
  assert.ok(AnswerWaiting.safeParse(b).success);
  assert.equal(bentukJawaban(keputusan, 'kirim', undefined), null);
});

test('desain: Setuju tanpa catatan; Ubah wajib catatan (dipangkas)', () => {
  assert.deepEqual(bentukJawaban(desain, 'setuju'), { kind: 'desain', verdict: 'setuju' });
  assert.deepEqual(bentukJawaban(desain, 'ubah', '  rapatkan jarak  '), { kind: 'desain', verdict: 'ubah', note: 'rapatkan jarak' });
  assert.equal(bentukJawaban(desain, 'ubah', '   '), null);
});

test('aksi tidak cocok dengan jenis -> null (tidak ada badan liar)', () => {
  assert.equal(bentukJawaban(izin, 'setuju'), null);
  assert.equal(bentukJawaban(desain, 'izinkan'), null);
  assert.equal(bentukJawaban(izin, 'tutup'), null);
});

test('keItemLaci: izin, desain (PNG dari /images/:n), kedaluwarsa', () => {
  const dasar = { id: 'a b', buildingId: 'g', buildingName: 'kebun-data', runId: 'r', floor: 'be', createdAt: '2026-01-01T00:00:00Z' };
  const t0 = Date.parse('2026-01-01T00:08:00Z');
  const i = keItemLaci({ ...dasar, kind: 'izin', state: 'menunggu', permission: { tool: 'Write', summary: 'src/a.ts', why: '', canAlways: false } }, undefined, t0);
  assert.equal(i.sumber, 'kebun-data · be');
  assert.equal(i.waktu, '8 mnt lalu');
  assert.equal(i.perintah, 'src/a.ts');
  const d = keItemLaci({ ...dasar, kind: 'desain', state: 'menunggu', design: { gate: 'lofi', question: 'Setuju?', images: [{ n: 2, name: 'kota.png' }] } }, 'memuat', t0);
  assert.equal(d.gambar?.[0].src, '/api/waiting/a%20b/images/2');
  assert.equal(d.gambar?.[0].src, urlGambar('a b', 2));
  assert.equal(d.status, 'memuat');
  assert.equal(keItemLaci({ ...dasar, kind: 'izin', state: 'kedaluwarsa' }, 'galat', t0).status, 'kedaluwarsa');
});
