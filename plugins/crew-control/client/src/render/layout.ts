// Tata letak kota: fungsi murni dari BuildingSummary + kota-peta.json ke daftar sprite (piksel atlas 2x) dan peta kecil.
// Dunia kamera = 1x dan berasal di `asal` peta: piksel2x = asal + skala * dunia.
import type { BuildingSummary } from '../../../src/contract/index.js';
import { clampCamera, type Box, type Camera, type View } from './camera.js';
import type { Frame } from './atlas.js';
import type { HitBuilding } from './hit.js';
import type { Pt } from './iso.js';

export type Rect = { x: number; y: number; w: number; h: number };
export type Petak = { n: number; i: number; j: number; atas: Pt; depan: Pt; gedung: Pt; lobi: Pt };
export type CityMap = {
  skala: number; daratan: { w: number; h: number }; ubin: { w: number; h: number }; asal: Pt;
  petakKecil: { sumber: Rect; bagi: number }; petak: Petak[]; layarAwal?: Rect;
};
export type Sprite = { frame: string; x: number; y: number };
export type Placed = {
  id: string; plot: number; petak: Petak; sprites: Sprite[];
  /** kain bendera (piksel 2x absolut) dan angkanya; null bila tidak ada yang menunggu */
  flag: { kain: Rect; count: number } | null;
  hit: HitBuilding; waiting: boolean;
};

export const MAX_PLOTS = 64;
export const FLOORS = 12;
const FLOOR_H = 16; // atlas.json lantai.tinggi (2x)
const FLAG = { frame: 'bendera', dx: 16, dy: -156 };
const SMOKE = { frame: 'asap-boros', dx: -28, dy: -166 };
// shortcut: lobi 2 lantai memakai bendera/asap lebih rendah dari gedung penuh; angka dugaan, cocokkan dengan hifi bila meleset
const LOBI_RAISE = 120;

export const worldToPx = (m: CityMap, p: Pt): Pt => ({ x: m.asal.x + p.x * m.skala, y: m.asal.y + p.y * m.skala });
export const pxToWorld = (m: CityMap, p: Pt): Pt => ({ x: (p.x - m.asal.x) / m.skala, y: (p.y - m.asal.y) / m.skala });

/** Batas kamera: gambar daratan dalam dunia 1x, dan tiap petak gedung harus bisa ditengahkan. */
export const landOf = (m: CityMap): Box => {
  const a = pxToWorld(m, { x: 0, y: 0 }), b = pxToWorld(m, { x: m.daratan.w, y: m.daratan.h });
  return { x0: a.x, y0: a.y, x1: b.x, y1: b.y, titik: m.petak.map((p) => pxToWorld(m, p.gedung)) };
};

type FrameOf = (name: string) => Frame & { kain?: Rect };

