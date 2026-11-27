// Generator kota air isometrik (porting docs/desain/aset/arah-b/buat-sprite.cjs, arah B disetujui).
// Dua keluaran: daratan diam (siang = warna asli token; pemandangan pudar, tanpa garis tinta) dan atlas gedung per status.
// Digambar per piksel pada 1x, keluar 2x. Siklus waktu dan gerak sengaja belum ada (item lanjutan).
'use strict';
const zlib = require('zlib');

// ---------- kanvas ----------
class Img {
  constructor(w, h) { this.w = w; this.h = h; this.p = new Array(w * h).fill(null); }
  in(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h; }
  set(x, y, c, mask) { x = Math.floor(x); y = Math.floor(y); if (!this.in(x, y)) return; const k = y * this.w + x; this.p[k] = c; if (mask) mask.add(k); }
  rect(x, y, w, h, c, mask) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c, mask); }
}
function bbox(img) {
  let x0 = img.w, y0 = img.h, x1 = -1, y1 = -1;
  for (let y = 0; y < img.h; y++) for (let x = 0; x < img.w; x++) if (img.p[y * img.w + x]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}
function crop(img, b) {
  const o = new Img(b.w, b.h);
  for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) o.p[y * b.w + x] = img.p[(y + b.y) * img.w + (x + b.x)];
  return o;
}

