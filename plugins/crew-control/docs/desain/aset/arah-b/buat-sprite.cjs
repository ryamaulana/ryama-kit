// Sprite pixel art arah B "Kota kanal, pagi sampai senja".
// Satu daratan besar bertepi air: jalan, kanal, jembatan, taman, kebun, kincir, pelabuhan.
// Gedung proyek = warna penuh + garis tinta (bisa diklik). Pemandangan = pudar, tanpa garis tinta.
// Siklus waktu: warna kanvas dicampur ke tint per waktu; warna penanda tidak ikut.
// Digambar per piksel pada 1x dari tokens.css, keluar 2x.
// Pakai: node buat-sprite.cjs <tokens.css> <folder-keluar>
'use strict';
const fs = require('fs');
const zlib = require('zlib');
const path = require('path');

const [tokFile, outDir] = process.argv.slice(2);
const css = fs.readFileSync(tokFile, 'utf8');
const T = {}, N = {};
for (const m of css.matchAll(/--([\w-]+):\s*(#[0-9A-Fa-f]{6})/g)) T[m[1]] = m[2].toUpperCase();
for (const m of css.matchAll(/--([\w-]+):\s*([\d.]+)\s*;/g)) N[m[1]] = +m[2];
const C = (n) => { if (!T[n]) throw new Error('token hilang: --' + n); return T[n]; };
const NUM = (n) => { if (N[n] === undefined) throw new Error('token hilang: --' + n); return N[n]; };
const dimM = /--dim-city:\s*rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)/.exec(css);
const DIM = { c: '#' + [dimM[1], dimM[2], dimM[3]].map((v) => (+v).toString(16).padStart(2, '0')).join(''), a: +dimM[4] };

// ---------- warna ----------
const rgb = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const hex = (r, g, b) => '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('').toUpperCase();
function mix(a, b, t) { const A = rgb(a), B = rgb(b); return hex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); }
const HAZE = C('scenery-haze'), PM = NUM('scenery-mix');
const P = (n) => mix(C(n), HAZE, PM);           // pudar: pemandangan
const Pc = (c) => mix(c, HAZE, PM);

// ---------- kanvas dengan bendera per piksel ----------
const SEM = 1, DIMF = 2, GROUND = 4, WATER = 8;
class Img {
  constructor(w, h) { this.w = w; this.h = h; this.p = new Array(w * h).fill(null); this.f = new Uint8Array(w * h); this.blk = new Int16Array(w * h).fill(-1); }
  in(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h; }
  set(x, y, c, mask, sem) { x = Math.floor(x); y = Math.floor(y); if (!this.in(x, y)) return; const k = y * this.w + x; this.p[k] = c; this.f[k] = sem ? SEM : 0; if (mask) mask.add(k); }
  get(x, y) { return this.in(x, y) ? this.p[y * this.w + x] : undefined; }
  rect(x, y, w, h, c, mask, sem) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c, mask, sem); }
  blend(x, y, c, a) { x = Math.floor(x); y = Math.floor(y); if (!this.in(x, y)) return; const k = y * this.w + x; if (this.p[k]) this.p[k] = mix(this.p[k], c, a); }
}
function crop(img, x0, y0, w, h) {
  const o = new Img(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const s = (y + y0) * img.w + (x + x0), d = y * w + x; o.p[d] = img.p[s]; o.f[d] = img.f[s]; }
  return o;
}
function finish(img, tod) {
  const tint = C('tod-' + tod + '-tint'), tm = NUM('tod-' + tod + '-mix'), wt = C('tod-' + tod + '-water');
  for (let k = 0; k < img.p.length; k++) {
    let c = img.p[k]; if (!c) continue;
    if (!(img.f[k] & SEM) && tm > 0) c = mix(c, (img.f[k] & WATER) ? wt : tint, tm);
    if (img.f[k] & DIMF) c = mix(c, DIM.c, (img.f[k] & SEM) ? 0.35 : 0.55); // fasad di bawah ruangan: mundur, penanda tetap terbaca
    img.p[k] = c;
  }
}
function png(img, scale, file) {
  const W = img.w * scale, H = img.h * scale;
  const raw = Buffer.alloc((W * 4 + 1) * H);
  for (let y = 0; y < H; y++) {
    raw[y * (W * 4 + 1)] = 0;
    for (let x = 0; x < W; x++) {
      const c = img.p[Math.floor(y / scale) * img.w + Math.floor(x / scale)];
      const o = y * (W * 4 + 1) + 1 + x * 4;
      if (c) { const v = rgb(c); raw[o] = v[0]; raw[o + 1] = v[1]; raw[o + 2] = v[2]; raw[o + 3] = 255; }
    }
  }
  const crcT = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; crcT[n] = c >>> 0; }
  const crc = (b) => { let c = 0xFFFFFFFF; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 6;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]));
}
function outline(img, mask, color = C('outline')) {
  const add = [];
  for (const k of mask) {
    const x = k % img.w, y = Math.floor(k / img.w);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (img.in(nx, ny) && !mask.has(ny * img.w + nx)) add.push([nx, ny]);
    }
  }
  for (const [x, y] of add) img.set(x, y, color, null, true); // garis tinta = penanda bisa diklik, tidak diwarnai waktu
}
let seed = 11;
const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };

