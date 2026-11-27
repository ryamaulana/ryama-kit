// Isi ruangan lantai dari dalam + fasad lantai lain (porting putaran 4 arah B: docs/desain/aset/arah-b/buat-sprite.cjs#lantai).
// Satu atlas 5x (client/public/sprites/atlas-5x.png) + atlas-ruangan.json. Digambar per piksel pada 1x, keluar 5x.
// Siang saja: warna = token apa adanya, tanpa siklus waktu. Tiap piksel menyimpan PERAN (nama token), bukan warna jadi.
// Latar langit, awan jauh, lantai ubin, dan dinding ruangan digambar renderer; atlas hanya benda yang diletakkan.
'use strict';
const zlib = require('zlib');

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
  const { C, NUM, rgb } = pal;
  const S = NUM('scale-room');

  function png(img, scale) {
    const W = img.w * scale, H = img.h * scale, rs = W * 4 + 1;
    const raw = Buffer.alloc(rs * H);
    const cache = new Map();
    for (let y = 0; y < img.h; y++) for (let x = 0; x < img.w; x++) {
      const c = img.p[y * img.w + x]; if (!c) continue;
      let v = cache.get(c); if (!v) { v = rgb(c); cache.set(c, v); }
      for (let sy = 0; sy < scale; sy++) for (let sx = 0; sx < scale; sx++) {
        const o = (y * scale + sy) * rs + 1 + (x * scale + sx) * 4;
        raw[o] = v[0]; raw[o + 1] = v[1]; raw[o + 2] = v[2]; raw[o + 3] = 255;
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
  // kotak isometrik 2:1 (sama dengan kota.cjs)
  function box(img, X, Y, hw, H, top, l, r, mask) {
    const hh = hw / 2;
    for (let x = X - hw; x < X + hw; x++) {
      const left = x < X, u = left ? x - (X - hw) : (X + hw - 1) - x, f = Math.floor(u / 2);
      const back = Y + hh - 1 - f, front = Y + hh + f;
      for (let y = back - H; y <= front - H; y++) img.set(x, y, top, mask);
      for (let y = front - H + 1; y <= front; y++) img.set(x, y, left ? l : r, mask);
    }
  }

  // ---------- benda ----------
  // Penghuni: pose 1-3 duduk menghadap depan (di meja), 4-5 berdiri membelakangi. fr: 0 diam, 1/2 sibuk (tangan bergantian naik).
  function orang(img, x, feet, shirt, opt = {}) {
    const m = new Set(), top = feet - (opt.seated ? 16 : 18), fr = opt.fr || 0;
    img.rect(x - 3, top, 7, 3, C('text'), m);
    img.rect(x - 3, top + 3, 7, 4, C('sand'), m);
    if (opt.back) img.rect(x - 3, top + 3, 7, 2, C('text'), m);
    else { img.set(x - 2, top + 4, C('outline'), m); img.set(x + 2, top + 4, C('outline'), m); }
    img.rect(x - 4, top + 7, 9, 6, shirt, m);
    const hl = fr === 1 ? 9 : 12, hr = fr === 2 ? 9 : 12; // tinggi tangan: naik 3 px saat sibuk
    for (let y = top + hl + 1; y < top + 12; y++) img.set(x - 4, y, shirt, m);
    for (let y = top + hr + 1; y < top + 12; y++) img.set(x + 4, y, shirt, m);
    img.set(x - 4, top + hl, C('sand'), m); img.set(x + 4, top + hr, C('sand'), m);
    if (opt.seated) img.rect(x - 3, top + 13, 7, 3, C('window-off'), m);
    else { img.rect(x - 3, top + 13, 3, 4, C('window-off'), m); img.rect(x + 1, top + 13, 3, 4, C('window-off'), m); img.rect(x - 3, top + 17, 3, 1, C('outline'), m); img.rect(x + 1, top + 17, 3, 1, C('outline'), m); }
    outline(img, m);
  }
  function meja(img, X, Y, hw, H) { // kotak meja; sisi gelap kanan = --energy-normal (cokelat token)
    const m = new Set(); box(img, X, Y, hw, H, C('quay'), C('soil-edge'), C('energy-normal'), m); outline(img, m);
  }
  function monitor(img, x, y) { // (x, y) = kiri-atas
    const mm = new Set();
    img.rect(x, y, 11, 9, C('outline'), mm); img.rect(x + 1, y + 1, 9, 7, C('window-off'), mm);
    img.rect(x + 2, y + 3, 5, 1, C('sea'), mm); img.rect(x + 2, y + 5, 6, 1, C('sea'), mm); img.rect(x + 4, y + 9, 2, 2, C('outline'), mm);
  }
  function tanaman(img, cx, cy) {
    box(img, cx, cy - 3, 6, 6, C('soil-edge'), C('roof'), C('energy-normal'));
    for (let j = 0; j < 12; j++) { const w = Math.round(5 * Math.sin(Math.PI * (j + 1) / 13)); img.rect(cx - w, cy - 20 + j, 2 * w + 1, 1, j % 3 ? C('grass') : C('tree-dark')); }
  }
  function rak(img, cx, cy) {
    box(img, cx, cy - 4, 8, 26, C('wall-shade'), C('soil-edge'), C('energy-normal'));
    const bk = [C('sea-deep'), C('roof'), C('field'), C('action')];
    [6, 13, 20].forEach((h, q) => { for (let i = 0; i < 6; i++) img.rect(cx - 7 + i, cy + 4 - h - 4 + Math.floor(i / 2), 1, 4, bk[(i + q) % 4]); });
  }
  function bendera(img, px, base) { // tiang tinta + kain suar (selalu bergaris tinta)
    for (let y = base - 30; y <= base; y++) img.set(px, y, C('outline'));
    const fm = new Set(); img.rect(px + 1, base - 30, 14, 10, C('wait-fill'), fm); outline(img, fm);
    return { x: px + 1, y: base - 30, w: 14, h: 10 };
  }
  function lampu(img, x, base) { img.rect(x, base - 6, 1, 6, C('outline')); img.rect(x - 2, base - 8, 5, 2, C('lamp')); }
  // Jendela dinding kiri (laut + kota kecil + awan), digeser 2:1 mengikuti dinding. Lebar 47 kolom, tinggi 24 baris.
  function jendelaLaut(img, x0, yBase) {
    const WIN = 47;
    for (let i = 0; i < WIN; i++) {
      const t = 3.5 - i / 16, yb = yBase - Math.floor(i / 2); // baris dasar kolom i
      for (let z = 0; z < 24; z++) {
        const edge = z === 0 || z === 23 || t < 0.67 || t > 3.43 || Math.abs(t - 2.05) < 0.06;
        let c;
        if (edge) c = C('outline');
        else if (z < 7) c = ((Math.floor(t * 16) + z) % 9 === 0) ? C('sea-deep') : C('sea');
        else if (z < 9 && t > 0.9 && t < 1.7) c = C('grass');
        else if (z < 10 && t > 2.5 && t < 3.0) c = C('roof');
        else if (((t - 2.9) / 0.4) ** 2 + ((z - 16) / 3) ** 2 < 1 || ((t - 1.2) / 0.28) ** 2 + ((z - 19) / 2) ** 2 < 1) c = C('cloud');
        else c = C('sky');
        img.set(x0 + i, yb - z, c);
      }
      img.set(x0 + i, yb + 1, C('surface')); // ambang
    }
  }
  // Fasad lantai lain: satu lantai (24 baris) dinding luar, kiri 64 kolom (terang) atau kanan 80 kolom (gelap), digeser 2:1.
  const FL = 24, SLAB = 5;
  const WIN_L = [[6, 16], [26, 36], [46, 56]], WIN_R = [[6, 16], [26, 36], [46, 56], [64, 74]];
  function fasad(img, sisi, state) {
    const left = sisi === 'kiri', W = left ? 64 : 80, wins = left ? WIN_L : WIN_R;
    const lampu_ = state === 'kuning' ? C('lamp') : state === 'merah' ? C('lamp-fail') : C('window-off');
    for (let x = 0; x < W; x++) {
      const dy = left ? Math.floor(x / 2) : Math.floor((W - 1 - x) / 2);
      for (let r = 0; r < FL; r++) {
        let c = left ? C('wall-light') : C('wall-shade');
        if (r === FL - 1) c = left ? C('wall-shade') : C('text-muted');
        const wn = wins.find(([a, b]) => x >= a && x <= b);
        if (wn && r >= 7 && r <= 17) c = (x === wn[0] || x === wn[1] || r === 7 || r === 17) ? C('outline') : lampu_;
        img.set(x, 2 + dy + r, c);
      }
    }
    return { W };
  }
  function pelat(img, sisi) { // tepi pelat atap lantai (5 baris) di atas fasad
    const left = sisi === 'kiri', W = left ? 64 : 80;
    for (let x = 0; x < W; x++) {
      const dy = left ? Math.floor(x / 2) : Math.floor((W - 1 - x) / 2);
      for (let d = 0; d < SLAB; d++) img.set(x, dy + d, d === SLAB - 1 ? C('outline') : (left ? C('soil-edge') : C('energy-normal')));
    }
  }

  function buildAtlas() {
    const frames = [];
    const add = (name, w, h, gambar, extra = {}) => { // gambar(im) -> bisa mengembalikan {ancora, kain}
      const im = new Img(w, h), r = gambar(im) || {}, b = bbox(im);
      const f = { name, img: crop(im, b), ...extra };
      if (r.ancora) f.ancora = { x: r.ancora.x - b.x, y: r.ancora.y - b.y };
      if (r.kain) f.kain = { x: r.kain.x - b.x, y: r.kain.y - b.y, w: r.kain.w, h: r.kain.h };
      frames.push(f);
    };
    // perabot (ancora = titik lantai di bawah tengah benda)
    add('meja-lantai', 50, 40, (im) => { meja(im, 25, 20, 16, 9); return { ancora: { x: 25, y: 28 } }; });
    add('meja-kecil', 40, 40, (im) => { meja(im, 20, 20, 12, 8); return { ancora: { x: 20, y: 26 } }; });
    add('monitor', 16, 16, (im) => { monitor(im, 2, 2); return { ancora: { x: 7, y: 11 } }; });
    add('lampu-meja', 8, 12, (im) => { lampu(im, 4, 10); return { ancora: { x: 4, y: 10 } }; });
    add('rak', 24, 40, (im) => { rak(im, 12, 30); return { ancora: { x: 12, y: 30 } }; });
    add('tanaman', 20, 30, (im) => { tanaman(im, 10, 24); return { ancora: { x: 10, y: 24 } }; });
    add('bendera-meja', 24, 40, (im) => { const k = bendera(im, 3, 36); return { ancora: { x: 3, y: 36 }, kain: k }; });
    // penghuni: 5 pose x (diam, sibuk-1, sibuk-2); ancora = kaki
    const baju = [C('action'), C('energy-normal'), C('roof'), C('tree-dark'), C('sea-deep')];
    const pose = [{ seated: true }, { seated: true }, { seated: true }, { back: true }, { back: true }];
    for (let q = 0; q < 5; q++) for (const [nm, fr] of [['diam', 0], ['sibuk-1', 1], ['sibuk-2', 2]]) {
      add(`penghuni-${q + 1}-${nm}`, 14, 26, (im) => { orang(im, 7, 22, baju[q], { ...pose[q], fr }); return { ancora: { x: 7, y: 22 } }; });
    }
    add('tamu-lift', 14, 26, (im) => { orang(im, 7, 22, C('field'), {}); return { ancora: { x: 7, y: 22 } }; });
    // jendela laut/awan di dinding kiri (ancora = pojok kiri-bawah jendela di dinding)
    add('jendela-laut', 52, 52, (im) => { jendelaLaut(im, 2, 40); return { ancora: { x: 2, y: 40 } }; });
    // fasad lantai lain: per sisi x keadaan jendela; ancora = kolom paling kiri (sisi kiri) / paling kanan (sisi kanan) di tepi atas lantai
    for (const sisi of ['kiri', 'kanan']) {
      for (const st of ['mati', 'kuning', 'merah']) {
        add(`fasad-${sisi}-${st}`, sisi === 'kiri' ? 64 : 80, FL + 44, (im) => { const { W } = fasad(im, sisi, st); return { ancora: { x: sisi === 'kiri' ? 0 : W - 1, y: 2 } }; });
      }
      add(`pelat-${sisi}`, sisi === 'kiri' ? 64 : 80, 5 + 44, (im) => { pelat(im, sisi); return { ancora: { x: sisi === 'kiri' ? 0 : 79, y: 0 } }; });
    }

    // ---- kemas (rak per baris) ----
    const PAD = 1, MAXW = 330;
    const order = [...frames].sort((a, b) => b.img.h - a.img.h);
    let cx = PAD, cy = PAD, rowH = 0, aw = 0;
    for (const f of order) {
      if (cx + f.img.w + PAD > MAXW) { cx = PAD; cy += rowH + PAD; rowH = 0; }
      f.x = cx; f.y = cy; cx += f.img.w + PAD; rowH = Math.max(rowH, f.img.h); aw = Math.max(aw, cx);
    }
    const ah = cy + rowH + PAD;
    const atlas = new Img(aw, ah);
    for (const f of order) for (let y = 0; y < f.img.h; y++) for (let x = 0; x < f.img.w; x++) atlas.p[(f.y + y) * aw + f.x + x] = f.img.p[y * f.img.w + x];

    // ---- peran warna ----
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
      versi: 1, skala: S, ukuran: { w: aw * S, h: ah * S },
      frames: {},
      susun: {
        catatan: 'Semua angka piksel pada 5x (--scale-room). ancora = titik jangkar di dalam frame. Hanya siang. Latar (langit, awan jauh), lantai ubin, dinding ruangan digambar renderer; atlas = benda yang diletakkan, diurut menurut kedalaman (y kaki).',
        perabot: { meja: 'meja-lantai', mejaKecil: 'meja-kecil', monitor: 'monitor (di atas meja: ancora monitor = ancora meja + (dx, -tinggi meja))', lampu: 'lampu-meja', rak: 'rak', tanaman: 'tanaman', bendera: { frame: 'bendera-meja', catatan: 'hanya bila menunggu; angka ditulis renderer di frames.bendera-meja.kain' } },
        penghuni: { pose: 5, urut: 'penghuni-{1..5}-{diam|sibuk-1|sibuk-2}', catatan: 'pose 1-3 duduk menghadap depan, 4-5 berdiri membelakangi; sibuk = bergantian sibuk-1/sibuk-2 (tangan naik), diam = diam; ancora = kaki; kaos = peran warna, ditukar renderer per peran bila perlu' },
        tamu: { frame: 'tamu-lift', catatan: 'berdiri di depan pintu lift dinding kanan; ancora = kaki' },
        jendela: { frame: 'jendela-laut', catatan: 'laut + kota kecil + awan, digeser mengikuti dinding kiri; ancora = pojok kiri-bawah jendela pada dinding' },
        fasad: { catatan: 'satu frame = satu lantai lain (24 baris x 5 = 120 px tinggi dinding), sisi kiri (64 kolom, terang) dan kanan (80 kolom, gelap) digeser 2:1; kuning = bekerja, merah = gagal, mati = lampu padam. Susun ke bawah dari pelat-{sisi} tiap lantai tingginya 24 px 1x; ancora kiri = kolom kiri atas lantai, ancora kanan = kolom kanan atas lantai. Lantai ketiga dipudarkan renderer ke langit.', lantai: { tinggi: FL * S, pelat: SLAB * S } },
      },
      peran: {
        catatan: 'bidang = satu byte per piksel atlas pada 1x (deflate lalu base64), 0 = kosong, n = warna[n-1]; siang = warna asli token.',
        warna: roles, bidang: { w: aw, h: ah, kode: 'deflate+base64', data: zlib.deflateSync(plane, { level: 9 }).toString('base64') }, kembar: [...kembar],
      },
    };
    for (const f of frames) {
      const rec = { x: f.x * S, y: f.y * S, w: f.img.w * S, h: f.img.h * S };
      if (f.ancora) rec.ancora = { x: f.ancora.x * S, y: f.ancora.y * S };
      if (f.kain) rec.kain = { x: f.kain.x * S, y: f.kain.y * S, w: f.kain.w * S, h: f.kain.h * S };
      json.frames[f.name] = rec;
    }
    return { png: png(atlas, S), json, ukuran: [aw * S, ah * S], jumlahFrame: frames.length };
  }
  return { buildAtlas };
};
