// Seam: fungsi layout murni (placeBuildings, peta kecil) dengan kota-peta.json dan atlas.json asli.
// Menangkap: 64 petak saja, lampu/jendela/bendera/asap dari BuildingSummary, penanda butuh kamu di luar layar, klik peta kecil memindah kamera.
// Terlewat: penggambaran kanvas (urusan screenshot qa).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { placeBuildings, miniMarkers, miniRect, miniViewBox, miniClickCamera, miniSize, flagText, worldToPx, type CityMap } from '../client/src/render/layout.js';
import { hitBuilding } from '../client/src/render/hit.js';

const read = (f: string) => JSON.parse(fs.readFileSync(new URL(`../client/public/sprites/${f}`, import.meta.url), 'utf8'));
const map = read('kota-peta.json') as CityMap;
const atlas = read('atlas.json');
const frame = (n: string) => { const f = atlas.frames[n]; if (!f) throw new Error(n); return f; };

const base = { name: 'x', displayName: 'x', path: '/x', kind: 'fullstack', light: 'aktif', waiting: 0, oldestWaitingAt: null, failed: false, gap: false, workingFloors: 0,
  meter: { status: 'normal', cacheReadPerItem: null, orchestratorShare: null, totalTokens: 0 }, runStatus: null, lastActivityAt: null } as const;
const b = (id: string, plot: number | null, extra: object = {}) => ({ ...base, id, plot, ...extra }) as never;
const names = (p: { sprites: { frame: string }[] }) => p.sprites.map((s) => s.frame);

test('gedung hanya di petak 1..64; plot null atau 65 tidak digambar', () => {
  const placed = placeBuildings([b('a', 1), b('b', 64), b('c', 65), b('d', null)], map, frame);
  assert.deepEqual(placed.map((p) => p.id).sort(), ['a', 'b']);
  const a = placed.find((p) => p.id === 'a')!;
  const f = frame('gedung-aktif');
  assert.deepEqual(a.sprites.find((s) => s.frame === 'gedung-aktif'), { frame: 'gedung-aktif', x: 1940 - f.ancora.x, y: 1288 - f.ancora.y });
});

test('lampu mati: petak mati, tanpa jendela; lobi memakai frame lobi', () => {
  const [m] = placeBuildings([b('m', 1, { light: 'mati', workingFloors: 3 })], map, frame);
  assert.ok(names(m!).includes('gedung-mati') && names(m!).includes('petak-mati'));
  assert.ok(!names(m!).some((n) => n.startsWith('jendela')));
  const [l] = placeBuildings([b('l', 2, { kind: 'lobi', light: 'diam' })], map, frame);
  assert.ok(names(l!).includes('lobi-diam'));
});

test('jendela kuning per lantai bekerja, merah untuk gagal di dasar', () => {
  const [p] = placeBuildings([b('w', 1, { workingFloors: 2, failed: true })], map, frame);
  assert.deepEqual(names(p!).filter((n) => n.startsWith('jendela')), ['jendela-merah-dasar', 'jendela-kuning', 'jendela-kuning']);
  const ys = p!.sprites.filter((s) => s.frame === 'jendela-kuning').map((s) => s.y);
  assert.equal(ys[0]! - ys[1]!, 16); // lantai berikutnya satu lantai lebih tinggi
});

test('bendera berangka hanya bila menunggu; asap hanya bila boros', () => {
  const [q] = placeBuildings([b('q', 1)], map, frame);
  assert.equal(q!.flag, null);
  assert.ok(!names(q!).includes('bendera') && !names(q!).includes('asap-boros'));
  const [w] = placeBuildings([b('w', 1, { waiting: 3, meter: { ...base.meter, status: 'boros' } })], map, frame);
  assert.equal(w!.flag?.count, 3);
  assert.ok(names(w!).includes('bendera') && names(w!).includes('asap-boros'));
  assert.equal(flagText(150), '99+');
});

test('klik gedung ditemukan lewat hit, daratan tidak punya sasaran klik', () => {
  const [p] = placeBuildings([b('k', 1)], map, frame);
  const cam = { x: 0, y: 150, zoom: 2 }, view = { w: 1440, h: 900 };
  // dunia (0, 150) = tengah gedung petak 1 (atas y 1256 -> dunia y 176; badan di atasnya)
  assert.equal(hitBuilding({ x: 720, y: 450 }, cam, view, [p!.hit]), 'k');
  assert.equal(hitBuilding({ x: 10, y: 10 }, cam, view, [p!.hit]), null);
});

test('peta kecil: penanda butuh kamu juga di luar layar, kotak layar mengikuti kamera', () => {
  const placed = placeBuildings([b('dekat', 1, { waiting: 1 }), b('jauh', 64, { waiting: 2 }), b('tenang', 5)], map, frame);
  const mk = miniMarkers(map, placed);
  assert.deepEqual(mk.map((k) => k.id).sort(), ['dekat', 'jauh']);
  const s = miniSize(map);
  const view = { w: 1440, h: 900 };
  const cam = { x: 0, y: 176, zoom: 2 };
  const box = miniViewBox(map, cam, view);
  assert.equal(box.w, (1440 * 2) / 2 / map.petakKecil.bagi); // layar 1440 pada 2x = 1440 px atlas
  const jauh = mk.find((k) => k.id === 'jauh')!;
  assert.ok(jauh.x < box.x || jauh.x > box.x + box.w || jauh.y < box.y || jauh.y > box.y + box.h);
  assert.ok(jauh.x >= 0 && jauh.x <= s.w && jauh.y >= 0 && jauh.y <= s.h);
});

test('klik peta kecil memindahkan kamera ke titik itu; di luar peta kecil null', () => {
  const view = { w: 1440, h: 900 }, cam = { x: 0, y: 176, zoom: 2 };
  const r = miniRect(map, view);
  assert.equal(miniClickCamera(map, { x: 5, y: 5 }, cam, view), null);
  const target = worldToPx(map, { x: 0, y: 300 }); // titik di dalam batas kamera
  const tx = (target.x - map.petakKecil.sumber.x) / map.petakKecil.bagi, ty = (target.y - map.petakKecil.sumber.y) / map.petakKecil.bagi;
  const off = miniClickCamera(map, { x: r.x + tx + 20, y: r.y + ty }, { ...cam, x: 300 }, view)!;
  const on = miniClickCamera(map, { x: r.x + tx, y: r.y + ty }, { ...cam, x: 300 }, view)!;
  assert.ok(Math.abs(on.x) < map.petakKecil.bagi && Math.abs(on.y - 300) < map.petakKecil.bagi);
  assert.ok(off.x > on.x); // bergeser ke kanan mengikuti klik
});