// ---------- isometrik 2:1 ----------
function edges(X, Y, hw, x) {
  const hh = hw / 2;
  const left = x < X;
  const u = left ? x - (X - hw) : (X + hw - 1) - x;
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
// Putaran 3: daratan jauh lebih besar dari layar (i -16..44, j -18..pantai). Distrik proyek tetap di posisi layar yang sama.
const WW = 2000, WH = 1320;
const VIEW = { x: 640, y: 380, w: 720, h: 480 };       // kota 1440 (2x) = 1440 x 960
const X0 = VIEW.x + 330, Y0 = VIEW.y + 72;            // ubin (0,0) di posisi layar yang sama dengan putaran 2
const IMIN = -16, IMAX = 44, JMIN = -18, JMAX = 44;
const NI = IMAX, NJ = JMAX;
const MINI = { x: 400, y: 170, w: 1572, h: 960, div: 12 }; // peta kecil: potongan dunia, diperkecil 12x, keluar 2x
const tileTop = (i, j) => ({ x: X0 + (i - j) * 16, y: Y0 + (i + j) * 8 });
const tileCenter = (i, j) => ({ x: X0 + (i - j) * 16, y: Y0 + (i + j) * 8 + 8 });

const FLOORS = ['lobi', 'prd', 'ux', 'architect', 'backlog', 'pemeriksa-backlog', 'be', 'ui-designer', 'fe', 'qa', 'ui-critic', 'cyber']; // lo-fi: L lobi, 1 prd ... 11 cyber
const PROJ = [ // urut kemunculan -> petak tetap (blok bi, bj)
  { id: 'ryama-kit', b: [2, 2], state: 'aktif', wait: 2, smoke: 'boros', lit: ['lobi', 'qa', 'be', 'architect', 'ui-designer'], fail: ['fe'], guests: 2 },
  { id: 'crew-control', b: [2, 0], state: 'aktif', wait: 1, lit: ['lobi', 'ux', 'be'], guests: 1 },
  { id: 'api-gudang', b: [4, 0], state: 'aktif', lit: ['lobi', 'qa', 'fe', 'be'], guests: 1 },
  { id: 'skripsi-nlp', b: [4, 1], state: 'diam', fail: ['prd'] },
  { id: 'toko-kopi-web', b: [0, 2], state: 'diam' },
  { id: 'ujian-online', b: [1, 2], state: 'diam' },
  { id: 'landing-studio', b: [0, 3], state: 'mati' },
  { id: 'dotfiles', b: [2, 1], state: 'diam', lobi: true },
  { id: 'kebun-data', b: [-1, 3], state: 'diam', wait: 2, edge: true, boardY: 640 },          // terpotong tepi kiri
  { id: 'bot-laporan', b: [5, 0], state: 'aktif', lit: ['be', 'fe'], edge: true, boardY: 720 }, // terpotong tepi kanan
  { id: 'arsip-foto', b: [-3, -2], state: 'diam' },                              // di luar layar (peta kecil)
  { id: 'cv-online', b: [8, 2], state: 'diam' },
];
const SCENE = { // blok pemandangan
  '0,0': 'plaza', '1,0': 'park', '3,0': 'garden', '0,1': 'grove', '3,1': 'park', '1,1': 'park',
  '4,2': 'grove', '3,2': 'market', '1,3': 'garden', '2,3': 'field', '3,3': 'park', '4,3': 'park',
};
const blockOf = (i, j) => [Math.floor((i - 1) / 5), Math.floor((j - 1) / 5)];
const projAt = {}; PROJ.forEach((p, n) => { projAt[p.b.join(',')] = n; });

const mod5 = (n) => ((n % 5) + 5) % 5;
const KINDS = ['park', 'grove', 'garden', 'field', 'grove', 'park', 'plaza', 'garden', 'market', 'grove', 'park', 'field'];
const sceneOf = (bi, bj) => SCENE[bi + ',' + bj] || KINDS[(((bi * 7 + bj * 13) % 12) + 12) % 12];
const coastJ = (i) => 19 + Math.max(0, i - 22) + (mod5(i * 7) === 0 && i > 12 ? 1 : 0); // pantai kiri bawah, menurun ke kanan
function tileType(i, j) {
  if (i < IMIN || i > IMAX || j < JMIN || j > JMAX) return 'sea';
  const cj = coastJ(i);
  if (j >= cj) return (j === cj && ((i >= 6 && i <= 10) || (i >= 26 && i <= 36 && i % 3))) ? 'beach' : 'sea';
  if (i >= -10 && i <= -6 && j >= 8 && j <= 12) return 'canal';  // danau barat (sumber sungai)
  if (i >= 22 && i <= 27 && j >= -11 && j <= -6) return 'canal';  // danau timur (digeser: petak bot-laporan)
  if (i >= 21 && i <= 24 && j >= 16) return 'sea';               // teluk
  if (i >= 15 && i <= 17 && j >= 10 && j <= 12) return 'canal';  // kolam ujung sungai
  if (j === 10 && i <= 16) return mod5(i) === 0 ? 'bridge' : 'canal';     // sungai
  if (i === 5 && j >= 11) return mod5(j) === 0 ? 'bridge2' : 'canal';    // kanal ke pelabuhan
  if (j === -5 && i <= 21) return mod5(i) === 0 ? 'bridge' : 'canal';    // kanal utara
  if (mod5(i) === 0 || mod5(j) === 0) return 'road';
  const [bi, bj] = blockOf(i, j);
  if (projAt[bi + ',' + bj] !== undefined) return 'lot';
  return sceneOf(bi, bj);
}
const isWater = (t) => t === 'sea' || t === 'canal';

function ground(img) {
  const QUAY = 6;
  const tAt = (x, y) => { const dx = x + 0.5 - X0, dy = y + 0.5 - Y0; return { fi: dx / 32 + dy / 16, fj: dy / 16 - dx / 32 }; };
  const typeAt = (x, y) => { const { fi, fj } = tAt(x, y); return tileType(Math.floor(fi), Math.floor(fj)); };
  for (let y = 0; y < img.h; y++) for (let x = 0; x < img.w; x++) {
    const { fi, fj } = tAt(x, y); const i = Math.floor(fi), j = Math.floor(fj);
    const t = tileType(i, j);
    const k = y * img.w + x;
    if (isWater(t) || t === 'bridge' || t === 'bridge2') {
      // dinding tepi: air tepat di bawah daratan
      let d = 0; for (let q = 1; q <= QUAY; q++) { const tt = typeAt(x, y - q); if (!isWater(tt)) { d = q; break; } }
      if (d && t !== 'bridge' && t !== 'bridge2') { img.p[k] = d === 1 ? P('plaza') : d === QUAY ? P('soil-edge') : P('quay'); }
      else if (t === 'bridge' || t === 'bridge2') { const u = t === 'bridge' ? fi - i : fj - j; img.p[k] = (u < 0.12 || u > 0.88) ? P('soil-edge') : P('plaza'); }
      else img.p[k] = P('sea');
      img.f[k] = (img.p[k] === P('sea')) ? GROUND | WATER : GROUND; continue;
    }
    const [bi, bj] = blockOf(i, j);
    img.blk[k] = projAt[bi + ',' + bj] !== undefined && t === 'lot' ? projAt[bi + ',' + bj] : -1;
    let c;
    const u = fi - i, v = fj - j;
    if (t === 'road') c = ((x + 2 * y) % 24 === 0) ? P('plaza') : P('road');
    else if (t === 'lot') {
      const p = PROJ[projAt[bi + ',' + bj]];
      const base = p.state === 'mati' ? C('lights-off') : C('sand');
      c = ((x + 2 * y) % 16 === 0 || (x - 2 * y + 4000) % 16 === 0) ? (p.state === 'mati' ? C('wall-shade') : C('border')) : base;
    } else if (t === 'plaza' || t === 'market') c = ((x + 2 * y) % 12 === 0 || (x - 2 * y + 4000) % 12 === 0) ? P('road') : P('plaza');
    else if (t === 'garden') c = Math.floor(fi * 3) % 2 ? P('grass') : P('tree-dark');
    else if (t === 'field') c = Math.floor(fj * 3) % 2 ? P('field') : P('sand');
    else if (t === 'harbor') c = P('plaza');
    else if (t === 'beach') c = ((x * 5 + y * 3) % 23 === 0) ? P('plaza') : P('sand');
    else c = ((x * 7 + y * 13) % 29 === 0) ? P('tree-dark') : P('grass');
    if (t === 'park' && (Math.abs(u - 0.5) < 0.08 || Math.abs(v - 0.5) < 0.08) && ((i + j) % 2 === 0)) c = P('plaza'); // jalan setapak taman
    img.p[k] = c; img.f[k] = GROUND;
  }
  // garis tinta di tepi petak proyek
  const add = [];
  for (let y = 1; y < img.h - 1; y++) for (let x = 1; x < img.w - 1; x++) {
    const k = y * img.w + x; if (img.blk[k] < 0) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (img.blk[k + dy * img.w + dx] !== img.blk[k]) { add.push(k); break; }
  }
  for (const k of add) { img.p[k] = C('outline'); img.f[k] = SEM | GROUND; }
  // riak dan buih
  for (let n = 0; n < img.w * img.h / 700; n++) {
    const x = Math.floor(rnd() * img.w), y = Math.floor(rnd() * img.h);
    if (img.p[y * img.w + x] === P('sea') && img.p[y * img.w + x + 3] === P('sea')) { img.rect(x, y, 4, 1, P('sea-deep')); if (rnd() > 0.5) img.rect(x + 1, y - 1, 2, 1, Pc(C('surface'))); }
  }
  for (let y = 1; y < img.h; y++) for (let x = 0; x < img.w; x++) {
    const k = y * img.w + x;
    if (img.p[k] === P('sea') && img.p[k - img.w] === P('soil-edge') && (x % 3)) img.p[k] = Pc(C('surface'));
  }
}

// ---------- objek ----------
const objs = []; // { d: kedalaman, draw }
function tree(img, x, y) {
  const m = new Set();
  img.rect(x, y - 3, 1, 3, P('soil-edge'));
  img.rect(x - 3, y - 9, 7, 6, P('grass'), m); img.rect(x - 2, y - 11, 5, 2, P('grass'), m);
  img.rect(x + 1, y - 8, 3, 5, P('tree-dark')); img.rect(x - 3, y - 4, 7, 1, P('tree-dark'));
  img.set(x - 1, y - 9, Pc(C('surface')));
}
function lamp(img, x, y, on) {
  img.rect(x, y - 10, 1, 10, P('window-off'));
  img.rect(x - 1, y - 12, 3, 2, on ? C('streetlamp-on') : P('lights-off'));
  if (on) { img.blend(x - 2, y - 11, C('streetlamp-on'), 0.5); img.blend(x + 2, y - 11, C('streetlamp-on'), 0.5); }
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
function ship(img, x, y, L) { // kapal lewat sepanjang arah (2,1)
  for (let t = 0; t < L; t++) {
    const cx = x + 2 * t, cy = y + t;
    const w = (t < 3 || t > L - 3) ? 3 : 6;          // lambung meruncing di ujung
    img.rect(cx, cy - w + 3, 2, w - 2, P('roof')); img.rect(cx, cy + 1, 2, 2, P('soil-edge'));
    img.rect(cx, cy - w + 1, 2, 2, P('wall-light'));
  }
  box(img, x + 2 * (L - 8), y + (L - 8) - 10, 6, 6, P('wall-light'), P('wall-light'), P('wall-shade'));
  img.rect(x + 2 * (L - 12), y + (L - 12) - 14, 3, 6, P('roof'));
  for (let t = 1; t < 22; t += 2) { img.set(x - 2 * t, y + 1 - t + t, Pc(C('surface'))); img.set(x - 2 * t - 1, y + 3 - t + t + 1, Pc(C('surface'))); }
}
function cloud(img, x, y, w) {
  // gumpalan lingkaran (rasio 2:1), bayangan jatuh di bawahnya
  const puffs = [[0.2, 0.6, 0.22], [0.45, 0.4, 0.3], [0.72, 0.6, 0.22], [0.5, 0.75, 0.4]];
  const inside = (px, py) => puffs.some(([cx, cy, r]) => { const dx = (px - cx * w) / (r * w), dy = (py - cy * w * 0.4) / (r * w * 0.5); return dx * dx + dy * dy <= 1; });
  for (let j = -2; j < w * 0.5; j++) for (let i = 0; i < w; i++) if (inside(i, j)) img.blend(x + i + 6, y + j + 18, C('outline'), 0.07);
  for (let j = -2; j < w * 0.5; j++) for (let i = 0; i < w; i++) if (inside(i, j)) img.blend(x + i, y + j, C('cloud'), NUM('cloud-mix'));
}
function bird(img, x, y) { const c = P('text-muted'); img.set(x, y, c); img.set(x + 1, y + 1, c); img.set(x + 2, y, c); img.set(x + 3, y - 1, c); img.set(x - 1, y - 1, c); }
function pier(img, x, y, len) { for (let t = 0; t < len; t++) { img.rect(x - 2 * t, y + t, 6, 2, P('soil-edge')); if (t % 4 === 0) img.rect(x - 2 * t, y + t + 2, 1, 3, P('outline')); } }

// gedung proyek: warna penuh, garis tinta
function building(img, X, Y, o) {
  const hw = o.hw, fh = 8, H = o.floors.length * fh;
  const off = o.state === 'mati';
  const wl = off ? C('lights-off') : C('wall-light'), ws = off ? C('lights-off') : C('wall-shade'), rf = off ? C('lights-off') : C('roof');
  const mask = new Set();
  const winCols = hw === 32 ? [[3, 6], [10, 13], [17, 20], [24, 27]] : [[4, 7]];
  for (let x = X - hw; x < X + hw; x++) {
    const e = edges(X, Y, hw, x); if (!e) continue;
    for (let y = e.back - H; y <= e.front - H; y++) img.set(x, y, rf, mask);
    for (let y = e.front - H + 1; y <= e.front; y++) {
      const d = e.front - y, f = Math.floor(d / fh), r = d % fh;
      let c = e.left ? wl : ((off && (x + y) % 2 === 0) ? C('text-muted') : ws);
      let sem = false;
      const isDoor = e.left && f === 0 && e.u >= hw - 10 && e.u <= hw - 6 && r <= 5;
      if (isDoor) c = C('outline');
      else {
        const wc = winCols.find(([a, b]) => e.u >= a && e.u <= b);
        if (wc && r >= 2 && r <= 5 && !(f === 0 && e.left && e.u >= hw - 12)) {
          const st = o.floors[f];
          c = (st === 'lit' && !off) ? C('lamp') : (st === 'fail' && !off) ? C('lamp-fail') : C('window-off');
          sem = c === C('lamp') || c === C('lamp-fail'); // lampu merah = gagal (putaran 4: tanpa silang)
        }
      }
      if (r === 0 && d > 0 && !isDoor && c !== C('lamp') && c !== C('lamp-fail')) c = e.left ? ws : C('text-muted');
      img.set(x, y, c, mask, sem);
    }
  }
  const top = Y - H;
  let smoke = null;
  if (hw === 32) {
    const cx = X - 14, cb = top + 13;
    box(img, cx, cb - 4, 3, 8, wl, wl, ws, mask);
    if (o.smoke) smoke = { cx, cb };
  }
  outline(img, mask);
  if (smoke) {
    const sc = C('smoke-boros'); // asap hanya untuk boros
    const ms = new Set(), { cx, cb } = smoke;
    img.rect(cx - 2, cb - 21, 5, 4, sc, ms, true); img.rect(cx - 8, cb - 30, 7, 5, sc, ms, true); img.rect(cx - 15, cb - 41, 9, 6, sc, ms, true);
    outline(img, ms, C('surface'));
  }
  return { top, front: Y + hw * (hw === 32 ? 1 : 1) };
}
function beacon(img, x, yBase, h = 56, right = false) {
  for (let y = yBase - h; y <= yBase; y++) img.set(x, y, C('outline'), null, true);
  img.rect(x - 1, yBase - h - 1, 3, 1, C('outline'), null, true);
  const fw = 24, fh = 17, fx = right ? x + 1 : x - fw, fy = yBase - h;
  const m = new Set();
  img.rect(fx, fy, fw, fh, C('wait-fill'), m, true);
  outline(img, m);
  return { x: fx, y: fy, w: fw, h: fh };
}

// ---------- susun kota ----------
function buildWorld(o = {}) {
  seed = 11; objs.length = 0;
  const img = new Img(WW, WH);
  ground(img);
  // bunga di taman (pudar)
  { const fl = [C('roof'), C('field'), C('surface'), C('wait-tint')]; for (let q = 0; q < 4200; q++) { const x = Math.floor(rnd() * img.w), y = Math.floor(rnd() * img.h); if (img.p[y * img.w + x] === P('grass') && img.p[y * img.w + x + 1] === P('grass')) { const c = Pc(fl[q % 4]); img.set(x, y, c); img.set(x + 1, y, c); } } }
  const anchors = {};
  const towerRects = [], flagRects = [];
  const lampsOn = o.tod === 'sore' || o.tod === 'senja';
  // gedung proyek
  PROJ.forEach((p, n) => {
    const a = 1 + 5 * p.b[0], b = 1 + 5 * p.b[1];
    const hw = p.lobi ? 16 : 32;
    const X = X0 + (a - b) * 16, Y = p.lobi ? Y0 + (a + b + 3) * 8 : Y0 + (a + b + 2) * 8;
    const floors = p.lobi ? ['dark', 'dark'] : FLOORS.map((f) => (p.fail || []).includes(f) ? 'fail' : (p.lit || []).includes(f) ? 'lit' : 'dark');
    const H = floors.length * 8;
    const skip = o.skip === p.id;
    anchors[p.id] = { X, Y, hw, H, a, b };
    if (Math.abs(X - VIEW.x - 360) < 420) towerRects.push({ id: p.id, x: X - hw, y: Y - H - (p.smoke ? 44 : 14), w: hw * 2, h: H + hw + (p.smoke ? 44 : 14) });
    if (!skip) objs.push({ d: Y + hw, draw: () => building(img, X, Y, { hw, floors, state: p.state, smoke: p.smoke }) });
    if (!skip) {
      const door = { x: X - (hw === 32 ? 9 : 5), y: Y + hw - (hw === 32 ? 5 : 3) };
      for (let g = 0; g < (p.guests || 0); g++) objs.push({ d: door.y + 5 + g * 3, draw: () => person(img, door.x - 7 - g * 7, door.y + 5 + g * 3, g % 2 ? C('action') : C('roof'), false) });
    }
    if (p.wait && !skip) {
      const px = X + 8, py = Y - H + 18; // suar di atap: jelas milik gedung ini
      objs.push({ d: Y + hw + 1, draw: () => { const f = beacon(img, px, py, 30, true); anchors[p.id].flag = f; } });
      flagRects.push({ id: p.id, x: px, y: py - 30, w: 26, h: 18 });
    }
  });
  // pemandangan per blok
  const blocks = [];
  for (let bi = -4; bi <= 9; bi++) for (let bj = -4; bj <= 9; bj++) if (projAt[bi + ',' + bj] === undefined) blocks.push([bi, bj, sceneOf(bi, bj)]);
  for (const [bi, bj, kind] of blocks) {
    const a = 1 + 5 * bi, b = 1 + 5 * bj;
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
    if (kind === 'harbor') { const c = at(a + 3, b + 1); objs.push({ d: c.y, draw: () => tree(img, c.x, c.y) }); }
  }
  // pohon di tepi jalan
  for (let i = IMIN + 1; i < NI; i += 2) for (let j = JMIN + 1; j < NJ; j += 2) {
    const t = tileType(i, j); if (t !== 'park' && t !== 'garden') continue;
    if (mod5(i) !== 1 && mod5(j) !== 1) continue;
    const c = tileCenter(i, j); if (rnd() > 0.45) objs.push({ d: c.y - 4, draw: () => tree(img, c.x, c.y - 4) });
  }
  // lampu jalan di persimpangan
  for (let i = -15; i < NI; i += 5) for (let j = -15; j < NJ; j += 5) {
    if (tileType(i, j) !== 'road') continue;
    const c = tileTop(i, j); objs.push({ d: c.y + 14, draw: () => lamp(img, c.x + 8, c.y + 14, lampsOn) });
  }
  // penduduk di jalan (pudar)
  const shirts = [C('action'), C('roof'), C('energy-normal'), C('wall-shade'), C('sea-deep')];
  for (let q = 0; q < 170; q++) {
    const i = IMIN + Math.floor(rnd() * (NI - IMIN)), j = JMIN + Math.floor(rnd() * (NJ - JMIN)); if (tileType(i, j) !== 'road' && tileType(i, j) !== 'bridge' && tileType(i, j) !== 'bridge2' && tileType(i, j) !== 'market' && tileType(i, j) !== 'plaza') continue;
    const c = tileCenter(i, j); const x = c.x + Math.round(rnd() * 10 - 5), y = c.y + Math.round(rnd() * 4 - 2);
    const sh = shirts[q % shirts.length]; objs.push({ d: y, draw: () => person(img, x, y, sh, true) });
  }
  // pelabuhan: dermaga + perahu tambat di teluk
  const hb = tileTop(13, 19); objs.push({ d: hb.y + 2, draw: () => { pier(img, hb.x, hb.y + 4, 14); pier(img, hb.x + 40, hb.y + 24, 12); } });
  [[hb.x - 4, hb.y + 22, C('roof')], [hb.x + 30, hb.y + 40, C('action')], [hb.x - 36, hb.y + 12, C('field')]].forEach(([x, y, c]) => objs.push({ d: y + 2, draw: () => sailboat(img, x, y, c) }));
  // perahu di kanal
  [[tileCenter(7, 10), C('roof')], [tileCenter(13, 10), C('action')], [tileCenter(16, 11), C('field')], [tileCenter(-2, 10), C('action')], [tileCenter(-8, 10), C('roof')], [tileCenter(8, -5), C('field')], [tileCenter(-6, -5), C('roof')], [tileCenter(5, 14), C('field')]].forEach(([c, col]) => objs.push({ d: c.y, draw: () => { img.rect(c.x - 5, c.y - 1, 10, 2, P('wall-light')); img.rect(c.x - 4, c.y + 1, 8, 1, Pc(col)); } }));
  // laut: kapal dan perahu lewat (koordinat tampilan + VIEW)
  const V = (x, y) => [VIEW.x + x, VIEW.y + y];
  const typeAtPx = (x, y) => { const dx = x + 0.5 - X0, dy = y + 0.5 - Y0; return tileType(Math.floor(dx / 32 + dy / 16), Math.floor(dy / 16 - dx / 32)); };
  const openSea = (x, y, w, h) => { for (let a = -8; a <= w + 8; a += 4) for (let b = -14; b <= h + 6; b += 4) if (typeAtPx(x + a, y + b) !== 'sea') return false; return true; };
  const placeAt = (n, w, h, fn, tries = 4000, pre = []) => { const got = [...pre]; for (let t = 0; t < tries && got.length < n; t++) { const x = Math.floor(rnd() * img.w), y = Math.floor(rnd() * img.h); if (openSea(x, y, w, h) && got.every(([p, q]) => Math.abs(p - x) > 60 || Math.abs(q - y) > 30)) got.push([x, y]); } got.forEach(([x, y]) => fn(x, y)); return got; };
  const seaShips = placeAt(9, 90, 48, (x, y) => { const L = 36 + Math.floor(rnd() * 10); objs.push({ d: y + L, draw: () => ship(img, x, y, L) }); }, 4000, [V(40, 410), V(250, 440)].filter(([x, y]) => openSea(x, y, 90, 48)));
  const sc = [C('roof'), C('action'), C('field'), C('wall-light')]; let si = 0;
  placeAt(34, 14, 4, (x, y) => { const c = sc[si++ % 4]; objs.push({ d: y, draw: () => sailboat(img, x, y, c) }); }, 6000, [V(120, 380), V(330, 430), V(60, 470)].filter(([x, y]) => openSea(x, y, 14, 4)));
  objs.sort((p, q) => p.d - q.d).forEach((ob) => ob.draw());
  // kilau matahari rendah di air (sore, senja)
  if (lampsOn) for (let q = 0; q < 700; q++) { const x = Math.floor(rnd() * img.w), y = Math.floor(rnd() * img.h); const k = y * img.w + x; if (img.f[k] & WATER) { const L = 2 + Math.floor(rnd() * 4); for (let t = 0; t < L; t++) img.set(x + t, y, C('streetlamp-on'), null, true); } }
  // awan dan burung di atas segalanya
  // awan hanya di atas laut (tidak menutup petak)
  { let n = 0; for (let t = 0; t < 3000 && n < 14; t++) { const x = Math.floor(rnd() * img.w), y = Math.floor(rnd() * img.h), w = 34 + Math.floor(rnd() * 20); if (openSea(x, y, w, w * 0.5 + 20)) { cloud(img, x, y, w); n++; } } }
  for (let q = 0; q < 16; q++) { const x = Math.floor(rnd() * img.w), y = Math.floor(rnd() * img.h); bird(img, x, y); bird(img, x + 11, y - 5); }
  [[...V(430, 46)], [...V(442, 40)], [...V(452, 50)], [...V(600, 140)], [...V(612, 134)]].forEach(([x, y]) => bird(img, x, y));
  return { img, anchors, towerRects, flagRects };
}

// ---------- di dalam lantai (putaran 4: ruangan diperbesar, 4x) ----------
// Satu lantai dari dalam: dinding depan dipotong rendah, perabot, penghuni di meja, tamu di pintu lift.
// Di bawahnya 2 fasad lantai (lo-fi) lalu memudar ke langit. Gambar menutup seluruh kanvas Gedung (1020 x tinggi frame).
const RYAMA = [ // indeks = nomor lantai (0 = lobi), urutan lo-fi
  { a: 'lobi', s: 'bekerja' }, { a: 'prd', s: 'diam' }, { a: 'ux', s: 'diam' }, { a: 'architect', s: 'menunggu' },
  { a: 'backlog', s: 'diam' }, { a: 'pemeriksa-backlog', s: 'belum' }, { a: 'be', s: 'bekerja' },
  { a: 'ui-designer', s: 'menunggu' }, { a: 'fe', s: 'gagal' }, { a: 'qa', s: 'bekerja' }, { a: 'ui-critic', s: 'belum' }, { a: 'cyber', s: 'belum' },
];
const SEL = 7;
function bigPerson(img, x, feet, shirt, opt = {}) {
  const m = new Set(), top = feet - (opt.seated ? 16 : 18);
  img.rect(x - 3, top, 7, 3, C('text'), m);
  img.rect(x - 3, top + 3, 7, 4, C('sand'), m);
  if (opt.back) img.rect(x - 3, top + 3, 7, 2, C('text'), m);
  else { img.set(x - 2, top + 4, C('outline'), m); img.set(x + 2, top + 4, C('outline'), m); }
  img.rect(x - 4, top + 7, 9, 6, shirt, m);
  img.set(x - 4, top + 12, C('sand'), m); img.set(x + 4, top + 12, C('sand'), m);
  if (opt.seated) img.rect(x - 3, top + 13, 7, 3, C('window-off'), m);
  else { img.rect(x - 3, top + 13, 3, 4, C('window-off'), m); img.rect(x + 1, top + 13, 3, 4, C('window-off'), m); img.rect(x - 3, top + 17, 3, 1, C('outline'), m); img.rect(x + 1, top + 17, 3, 1, C('outline'), m); }
  outline(img, m); // orang = penghuni/tamu, bisa diketuk
  return { x: x - 5, y: top - 1, w: 11, h: feet - top + 2 };
}
function roomScene(IW, IH) {
  const S = NUM('scale-room'), W = 5, D = 4, WALL = 40, FL = 24, SLAB = 5, NB = 3; // NB: lantai di bawah (2 utuh + 1 memudar)
  const ox = 118, oy = 23 + WALL; // ruangan 720 px (x 270..990), dinding atas di y 115
  const img = new Img(IW, IH);
  const Q = (u, v, z = 0) => ({ x: ox + (u - v) * 16, y: oy + (u + v) * 8 - z });
  const uvAt = (x, y) => { const dx = x + 0.5 - ox, dy = y + 0.5 - oy; return { u: dy / 16 + dx / 32, v: dy / 16 - dx / 32 }; };
  const frac = (n) => n - Math.floor(n);
  const anchors = {};
  img.rect(0, 0, IW, IH, C('sky'));
  // awan jauh di bawah dan di samping (kita di lantai 7, di atas kota air)
  cloud(img, 6, 196, 40); cloud(img, 150, 200, 46); cloud(img, 160, 4, 26); cloud(img, 40, 236, 36);
  bird(img, 14, 150); bird(img, 23, 146); bird(img, 196, 70);
  // fasad lantai di bawah ruangan
  const bmask = new Set();
  const xL = ox - D * 16, xM = ox + (W - D) * 16, xR = ox + W * 16;
  const yF = (x) => x < xM ? oy + D * 8 + Math.floor((x - xL) / 2) : oy + W * 8 + Math.floor((xR - 1 - x) / 2);
  const winL = [[6, 16], [26, 36], [46, 56]], winR = [[6, 16], [26, 36], [46, 56], [64, 74]];
  const G = SLAB + NB * FL;
  const bayer = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
  for (let x = xL; x < xR; x++) {
    const left = x < xM, t = left ? x - xL : x - xM, y0 = yF(x);
    for (let d = 1; d <= G; d++) {
      let c, sem = false;
      const y = y0 + d;
      if (d <= SLAB) c = d === SLAB ? C('outline') : (left ? C('soil-edge') : mix(C('soil-edge'), C('outline'), 0.35));
      else {
        const kf = Math.floor((d - SLAB - 1) / FL), r = (d - SLAB - 1) % FL, rm = RYAMA[SEL - 1 - kf];
        if (kf === NB - 1 && (r / FL) * 16 > bayer[y % 4][x % 4]) continue; // lantai ketiga memudar ke langit
        c = left ? C('wall-light') : C('wall-shade');
        if (r === FL - 1) c = left ? C('wall-shade') : C('text-muted');
        const wn = (left ? winL : winR).find(([a, b]) => t >= a && t <= b);
        if (wn && r >= 7 && r <= 17) {
          c = rm.s === 'bekerja' || rm.s === 'menunggu' ? C('lamp') : rm.s === 'gagal' ? C('lamp-fail') : C('window-off');
          sem = c !== C('window-off');
          if (t === wn[0] || t === wn[1] || r === 7 || r === 17) { c = C('outline'); sem = false; }
        }
      }
      img.set(x, y, c, kf_ok(d) ? bmask : null, sem);
    }
  }
  function kf_ok(d) { return d <= SLAB + 2 * FL; } // garis tinta hanya di 2 lantai utuh (bisa diketuk)
  // lantai ruangan
  for (let y = 0; y < IH; y++) for (let x = xL; x < xR; x++) {
    const { u, v } = uvAt(x, y); if (u < 0 || u >= W || v < 0 || v >= D) continue;
    let c = ((frac(u * 2) < 0.06 && u > 0.2) || (frac(v + (Math.floor(u * 2) % 2) * 0.5) < 0.03 && v > 0.2)) ? C('border') : C('room-floor');
    if (u >= 1.5 && u < 3.7 && v >= 0.9 && v < 3.0) c = (u < 1.62 || u >= 3.58 || v < 1.02 || v >= 2.88) ? C('quay') : C('surface-sunk'); // karpet
    img.set(x, y, c, bmask);
  }
  // dinding depan dipotong rendah (4 px) di dua tepi depan
  for (let x = xL; x < xR; x++) { const yb = yF(x); for (let z = 0; z < 4; z++) img.set(x, yb - z, z === 3 ? C('outline') : (x < xM ? C('wall-light') : C('wall-shade')), bmask); }
  // dinding belakang
  const wallTop = (x) => x < ox ? oy + Math.floor((ox - x) / 2) : oy + Math.floor((x - ox) / 2);
  for (let x = xL; x < xR; x++) {
    const yb = wallTop(x), left = x < ox;
    for (let z = 0; z < WALL; z++) {
      let c = left ? C('wall-light') : mix(C('wall-shade'), C('wall-light'), 0.45);
      if (z < 3) c = C('border'); if (z === WALL - 2) c = C('wall-shade'); if (z === WALL - 1) c = C('outline');
      if (x === ox || x === ox - 1) c = z === WALL - 1 ? C('outline') : C('wall-shade');
      img.set(x, yb - 1 - z, c, bmask, z === WALL - 1);
    }
  }
  const wallRect = (side, t0, t1, z0, z1, col, sem) => {
    for (let x = xL; x < xR; x++) {
      const t = side === 'L' ? (ox - x) / 16 : (x - ox) / 16; if (t < t0 || t >= t1) continue;
      const yb = wallTop(x);
      for (let z = z0; z < z1; z++) { const c = typeof col === 'function' ? col(t, z) : col; if (c) img.set(x, yb - 1 - z, c, null, sem); }
    }
  };
  // jendela dinding kiri: laut, kota kecil, awan (kota di atas air)
  wallRect('L', 0.6, 3.5, 11, 35, (t, z) => {
    if (z === 11 || z === 34 || t < 0.67 || t > 3.43 || Math.abs(t - 2.05) < 0.06) return C('outline');
    if (z < 18) return ((Math.floor(t * 16) + z) % 9 === 0) ? C('sea-deep') : C('sea');
    if (z < 20 && t > 0.9 && t < 1.7) return P('grass');
    if (z < 21 && t > 2.5 && t < 3.0) return P('roof');
    const cx = (t - 2.9) / 0.4, cz = (z - 27) / 3; if (cx * cx + cz * cz < 1) return C('cloud');
    const cx2 = (t - 1.2) / 0.28, cz2 = (z - 30) / 2; if (cx2 * cx2 + cz2 * cz2 < 1) return C('cloud');
    return mix(HAZE, C('sea'), 0.3);
  });
  wallRect('L', 0.6, 3.5, 10, 11, C('surface'));
  // papan tugas dinding kanan
  wallRect('R', 0.4, 2.5, 14, 35, (t, z) => (z === 14 || z === 34 || t < 0.46 || t > 2.44) ? C('outline') : C('surface'));
  const notes = [C('sea'), C('grass'), C('field'), C('roof'), C('sea-deep'), C('surface-sunk'), C('field')];
  [[0.6, 27], [1.1, 27], [1.6, 27], [0.6, 19], [1.1, 19], [1.6, 20], [2.0, 24]].forEach(([t, z], q) => wallRect('R', t, t + 0.38, z, z + 5, notes[q]));
  // pintu lift dinding kanan + penunjuk lantai
  wallRect('R', 3.1, 4.6, 0, 30, (t, z) => (t < 3.16 || t > 4.54 || z === 29 || Math.abs(t - 3.85) < 0.05) ? C('outline') : C('quay'));
  wallRect('R', 3.6, 4.1, 31, 36, (t, z) => (z === 31 || z === 35 || t < 3.65 || t > 4.05) ? C('outline') : C('surface'));
  // perabot + orang, urut kedalaman
  const objs2 = [];
  const deskAt = (u, v, hw, H, monitors, opts = {}) => {
    const c = Q(u, v), Y = c.y - hw / 2, m = new Set();
    objs2.push({ d: c.y + hw / 2, draw: () => {
      box(img, c.x, Y, hw, H, C('quay'), C('soil-edge'), mix(C('soil-edge'), C('outline'), 0.35), m);
      if (opts.ink) outline(img, m);
      const top = c.y - H;
      monitors.forEach((dx) => { const mm = new Set(); img.rect(c.x + dx - 5, top - 10, 11, 9, C('outline'), mm); img.rect(c.x + dx - 4, top - 9, 9, 7, C('window-off'), mm); img.rect(c.x + dx - 3, top - 7, 5, 1, C('sea'), mm); img.rect(c.x + dx - 3, top - 5, 6, 1, C('sea'), mm); img.rect(c.x + dx - 1, top - 1, 2, 2, C('outline'), mm); });
      if (opts.lamp) { img.rect(c.x + opts.lamp, top - 6, 1, 6, C('outline'), null, true); img.rect(c.x + opts.lamp - 2, top - 8, 5, 2, C('lamp'), null, true); }
      if (opts.flag) { const px = c.x + hw - 2, base = top; for (let y = base - 30; y <= base; y++) img.set(px, y, C('outline'), null, true); const fm = new Set(); img.rect(px + 1, base - 30, 14, 10, C('wait-fill'), fm, true); outline(img, fm); anchors.flag = { x: px + 1, y: base - 31, w: 15, h: 12 }; }
      if (opts.anchor) anchors[opts.anchor] = { x: c.x - hw, y: top - 12, w: hw * 2, h: H + hw + 12 };
    } });
  };
  const personAt = (u, v, shirt, opt, name) => { const c = Q(u, v); objs2.push({ d: c.y, draw: () => { const r = bigPerson(img, c.x, c.y, shirt, opt); if (name) anchors[name] = r; } }); };
  const plantAt = (u, v) => { const c = Q(u, v); objs2.push({ d: c.y + 3, draw: () => { box(img, c.x, c.y - 3, 6, 6, C('soil-edge'), C('roof'), mix(C('roof'), C('outline'), 0.3)); for (let j = 0; j < 12; j++) { const w = Math.round(5 * Math.sin(Math.PI * (j + 1) / 13)); img.rect(c.x - w, c.y - 20 + j, 2 * w + 1, 1, j % 3 ? C('grass') : C('tree-dark')); } } }); };
  const shelfAt = (u, v) => { const c = Q(u, v); objs2.push({ d: c.y + 4, draw: () => { box(img, c.x, c.y - 4, 8, 26, C('wall-shade'), C('soil-edge'), mix(C('soil-edge'), C('outline'), 0.35)); const bk = [C('sea-deep'), C('roof'), C('field'), C('action')]; [6, 13, 20].forEach((h, q) => { for (let i = 0; i < 6; i++) img.rect(c.x - 7 + i, c.y + 4 - h - 4 + Math.floor(i / 2), 1, 4, bk[(i + q) % 4]); }); } }); };
  const rm = RYAMA[SEL];
  const lit = rm.s === 'bekerja' || rm.s === 'menunggu';
  deskAt(0.95, 1.35, 12, 8, [0], { lamp: lit ? 8 : 0 });
  deskAt(0.95, 3.0, 12, 8, [0]);
  deskAt(4.4, 3.15, 12, 8, [0]);
  deskAt(2.5, 1.8, 16, 9, [-5, 5], { ink: true, flag: rm.s === 'menunggu', lamp: lit ? -12 : 0, anchor: 'mejaLantai' });
  personAt(0.4, 0.8, C('action'), { seated: true }, 'p1');
  personAt(0.4, 2.45, C('energy-normal'), { seated: true }, 'p2');
  personAt(4.4, 2.5, C('roof'), { seated: true }, 'p3');
  personAt(1.4, 0.45, C('tree-dark'), { back: true }, 'p4');
  personAt(2.4, 3.55, C('sea-deep'), { back: true }, 'p5');
  personAt(3.85, 0.55, C('field'), {}, 'tamu');
  plantAt(0.4, 0.4); plantAt(4.72, 0.4); shelfAt(0.45, 3.62);
  objs2.sort((a, b) => a.d - b.d).forEach((o) => o.draw());
  outline(img, bmask);
  finish(img, 'sore');
  const sc = (r) => ({ x: r.x * S, y: r.y * S, w: r.w * S, h: r.h * S });
  const out = {}; for (const [k, r] of Object.entries(anchors)) out[k] = sc(r);
  out.room = { left: xL * S, right: xR * S, wallTop: (oy - WALL) * S, frontCorner: { x: xM * S, y: (oy + (W + D) * 8) * S } };
  out.facade = [0, 1].map((kf) => ({ lantai: SEL - 1 - kf, agent: RYAMA[SEL - 1 - kf].a, yAtLeft: (yF(xL + 4) + SLAB + kf * FL) * S, x: (xL + 4) * S }));
  return { img, anchors: out };
}

// ---------- peta kecil ----------
function minimap(w, tod) {
  const m = crop(w.img, MINI.x, MINI.y, MINI.w, MINI.h); finish(m, tod);
  const d = MINI.div, o = new Img(Math.floor(MINI.w / d), Math.floor(MINI.h / d));
  for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) o.p[y * o.w + x] = m.p[(y * d + d / 2) * m.w + x * d + d / 2];
  const vx = Math.round((VIEW.x - MINI.x) / d), vy = Math.round((VIEW.y - MINI.y) / d), vw = Math.round(VIEW.w / d), vh = Math.round(VIEW.h / d);
  for (let x = vx; x < vx + vw; x++) { o.set(x, vy, C('outline')); o.set(x, vy + vh - 1, C('outline')); }
  for (let y = vy; y < vy + vh; y++) { o.set(vx, y, C('outline')); o.set(vx + vw - 1, y, C('outline')); }
  for (const p of PROJ) {
    const a = w.anchors[p.id]; const cx = Math.round((a.X - MINI.x) / d), cy = Math.round((a.Y + 8 - MINI.y) / d);
    const fill = p.wait ? C('wait-fill') : p.state === 'mati' ? C('lights-off') : C('wall-light');
    o.rect(cx - 2, cy - 2, 5, 5, C('outline')); o.rect(cx - 1, cy - 1, 3, 3, fill);
  }
  return { img: o, view: { x: vx * 2, y: vy * 2, w: vw * 2, h: vh * 2 } };
}

// ---------- keluaran ----------
fs.mkdirSync(outDir, { recursive: true });
const out = {};
for (const tod of ['pagi', 'senja']) {
  const w = buildWorld({ tod });
  const mm = minimap(w, tod);
  png(mm.img, 2, path.join(outDir, `peta-kecil-${tod}.png`));
  const v = crop(w.img, VIEW.x, VIEW.y, VIEW.w, VIEW.h);
  finish(v, tod);
  png(v, 2, path.join(outDir, `kota-${tod}-2x.png`));
  if (tod === 'pagi') {
    out.peta = { w: mm.img.w * 2, h: mm.img.h * 2, view: mm.view };
    const toView = (r) => ({ x: (r.x - VIEW.x) * 2, y: (r.y - VIEW.y) * 2, w: r.w * 2, h: r.h * 2 });
    out.kota = {};
    for (const p of PROJ) {
      const a = w.anchors[p.id];
      if (Math.abs(a.X - VIEW.x - 360) > 420) continue; // di luar layar: hanya di peta kecil
      const lotFront = Y0 + (a.a + a.b + 8) * 8;
      out.kota[p.id] = { towerX: (a.X - VIEW.x) * 2, top: (a.Y - a.H - VIEW.y) * 2, board: p.edge ? { x: Math.max(8, Math.min(1440 - 160, (a.X - VIEW.x) * 2 - 76)), y: p.boardY, w: 152, h: p.wait ? 108 : 79 } : { x: (a.X - VIEW.x) * 2 - 76, y: (lotFront - VIEW.y) * 2 + 8, w: 152, h: 100 }, flag: a.flag ? toView(a.flag) : null };
    }
    out.towers = w.towerRects.map((r) => ({ id: r.id, ...toView(r) }));
    out.flags = w.flagRects.map((r) => ({ id: r.id, ...toView(r) }));
    const hit = (r, q) => r.x < q.x + q.w && q.x < r.x + r.w && r.y < q.y + q.h && q.y < r.y + r.h;
    const ui = [{ id: 'papan angka', x: 24, y: 24, w: 700, h: 102 }, { id: 'legenda', x: 24, y: 906, w: 1100, h: 37 }, { id: 'peta kecil', x: 1416 - (mm.img.w * 2 + 24), y: 24, w: mm.img.w * 2 + 24, h: mm.img.h * 2 + 112 }];
    for (const [id, k] of Object.entries(out.kota)) for (const q of [...out.towers, ...out.flags, ...ui, ...Object.entries(out.kota).map(([i, v]) => ({ id: 'papan ' + i, ...v.board }))]) if (q.id !== id && q.id !== 'papan ' + id && hit(k.board, q)) console.log('TABRAK papan', id, 'x', q.id);
    for (const t of out.towers) for (const q of ui) if (hit(t, q)) console.log('TABRAK gedung', t.id, 'x', q.id);
    console.log('peta kecil', JSON.stringify(ui[2]));
  }
}
{
  const GH = +(process.env.GEDUNG_H || 1300);           // tinggi kanvas Gedung (frame - bilah atas), px
  const r = roomScene(204, Math.ceil(GH / NUM('scale-room')));
  png(r.img, NUM('scale-room'), path.join(outDir, 'lantai-ui-designer-sore-5x.png'));
  out.lantai = { lantai: 'ui-designer', w: r.img.w * NUM('scale-room'), h: r.img.h * NUM('scale-room'), ...r.anchors };
}
for (const f of ['gedung-urai-ryama-kit-sore-2x.png', 'lantai-ui-designer-sore-3x.png', 'lantai-ui-designer-sore-4x.png']) { try { fs.unlinkSync(path.join(outDir, f)); } catch (e) { /* tidak ada */ } }
fs.writeFileSync(path.join(outDir, 'jangkar.json'), JSON.stringify(out, null, 1));
console.log(JSON.stringify(out.lantai));
