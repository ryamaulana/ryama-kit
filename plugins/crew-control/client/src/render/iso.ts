// Proyeksi isometrik 2:1, ubin 32x16 pada 1x. Satu-satunya fungsi proyeksi: kanvas dan tombol DOM memakainya (ADR 0001).
export const TILE_W = 32;
export const TILE_H = 16;
export type Pt = { x: number; y: number };
export type Tile = { col: number; row: number };

/** Sudut atas ubin (col,row) dalam koordinat dunia 1x. */
export function tileToWorld(col: number, row: number): Pt {
  return { x: ((col - row) * TILE_W) / 2, y: ((col + row) * TILE_H) / 2 };
}

/** Kebalikan tileToWorld; hasil pecahan, lantai-kan untuk ubin yang ditunjuk. */
export function worldToTile(x: number, y: number): Tile {
  const a = x / (TILE_W / 2);
  const b = y / (TILE_H / 2);
  return { col: (a + b) / 2, row: (b - a) / 2 };
}

/** Skala layar harus bulat supaya piksel tajam. */
export function assertIntScale(zoom: number): number {
  if (!Number.isInteger(zoom) || zoom < 1) throw new RangeError(`skala harus bilangan bulat >= 1, dapat ${zoom}`);
  return zoom;
}

/** Atur kanvas untuk pixel art: tanpa penghalusan. */
export function crispCanvas(ctx: { imageSmoothingEnabled: boolean }): void {
  ctx.imageSmoothingEnabled = false;
}
