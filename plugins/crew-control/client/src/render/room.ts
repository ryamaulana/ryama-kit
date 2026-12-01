// Ruangan satu lantai dilihat dari dalam (UX 6.2). layoutRoom/hitAt murni dan diuji; createRoom hanya menggambar.
import type { Floor } from '../../../src/contract/index.js'; // relatif: tsconfig root tidak punya alias @contract
import type { Atlas, Frame } from './atlas.js';
import { flagAngle, hasNewItem, poseSuffix } from './anim.js';
import { crispCanvas } from './iso.js';
import { browserEnv, createLoop, type LoopEnv } from './loop.js';

/** below: lantai di bawah lantai terpilih, terdekat dulu; paling banyak 3 yang digambar (ke-3 dipudarkan). */
/** menunggu: jumlah hal di antrean Butuh kamu milik lantai ini (angka bendera meja, F6); Floor tidak memuatnya. */
export type FloorView = { floor: Floor; below: Floor[]; menunggu?: number };
export type RoomHit = { kind: 'desk' | 'resident' | 'guest' | 'fasad'; id: string; floor?: string };
export type RoomItem = {
  kind: RoomHit['kind'] | 'dekor'; id: string; frame: string; x: number; y: number; // titik jangkar, piksel desain (5x)
  box: { x0: number; y0: number; x1: number; y1: number }; fade?: number; floor?: string;
  z?: number; // kedalaman gambar bila beda dari y (benda di atas meja ikut mejanya)
};

export const ROOM_W = 1020; // lebar kanvas desain; kanvas nyata menskalakan
const COLS = 4, ROWS = 5, TW = 160, TH = 80, OX = 670, OY = 260; // lantai 4 x 5 ubin pada 5x (DESIGN: ruangan 720 px)
const SEATS: [number, number][] = [[1, 3.4], [0.5, 1.3], [3.2, 3.2], [2.8, 4.3], [2.6, 0.7]]; // 1-3 duduk di meja, 4-5 berdiri
const SEATED = 3;
const WALL = 200; // dinding 40 px 1x
const SLAB = 25, FLOOR_H = 120, RIGHT_PAD = 5; // pelat atap, tinggi satu lantai fasad, sisa kolom di kanan jangkar fasad kanan
const MAX_BELOW = 3;
const tile = (c: number, r: number) => ({ x: OX + ((c - r) * TW) / 2, y: OY + ((c + r) * TH) / 2 });

export function layoutRoom(v: FloorView, frame: (n: string) => { w: number; h: number; ancora?: { x: number; y: number } }): RoomItem[] {
  const out: RoomItem[] = [];
  const put = (kind: RoomItem['kind'], id: string, name: string, x: number, y: number, extra: Partial<RoomItem> = {}) => {
    const f = frame(name), a = f.ancora ?? { x: 0, y: 0 };
    out.push({ kind, id, frame: name, x, y, box: { x0: x - a.x, y0: y - a.y, x1: x - a.x + f.w, y1: y - a.y + f.h }, ...extra });
  };
  const { floor } = v, empty = floor.status === 'belum_bekerja';
  const lit = floor.status === 'bekerja' || floor.status === 'menunggu';
  const prop = (id: string, name: string, x: number, y: number, z = y) => put('dekor', id, name, x, y, { z });
  const sudut = tile(0.35, 0.35), rak = tile(0.35, 4.3), pot = tile(3.85, 1.9);
  prop('tanaman-sudut', 'tanaman', sudut.x, sudut.y);
  prop('rak', 'rak', rak.x, rak.y);
  prop('tanaman', 'tanaman', pot.x, pot.y);
  // Meja penghuni berdiri di depan kursinya: digambar sesudah orangnya, monitornya sesudah meja.
  SEATS.slice(0, SEATED).forEach(([c, r], i) => {
    const s = tile(c, r);
    prop(`meja-penghuni-${i + 1}`, 'meja-kecil', s.x, s.y + 40);
    prop(`monitor-penghuni-${i + 1}`, 'monitor', s.x, s.y - 5, s.y + 40.1);
  });
  const desk = tile(2.2, 2.4);
  put('desk', floor.agent, 'meja-lantai', desk.x, desk.y);
  if (lit) prop('lampu', 'lampu-meja', desk.x - 65, desk.y - 40, desk.y + 0.1);
  prop('monitor-kiri', 'monitor', desk.x - 28, desk.y - 50, desk.y + 0.2);
  prop('monitor-kanan', 'monitor', desk.x + 28, desk.y - 50, desk.y + 0.2);
  if (floor.status === 'menunggu' || (v.menunggu ?? 0) > 0) prop('bendera', 'bendera-meja', desk.x + 58, desk.y - 35, desk.y + 0.3);
  if (!empty) {
    // shortcut: maksimal 5 penghuni digambar (5 pose di atlas), sisanya hanya di popover/daftar; naikkan bila atlas menambah pose
    floor.residents.slice(0, 5).forEach((r, i) => {
      const s = tile(...SEATS[i]);
      put('resident', r.skill, `penghuni-${i + 1}-diam`, s.x, s.y);
    });
    floor.guests.slice(0, 3).forEach((g, i) => {
      const s = tile(3.4 + i * 0.35, 0.3 + i * 0.35); // pintu lift di dinding kanan
      put('guest', g.skill, 'tamu-lift', s.x, s.y);
    });
  }
  const sheer: Record<Floor['status'], string> = { bekerja: 'kuning', gagal: 'merah', menunggu: 'mati', diam: 'mati', belum_bekerja: 'mati' };
  const kiri = tile(0, ROWS), kanan = tile(COLS, 0); // sisi depan: dari pojok kiri, dan sampai pojok kanan
  put('dekor', 'pelat-kiri', 'pelat-kiri', kiri.x, kiri.y, { z: -1 });
  put('dekor', 'pelat-kanan', 'pelat-kanan', kanan.x - RIGHT_PAD, kanan.y, { z: -1 });
  v.below.slice(0, MAX_BELOW).forEach((b, k) => {
    const mod = sheer[b.status], fade = k === MAX_BELOW - 1 ? 0.35 : 1, turun = SLAB + k * FLOOR_H;
    put('fasad', b.agent, `fasad-kiri-${mod}`, kiri.x, kiri.y + turun, { fade, floor: b.agent });
    put('fasad', b.agent, `fasad-kanan-${mod}`, kanan.x - RIGHT_PAD, kanan.y + turun, { fade, floor: b.agent });
  });
  return out;
}

