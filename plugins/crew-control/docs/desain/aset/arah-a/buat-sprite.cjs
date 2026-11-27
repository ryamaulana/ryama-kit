// Sprite pixel art arah A "Rumah boneka sore".
// Digambar per piksel pada skala 1x dari warna di tokens.css, lalu diperbesar bulat (kota 2x, ruangan 3x).
// Pakai: node buat-sprite.js <tokens.css> <folder-keluar>
'use strict';
const fs = require('fs');
const zlib = require('zlib');
const path = require('path');

const [tokFile, outDir] = process.argv.slice(2);
const T = {};
for (const m of fs.readFileSync(tokFile, 'utf8').matchAll(/--([\w-]+):\s*(#[0-9A-Fa-f]{6})/g)) T[m[1]] = m[2];
const need = ['bg', 'surface', 'text', 'action', 'wait', 'fail', 'lamp', 'window-off', 'ground-grass', 'ground-grass-alt', 'ground-path', 'ground-edge',
  'roof', 'wall-light', 'wall-shade', 'cast-shadow', 'lights-off', 'lights-off-shade', 'lights-off-roof', 'room-floor', 'room-wall',
  'room-floor-dim', 'room-wall-dim', 'figure-skin', 'border-strong', 'sprite-outline'];
for (const n of need) if (!T[n]) throw new Error('token hilang: --' + n);
const C = (n) => T[n];

// ---------- kanvas ----------
class Img {
  constructor(w, h) { this.w = w; this.h = h; this.p = new Array(w * h).fill(null); }
  set(x, y, c) { x = Math.floor(x); y = Math.floor(y); if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.p[y * this.w + x] = c; }
  get(x, y) { return (x >= 0 && y >= 0 && x < this.w && y < this.h) ? this.p[y * this.w + x] : undefined; }
  rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c); }
}
function png(img, scale, file) {
  const W = img.w * scale, H = img.h * scale;
  const raw = Buffer.alloc((W * 4 + 1) * H);
  for (let y = 0; y < H; y++) {
    raw[y * (W * 4 + 1)] = 0;
    for (let x = 0; x < W; x++) {
      const c = img.p[Math.floor(y / scale) * img.w + Math.floor(x / scale)];
      const o = y * (W * 4 + 1) + 1 + x * 4;
      if (c) { raw[o] = parseInt(c.slice(1, 3), 16); raw[o + 1] = parseInt(c.slice(3, 5), 16); raw[o + 2] = parseInt(c.slice(5, 7), 16); raw[o + 3] = 255; }
    }
  }
  const crcT = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; crcT[n] = c >>> 0; }
  const crc = (b) => { let c = 0xFFFFFFFF; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 6;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]));
}

// ---------- isometrik 2:1 ----------
// Kolom x pada tapak bertitik atas (X,Y), setengah lebar hw: tepi belakang dan depan baris y.
function edges(X, Y, hw, x) {
  const hh = hw / 2;
  const left = x < X;
  const u = left ? x - (X - hw) : (X + hw - 1) - x; // 0 di sudut luar
  if (u < 0 || u >= hw) return null;
  const f = Math.floor(u / 2);
  return { u, left, back: Y + hh - 1 - f, front: Y + hh + f };
}
function outline(img, mask, color) {
  const add = [];
  for (const k of mask) {
    const x = k % img.w, y = Math.floor(k / img.w);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = (y + dy) * img.w + (x + dx);
      if (x + dx >= 0 && x + dx < img.w && y + dy >= 0 && y + dy < img.h && !mask.has(n)) add.push([x + dx, y + dy]);
    }
  }
  for (const [x, y] of add) img.set(x, y, color);
}

