// Kamera: pusat dalam koordinat dunia 1x, zoom bulat (piksel layar per piksel 1x; 2 = atlas 2x apa adanya).
import { TILE_H, TILE_W, type Pt } from './iso.js';

export type Camera = { x: number; y: number; zoom: number };
export type View = { w: number; h: number };
/** Kotak dunia 1x; `titik` = pusat yang selalu harus bisa dibawa ke tengah layar, walau layar jadi melewati tepi kotak. */
export type Box = { x0: number; x1: number; y0: number; y1: number; titik?: Pt[] };
/** Daratan dalam ubin: belah ketupat berpuncak di asal dunia. */
export type Land = { cols: number; rows: number };
export type Batas = Land | Box;
export const ZOOM_MIN = 2;
export const ZOOM_MAX = 4; // UX: maksimum 2x (zoom 2 = 1x)

/** Kotak pembatas daratan (belah ketupat) dalam dunia 1x. */
export function landBox(land: Batas): Box {
  if (!('cols' in land)) return land;
  return { x0: (-land.rows * TILE_W) / 2, x1: (land.cols * TILE_W) / 2, y0: 0, y1: ((land.cols + land.rows) * TILE_H) / 2 };
}

function clampAxis(c: number, half: number, lo: number, hi: number, titik: number[]): number {
  let a = lo + half, b = hi - half;
  if (a > b) a = b = (lo + hi) / 2; // layar lebih besar dari daratan: tengahkan
  return Math.min(Math.max(b, ...titik), Math.max(Math.min(a, ...titik), c));
}

const clampZoom = (z: number) => Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Math.round(z) || ZOOM_MIN));

/** Jaga layar di dalam daratan (kecuali untuk menengahkan `titik`); zoom dijepit ke rentang bulat. */
export function clampCamera(cam: Camera, view: View, land: Batas): Camera {
  const zoom = clampZoom(cam.zoom);
  const b = landBox(land);
  return {
    zoom,
    x: clampAxis(cam.x, view.w / zoom / 2, b.x0, b.x1, b.titik?.map((t) => t.x) ?? []),
    y: clampAxis(cam.y, view.h / zoom / 2, b.y0, b.y1, b.titik?.map((t) => t.y) ?? []),
  };
}

/** Geser dengan seretan dalam piksel layar. */
export function pan(cam: Camera, dxScreen: number, dyScreen: number, view: View, land: Batas): Camera {
  return clampCamera({ ...cam, x: cam.x - dxScreen / cam.zoom, y: cam.y - dyScreen / cam.zoom }, view, land);
}

export function worldToScreen(p: Pt, cam: Camera, view: View): Pt {
  return { x: Math.round((p.x - cam.x) * cam.zoom + view.w / 2), y: Math.round((p.y - cam.y) * cam.zoom + view.h / 2) };
}

export function screenToWorld(p: Pt, cam: Camera, view: View): Pt {
  return { x: (p.x - view.w / 2) / cam.zoom + cam.x, y: (p.y - view.h / 2) / cam.zoom + cam.y };
}

/** Perbesar/perkecil satu langkah bulat; titik fokus layar tetap di bawah kursor. */
export function zoomAt(cam: Camera, step: number, focus: Pt, view: View, land: Batas): Camera {
  const zoom = clampZoom(cam.zoom + Math.sign(step));
  if (zoom === clampZoom(cam.zoom)) return clampCamera(cam, view, land);
  const w = screenToWorld(focus, cam, view);
  return clampCamera({ zoom, x: w.x - (focus.x - view.w / 2) / zoom, y: w.y - (focus.y - view.h / 2) / zoom }, view, land);
}