module.exports = function (pal) {
  const { C, NUM, P, Pc, mix, rgb } = pal;

  function png(img, scale) {
    const W = img.w * scale, H = img.h * scale, rs = W * 4 + 1;
    const raw = Buffer.alloc(rs * H);
    const cache = new Map();
    for (let y = 0; y < img.h; y++) {
      for (let x = 0; x < img.w; x++) {
        const c = img.p[y * img.w + x]; if (!c) continue;
        let v = cache.get(c); if (!v) { v = rgb(c); cache.set(c, v); }
        for (let sy = 0; sy < scale; sy++) for (let sx = 0; sx < scale; sx++) {
          const o = (y * scale + sy) * rs + 1 + (x * scale + sx) * 4;
          raw[o] = v[0]; raw[o + 1] = v[1]; raw[o + 2] = v[2]; raw[o + 3] = 255;
        }
      }
    }
    const crcT = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; crcT[n] = c >>> 0; }
    const crc = (b) => { let c = 0xFFFFFFFF; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
    const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
    const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 6;
    return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
  }
  function outline(img, mask, color = C('outline')) {
    const add = [];
    for (const k of mask) {
      const x = k % img.w, y = Math.floor(k / img.w);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (img.in(nx, ny) && !mask.has(ny * img.w + nx)) add.push([nx, ny]); }
    }
    for (const [x, y] of add) img.set(x, y, color);
  }
  let seed = 11;
  const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };

  // ---------- isometrik 2:1 ----------
  function edges(X, Y, hw, x) {
    const hh = hw / 2, left = x < X, u = left ? x - (X - hw) : (X + hw - 1) - x;
    if (u < 0 || u >= hw) return null;
    const f = Math.floor(u / 2);
    return { u, left, back: Y + hh - 1 - f, front: Y + hh + f };
  }
  function box(img, X, Y, hw, H, top, l, r, mask) {
    for (let x = X - hw; x < X + hw; x++) {
      const e = edges(X, Y, hw, x); if (!e) continue;
      for (let y = e.back - H; y <= e.front - H; y++) img.set(x, y, top, mask);
      for (let y = e.front - H + 1; y <= e.front; y++) img.set(x, y, e.left ? l : r, mask);
    }
  }

  // ---------- dunia ----------
  const WW = 2000, WH = 1320;
  const VIEW = { x: 640, y: 380, w: 720, h: 480 };         // layar pertama (distrik proyek), 1x
  const X0 = VIEW.x + 330, Y0 = VIEW.y + 72;              // ubin (0,0)
  const IMIN = -16, IMAX = 44, JMIN = -18, JMAX = 44;
  const MINI = { x: 400, y: 170, w: 1572, h: 960, div: 12 };
  const tileTop = (i, j) => ({ x: X0 + (i - j) * 16, y: Y0 + (i + j) * 8 });
  const tileCenter = (i, j) => ({ x: X0 + (i - j) * 16, y: Y0 + (i + j) * 8 + 8 });
  const FLOORS = 12;           // lantai gedung fullstack (lobi + 11 agent)
  const FH = 8;                // tinggi satu lantai (1x)
  const SLOT_N = 64;           // petak tetap (ARCHITECTURE 13)
  // 12 petak pertama = posisi tetap distrik (urut kemunculan proyek); sisanya dicari di hitungPetak.
  const FIRST = [[2, 2], [2, 0], [4, 0], [4, 1], [0, 2], [1, 2], [0, 3], [2, 1], [-1, 3], [5, 0], [-3, -2], [8, 2]];
  const SCENE = { '0,0': 'plaza', '1,0': 'park', '3,0': 'garden', '0,1': 'grove', '3,1': 'park', '1,1': 'park', '4,2': 'grove', '3,2': 'market', '1,3': 'garden', '2,3': 'field', '3,3': 'park', '4,3': 'park' };
  const blockOf = (i, j) => [Math.floor((i - 1) / 5), Math.floor((j - 1) / 5)];
  const mod5 = (n) => ((n % 5) + 5) % 5;
  const KINDS = ['park', 'grove', 'garden', 'field', 'grove', 'park', 'plaza', 'garden', 'market', 'grove', 'park', 'field'];
  const sceneOf = (bi, bj) => SCENE[bi + ',' + bj] || KINDS[(((bi * 7 + bj * 13) % 12) + 12) % 12];
  const coastJ = (i) => 19 + Math.max(0, i - 22) + (mod5(i * 7) === 0 && i > 12 ? 1 : 0);
  let slotAt = {};
  function tileType(i, j) {
    if (i < IMIN || i > IMAX || j < JMIN || j > JMAX) return 'sea';
    const cj = coastJ(i);
    if (j >= cj) return (j === cj && ((i >= 6 && i <= 10) || (i >= 26 && i <= 36 && i % 3))) ? 'beach' : 'sea';
    if (i >= -10 && i <= -6 && j >= 8 && j <= 12) return 'canal';
    if (i >= 22 && i <= 27 && j >= -11 && j <= -6) return 'canal';
    if (i >= 21 && i <= 24 && j >= 16) return 'sea';
    if (i >= 15 && i <= 17 && j >= 10 && j <= 12) return 'canal';
    if (j === 10 && i <= 16) return mod5(i) === 0 ? 'bridge' : 'canal';
    if (i === 5 && j >= 11) return mod5(j) === 0 ? 'bridge2' : 'canal';
    if (j === -5 && i <= 21) return mod5(i) === 0 ? 'bridge' : 'canal';
    if (mod5(i) === 0 || mod5(j) === 0) return 'road';
    const [bi, bj] = blockOf(i, j);
    if (slotAt[bi + ',' + bj] !== undefined) return 'slot';
    return sceneOf(bi, bj);
  }
  const isWater = (t) => t === 'sea' || t === 'canal';

  // 64 petak berurutan: 12 tetap, sisanya blok darat utuh terdekat dari layar pertama (bukan blok pemandangan bernama).
  function hitungPetak() {
    slotAt = {};
    const cx = VIEW.x + VIEW.w / 2, cy = VIEW.y + VIEW.h / 2, pakai = new Set(FIRST.map((b) => b.join(',')));
    const cand = [];
    for (let bi = -5; bi <= 9; bi++) for (let bj = -4; bj <= 4; bj++) {
      const key = bi + ',' + bj; if (pakai.has(key) || SCENE[key]) continue;
      const a = 1 + 5 * bi, b = 1 + 5 * bj; let ok = true;
      for (let i = a; i < a + 4 && ok; i++) for (let j = b; j < b + 4; j++) { const t = tileType(i, j); if (isWater(t) || t === 'beach' || t === 'bridge' || t === 'bridge2') { ok = false; break; } }
      if (!ok) continue;
      const X = X0 + (a - b) * 16, Y = Y0 + (a + b + 2) * 8;
      if (X - 40 < 0 || X + 40 > WW || Y - 140 < 0) continue;   // gedung dan bendera harus muat di kanvas
      cand.push({ bi, bj, d: Math.hypot(X - cx, (Y - cy) * 2) });
    }
    cand.sort((p, q) => p.d - q.d || p.bi - q.bi || p.bj - q.bj);
    const list = FIRST.map(([bi, bj]) => ({ bi, bj }));
    for (const c of cand) { if (list.length >= SLOT_N) break; list.push({ bi: c.bi, bj: c.bj }); }
    if (list.length < SLOT_N) throw new Error('petak kurang: ' + list.length);
    list.forEach((s, n) => { slotAt[s.bi + ',' + s.bj] = n; });
    return list.map((s, n) => {
      const a = 1 + 5 * s.bi, b = 1 + 5 * s.bj, X = X0 + (a - b) * 16;
      return { n: n + 1, bi: s.bi, bj: s.bj, i: a, j: b, kolom: a - b, tetap: n < FIRST.length,
        atas: { x: X * 2, y: (Y0 + (a + b) * 8) * 2 },             // sudut atas belah ketupat petak (2x)
        depan: { x: X * 2, y: (Y0 + (a + b + 8) * 8) * 2 },        // sudut bawah petak, tempat papan nama (2x)
        gedung: { x: X * 2, y: (Y0 + (a + b + 2) * 8) * 2 },       // jangkar kaki gedung 2 x 2 ubin (2x)
        lobi: { x: X * 2, y: (Y0 + (a + b + 3) * 8) * 2 } };       // jangkar kaki rumah lobi 1 x 1 (2x)
    });
  }

  const insideLot = (wx, wy) => { // petak (bi,bj)=(0,0): ubin i,j 1..4
    const dx = (wx + 0.5 - X0) / 32, dy = (wy + 0.5 - Y0) / 16, fi = dx + dy, fj = dy - dx;
    return fi >= 1 && fi < 5 && fj >= 1 && fj < 5;
  };

  function ground(img) {
    const QUAY = 6;
    const tAt = (x, y) => { const dx = x + 0.5 - X0, dy = y + 0.5 - Y0; return { fi: dx / 32 + dy / 16, fj: dy / 16 - dx / 32 }; };
    const typeAt = (x, y) => { const { fi, fj } = tAt(x, y); return tileType(Math.floor(fi), Math.floor(fj)); };
    for (let y = 0; y < img.h; y++) for (let x = 0; x < img.w; x++) {
      const { fi, fj } = tAt(x, y); const i = Math.floor(fi), j = Math.floor(fj);
      const t = tileType(i, j), k = y * img.w + x;
      if (isWater(t) || t === 'bridge' || t === 'bridge2') {
        let d = 0; for (let q = 1; q <= QUAY; q++) { const tt = typeAt(x, y - q); if (!isWater(tt)) { d = q; break; } }
        if (d && t !== 'bridge' && t !== 'bridge2') img.p[k] = d === 1 ? P('plaza') : d === QUAY ? P('soil-edge') : P('quay');
        else if (t === 'bridge' || t === 'bridge2') { const u = t === 'bridge' ? fi - i : fj - j; img.p[k] = (u < 0.12 || u > 0.88) ? P('soil-edge') : P('plaza'); }
        else img.p[k] = P('sea');
        continue;
      }
      let c;
      const u = fi - i, v = fj - j;
      if (t === 'road') c = ((x + 2 * y) % 24 === 0) ? P('plaza') : P('road');
      else if (t === 'slot') c = ((x + 2 * y) % 16 === 0 || (x - 2 * y + 4000) % 16 === 0) ? P('border') : P('sand'); // kavling kosong, pudar
      else if (t === 'plaza' || t === 'market') c = ((x + 2 * y) % 12 === 0 || (x - 2 * y + 4000) % 12 === 0) ? P('road') : P('plaza');
      else if (t === 'garden') c = Math.floor(fi * 3) % 2 ? P('grass') : P('tree-dark');
      else if (t === 'field') c = Math.floor(fj * 3) % 2 ? P('field') : P('sand');
      else if (t === 'beach') c = ((x * 5 + y * 3) % 23 === 0) ? P('plaza') : P('sand');
      else c = ((x * 7 + y * 13) % 29 === 0) ? P('tree-dark') : P('grass');
      if (t === 'park' && (Math.abs(u - 0.5) < 0.08 || Math.abs(v - 0.5) < 0.08) && ((i + j) % 2 === 0)) c = P('plaza');
      img.p[k] = c;
    }
    for (let n = 0; n < img.w * img.h / 700; n++) {
      const x = Math.floor(rnd() * img.w), y = Math.floor(rnd() * img.h);
      if (img.p[y * img.w + x] === P('sea') && img.p[y * img.w + x + 3] === P('sea')) { img.rect(x, y, 4, 1, P('sea-deep')); if (rnd() > 0.5) img.rect(x + 1, y - 1, 2, 1, Pc(C('surface'))); }
    }
    for (let y = 1; y < img.h; y++) for (let x = 0; x < img.w; x++) {
      const k = y * img.w + x;
      if (img.p[k] === P('sea') && img.p[k - img.w] === P('soil-edge') && (x % 3)) img.p[k] = Pc(C('surface'));
    }
  }

  // ---------- objek pemandangan (semua pudar, tanpa garis tinta) ----------
  function tree(img, x, y) {
    img.rect(x, y - 3, 1, 3, P('soil-edge'));
    img.rect(x - 3, y - 9, 7, 6, P('grass')); img.rect(x - 2, y - 11, 5, 2, P('grass'));
    img.rect(x + 1, y - 8, 3, 5, P('tree-dark')); img.rect(x - 3, y - 4, 7, 1, P('tree-dark'));
    img.set(x - 1, y - 9, Pc(C('surface')));
  }
  function lamp(img, x, y) { // siang: lampu jalan mati
    img.rect(x, y - 10, 1, 10, P('window-off'));
    img.rect(x - 1, y - 12, 3, 2, P('lights-off'));
  }
  function person(img, x, feet, shirt, faded) {
    const f = faded ? Pc : (c) => c;
    img.rect(x, feet - 7, 3, 1, f(C('text')));
    img.rect(x, feet - 6, 3, 2, f(C('sand')));
    img.rect(x - 1, feet - 4, 5, 3, f(shirt));
    img.set(x, feet - 1, f(C('outline'))); img.set(x + 2, feet - 1, f(C('outline')));
  }
  function windmill(img, x, y) {
    box(img, x, y - 6, 6, 18, P('roof'), P('wall-light'), P('wall-shade'));
    img.rect(x - 1, y - 2, 2, 3, P('window-off'));
    const hx = x + 1, hy = y - 18;
    for (let t = -13; t <= 13; t++) { img.set(hx + t, hy + Math.round(t / 2), P('soil-edge')); img.set(hx + Math.round(t / 2), hy - t, P('soil-edge')); }
    for (let t = 3; t <= 12; t++) { img.set(hx + t, hy + Math.round(t / 2) - 1, P('surface')); img.set(hx - t, hy - Math.round(t / 2) + 1, P('surface')); img.set(hx + Math.round(t / 2) + 1, hy - t, P('surface')); img.set(hx - Math.round(t / 2) - 1, hy + t, P('surface')); }
    img.rect(hx - 1, hy - 1, 3, 3, P('window-off'));
  }
  function fountain(img, x, y) {
    box(img, x, y - 6, 8, 2, P('sea'), P('quay'), P('soil-edge'));
    img.rect(x - 1, y - 12, 2, 6, P('plaza')); img.rect(x - 2, y - 13, 4, 1, Pc(C('surface')));
  }
  function umbrella(img, x, y, c) {
    img.rect(x, y - 7, 1, 7, P('soil-edge'));
    img.rect(x - 4, y - 9, 9, 2, Pc(c)); img.rect(x - 3, y - 10, 7, 1, Pc(c));
  }
  function sailboat(img, x, y, c) {
    img.rect(x, y, 12, 2, P('wall-light')); img.rect(x + 1, y + 2, 10, 1, Pc(c));
    for (let t = 0; t < 10; t++) img.rect(x + 5, y - 1 - t, Math.max(1, 6 - Math.floor(t / 2)), 1, Pc(C('surface')));
    img.rect(x + 5, y - 12, 1, 12, P('soil-edge'));
    for (let t = 1; t < 8; t++) img.set(x - 2 * t, y + 1 + Math.floor(t / 2), Pc(C('surface')));
  }
  function ship(img, x, y, L) {
    for (let t = 0; t < L; t++) {
      const cx = x + 2 * t, cy = y + t, w = (t < 3 || t > L - 3) ? 3 : 6;
      img.rect(cx, cy - w + 3, 2, w - 2, P('roof')); img.rect(cx, cy + 1, 2, 2, P('soil-edge'));
      img.rect(cx, cy - w + 1, 2, 2, P('wall-light'));
    }
    box(img, x + 2 * (L - 8), y + (L - 8) - 10, 6, 6, P('wall-light'), P('wall-light'), P('wall-shade'));
    img.rect(x + 2 * (L - 12), y + (L - 12) - 14, 3, 6, P('roof'));
    for (let t = 1; t < 22; t += 2) { img.set(x - 2 * t, y + 1, Pc(C('surface'))); img.set(x - 2 * t - 1, y + 4, Pc(C('surface'))); }
  }
  function cloud(img, x, y, w) {
    const puffs = [[0.2, 0.6, 0.22], [0.45, 0.4, 0.3], [0.72, 0.6, 0.22], [0.5, 0.75, 0.4]];
    const inside = (px, py) => puffs.some(([cx, cy, r]) => { const dx = (px - cx * w) / (r * w), dy = (py - cy * w * 0.4) / (r * w * 0.5); return dx * dx + dy * dy <= 1; });
    const bl = (xx, yy, c, a) => { xx = Math.floor(xx); yy = Math.floor(yy); if (!img.in(xx, yy)) return; const k = yy * img.w + xx; if (img.p[k]) img.p[k] = mix(img.p[k], c, a); };
    for (let j = -2; j < w * 0.5; j++) for (let i = 0; i < w; i++) if (inside(i, j)) bl(x + i + 6, y + j + 18, C('outline'), 0.07);
    for (let j = -2; j < w * 0.5; j++) for (let i = 0; i < w; i++) if (inside(i, j)) bl(x + i, y + j, C('cloud'), NUM('cloud-mix'));
  }
  function bird(img, x, y) { const c = P('text-muted'); img.set(x, y, c); img.set(x + 1, y + 1, c); img.set(x + 2, y, c); img.set(x + 3, y - 1, c); img.set(x - 1, y - 1, c); }
  function pier(img, x, y, len) { for (let t = 0; t < len; t++) { img.rect(x - 2 * t, y + t, 6, 2, P('soil-edge')); if (t % 4 === 0) img.rect(x - 2 * t, y + t + 2, 1, 3, P('outline')); } }

  // ---------- daratan diam ----------
  function buildDasar() {
    seed = 11;
    const slots = hitungPetak();
    const objs = [];
    const img = new Img(WW, WH);
    ground(img);
    { const fl = [C('roof'), C('field'), C('surface'), C('wait-tint')]; for (let q = 0; q < 4200; q++) { const x = Math.floor(rnd() * img.w), y = Math.floor(rnd() * img.h); if (img.p[y * img.w + x] === P('grass') && img.p[y * img.w + x + 1] === P('grass')) { const c = Pc(fl[q % 4]); img.set(x, y, c); img.set(x + 1, y, c); } } }
    for (let bi = -4; bi <= 9; bi++) for (let bj = -4; bj <= 9; bj++) {
      if (slotAt[bi + ',' + bj] !== undefined) continue;
      const kind = sceneOf(bi, bj), a = 1 + 5 * bi, b = 1 + 5 * bj;
      const tilesIn = []; for (let i = a; i < a + 4; i++) for (let j = b; j < b + 4; j++) if (tileType(i, j) === kind) tilesIn.push([i, j]);
      if (!tilesIn.length) continue;
      const at = (i, j, dx = 0, dy = 0) => { const c = tileCenter(i, j); return { x: c.x + dx, y: c.y + dy }; };
      if (kind === 'park' || kind === 'grove') {
        const n = kind === 'grove' ? 12 : 6;
        for (let q = 0; q < n; q++) { const [i, j] = tilesIn[Math.floor(rnd() * tilesIn.length)]; const c = at(i, j, Math.round(rnd() * 16 - 8), Math.round(rnd() * 6 - 3)); objs.push({ d: c.y, draw: () => tree(img, c.x, c.y) }); }
      }
      if (kind === 'plaza') { const c = at(a + 1, b + 1, 16, 8); objs.push({ d: c.y, draw: () => fountain(img, c.x, c.y) }); }
      if (kind === 'market') {
        const cols = [C('roof'), C('action'), C('field'), C('wall-light')];
        [[0, 0], [1, 0], [2, 1], [0, 2], [2, 2], [1, 3], [3, 1]].forEach(([di, dj], q) => { if (tileType(a + di, b + dj) !== 'market') return; const c = at(a + di, b + dj); objs.push({ d: c.y, draw: () => umbrella(img, c.x, c.y, cols[q % 4]) }); });
        const c = at(a + 1, b + 1, 0, 4); objs.push({ d: c.y + 1, draw: () => fountain(img, c.x, c.y) });
      }
      if (kind === 'field') { const c = at(a + 2, b + 1); objs.push({ d: c.y, draw: () => windmill(img, c.x, c.y) }); }
    }
    for (let i = IMIN + 1; i < IMAX; i += 2) for (let j = JMIN + 1; j < JMAX; j += 2) {
      const t = tileType(i, j); if (t !== 'park' && t !== 'garden') continue;
      if (mod5(i) !== 1 && mod5(j) !== 1) continue;
      const c = tileCenter(i, j); if (rnd() > 0.45) objs.push({ d: c.y - 4, draw: () => tree(img, c.x, c.y - 4) });
    }
    for (let i = -15; i < IMAX; i += 5) for (let j = -15; j < JMAX; j += 5) {
      if (tileType(i, j) !== 'road') continue;
      const c = tileTop(i, j); objs.push({ d: c.y + 14, draw: () => lamp(img, c.x + 8, c.y + 14) });
    }
    const shirts = [C('action'), C('roof'), C('energy-normal'), C('wall-shade'), C('sea-deep')];
    for (let q = 0; q < 170; q++) {
      const i = IMIN + Math.floor(rnd() * (IMAX - IMIN)), j = JMIN + Math.floor(rnd() * (JMAX - JMIN)); const t = tileType(i, j);
      if (t !== 'road' && t !== 'bridge' && t !== 'bridge2' && t !== 'market' && t !== 'plaza') continue;
      const c = tileCenter(i, j); const x = c.x + Math.round(rnd() * 10 - 5), y = c.y + Math.round(rnd() * 4 - 2);
      const sh = shirts[q % shirts.length]; objs.push({ d: y, draw: () => person(img, x, y, sh, true) });
    }
    const hb = tileTop(13, 19); objs.push({ d: hb.y + 2, draw: () => { pier(img, hb.x, hb.y + 4, 14); pier(img, hb.x + 40, hb.y + 24, 12); } });
    [[hb.x - 4, hb.y + 22, C('roof')], [hb.x + 30, hb.y + 40, C('action')], [hb.x - 36, hb.y + 12, C('field')]].forEach(([x, y, c]) => objs.push({ d: y + 2, draw: () => sailboat(img, x, y, c) }));
    [[tileCenter(7, 10), C('roof')], [tileCenter(13, 10), C('action')], [tileCenter(16, 11), C('field')], [tileCenter(-2, 10), C('action')], [tileCenter(-8, 10), C('roof')], [tileCenter(8, -5), C('field')], [tileCenter(-6, -5), C('roof')], [tileCenter(5, 14), C('field')]].forEach(([c, col]) => objs.push({ d: c.y, draw: () => { img.rect(c.x - 5, c.y - 1, 10, 2, P('wall-light')); img.rect(c.x - 4, c.y + 1, 8, 1, Pc(col)); img.rect(c.x - 1, c.y - 4, 3, 3, Pc(col)); } }));
    const V = (x, y) => [VIEW.x + x, VIEW.y + y];
    const typeAtPx = (x, y) => { const dx = x + 0.5 - X0, dy = y + 0.5 - Y0; return tileType(Math.floor(dx / 32 + dy / 16), Math.floor(dy / 16 - dx / 32)); };
    const openSea = (x, y, w, h) => { for (let a = -8; a <= w + 8; a += 4) for (let b = -14; b <= h + 6; b += 4) if (typeAtPx(x + a, y + b) !== 'sea') return false; return true; };
    const placeAt = (n, w, h, fn, tries, pre) => { const got = [...pre]; for (let t = 0; t < tries && got.length < n; t++) { const x = Math.floor(rnd() * img.w), y = Math.floor(rnd() * img.h); if (openSea(x, y, w, h) && got.every(([p, q]) => Math.abs(p - x) > 60 || Math.abs(q - y) > 30)) got.push([x, y]); } got.forEach(([x, y]) => fn(x, y)); return got; };
    placeAt(9, 90, 48, (x, y) => { const L = 36 + Math.floor(rnd() * 10); objs.push({ d: y + L, draw: () => ship(img, x, y, L) }); }, 4000, [V(40, 410), V(250, 440)].filter(([x, y]) => openSea(x, y, 90, 48)));
    const sc = [C('roof'), C('action'), C('field'), C('wall-light')]; let si = 0;
    placeAt(34, 14, 4, (x, y) => { const c = sc[si++ % 4]; objs.push({ d: y, draw: () => sailboat(img, x, y, c) }); }, 6000, [V(120, 380), V(330, 430), V(60, 470)].filter(([x, y]) => openSea(x, y, 14, 4)));
    objs.sort((p, q) => p.d - q.d).forEach((ob) => ob.draw());
    { let n = 0; for (let t = 0; t < 3000 && n < 14; t++) { const x = Math.floor(rnd() * img.w), y = Math.floor(rnd() * img.h), w = 34 + Math.floor(rnd() * 20); if (openSea(x, y, w, w * 0.5 + 20)) { cloud(img, x, y, w); n++; } } }
    for (let q = 0; q < 16; q++) { const x = Math.floor(rnd() * img.w), y = Math.floor(rnd() * img.h); bird(img, x, y); bird(img, x + 11, y - 5); }
    [V(430, 46), V(442, 40), V(452, 50), V(600, 140), V(612, 134)].forEach(([x, y]) => bird(img, x, y));
    const kosong = img.p.reduce((n, c) => n + (c ? 0 : 1), 0);
    const peta = {
      versi: 1, skala: 2,
      daratan: { w: WW * 2, h: WH * 2 },
      ubin: { w: 64, h: 32 },
      asal: { x: X0 * 2, y: Y0 * 2 },
      layarAwal: { x: VIEW.x * 2, y: VIEW.y * 2, w: VIEW.w * 2, h: VIEW.h * 2 },
      petakBlok: { ubin: 4, lebar: 256, tinggi: 128 },
      petakKecil: { sumber: { x: MINI.x * 2, y: MINI.y * 2, w: MINI.w * 2, h: MINI.h * 2 }, bagi: MINI.div, catatan: 'diturunkan renderer dari kota-dasar-2x.png; kotak tinta = layar yang terlihat' },
      petak: slots,
    };
    return { png: png(img, 2), peta, kosong };
  }

  // ---------- gedung proyek: warna penuh + garis tinta (bisa diklik) ----------
  function building(img, X, Y, o) {
    const hw = o.hw, H = o.floors.length * FH, off = o.state === 'mati';
    const wl = off ? C('lights-off') : C('wall-light'), ws = off ? C('lights-off') : C('wall-shade'), rf = off ? C('lights-off') : C('roof');
    const mask = new Set();
    const winCols = hw === 32 ? [[3, 6], [10, 13], [17, 20], [24, 27]] : [[4, 7]];
    for (let x = X - hw; x < X + hw; x++) {
      const e = edges(X, Y, hw, x); if (!e) continue;
      for (let y = e.back - H; y <= e.front - H; y++) img.set(x, y, rf, mask);
      for (let y = e.front - H + 1; y <= e.front; y++) {
        const d = e.front - y, f = Math.floor(d / FH), r = d % FH;
        let c = e.left ? wl : ((off && (x + y) % 2 === 0) ? C('text-muted') : ws);
        const isDoor = e.left && f === 0 && e.u >= hw - 10 && e.u <= hw - 6 && r <= 5;
        if (isDoor) c = C('outline');
        else {
          const wc = winCols.find(([a, b]) => e.u >= a && e.u <= b);
          if (wc && r >= 2 && r <= 5 && !(f === 0 && e.left && e.u >= hw - 12)) {
            const st = o.floors[f];
            c = (st === 'lit' && !off) ? C('lamp') : (st === 'fail' && !off) ? C('lamp-fail') : C('window-off');
          }
        }
        if (r === 0 && d > 0 && !isDoor && c !== C('lamp') && c !== C('lamp-fail')) c = e.left ? ws : C('text-muted');
        img.set(x, y, c, mask);
      }
    }
    if (hw === 32) box(img, X - 14, Y - H + 9, 3, 8, wl, wl, ws, mask); // cerobong
    outline(img, mask);
  }
  function smokeBoros(img, cx, cb) {
    const sc = C('smoke-boros'), ms = new Set();
    img.rect(cx - 2, cb - 21, 5, 4, sc, ms); img.rect(cx - 8, cb - 30, 7, 5, sc, ms); img.rect(cx - 15, cb - 41, 9, 6, sc, ms);
    outline(img, ms, C('surface'));
  }
  function beacon(img, x, yBase, h) {
    for (let y = yBase - h; y <= yBase; y++) img.set(x, y, C('outline'));
    img.rect(x - 1, yBase - h - 1, 3, 1, C('outline'));
    const fw = 24, fh = 17, fx = x + 1, fy = yBase - h, m = new Set();
    img.rect(fx, fy, fw, fh, C('wait-fill'), m);
    outline(img, m);
    return { x: fx, y: fy, w: fw, h: fh };
  }

  // ---------- atlas ----------
  function buildAtlas() {
    const frames = []; // { name, img, ancora?, dx?, dy?, kain?, potong9? }
    const aliases = {};
    const CW = 180, CH = 230, GX = 90, GY = 170;
    const render = (hw, floors, state) => { const im = new Img(CW, CH); building(im, GX, GY, { hw, floors, state }); return im; };
    const dark = (n) => new Array(n).fill('dark');
    const withFloor = (n, f, st) => { const a = dark(n); a[f] = st; return a; };
    const addShell = (name, hw, n, state) => {
      const im = render(hw, dark(n), state), b = bbox(im);
      frames.push({ name, img: crop(im, b), ancora: { x: GX - b.x, y: GY - b.y } });
      return b;
    };
    const bT = addShell('gedung-diam', 32, FLOORS, 'diam'); aliases['gedung-aktif'] = 'gedung-diam';
    addShell('gedung-mati', 32, FLOORS, 'mati');
    addShell('lobi-diam', 16, 2, 'diam'); aliases['lobi-aktif'] = 'lobi-diam';
    addShell('lobi-mati', 16, 2, 'mati');
    // jendela menyala = selisih piksel terhadap gedung gelap, per lantai (sama persis dengan cara gambar gedung)
    const base = render(32, dark(FLOORS), 'diam');
    const overlay = (st, f) => {
      const lit = render(32, withFloor(FLOORS, f, st), 'diam'), o = new Img(CW, CH);
      for (let k = 0; k < o.p.length; k++) if (lit.p[k] !== base.p[k]) o.p[k] = lit.p[k];
      const b = bbox(o); return { img: crop(o, b), b };
    };
    const jendela = {};
    for (const [nama, st] of [['kuning', 'lit'], ['merah', 'fail']]) {
      const o0 = overlay(st, 0), o1 = overlay(st, 1), o5 = overlay(st, 5);
      if (o5.b.w !== o1.b.w || o5.b.h !== o1.b.h || o5.b.y !== o1.b.y - 4 * FH || o5.b.x !== o1.b.x || o5.img.p.some((c, k) => c !== o1.img.p[k])) throw new Error('jendela lantai tidak berulang tiap ' + FH + ' px');
      frames.push({ name: `jendela-${nama}-dasar`, img: o0.img, dx: (o0.b.x - bT.x) * 2, dy: (o0.b.y - bT.y) * 2 });
      frames.push({ name: `jendela-${nama}`, img: o1.img, dx: (o1.b.x - bT.x) * 2, dy: (o1.b.y - bT.y) * 2 });
      jendela[nama] = { lantai0: `jendela-${nama}-dasar`, lantai1: `jendela-${nama}` };
    }
    { const im = new Img(60, 60); smokeBoros(im, 30, 50); const b = bbox(im); frames.push({ name: 'asap-boros', img: crop(im, b), ancora: { x: 30 - b.x, y: 50 - b.y } }); }
    { const im = new Img(40, 50); const f = beacon(im, 4, 40, 30), b = bbox(im); frames.push({ name: 'bendera', img: crop(im, b), ancora: { x: 4 - b.x, y: 40 - b.y }, kain: { x: (f.x - b.x) * 2, y: (f.y - b.y) * 2, w: f.w * 2, h: f.h * 2 } }); }
    [['tamu-a', C('action')], ['tamu-b', C('roof')]].forEach(([name, shirt]) => { const im = new Img(12, 12); person(im, 4, 10, shirt, false); const b = bbox(im); frames.push({ name, img: crop(im, b), ancora: { x: 4 - b.x, y: 10 - b.y } }); });
    [['papan', C('outline')], ['papan-menunggu', C('wait-fill')]].forEach(([name, warna]) => { // pasir berbingkai 1 px, 9-slice
      const im = new Img(26, 18), m = new Set(); im.rect(1, 1, 24, 16, C('sand'), m); outline(im, m, warna);
      frames.push({ name, img: im, potong9: { kiri: 4, atas: 4, kanan: 4, bawah: 4 } });
    });
    [['petak', false], ['petak-mati', true]].forEach(([name, mati]) => {
      const ox = X0 - 65, oy = Y0 + 16 - 1, im = new Img(130, 66);
      const dasar = mati ? C('lights-off') : C('sand'), garis = mati ? C('wall-shade') : C('border');
      for (let y = 0; y < im.h; y++) for (let x = 0; x < im.w; x++) {
        const wx = x + ox, wy = y + oy; if (!insideLot(wx, wy)) continue;
        const edge = !insideLot(wx + 1, wy) || !insideLot(wx - 1, wy) || !insideLot(wx, wy + 1) || !insideLot(wx, wy - 1);
        im.p[y * im.w + x] = edge ? C('outline') : (((wx + 2 * wy) % 16 === 0 || (wx - 2 * wy + 4000) % 16 === 0) ? garis : dasar);
      }
      const b = bbox(im); frames.push({ name, img: crop(im, b), ancora: { x: 65 - b.x, y: 1 - b.y } });
    });

    // ---- kemas (rak per baris) ----
    const PAD = 1, MAXW = 300;
    const order = [...frames].sort((a, b) => b.img.h - a.img.h);
    let cx = PAD, cy = PAD, rowH = 0, aw = 0;
    for (const f of order) {
      if (cx + f.img.w + PAD > MAXW) { cx = PAD; cy += rowH + PAD; rowH = 0; }
      f.x = cx; f.y = cy; cx += f.img.w + PAD; rowH = Math.max(rowH, f.img.h); aw = Math.max(aw, cx);
    }
    const ah = cy + rowH + PAD;
    const atlas = new Img(aw, ah);
    for (const f of order) for (let y = 0; y < f.img.h; y++) for (let x = 0; x < f.img.w; x++) atlas.p[(f.y + y) * aw + f.x + x] = f.img.p[y * f.img.w + x];

    // ---- peran warna: tiap piksel atlas menyimpan peran (nama token), bukan warna jadi ----
    const roles = [], roleIdx = new Map(), byHex = new Map();
    for (const [name, hx] of pal.dipakai) { if (!byHex.has(hx)) byHex.set(hx, []); byHex.get(hx).push(name); }
    const plane = Buffer.alloc(aw * ah), kembar = new Set();
    for (let k = 0; k < atlas.p.length; k++) {
      const c = atlas.p[k]; if (!c) continue;
      const names = byHex.get(c); if (!names) throw new Error('warna atlas bukan token: ' + c);
      if (names.length > 1) kembar.add(c + ':' + names.join('|'));
      const role = names[0];
      if (!roleIdx.has(role)) { roles.push({ peran: role, siang: c }); roleIdx.set(role, roles.length); }
      plane[k] = roleIdx.get(role);
    }
    const json = {
      versi: 1, skala: 2, ukuran: { w: aw * 2, h: ah * 2 },
      frames: {},
      susun: {
        catatan: 'Semua angka piksel pada 2x. ancora = titik jangkar di dalam frame. Gedung: letakkan frame di (jangkar petak - ancora); status memilih frame aktif/diam/mati. Jendela lantai f (0 = dasar): frame lantai0 untuk f=0, lantai1 untuk f>=1, pada kiri-atas frame gedung + (dx, dy - (f-1) * lantai.tinggi); kuning = bekerja, merah = gagal; gedung mati tidak menyalakan jendela. Asap hanya gedung boros; bendera hanya bila menunggu; tamu berdiri di depan pintu (jangkar kaki gedung penuh).',
        gedung: {
          penuh: { aktif: 'gedung-aktif', diam: 'gedung-diam', mati: 'gedung-mati', lantai: FLOORS, tapak: '2x2 ubin', jangkarPetak: 'gedung' },
          lobi: { aktif: 'lobi-aktif', diam: 'lobi-diam', mati: 'lobi-mati', lantai: 2, tapak: '1x1 ubin', jangkarPetak: 'lobi' },
        },
        lantai: { tinggi: FH * 2 },
        jendela,
        petak: { biasa: 'petak', mati: 'petak-mati', letak: 'ancora di sudut atas petak (kota-peta.json petak[n].atas); digambar di bawah gedung, menimpa kavling kosong' },
        asap: { frame: 'asap-boros', dx: -14 * 2, dy: (-FLOORS * FH + 13) * 2 },
        bendera: { frame: 'bendera', dx: 8 * 2, dy: (-FLOORS * FH + 18) * 2, catatan: 'angka item ditulis renderer di frames.bendera.kain' },
        tamu: [{ frame: 'tamu-a', dx: -16 * 2, dy: 32 * 2 }, { frame: 'tamu-b', dx: -23 * 2, dy: 35 * 2 }],
        papan: { biasa: 'papan', menunggu: 'papan-menunggu', catatan: 'potong 9 bagian (potong9); teks nama dan lencana digambar sebagai UI, bukan di atlas' },
      },
      peran: {
        catatan: 'bidang = satu byte per piksel atlas pada 1x (deflate lalu base64), 0 = kosong, n = warna[n-1]; renderer memetakan peran ke warna per waktu. siang = warna asli token.',
        warna: roles, bidang: { w: aw, h: ah, kode: 'deflate+base64', data: zlib.deflateSync(plane, { level: 9 }).toString('base64') }, kembar: [...kembar],
      },
    };
    for (const f of frames) {
      const rec = { x: f.x * 2, y: f.y * 2, w: f.img.w * 2, h: f.img.h * 2 };
      if (f.ancora) rec.ancora = { x: f.ancora.x * 2, y: f.ancora.y * 2 };
      if (f.dx !== undefined) { rec.dx = f.dx; rec.dy = f.dy; }
      if (f.kain) rec.kain = f.kain;
      if (f.potong9) rec.potong9 = { kiri: f.potong9.kiri * 2, atas: f.potong9.atas * 2, kanan: f.potong9.kanan * 2, bawah: f.potong9.bawah * 2 };
      json.frames[f.name] = rec;
    }
    for (const [a, t] of Object.entries(aliases)) json.frames[a] = { ...json.frames[t], alias: t };
    return { png: png(atlas, 2), json, ukuran: [aw * 2, ah * 2], jumlahFrame: Object.keys(json.frames).length };
  }

  return { buildDasar, buildAtlas };
};