// ---------- gedung di kota (1x) ----------
// floors: array dari bawah (lobi) ke atas, nilai 'lit' | 'dark' | 'fail'
function building(img, X, Y, o) {
  const hw = o.fw * 16, fh = 8, H = o.floors.length * fh + (o.fw === 1 ? 4 : 0);
  const off = o.state === 'mati';
  const wl = off ? C('lights-off') : C('wall-light'), ws = off ? C('lights-off-shade') : C('wall-shade'), rf = off ? C('lights-off-roof') : C('roof');
  const mask = new Set();
  const put = (x, y, c) => { img.set(x, y, c); if (x >= 0 && y >= 0 && x < img.w && y < img.h) mask.add(y * img.w + x); };
  const winCols = o.fw === 2 ? [[4, 8], [13, 17], [22, 26]] : [[4, 7]];
  for (let x = X - hw; x < X + hw; x++) {
    const e = edges(X, Y, hw, x); if (!e) continue;
    for (let y = e.back - H; y <= e.front - H; y++) put(x, y, y === e.front - H ? C('sprite-outline') : rf);
    for (let y = e.front - H + 1; y <= e.front; y++) {
      const d = e.front - y; const f = Math.floor(d / fh), r = d % fh;
      let c = e.left ? wl : ws;
      if (f < o.floors.length) {
        const isDoor = o.fw === 2 ? (f === 0 && e.left && e.u >= 26 && e.u <= 30 && r <= 5) : (e.left && e.u >= 9 && e.u <= 13 && r <= 6);
        if (isDoor) c = C('sprite-outline');
        else {
          const wc = winCols.find(([a, b]) => e.u >= a && e.u <= b);
          if (wc && r >= 2 && r <= 5 && !(o.fw === 2 && f === 0 && e.left && e.u >= 22)) {
            const st = o.floors[f];
            c = (st === 'lit' && !off) ? C('lamp') : C('window-off');
            const a = e.u - wc[0], b = r - 2;
            if (st === 'fail' && (a === b || a === 3 - b)) c = C('fail');
          }
        }
      }
      put(x, y, c);
    }
  }
  const top = Y - H; // titik atas atap
  // cerobong di kiri atap
  if (o.fw === 2) {
    const cx = X - 13, cb = top + 12;
    for (let y = cb - 7; y <= cb; y++) { put(cx, y, wl); put(cx + 1, y, wl); put(cx + 2, y, ws); put(cx + 3, y, ws); }
    for (let i = 0; i < 4; i++) put(cx + i, cb - 8, C('sprite-outline'));
    if (o.smoke) { img.rect(cx - 1, cb - 12, 3, 2, C('surface')); img.rect(cx - 4, cb - 16, 3, 3, C('surface')); img.rect(cx - 6, cb - 21, 2, 2, C('surface')); }
  }
  outline(img, mask, C('sprite-outline'));
  let pole = null;
  if (o.flag) { // tiang bendera; kain bendera + angka digambar di UI
    const px = X + 7, base = top + 14;
    for (let y = base - 18; y <= base; y++) img.set(px, y, C('sprite-outline'));
    img.rect(px - 1, base - 19, 3, 1, C('sprite-outline'));
    pole = { x: px, top: base - 18 };
  }
  return { top, pole, front: { x: X, y: Y + 2 * (hw / 2) } };
}

// ---------- kota ----------
const BUILDINGS = [
  // urut kemunculan; baris A (belakang) dan B (depan) berselang
  { id: 'ryama-kit', state: 'aktif', wait: 2, lit: ['lobi', 'qa', 'ui-designer', 'be', 'architect'], fail: ['fe'] },
  { id: 'crew-control', state: 'aktif', wait: 1, lit: ['ux', 'be', 'fe'] },
  { id: 'api-gudang', state: 'aktif', lit: ['lobi', 'qa', 'fe', 'be'] },
  { id: 'skripsi-nlp', state: 'diam', lit: [], fail: ['qa'] },
  { id: 'toko-kopi-web', state: 'diam', lit: [] },
  { id: 'ujian-online', state: 'diam', lit: [] },
  { id: 'landing-studio', state: 'mati', lit: [] },
  { id: 'dotfiles', state: 'diam', lit: [], lobi: true },
];
const FLOORS = ['lobi', 'cyber', 'ui-critic', 'qa', 'fe', 'ui-designer', 'be', 'pemeriksa-backlog', 'backlog', 'architect', 'ux', 'prd']; // bawah ke atas

