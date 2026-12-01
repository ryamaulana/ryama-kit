// Regresi F10 kota laptop: semua petak bisa dibawa ke tengah, papan nama di bawah petak, peta kecil berisi dan maksimum 2x (UX, hi-fi).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { dataPeta, kameraAwal, kameraDariPeta, perbesaran, posisiLapisan } from '../client/src/app/hooks/useCamera.js';
import { clampCamera, worldToScreen, ZOOM_MAX, ZOOM_MIN } from '../client/src/render/camera.js';
import { landOf, placeBuildings, pxToWorld, type CityMap } from '../client/src/render/layout.js';
import { gambarPetaKecil } from '../client/src/render/minimap.js';

const read = (f: string) => JSON.parse(fs.readFileSync(new URL(`../client/public/sprites/${f}`, import.meta.url), 'utf8'));
const map = read('kota-peta.json') as CityMap;
const atlas = read('atlas.json');
const gedung = (id: string, plot: number, waiting = 0) => ({ id, plot, kind: 'fullstack', light: 'diam', waiting, failed: false, workingFloors: 0, meter: { status: 'normal' } }) as never;
const semua = placeBuildings(map.petak.map((p) => gedung(`g${p.n}`, p.n, 1)), map, (n) => atlas.frames[n]);
const LAYAR = [{ w: 1440, h: 836 }, { w: 1440, h: 960 }, { w: 1920, h: 1016 }, { w: 2560, h: 1376 }];

test('setiap petak (termasuk ke-11) di peta kecil membawa gedungnya ke tengah layar', () => {
  for (const view of LAYAR) for (const zoom of [ZOOM_MIN, ZOOM_MAX]) {
    const awal = { ...kameraAwal(map), zoom };
    const tanda = dataPeta(map, awal, view, semua, (id) => id).tanda;
    assert.equal(tanda.length, 64);
    for (const t of tanda) {
      const cam = kameraDariPeta(map, t.x, t.y, awal, view);
      const p = semua.find((x) => x.id === t.id)!;
      const di = worldToScreen(pxToWorld(map, p.petak.gedung), cam, view);
      assert.ok(Math.abs(di.x - view.w / 2) <= 1 && Math.abs(di.y - view.h / 2) <= 1, `petak ${p.plot} di ${view.w}x${view.h} zoom ${zoom}: ${di.x},${di.y}`);
    }
  }
});

test('kamera tetap dijepit: seretan jauh berhenti, tidak lari ke luar peta', () => {
  const view = { w: 1440, h: 960 };
  const a = clampCamera({ x: -1e6, y: -1e6, zoom: 2 }, view, landOf(map));
  const b = clampCamera({ x: 1e6, y: 1e6, zoom: 2 }, view, landOf(map));
  const px = (w: number, asal: number) => asal + w * map.skala;
  assert.ok(px(a.x, map.asal.x) >= 0 && px(a.y, map.asal.y) >= 0);
  assert.ok(px(b.x, map.asal.x) <= map.daratan.w && px(b.y, map.asal.y) <= map.daratan.h);
});

test('papan nama mulai di bawah sudut depan petak (tiang 16 px), tidak menutupi gedung', () => {
  const view = { w: 1440, h: 960 }, cam = kameraAwal(map);
  const p = semua.find((x) => x.plot === 1)!;
  const depan = worldToScreen(pxToWorld(map, (p.petak as never as { depan: { x: number; y: number } }).depan), cam, view);
  assert.deepEqual(posisiLapisan(p, map, cam, view).papan, { x: depan.x - 76, y: depan.y + 16 });
});

test('maksimum perbesaran 2x seperti hi-fi', () => {
  assert.deepEqual(perbesaran({ x: 0, y: 0, zoom: ZOOM_MAX }), { nilai: 2, min: 1, maks: 2 });
});

test('peta kecil: gambar daratan + satu kotak per gedung, dan src diteruskan ke layar', () => {
  const panggil: string[] = [];
  const ctx = new Proxy({} as Record<string, unknown>, { get: (o, k: string) => (k in o ? o[k] : () => void panggil.push(k)), set: (o, k: string, v) => { o[k] = v; return true; } });
  const kanvas = { getContext: () => ctx, toDataURL: () => 'data:image/png;base64,AA' };
  const src = gambarPetaKecil(map, {} as CanvasImageSource, semua.slice(0, 3), { outline: 'o', surface: 's' }, () => kanvas as never);
  assert.equal(src, 'data:image/png;base64,AA');
  assert.equal(panggil.filter((k) => k === 'drawImage').length, 1);
  assert.equal(panggil.filter((k) => k === 'fillRect').length, 3);
  const view = { w: 1440, h: 960 };
  assert.equal(dataPeta(map, kameraAwal(map), view, semua, (id) => id, src).src, src);
});

test('kotak layar peta kecil tidak keluar dari gambar', () => {
  const view = { w: 2560, h: 1376 };
  for (const p of semua) {
    const cam = clampCamera({ ...pxToWorld(map, p.petak.gedung), zoom: 2 }, view, landOf(map));
    const l = dataPeta(map, cam, view, semua, (id) => id).lihat;
    assert.ok(l.x >= 0 && l.y >= 0 && l.x + l.w <= 1.000001 && l.y + l.h <= 1.000001);
  }
});