/** Gedung di petak sesuai plot; plot di luar 1..64 atau tanpa petak = hanya di daftar (tidak digambar). */
export function placeBuildings(list: BuildingSummary[], m: CityMap, frame: FrameOf): Placed[] {
  const out: Placed[] = [];
  for (const b of list) {
    const petak = b.plot !== null && b.plot >= 1 && b.plot <= MAX_PLOTS ? m.petak.find((p) => p.n === b.plot) : undefined;
    if (!petak) continue;
    const lobi = b.kind === 'lobi';
    const anchor = lobi ? petak.lobi : petak.gedung;
    const name = `${lobi ? 'lobi' : 'gedung'}-${b.light}`;
    const f = frame(name);
    const top = { x: anchor.x - (f.ancora?.x ?? 0), y: anchor.y - (f.ancora?.y ?? 0) };
    const sprites: Sprite[] = [];
    if (b.light === 'mati') sprites.push({ frame: 'petak-mati', x: petak.atas.x - (frame('petak-mati').ancora?.x ?? 0), y: petak.atas.y });
    sprites.push({ frame: name, ...top });
    if (!lobi && b.light !== 'mati') {
      const win = (floor: number, color: 'kuning' | 'merah') => {
        const wf = floor === 0 ? `jendela-${color}-dasar` : `jendela-${color}`;
        const w = frame(wf);
        sprites.push({ frame: wf, x: top.x + (w.dx ?? 0), y: top.y + (w.dy ?? 0) - (floor >= 1 ? (floor - 1) * FLOOR_H : 0) });
      };
      let next = 0;
      if (b.failed) win(next++, 'merah');
      for (let k = 0; k < b.workingFloors && next < FLOORS; k++) win(next++, 'kuning');
    }
    const dy = lobi ? LOBI_RAISE : 0;
    if (b.meter.status === 'boros') {
      const s = frame(SMOKE.frame);
      sprites.push({ frame: SMOKE.frame, x: anchor.x + SMOKE.dx - (s.ancora?.x ?? 0), y: anchor.y + SMOKE.dy + dy - (s.ancora?.y ?? 0) });
    }
    let flag: Placed['flag'] = null;
    if (b.waiting > 0) {
      const fl = frame(FLAG.frame);
      const x = anchor.x + FLAG.dx - (fl.ancora?.x ?? 0), y = anchor.y + FLAG.dy + dy - (fl.ancora?.y ?? 0);
      sprites.push({ frame: FLAG.frame, x, y });
      const k = fl.kain ?? { x: 0, y: 0, w: fl.w, h: fl.h };
      flag = { kain: { x: x + k.x, y: y + k.y, w: k.w, h: k.h }, count: b.waiting };
    }
    // anchor = sudut atas tapak: gedung penuh 2x2 ubin mulai di (i+1,j+1), lobi 1x1 di (i+1.5,j+1.5)
    const hit: HitBuilding = { id: b.id, col: petak.i + (lobi ? 1.5 : 1), row: petak.j + (lobi ? 1.5 : 1), tapak: lobi ? 1 : 2, tinggi: (f.ancora?.y ?? f.h) / m.skala };
    out.push({ id: b.id, plot: petak.n, petak, sprites, flag, hit, waiting: b.waiting > 0 });
  }
  // belakang dulu: i+j kecil digambar lebih awal
  return out.sort((a, b) => a.petak.i + a.petak.j - (b.petak.i + b.petak.j));
}

/** "99+" supaya angka tetap muat di kain. */
export const flagText = (n: number) => (n > 99 ? '99+' : String(n));

// ---- peta kecil ----
export const MINI_MARGIN = 16;
export type Marker = { id: string; x: number; y: number };

export const miniSize = (m: CityMap) => ({ w: Math.round(m.petakKecil.sumber.w / m.petakKecil.bagi), h: Math.round(m.petakKecil.sumber.h / m.petakKecil.bagi) });

/** Kotak peta kecil di layar: kanan atas. */
export function miniRect(m: CityMap, view: View): Rect {
  const s = miniSize(m);
  return { x: view.w - s.w - MINI_MARGIN, y: MINI_MARGIN, ...s };
}

/** Piksel 2x -> koordinat dalam peta kecil (relatif sudut kiri atas peta kecil). */
export const toMini = (m: CityMap, p: Pt): Pt => ({ x: (p.x - m.petakKecil.sumber.x) / m.petakKecil.bagi, y: (p.y - m.petakKecil.sumber.y) / m.petakKecil.bagi });

/** Kotak tinta: layar yang terlihat, dalam koordinat peta kecil. */
export function miniViewBox(m: CityMap, cam: Camera, view: View): Rect {
  const wPx = (view.w / cam.zoom) * m.skala, hPx = (view.h / cam.zoom) * m.skala;
  const c = worldToPx(m, cam);
  const tl = toMini(m, { x: c.x - wPx / 2, y: c.y - hPx / 2 });
  return { ...tl, w: wPx / m.petakKecil.bagi, h: hPx / m.petakKecil.bagi };
}

/** Penanda butuh kamu: semua gedung menunggu pada petaknya, di dalam atau di luar layar. */
export const miniMarkers = (m: CityMap, placed: Placed[]): Marker[] =>
  placed.filter((p) => p.waiting).map((p) => ({ id: p.id, ...toMini(m, p.petak.gedung) }));

/** Klik di layar pada peta kecil -> kamera berpusat di titik itu; null bila di luar peta kecil. */
export function miniClickCamera(m: CityMap, click: Pt, cam: Camera, view: View): Camera | null {
  const r = miniRect(m, view);
  if (click.x < r.x || click.y < r.y || click.x >= r.x + r.w || click.y >= r.y + r.h) return null;
  const px = { x: m.petakKecil.sumber.x + (click.x - r.x) * m.petakKecil.bagi, y: m.petakKecil.sumber.y + (click.y - r.y) * m.petakKecil.bagi };
  return clampCamera({ ...cam, ...pxToWorld(m, px) }, view, landOf(m));
}