function city(sorot, Hh = 378, OY = 178) {
  const W = 720, OX = 80;
  const img = new Img(W, Hh);
  const plots = BUILDINGS.map((b, n) => {
    const c = Math.floor(n / 2), rowB = n % 2 === 1;
    return { b, i0: 5 * c + (rowB ? 5 : 0), j0: -5 * c };
  });
  const scr = (i, j) => ({ x: OX + (i - j) * 16, y: OY + (i + j) * 8 });
  // tanah
  for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) {
    const a = (x + 0.5 - OX) / 16, bb = (y + 0.5 - OY) / 8;
    const i = Math.floor((a + bb) / 2), j = Math.floor((bb - a) / 2);
    let c = ((i + j) % 2 === 0) ? C('ground-grass') : C('ground-grass-alt');
    for (const p of plots) {
      const fw = p.b.lobi ? 1 : 2;
      if (i >= p.i0 && i <= p.i0 + 2 && j >= p.j0 && j <= p.j0 + 2) c = (sorot === p.b.id) ? C('surface') : C('ground-path');
      if (i >= p.i0 + fw && i <= p.i0 + fw + (fw === 2 ? 1 : 0) && j >= p.j0 && j < p.j0 + fw) c = C('cast-shadow');
    }
    img.set(x, y, c);
  }
  const anchors = {};
  for (const p of plots) { // baris A dulu (belakang), lalu B
    p.z = p.i0 + p.j0;
  }
  for (const p of [...plots].sort((a, b) => a.z - b.z)) {
    const { x, y } = scr(p.i0, p.j0);
    const fw = p.b.lobi ? 1 : 2;
    const floors = p.b.lobi ? ['dark'] : FLOORS.map((f) => (p.b.fail || []).includes(f) ? 'fail' : p.b.lit.includes(f) ? 'lit' : 'dark');
    const r = building(img, x, y, { fw, floors, state: p.b.state, smoke: p.b.state === 'aktif', flag: !!p.b.wait });
    const plotFront = scr(p.i0 + 3, p.j0 + 3);
    anchors[p.b.id] = { center: x * 2, plotFrontY: plotFront.y * 2, top: r.top * 2, pole: r.pole ? { x: r.pole.x * 2, top: r.pole.top * 2 } : null };
  }
  return { img, anchors };
}

