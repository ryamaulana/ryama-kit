// Tabel per fase Laporan energi: semua kolom F5 tampil, nilai kosong jadi "tanpa data".
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { register } from 'node:module';
import type { FaseLaporan } from '../client/src/ui/screens/LaporanEnergi/contoh.js';

// tsx memakai tsconfig root yang tidak mencakup client/, jadi JSX di sana jadi React.createElement klasik.
Object.assign(globalThis, { React });
// Node tidak memuat .css (Vite yang menangani): ganti dengan modul kosong sebelum komponen diimpor.
register('data:text/javascript,' + encodeURIComponent("export async function load(u,c,n){return u.endsWith('.css')?{format:'module',source:'',shortCircuit:true}:n(u,c)}"));
const { BatangFase } = await import('../client/src/ui/screens/LaporanEnergi/BatangFase.js');

const f = (o: Partial<FaseLaporan> = {}): FaseLaporan => ({
  id: 'm3', nama: 'M3', status: 'boros', cache: '2,9 jt', orkestrator: '31%', kerjaUlang: '9%', token: '7,4 jt',
  item: '7', waktu: '1 j 24 mnt', rata: '12 mnt', paralel: '2', tambahan: '1', ulang: '2', ...o,
});
const html = (fase: FaseLaporan[]) => renderToStaticMarkup(React.createElement(BatangFase, { fase }));

test('kolom: item, durasi, rata-rata, paralel, tambahan, ulang, porsi perbaikan, porsi orkestrator', () => {
  const h = html([f()]);
  for (const k of ['Item', 'Durasi', 'Rata-rata/item', 'Paralel', 'Tambahan', 'Ulang', 'Porsi perbaikan', 'Porsi orkestrator']) assert.match(h, new RegExp(`>${k.replace('/', '\/')}<`));
  for (const v of ['1 j 24 mnt', '12 mnt', '31%', '9%']) assert.ok(h.includes(`>${v}<`), v);
});

test('nilai kosong tampil tanpa data', () => {
  const h = html([f({ paralel: null as unknown as string, kerjaUlang: '', orkestrator: 'tanpa data' })]);
  assert.equal((h.match(/data-l="paralel">tanpa data</g) ?? []).length, 1);
  assert.match(h, /data-l="porsi perbaikan">tanpa data</);
  assert.match(h, /data-l="porsi orkestrator">tanpa data</);
});
