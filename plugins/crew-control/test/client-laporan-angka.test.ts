// Angka Laporan energi (F5): tetap tampil saat tanpa data, pembulatan sama dengan `backlog.js laporan`, kosong = "tanpa data".
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { register } from 'node:module';
import type { EnergyReport } from '../src/contract/index.js';

Object.assign(globalThis, { React });
register('data:text/javascript,' + encodeURIComponent("export async function load(u,c,n){return u.endsWith('.css')?{format:'module',source:'',shortCircuit:true}:n(u,c)}"));
const { keLaporanProps } = await import('../client/src/app/hooks/useEnergy.js');
const { LaporanEnergiScreen } = await import('../client/src/ui/screens/LaporanEnergi/LaporanEnergiScreen.js');

const num = (value: number | null) => ({ value, prev: null, threshold: null, gsd: null });
const fase = (o: object = {}) => ({
  phaseId: 'm1', name: 'Backend', status: 'tanpa_data' as const, tokens: 8000, cacheReadPerItem: null, orchestratorShare: null, reworkShare: null,
  items: 2, durationMs: 900_000, avgPerItemMs: 600_000, parallel: 4 / 3, added: 0, retried: 1, ...o,
});
const laporan = (f: object = {}): EnergyReport => ({
  run: null, compareRun: null, runs: [], hasBacklog: true,
  meter: { status: 'tanpa_data', cacheReadPerItem: null, orchestratorShare: null, totalTokens: 0 },
  numbers: { cacheReadPerItem: num(null), orchestratorShare: num(null), reworkShare: num(null), totalTokens: num(null) },
  phases: [fase(f)], floors: [], sessions: [],
});

test('status tanpa data: durasi, rata-rata, dan token tetap tampil', () => {
  const [f] = keLaporanProps(laporan()).fase;
  assert.deepEqual([f.waktu, f.rata, f.token], ['15 mnt', '10 mnt', '8.000']);
});

test('durasi dan rata-rata dibulatkan ke menit terdekat seperti backlog.js; paralel dua desimal', () => {
  const [f] = keLaporanProps(laporan({ durationMs: 1_000_000, avgPerItemMs: 20_000, parallel: 4 / 3 })).fase;
  assert.deepEqual([f.waktu, f.rata, f.paralel], ['17 mnt', '0 mnt', '1,33']);
  const [g] = keLaporanProps(laporan({ durationMs: 7_499_999, parallel: 1.5 })).fase;
  assert.deepEqual([g.waktu, g.paralel], ['2 j 5 mnt', '1,5']);
});

test('sel dan pembanding kosong bertuliskan tanpa data, bukan strip', () => {
  const p = keLaporanProps(laporan({ parallel: null }));
  const [f] = p.fase;
  assert.deepEqual([f.cache, f.orkestrator, f.kerjaUlang, f.paralel], Array(4).fill('tanpa data'));
  assert.deepEqual([p.angka.cacheItem, p.angka.orkestrator, p.angka.kerjaUlang, p.angka.ambangCache], Array(4).fill('tanpa data'));
  const h = renderToStaticMarkup(React.createElement(LaporanEnergiScreen, { ...p, gedung: 'ryama-kit' }));
  assert.ok(h.includes('sebelumnya tanpa data'));
  assert.ok(h.includes('patokan GSD tanpa data'));
  assert.ok(!h.includes('—'), 'tidak ada strip di layar');
});
