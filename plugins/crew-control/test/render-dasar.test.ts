// Seam: fungsi murni render/ (iso, camera, hit), loop dengan env palsu, loadAtlas dengan atlas.json asli.
// Menangkap: proyeksi 2:1 ubin 32x16 bolak-balik, zoom bulat, batas daratan, hit petak/gedung, loop berhenti saat hidden/reduced-motion, pemuat atlas.
// Terlewat: penggambaran kanvas, gambar PNG sungguhan (itu urusan screenshot qa).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { tileToWorld, worldToTile, crispCanvas } from '../client/src/render/iso.js';
import { clampCamera, pan, zoomAt, worldToScreen, screenToWorld, ZOOM_MIN, ZOOM_MAX } from '../client/src/render/camera.js';
import { hitTile, hitBuilding } from '../client/src/render/hit.js';
import { createLoop, type LoopEnv } from '../client/src/render/loop.js';
import { loadAtlas } from '../client/src/render/atlas.js';

const land = { cols: 60, rows: 60 };
const view = { w: 1440, h: 900 };

test('proyeksi 2:1: ubin 32x16, bolak-balik', () => {
  assert.deepEqual(tileToWorld(1, 0), { x: 16, y: 8 });
  assert.deepEqual(tileToWorld(0, 1), { x: -16, y: 8 });
  const t = tileToWorld(7, 3);
  assert.deepEqual(worldToTile(t.x, t.y), { col: 7, row: 3 });
});

test('kanvas dimatikan penghalusannya', () => {
  const ctx = { imageSmoothingEnabled: true };
  crispCanvas(ctx);
  assert.equal(ctx.imageSmoothingEnabled, false);
});

test('kamera: zoom selalu bulat dan dijepit', () => {
  const c = clampCamera({ x: 0, y: 500, zoom: 2.6 }, view, land);
  assert.equal(c.zoom, 3);
  assert.equal(clampCamera({ x: 0, y: 500, zoom: 99 }, view, land).zoom, ZOOM_MAX);
  assert.equal(clampCamera({ x: 0, y: 500, zoom: 0 }, view, land).zoom, ZOOM_MIN);
  const z = zoomAt({ x: 0, y: 500, zoom: 2 }, 1, { x: 300, y: 200 }, view, land);
  assert.equal(z.zoom, 3);
});

test('kamera: geser dijepit di tepi daratan, dan titik fokus zoom tetap', () => {
  const far = pan({ x: 0, y: 500, zoom: 2 }, -1e6, -1e6, view, land);
  assert.equal(far.x, 960 - view.w / 2 / 2); // x1 - setengah layar dunia
  assert.equal(far.y, 960 - view.h / 2 / 2);
  const near = pan({ x: 0, y: 500, zoom: 2 }, 1e6, 1e6, view, land);
  assert.equal(near.x, -960 + view.w / 4);
  assert.equal(near.y, view.h / 4);
  const cam = { x: 0, y: 480, zoom: 2 };
  const f = { x: 700, y: 300 };
  const before = screenToWorld(f, cam, view);
  const after = screenToWorld(f, zoomAt(cam, 1, f, view, land), view);
  assert.ok(Math.abs(before.x - after.x) < 1e-9 && Math.abs(before.y - after.y) < 1e-9);
});

test('kamera: layar lebih besar dari daratan ditengahkan', () => {
  const c = clampCamera({ x: 5000, y: -5000, zoom: 2 }, view, { cols: 4, rows: 4 });
  assert.deepEqual({ x: c.x, y: c.y }, { x: 0, y: 32 });
});

test('proyeksi layar bulat bolak-balik', () => {
  const cam = { x: 10, y: 20, zoom: 3 };
  const s = worldToScreen({ x: 14, y: 22 }, cam, view);
  assert.deepEqual(s, { x: 732, y: 456 });
  assert.deepEqual(screenToWorld(s, cam, view), { x: 14, y: 22 });
});

test('hit-test petak: tengah ubin kena, luar daratan null', () => {
  const cam = { x: 0, y: 480, zoom: 2 };
  const c = tileToWorld(10, 10);
  const p = worldToScreen({ x: c.x, y: c.y + 8 }, cam, view);
  assert.deepEqual(hitTile(p, cam, view, land), { col: 10, row: 10 });
  assert.equal(hitTile(worldToScreen({ x: 0, y: -50 }, cam, view), cam, view, land), null);
});

