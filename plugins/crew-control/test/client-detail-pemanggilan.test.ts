// F4/F8: tabel pemanggilan Detail gedung menampilkan data server apa adanya; yang kosong bertuliskan "tanpa data".
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { BuildingDetail } from '../src/contract/index.js';
import { keDetailProps } from '../client/src/app/hooks/useDetail.js';

registerHooks({ load: (url, ctx, next) => (url.endsWith('.css') ? { format: 'module', source: '', shortCircuit: true } : next(url, ctx)) });
// tsx mengubah JSX komponen client ke React.createElement klasik (di luar include tsconfig root).
Object.assign(globalThis, { React });

const panggil = (o: object) => ({
  id: 'a', agent: 'be', skill: null, startedAt: '2026-11-28T10:00:00Z', endedAt: '2026-11-28T10:10:00Z', item: 'be-x', model: 'claude-opus-4',
  tokens: { input: 2000000, output: 300000, cacheRead: 9000000, cacheWrite: 100000 }, toolCount: 7, status: 'selesai', ...o,
});
const props = (o: object = {}) => keDetailProps({
  building: { displayName: 'Kebun Data', meter: { status: 'tanpa_data' } }, runs: [], run: null,
  numbers: { runTokens: 0, cacheReadPerItem: null, itemsDone: 0, itemsTotal: 0, durationMs: null, reworkItems: 0, buildingTokens: 0, prevRunTokens: null },
  waiting: [], phases: [], backlogError: null, invocations: [], events: [], otherSessions: [], gaps: [], ...o,
} as unknown as BuildingDetail, Date.parse('2026-11-28T10:25:00Z'));

test('item, model, token (tanpa cache read), dan jumlah alat sesuai server; item diambil dari item, bukan skill', () => {
  const [p] = props({ invocations: [panggil({ skill: 'tdd' })] }).panggilan;
  assert.deepEqual([p!.item, p!.model, p!.token, p!.alat], ['be-x', 'claude-opus-4', '2,4 jt', '7']);
});

test('item null = "tanpa item"; model null = "tanpa data"; nol alat tetap angka', () => {
  const [p] = props({ invocations: [panggil({ item: null, model: null, toolCount: 0 })] }).panggilan;
  assert.deepEqual([p!.item, p!.model, p!.alat], ['tanpa item', 'tanpa data', '0']);
});

test('status gagal dari server tampil walau sudah berakhir, dan urutan server (gagal dulu) tidak diubah', () => {
  const p = props({ invocations: [
    panggil({ id: 'gagal-lama', status: 'gagal', startedAt: '2026-11-28T09:00:00Z' }),
    panggil({ id: 'baru', status: 'bekerja', endedAt: null, startedAt: '2026-11-28T10:20:00Z' }),
    panggil({ id: 'lama', startedAt: '2026-11-28T10:00:00Z' }),
  ] }).panggilan;
  assert.deepEqual(p.map((x) => [x.id, x.status]), [['gagal-lama', 'gagal'], ['baru', 'bekerja'], ['lama', 'selesai']]);
});

test('angka dan pembanding kosong bertuliskan "tanpa data", bukan strip', () => {
  const p = props({ otherSessions: [{ id: 'abcd1234', status: 'done', startedAt: 'rusak', tokens: null }] });
  assert.deepEqual([p.angka.tokenSebelumnya, p.angka.durasi, p.angka.mulai], ['tanpa data', 'tanpa data', 'tanpa data']);
  assert.match(p.sesi[0]!.ket, /^tanpa data · /);
  assert.doesNotMatch(JSON.stringify(p), /—/);
});

test('layar: pembanding dan sel tanpa backlog bertuliskan "tanpa data"', async () => {
  const jalur = '../client/src/ui/screens/DetailGedung/DetailGedungScreen.js'; // lewat variabel: sudah dicek `tsc -p client`
  const { DetailGedungScreen } = await import(jalur);
  const p = props({ phases: null, backlogError: 'tidak_ada', events: [{ at: '2026-11-28T10:00:00Z', agent: null, text: 'mulai' }] });
  const html = renderToStaticMarkup(React.createElement(DetailGedungScreen, { ...p, angka: { ...p.angka, tokenSebelumnya: undefined } }));
  assert.match(html, /sebelumnya: tanpa data/);
  assert.doesNotMatch(html, /—/);
});