// ---------- gedung terpotong (rumah boneka), 1x lalu 3x ----------
const RYAMA = [ // atas ke bawah, seperti daftar lantai
  { a: 'prd', s: 'diam', p: 3 }, { a: 'ux', s: 'diam', p: 3 }, { a: 'architect', s: 'menunggu', p: 2 }, { a: 'backlog', s: 'diam', p: 2 },
  { a: 'pemeriksa-backlog', s: 'belum', p: 0 }, { a: 'be', s: 'bekerja', p: 4, t: 1 }, { a: 'ui-designer', s: 'menunggu', p: 5 },
  { a: 'fe', s: 'gagal', p: 3 }, { a: 'qa', s: 'bekerja', p: 2 }, { a: 'ui-critic', s: 'belum', p: 0 }, { a: 'cyber', s: 'belum', p: 0 },
  { a: 'lobi', s: 'bekerja', p: 2, t: 1 },
];
function figure(img, x, feet, shirt, hand) {
  img.rect(x + 1, feet - 12, 3, 1, C('text'));
  img.rect(x + 1, feet - 11, 3, 3, C('figure-skin'));
  img.rect(x, feet - 8, 5, 5, shirt);
  img.rect(x + 1, feet - 3, 1, 3, C('sprite-outline')); img.rect(x + 3, feet - 3, 1, 3, C('sprite-outline'));
  if (hand) { img.rect(x + 5, feet - 12, 1, 4, C('figure-skin')); img.rect(x + 5, feet - 15, 1, 3, C('sprite-outline')); img.rect(x + 6, feet - 15, 4, 3, C('wait')); }
}
function box(img, X, Y, hw, H, top, l, r) {
  for (let x = X - hw; x < X + hw; x++) {
    const e = edges(X, Y, hw, x); if (!e) continue;
    for (let y = e.back - H; y <= e.front - H; y++) img.set(x, y, top);
    for (let y = e.front - H + 1; y <= e.front; y++) img.set(x, y, e.left ? l : r);
  }
}
function cutaway() {
  const W = 96, X = 48, Y = 318, Hh = 372;
  const img = new Img(W, Hh);
  // petak 3x3: jalan setapak + tebal tanah
  for (let x = 0; x < W; x++) {
    const e = edges(X, Y, 48, x); if (!e) continue;
    for (let y = e.back; y <= e.front; y++) img.set(x, y, C('ground-path'));
    for (let y = e.front + 1; y <= e.front + 3; y++) img.set(x, y, C('ground-edge'));
  }
  const rooms = [...RYAMA].reverse(); // bawah ke atas
  const rows = [];
  let z = 0;
  const hw = 32;
  rooms.forEach((rm, k) => {
    const h = k === 0 ? 32 : 24;
    const Yt = Y - z;
    const lit = rm.s === 'bekerja' || rm.s === 'menunggu';
    const fl = lit ? C('room-floor') : C('room-floor-dim'), wa = lit ? C('room-wall') : C('room-wall-dim');
    const seam = lit ? C('wall-shade') : C('ground-edge');
    for (let x = X - hw; x < X + hw; x++) {
      const e = edges(X, Yt, hw, x); if (!e) continue;
      // tebal pelat lantai (potongan)
      if (k > 0) { img.set(x, e.front + 1, C('sprite-outline')); img.set(x, e.front + 2, C('sprite-outline')); }
      for (let y = e.back; y <= e.front; y++) img.set(x, y, ((Math.floor(y - x / 2) % 6) === 0) ? seam : fl);
      for (let y = e.back - h + 1; y < e.back; y++) {
        let c = (e.back - y <= 3) ? (lit ? C('wall-shade') : C('lights-off-shade')) : wa;
        if (x === X - 1 || x === X) c = lit ? C('wall-shade') : C('lights-off-shade'); // sudut belakang
        img.set(x, y, c);
      }
      // pintu di dinding kiri belakang
      if (e.left && e.u >= 4 && e.u <= 9) for (let y = e.back - 12; y < e.back; y++) img.set(x, y, C('sprite-outline'));
      // lampu dinding kanan belakang
      if (!e.left && rm.s !== 'gagal' && e.u >= 4 && e.u <= 6) for (let y = e.back - 13; y <= e.back - 11; y++) img.set(x, y, lit ? C('lamp') : C('window-off'));
      // gagal: silang merah di dinding kanan belakang
      if (rm.s === 'gagal' && !e.left && e.u >= 8 && e.u <= 15) {
        const a = e.u - 8;
        for (let b = 0; b < 7; b++) if (Math.abs(a - b) <= 0.5 || Math.abs(a - (6 - b)) <= 0.5 || a === b + 1 || a === 7 - b) img.set(x, e.back - 11 + b, C('fail'));
      }
      // potongan dinding di dua sudut luar
      if (e.u <= 1) for (let y = e.back - h + 1; y <= e.front + (k > 0 ? 2 : 0); y++) img.set(x, y, C('sprite-outline'));
    }
    const fe = (x) => edges(X, Yt, hw, x).front;
    // meja + monitor
    if (true) {
      box(img, X + 6, Yt + 16, 6, 4, C('border-strong'), C('ground-edge'), C('ground-edge'));
      const on = lit;
      img.rect(X + 4, Yt + 10, 5, 4, C('sprite-outline')); img.rect(X + 5, Yt + 11, 3, 2, on ? C('lamp') : C('window-off'));
    }
    if (rm.s !== 'belum') figure(img, X - 7, fe(X - 5) - 2, C('action'), rm.s === 'menunggu');
    const slots = rm.s === 'gagal' ? [X - 15, X - 21, X + 22] : [X + 16, X - 15, X + 22, X - 21, X + 10];
    for (let n = 0; n < Math.min(rm.p, 5); n++) figure(img, slots[n], fe(slots[n] + 2) - 1, n % 2 ? C('border-strong') : C('ground-edge'), false);
    if (rm.t) figure(img, X - 27, edges(X, Yt, hw, X - 25).back + 1, C('roof'), false);
    rows.push({ agent: rm.a, top: (Y + 16 - z - h) * 3, height: h * 3 });
    z += h;
  });
  // atap
  const Yr = Y - z;
  for (let x = X - hw; x < X + hw; x++) {
    const e = edges(X, Yr, hw, x);
    img.set(x, e.front + 1, C('sprite-outline')); img.set(x, e.front + 2, C('sprite-outline'));
    for (let y = e.back; y <= e.front; y++) img.set(x, y, (e.u <= 1 || y === e.back) ? C('sprite-outline') : C('roof'));
  }
  const px = X + 7, base = Yr + 18;
  for (let y = base - 18; y <= base; y++) img.set(px, y, C('sprite-outline'));
  img.rect(px + 1, base - 17, 8, 5, C('wait'));
  return { img, rows: rows.reverse() };
}

fs.mkdirSync(outDir, { recursive: true });
const a = city(null); png(a.img, 2, path.join(outDir, 'kota-2x.png'));
const b = city('ryama-kit', 422, 200); png(b.img, 2, path.join(outDir, 'kota-sorot-ryama-kit-2x.png'));
const c = cutaway(); png(c.img, 3, path.join(outDir, 'gedung-terpotong-ryama-kit-3x.png'));
fs.writeFileSync(path.join(outDir, 'jangkar.json'), JSON.stringify({ kota: a.anchors, lantai: c.rows }, null, 1));
console.log('ok', JSON.stringify({ kota: a.anchors }), JSON.stringify(c.rows.map(r => [r.agent, r.top, r.height])));