/** Hit-test dalam piksel desain; benda paling depan (y jangkar terbesar) menang. Dekor tidak bisa diklik. */
export function hitAt(items: RoomItem[], x: number, y: number): RoomHit | null {
  let best: RoomItem | null = null;
  for (const it of items) {
    if (it.kind === 'dekor' || x < it.box.x0 || x > it.box.x1 || y < it.box.y0 || y > it.box.y1) continue;
    // kotak fasad menimpa bagian depan lantai: orang dan meja selalu menang atas fasad
    const beda = best ? Number(best.kind === 'fasad') - Number(it.kind === 'fasad') : 1;
    if (!best || beda > 0 || (beda === 0 && it.y >= best.y)) best = it;
  }
  return best && { kind: best.kind as RoomHit['kind'], id: best.id, ...(best.floor ? { floor: best.floor } : {}) };
}

type Role = { peran: string; siang: string };
export function createRoom(canvas: HTMLCanvasElement, atlas: Atlas<CanvasImageSource>, env: LoopEnv = browserEnv(), now: () => number = () => performance.now()) {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('kanvas 2d tidak tersedia');
  const colors = Object.fromEntries(((atlas.meta.peran as { warna: Role[] }).warna).map((r) => [r.peran, r.siang]));
  let view: FloorView | null = null, items: RoomItem[] = [], seenItems: (string | null)[] | null = null, seenAgent = '';
  let swayStart: number | null = null;
  const hits = new Set<(h: RoomHit | null) => void>();

  const animate = () => !env.hidden() && !env.reduced();
  const needsMotion = (t: number) => !!view && (view.floor.status === 'bekerja' || (swayStart !== null && t - swayStart < 3000));

  const poly = (pts: [number, number][], fill: string) => {
    ctx.fillStyle = fill; ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fill();
  };
  const draw = (t: number) => {
    const s = canvas.width / ROOM_W;
    ctx.setTransform(s, 0, 0, s, 0, 0); crispCanvas(ctx);
    ctx.clearRect(0, 0, ROOM_W, canvas.height / s);
    if (!view) return;
    const P = (c: number, r: number): [number, number] => { const p = tile(c, r); return [p.x, p.y]; };
    // titik pada dinding: c = sepanjang dinding kanan, r = sepanjang dinding kiri, t = tinggi dari lantai
    const W = (c: number, r: number, t: number): [number, number] => [P(c, r)[0], P(c, r)[1] - t];
    const garis = (pts: [number, number][]) => {
      ctx.strokeStyle = colors['outline']; ctx.lineWidth = 5; ctx.beginPath();
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
    };
    const bidang = (c0: number, c1: number, t0: number, t1: number, peran: string, tepi = false) => { // bidang di dinding kanan
      const pts = [W(c0, 0, t0), W(c1, 0, t0), W(c1, 0, t1), W(c0, 0, t1)];
      poly(pts, colors[peran]);
      if (tepi) garis([...pts, pts[0]]);
    };
    poly([P(0, 0), P(0, ROWS), W(0, ROWS, WALL), W(0, 0, WALL)], colors['wall-light']);
    poly([P(0, 0), P(COLS, 0), W(COLS, 0, WALL), W(0, 0, WALL)], colors['wall-shade']);
    for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) poly([P(c, r), P(c + 1, r), P(c + 1, r + 1), P(c, r + 1)], colors[(c + r) % 2 ? 'sand' : 'field']);
    poly([P(1.1, 1.3), P(3.3, 1.3), P(3.3, 3.5), P(1.1, 3.5)], colors['wall-shade']); // karpet di bawah meja lantai
    bidang(0.35, 2.2, 55, 170, 'surface', true); // papan tugas
    [['sea', 'roof'], ['grass', 'sea-deep'], ['lamp', 'sand']].forEach(([atas, bawah], i) => {
      bidang(0.5 + i * 0.55, 0.85 + i * 0.55, 120, 150, atas);
      bidang(0.5 + i * 0.55, 0.85 + i * 0.55, 75, 105, bawah);
    });
    bidang(2.65, 3.6, 0, 150, 'quay', true); // pintu lift
    garis([W(3.125, 0, 0), W(3.125, 0, 150)]);
    bidang(2.95, 3.3, 162, 180, 'surface', true);
    garis([P(0, ROWS), W(0, ROWS, WALL), W(0, 0, WALL), W(COLS, 0, WALL), P(COLS, 0)]);
    garis([P(0, ROWS), P(0, 0), P(COLS, 0)]);
    garis([P(0, 0), W(0, 0, WALL)]);
    const jl = tile(0, 4.6), j = atlas.frame('jendela-laut');
    ctx.drawImage(atlas.image, j.x, j.y, j.w, j.h, jl.x - (j.ancora?.x ?? 0), jl.y - 40 - (j.ancora?.y ?? 0), j.w, j.h);
    const busy = view.floor.status === 'bekerja', anim = animate(), pose = poseSuffix(t, busy, anim);
    const sorted = [...items].sort((a, b) => (a.kind === 'fasad' ? -1 : 0) - (b.kind === 'fasad' ? -1 : 0) || (a.z ?? a.y) - (b.z ?? b.y));
    for (const it of sorted) {
      const name = it.kind === 'resident' ? it.frame.replace(/diam$/, pose) : it.frame, f = atlas.frame(name) as Frame & { kain?: { x: number; y: number; w: number; h: number } }, a = f.ancora ?? { x: 0, y: 0 }; // kain: ekstensi atlas ruangan
      ctx.save(); ctx.globalAlpha = it.fade ?? 1;
      ctx.translate(it.x, it.y);
      if (it.id === 'bendera') ctx.rotate(flagAngle(t, swayStart, anim));
      ctx.drawImage(atlas.image, f.x, f.y, f.w, f.h, -a.x, -a.y, f.w, f.h);
      if (it.id === 'bendera' && f.kain && view.menunggu) { // angka = jumlah hal menunggu (F6); 0/belum termuat = kain polos
        ctx.fillStyle = colors['outline']; ctx.font = `${f.kain.h * 0.96}px Tiny5, monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(String(view.menunggu), -a.x + f.kain.x + f.kain.w / 2, -a.y + f.kain.y + f.kain.h / 2);
      }
      ctx.restore();
    }
    if (!needsMotion(t)) loop.stop();
  };
  const loop = createLoop(draw, env);

  const onClick = (e: MouseEvent) => {
    const r = canvas.getBoundingClientRect();
    const h = hitAt(items, ((e.clientX - r.left) * ROOM_W) / r.width, ((e.clientY - r.top) * ROOM_W) / r.width);
    hits.forEach((cb) => cb(h));
  };
  canvas.addEventListener('click', onClick);

  return {
    setFloor(next: FloorView) {
      const same = next.floor.agent === seenAgent;
      if (same && hasNewItem(seenItems, next.floor.items)) swayStart = now();
      if (!same) swayStart = null;
      seenAgent = next.floor.agent; seenItems = [...next.floor.items];
      view = next; items = layoutRoom(next, (n) => atlas.frame(n));
      if (needsMotion(now())) loop.start(); else { loop.stop(); loop.invalidate(); }
    },
    onHit(cb: (h: RoomHit | null) => void) { hits.add(cb); return () => hits.delete(cb); },
    destroy() { canvas.removeEventListener('click', onClick); loop.destroy(); hits.clear(); },
  };
}
