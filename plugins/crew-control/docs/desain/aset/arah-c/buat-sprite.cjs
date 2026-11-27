// Sprite pixel art arah C "Jalan utama, gedung bertingkat terbuka".
// Digambar per piksel pada 1x dari warna tokens.css, lalu diperbesar bulat 2x.
// Pakai: node buat-sprite.cjs <tokens.css> <folder-keluar>
// Hasil: kota-2x.png, kota-sorot-ryama-kit-2x.png, gedung-bertingkat-ryama-kit-2x.png, jangkar.json
'use strict';
const fs = require('fs');
const zlib = require('zlib');
const path = require('path');

const [tokFile, outDir] = process.argv.slice(2);
const css = fs.readFileSync(tokFile, 'utf8');
const T = {};
for (const m of css.matchAll(/--([\w-]+):\s*(#[0-9A-Fa-f]{6})/g)) T[m[1]] = m[2].toUpperCase();
const C = (n) => { if (!T[n]) throw new Error('token hilang: --' + n); return T[n]; };
const S = 2; // skala bulat

class Img {
  constructor(w, h) { this.w = w; this.h = h; this.p = new Array(w * h).fill(null); }
  in(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h; }
  set(x, y, c, mask) { x = Math.floor(x); y = Math.floor(y); if (!this.in(x, y) || !c) return; this.p[y * this.w + x] = c; if (mask) mask.add(y * this.w + x); }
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
function outline(img, mask, color) {
  const add = [];
  for (const k of mask) {
    const x = k % img.w, y = Math.floor(k / img.w);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (img.in(nx, ny) && !mask.has(ny * img.w + nx)) add.push([nx, ny]);
    }
  }
  for (const [x, y] of add) img.set(x, y, color);
}

// ---------- isometrik 2:1, ubin 32x16 ----------
// layar(u,v,e) = (OX + (u - v)*16, OY + (u + v)*8 - e). u menurun ke kanan, v menurun ke kiri, e = tinggi.
function scr(O, u, v, e = 0) { return [O.x + (u - v) * 16, O.y + (u + v) * 8 - e]; }
// Prisma: tapak [u0,u1)x[v0,v1), tinggi [z0,z1). f(sisi, u, v, e) -> warna. sisi: top | left (bidang v=v1) | right (bidang u=u1)
function prism(img, O, P, f, mask) {
  const pts = [[P.u0, P.v0], [P.u1, P.v0], [P.u0, P.v1], [P.u1, P.v1]];
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const [u, v] of pts) for (const e of [P.z0, P.z1]) { const [x, y] = scr(O, u, v, e); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  for (let y = Math.floor(y0) - 1; y <= Math.ceil(y1) + 1; y++) for (let x = Math.floor(x0) - 1; x <= Math.ceil(x1) + 1; x++) {
    if (!img.in(x, y)) continue;
    const cx = x + 0.5, cy = y + 0.5, a = (cx - O.x) / 16;
    const b = (cy - O.y + P.z1) / 8, ut = (a + b) / 2, vt = (b - a) / 2;
    if (ut >= P.u0 && ut < P.u1 && vt >= P.v0 && vt < P.v1) { img.set(x, y, f('top', ut, vt, P.z1), mask); continue; }
    const ul = a + P.v1;
    if (ul >= P.u0 && ul < P.u1) { const e = O.y + (ul + P.v1) * 8 - cy; if (e >= P.z0 && e < P.z1) { img.set(x, y, f('left', ul, P.v1, e), mask); continue; } }
    const vr = P.u1 - a;
    if (vr >= P.v0 && vr < P.v1) { const e = O.y + (P.u1 + vr) * 8 - cy; if (e >= P.z0 && e < P.z1) { img.set(x, y, f('right', P.u1, vr, e), mask); } }
  }
}
const solid = (top, l, r) => (s) => (s === 'top' ? top : s === 'left' ? l : r);
function figure(img, O, u, v, e, body, head) {
  const m = new Set();
  prism(img, O, { u0: u, u1: u + 0.14, v0: v, v1: v + 0.14, z0: e, z1: e + 4 }, solid(body, body, body), m);
  prism(img, O, { u0: u, u1: u + 0.14, v0: v, v1: v + 0.14, z0: e + 4, z1: e + 6 }, solid(head, head, head), m);
  return m;
}

// ---------- data contoh (sama dengan lo-fi) ----------
// keadaan lantai: k = bekerja, w = menunggu kamu, x = gagal, d = diam, b = belum bekerja. Urut dari lobi ke atas.
const KOTA = [
  { id: 'ryama-kit', floors: 'kddwdbkwxkbb' },
  { id: 'crew-control', floors: 'kdwdkdbbbddb' },
  { id: 'api-gudang', floors: 'kdkkdkdbb' },
  { id: 'skripsi-nlp', floors: 'ddxdddbd' },
  { id: 'toko-kopi-web', floors: 'dddddb' },
  { id: 'ujian-online', floors: 'ddddbdd' },
  { id: 'landing-studio', floors: 'bbbbb', off: true },
  { id: 'dotfiles', floors: 'dd', lobby: true },
];

function kota(sorot) {
  const W = 720, H = 360, img = new Img(W, H);
  const O = { x: 96, y: 70 };
  // papan dasar maket: jalan utama di v [-1,1), trotoar 1 ubin, kavling 2 ubin di dua sisi
  prism(img, O, { u0: -8, u1: 50, v0: -6, v1: 6, z0: -6, z1: 0 }, (s, u, v) => {
    if (s !== 'top') return s === 'left' ? C('px-2') : C('px-1');
    if (v >= -1 && v < 1) return (Math.abs(v) < 0.07 && Math.floor(u * 2) % 2 === 0) ? C('px-4') : C('px-2');
    if (v >= -2 && v < 2) return C('px-4');
    return C('px-3');
  });
  // tamu (skill) di jalan utama dekat ryama-kit, digambar sebelum gedung
  for (const [u, v] of [[3.4, -0.5], [4.3, 0.2]]) figure(img, O, u, v, 0, C('px-1'), C('px-6'));
  const anchors = {};
  const order = KOTA.map((b, i) => ({ ...b, i, side: i % 2 === 0 ? 1 : -1, t0: 0.6 + i * 4.2 }));
  order.sort((a, b) => (a.t0 + a.side * 3) - (b.t0 + b.side * 3));
  for (const b of order) {
    const depth = b.lobby ? 1.2 : 1.4, len = b.lobby ? 1.6 : 2.2;
    const u0 = b.t0 + 0.4, u1 = u0 + len;
    const v0 = b.side < 0 ? -2.3 - depth : 2.3, v1 = v0 + depth;
    const n = b.floors.length, z1 = 2 + n * 5 + 2;
    // pagar kavling untuk lampu mati
    if (b.off) {
      const pu0 = b.t0, pu1 = b.t0 + 3, pv0 = b.side < 0 ? -4.2 : 2.1, pv1 = pv0 + 2.1;
      for (let t = 0; t <= 1.0001; t += 0.04) {
        for (const [u, v] of [[pu0 + (pu1 - pu0) * t, pv0], [pu0 + (pu1 - pu0) * t, pv1], [pu0, pv0 + (pv1 - pv0) * t], [pu1, pv0 + (pv1 - pv0) * t]]) {
          const [x, y] = scr(O, u, v, 0); img.set(x, y - 1, C('px-1')); img.set(x, y - 2, C('px-1'));
        }
      }
    }
    const wall = b.off ? C('lights-off') : C('px-6'), wall2 = b.off ? C('lights-off') : C('px-4'), roof = b.off ? C('px-2') : C('px-5');
    const win = (rel, s) => {
      if (rel < 2 || rel >= 2 + n * 5) return null;
      const fl = Math.floor((rel - 2) / 5), r = Math.floor(rel - 2) % 5, c = Math.floor(s) % 6;
      if (r === 0 || c === 0 || c === 5) return null;
      if (r === 1 || r === 4 || c === 1 || c === 4) return C('px-1');
      const st = b.floors[fl];
      if (b.off) return C('px-1');
      return st === 'k' ? C('lamp') : st === 'w' ? C('wait') : st === 'x' ? C('fail') : C('px-1');
    };
    const mask = new Set();
    prism(img, O, { u0, u1, v0, v1, z0: 0, z1 }, (s, u, v, e) => {
      if (s === 'top') return roof;
      if (s === 'left') return win(e, (u - u0) * 16 + 0.5) || wall;
      return win(e, (v - v0) * 16 + 0.5) || wall2;
    }, mask);
    // pintu di sisi menghadap jalan (sisi belakang jalan: bidang v=v1; sisi depan: tidak terlihat)
    if (b.side < 0) { const um = (u0 + u1) / 2; for (let e = 0; e < 4; e++) for (let d = -0.1; d < 0.12; d += 0.03) { const [x, y] = scr(O, um + d, v1, e); img.set(x, y - 0.5, C('px-1')); } }
    outline(img, mask, (sorot && b.id === 'ryama-kit') ? C('wait') : C('px-1'));
    if (sorot && b.id === 'ryama-kit') { const m2 = new Set(); for (const k of mask) m2.add(k); for (let k = 0; k < img.p.length; k++) if (img.p[k] === C('wait') && !mask.has(k)) m2.add(k); outline(img, m2, C('wait')); }
    const [fx, fy] = scr(O, u1, v1, 0), [lx] = scr(O, u0, v1, 0), [rx] = scr(O, u1, v0, 0), [, ty] = scr(O, u0, v0, z1);
    anchors[b.id] = { kavling: b.i + 1, side: b.side < 0 ? 'belakang' : 'depan', baseX: fx * S, baseY: fy * S, left: lx * S, right: rx * S, top: ty * S };
  }
  return { img, anchors };
}

function bertingkat() {
  // 12 lantai: lobi (0) di depan bawah, lantai n mundur 1 ubin (16,-8) dan naik H.
  const ryama = KOTA[0].floors; // urut lobi..cyber
  const PENGHUNI = [2, 3, 3, 2, 2, 0, 4, 5, 3, 2, 0, 0];
  const TAMU = [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0];
  const B = 6, H = 12, N = 12;
  const W = 256, Hh = 270, img = new Img(W, Hh);
  const O = { x: 24, y: 0 };
  // cari OY supaya lantai teratas muat
  const topY = (k) => scr({ x: 0, y: 0 }, 0, -k, B + k * H)[1];
  O.y = 6 - topY(N - 1);
  const anchors = [];
  for (let k = N - 1; k >= 0; k--) {
    const st = ryama[k], z1 = B + k * H, v0 = -k, v1 = -k + 1;
    const lit = st === 'k' || st === 'w';
    const floorC = st === 'w' ? C('wait-tint') : lit ? C('lamp') : st === 'b' ? C('lights-off') : C('px-4');
    const mask = new Set();
    prism(img, O, { u0: 0, u1: 3, v0, v1, z0: 0, z1 }, (s, u, v, e) => {
      if (s === 'top') {
        const du = Math.min(u - 0, 3 - u) * 16, dv = Math.min(v - v0, v1 - v) * 16;
        if (du < 1 || dv < 1) return st === 'w' ? C('wait') : C('px-1');
        if (st === 'x') { const p = (u - 0) / 3, q = (v - v0); if (Math.abs(p - q) < 0.06 || Math.abs(p - (1 - q)) < 0.06) return C('fail'); }
        return floorC;
      }
      if (s === 'left') {
        if (k === 0 && e < B) { const c = Math.floor((u) * 16); return (e >= 1 && e < 5 && c % 8 >= 3 && c % 8 < 6) ? C('px-1') : C('px-5'); }
        return Math.floor(e) % H === (B % H) ? C('px-1') : C('px-5');
      }
      return C('px-2');
    }, mask);
    outline(img, mask, C('px-1'));
    // isi ruangan: meja + penghuni + tamu
    if (st !== 'b') {
      prism(img, O, { u0: 2.0, u1: 2.75, v0: v0 + 0.3, v1: v0 + 0.62, z0: z1, z1: z1 + 3 }, solid(C('px-2'), C('px-1'), C('px-1')));
    }
    for (let j = 0; j < PENGHUNI[k]; j++) figure(img, O, 0.3 + j * 0.34, v0 + 0.55, z1, C('px-5'), C('px-6'));
    for (let j = 0; j < TAMU[k]; j++) figure(img, O, 2.78, v0 + 0.72, z1, C('px-1'), C('px-6'));
    const [rx, ry] = scr(O, 3, v0, z1), [cx, cy] = scr(O, 1.5, v0 + 0.5, z1);
    anchors[k] = { lantai: k, keadaan: st, kananX: rx * S, kananY: ry * S, tengahX: cx * S, tengahY: cy * S };
  }
  return { img, anchors };
}

fs.mkdirSync(outDir, { recursive: true });
const k1 = kota(false); png(k1.img, S, path.join(outDir, 'kota-2x.png'));
const k2 = kota(true); png(k2.img, S, path.join(outDir, 'kota-sorot-ryama-kit-2x.png'));
const g = bertingkat(); png(g.img, S, path.join(outDir, 'gedung-bertingkat-ryama-kit-2x.png'));
fs.writeFileSync(path.join(outDir, 'jangkar.json'), JSON.stringify({ kota: k1.anchors, bertingkat: g.anchors }, null, 1));
console.log('ok', JSON.stringify(k1.anchors), JSON.stringify(g.anchors.map((a) => [a.kananX, a.kananY])));