test('hit-test gedung: badan di atas tapak kena, depan menang, luar null', () => {
  const cam = { x: 0, y: 480, zoom: 2 };
  const a = { id: 'a', col: 10, row: 10, tapak: 2, tinggi: 100 };
  const b = { id: 'b', col: 11, row: 11, tapak: 2, tinggi: 100 }; // di depan a
  const body = (col: number, row: number, up: number) => {
    const c = tileToWorld(col + 1, row + 1); // titik tengah tapak 2x2 (sudut atas + n)
    return worldToScreen({ x: c.x, y: c.y - up }, cam, view);
  };
  assert.equal(hitBuilding(body(10, 10, 60), cam, view, [a]), 'a');
  assert.equal(hitBuilding(body(10, 10, 130), cam, view, [a]), null);
  const overlap = worldToScreen({ x: 0, y: tileToWorld(11, 11).y + 16 - 20 }, cam, view);
  assert.equal(hitBuilding(overlap, cam, view, [a, b]), 'b');
  assert.equal(hitBuilding({ x: 5, y: 5 }, cam, view, [a, b]), null);
});

function fakeEnv() {
  const s = { hidden: false, reduced: false, next: 1, pending: new Map<number, (t: number) => void>(), cb: () => {} };
  const env: LoopEnv = {
    hidden: () => s.hidden, reduced: () => s.reduced,
    raf: (f) => { const i = s.next++; s.pending.set(i, f); return i; },
    caf: (i) => { s.pending.delete(i); },
    watch: (cb) => { s.cb = cb; return () => {}; },
  };
  const tick = () => { const [i, f] = [...s.pending][0]; s.pending.delete(i); f(0); };
  return { s, env, tick };
}

test('loop: jalan terus saat terlihat, berhenti saat tab tersembunyi, lanjut saat terlihat lagi', () => {
  const { s, env, tick } = fakeEnv();
  let n = 0;
  const l = createLoop(() => n++, env);
  l.start();
  tick(); tick();
  assert.equal(n, 2);
  assert.equal(l.running(), true);
  s.hidden = true; s.cb();
  assert.equal(l.running(), false);
  assert.equal(s.pending.size, 0);
  s.hidden = false; s.cb();
  tick();
  assert.equal(n, 3);
  assert.equal(l.running(), true);
  l.stop();
  assert.equal(l.running(), false);
});

test('loop: reduced-motion menggambar sekali lalu diam; invalidate menggambar sekali lagi', () => {
  const { s, env, tick } = fakeEnv();
  s.reduced = true;
  let n = 0;
  const l = createLoop(() => n++, env);
  l.start();
  tick();
  assert.equal(n, 1);
  assert.equal(l.running(), false);
  l.invalidate();
  tick();
  assert.equal(n, 2);
  assert.equal(l.running(), false);
});

test('loop: invalidate saat tersembunyi menunda sampai terlihat', () => {
  const { s, env, tick } = fakeEnv();
  s.hidden = true;
  let n = 0;
  const l = createLoop(() => n++, env);
  l.invalidate();
  assert.equal(s.pending.size, 0);
  s.hidden = false; s.cb();
  tick();
  assert.equal(n, 1);
});

test('atlas: membaca atlas.json asli, memuat gambar sesuai skala, frame tak dikenal gagal jelas', async () => {
  const asli = JSON.parse(fs.readFileSync('client/public/sprites/atlas.json', 'utf8'));
  const urls: string[] = [];
  const a = await loadAtlas('/sprites/atlas.json', {
    fetchJson: async (u) => { urls.push(u); return asli; },
    loadImage: async (u) => { urls.push(u); return 'img'; },
  });
  assert.deepEqual(urls, ['/sprites/atlas.json', '/sprites/atlas-2x.png']);
  assert.equal(a.image, 'img');
  assert.equal(a.frame('gedung-diam').ancora?.y, 194);
  assert.throws(() => a.frame('tidak-ada'), /tidak ada/);
  await assert.rejects(loadAtlas('/x/atlas.json', { fetchJson: async () => ({}), loadImage: async () => 1 }), /bentuk tidak dikenali/);
});
