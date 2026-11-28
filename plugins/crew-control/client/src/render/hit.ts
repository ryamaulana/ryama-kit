// Deteksi klik di kanvas: petak dan gedung, lewat proyeksi yang sama dengan penggambaran.
import { screenToWorld, type Camera, type Land, type View } from './camera.js';
import { TILE_H, TILE_W, worldToTile, type Pt, type Tile } from './iso.js';

/** tapak: sisi dalam ubin; tinggi: piksel 1x. */
export type HitBuilding = { id: string; col: number; row: number; tapak: number; tinggi: number };

/** Ubin di bawah titik layar, atau null di luar daratan. */
export function hitTile(p: Pt, cam: Camera, view: View, land: Land): Tile | null {
  const w = screenToWorld(p, cam, view);
  const t = worldToTile(w.x, w.y);
  const col = Math.floor(t.col), row = Math.floor(t.row);
  return col < 0 || row < 0 || col >= land.cols || row >= land.rows ? null : { col, row };
}

/** Gedung = tapak belah ketupat ditarik ke atas setinggi gedung; yang paling depan (col+row terbesar) menang. */
export function hitBuilding(p: Pt, cam: Camera, view: View, buildings: HitBuilding[]): string | null {
  const w = screenToWorld(p, cam, view);
  let best: HitBuilding | null = null;
  for (const b of buildings) {
    const hw = (b.tapak * TILE_W) / 2, hh = (b.tapak * TILE_H) / 2;
    const dx = Math.abs(w.x - ((b.col - b.row) * TILE_W) / 2);
    if (dx > hw) continue;
    const cy = ((b.col + b.row + b.tapak) * TILE_H) / 2;
    const half = hh * (1 - dx / hw);
    // kena bila ada titik tapak pada x ini di rentang [w.y, w.y + tinggi]
    if (cy + half < w.y || cy - half > w.y + b.tinggi) continue;
    if (!best || b.col + b.row > best.col + best.row) best = b;
  }
  return best?.id ?? null;
}
