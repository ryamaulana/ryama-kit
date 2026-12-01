// F6: semua pertanyaan/multi-pilih/PNG bisa dijawab dan dilihat; kartu izin utuh; tautan notifikasi.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { registerHooks } from 'node:module';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { AnswerWaiting, type WaitingItem } from '../src/contract/index.js';
import { bentukJawaban, idDariHash, jawabanLengkap, keItemLaci } from '../client/src/app/lib/jawab.js';

registerHooks({ load: (url, ctx, next) => (url.endsWith('.css') ? { format: 'module', source: '', shortCircuit: true } : next(url, ctx)) });
// Jalur lewat variabel: tsc root tidak ikut memeriksa komponen client (sudah dicek `tsc -p client`).
// tsx mengubah JSX komponen client ke React.createElement klasik (di luar include tsconfig root).
Object.assign(globalThis, { React });
const muat = (p: string) => import(p);

const dasar = { id: 'm-1', buildingId: 'g', buildingName: 'kebun-data', runId: 'r', floor: 'be', createdAt: '2026-01-01T00:00:00Z', state: 'menunggu' as const };
const q = (question: string, multiSelect: boolean, ...l: string[]) => ({ question, header: null, multiSelect, options: l.map((label) => ({ label, description: null })) });
const dua: WaitingItem = { ...dasar, kind: 'keputusan', questions: [q('Basis data apa?', false, 'SQLite', 'Postgres'), q('Fitur mana?', true, 'Ekspor', 'Impor', 'Cari')] };
const desain: WaitingItem = {
  ...dasar, kind: 'desain', questions: [q('Gerbang desain lo-fi?', false, 'Setuju', 'Ubah')],
  design: { gate: 'lofi', question: 'Gerbang desain lo-fi?', images: [{ n: 0, name: '01-kota.png' }, { n: 1, name: '02-gedung.png' }] },
};
const perintah = 'Perintah: echo satu\n  rm -rf <dua> & selesai\nIsi:\n    baris berspasi';
const izin: WaitingItem = { ...dasar, kind: 'izin', permission: { tool: 'Bash', summary: perintah, why: '', canAlways: false } };

async function kartu(w: WaitingItem) {
  const { ItemButuhKamu } = await muat('../client/src/ui/parts/ItemButuhKamu.js');
  const { id: _i, gedung: _g, ...p } = keItemLaci(w);
  return renderToStaticMarkup(React.createElement(ItemButuhKamu, p));
}
const hitung = (html: string, re: RegExp) => html.match(re)?.length ?? 0;

test('Kirim hanya bila semua pertanyaan terisi; multiSelect mengirim semua pilihan', () => {
  const soal = keItemLaci(dua).soal!;
  assert.equal(jawabanLengkap(soal, []), null);
  assert.equal(jawabanLengkap(soal, [['SQLite']]), null);
  assert.equal(jawabanLengkap(soal, [['SQLite'], []]), null);
  const j = jawabanLengkap(soal, [['SQLite'], ['Ekspor', 'Impor']]);
  assert.deepEqual(j, { 'Basis data apa?': 'SQLite', 'Fitur mana?': ['Ekspor', 'Impor'] });
  const badan = bentukJawaban(dua, 'kirim', JSON.stringify(j));
  assert.deepEqual(badan, { kind: 'keputusan', answers: j });
  assert.ok(AnswerWaiting.safeParse(badan).success);
});

test('jawaban yang tidak lengkap tidak pernah dikirim', () => {
  assert.equal(bentukJawaban(dua, 'kirim', JSON.stringify({ 'Basis data apa?': 'SQLite' })), null);
  assert.equal(bentukJawaban(dua, 'kirim', JSON.stringify({ 'Basis data apa?': 'SQLite', 'Fitur mana?': [] })), null);
  assert.equal(bentukJawaban(dua, 'kirim', 'SQLite'), null);
});

test('kartu menampilkan semua pertanyaan: radio untuk tunggal, centang untuk multi, Kirim nonaktif', async () => {
  const html = await kartu(dua);
  for (const t of ['Basis data apa?', 'Fitur mana?', 'SQLite', 'Postgres', 'Ekspor', 'Impor', 'Cari']) assert.ok(html.includes(t), t);
  assert.equal(hitung(html, /type="radio"/g), 2);
  assert.equal(hitung(html, /type="checkbox"/g), 3);
  assert.match(html, /<button[^>]*disabled=""[^>]*>Kirim</);
});

test('desain: semua PNG tampil dan hanya satu pilihan Setuju/Ubah', async () => {
  const html = await kartu(desain);
  for (const n of [0, 1]) assert.ok(html.includes(`src="/api/waiting/m-1/images/${n}"`), `gambar ${n}`);
  for (const nama of ['01-kota.png', '02-gedung.png']) assert.ok(html.includes(`Perbesar ${nama}`), nama);
  assert.equal(hitung(html, /<input/g), 0);
  assert.equal(hitung(html, />Setuju</g), 1);
  assert.equal(hitung(html, />Ubah</g), 1);
});

test('izin: teks utuh (baris dan spasi), sebagai teks biasa, wadah bisa difokus untuk digulir', async () => {
  const html = await kartu(izin);
  const m = /<code class="butuh__kode"([^>]*)>([\s\S]*?)<\/code>/.exec(html)!;
  assert.match(m[1], /tabindex="0"/);
  assert.equal(m[2], 'Perintah: echo satu\n  rm -rf &lt;dua&gt; &amp; selesai\nIsi:\n    baris berspasi');
});

test('.butuh__kode: baris baru dipertahankan, tinggi dibatasi, gulir sendiri', () => {
  const css = fs.readFileSync(new URL('../client/src/ui/styles/parts-khusus.css', import.meta.url), 'utf8');
  const aturan = [...css.matchAll(/^\.butuh__kode\s*\{([^}]*)\}/gm)].map((m) => m[1]).join(';');
  assert.match(aturan, /white-space:\s*pre-wrap/);
  assert.match(aturan, /max-height:\s*[^;]+/);
  assert.match(aturan, /overflow:\s*auto/);
});

test('tiap kartu di Butuh kamu punya anchor ber-id item menunggu, juga yang kedaluwarsa', async () => {
  const { ButuhKamuScreen } = await muat('../client/src/ui/screens/ButuhKamu/ButuhKamuScreen.js');
  const item = [keItemLaci(dua), keItemLaci({ ...izin, id: 'm-2', state: 'kedaluwarsa' })];
  const html = renderToStaticMarkup(React.createElement(ButuhKamuScreen, { item, onJawab: () => {}, tawarNotifikasi: false }));
  assert.match(html, /<li id="m-1"/);
  assert.match(html, /<li id="m-2"/);
});

test('idDariHash: id dari /tunggu#<id>; kosong atau rusak = null tanpa galat', () => {
  assert.equal(idDariHash('#m-1'), 'm-1');
  assert.equal(idDariHash('#a%20b'), 'a b');
  assert.equal(idDariHash(''), null);
  assert.equal(idDariHash('#%E0%A4%A'), null);
});
