// Aturan animasi ruangan (murni, tanpa kanvas): pose sibuk 2 frame, bendera goyang 3 detik. DESIGN#Motion: 6 fps, lambat.
export const FPS = 6;
export const SWAY_MS = 3000;

/** animate=false (tab tersembunyi / reduced-motion) = pose diam. Sibuk hanya saat lantai bekerja. */
export function poseSuffix(t: number, working: boolean, animate: boolean): 'diam' | 'sibuk-1' | 'sibuk-2' {
  if (!working || !animate) return 'diam';
  return Math.floor((t / 1000) * FPS) % 2 === 0 ? 'sibuk-1' : 'sibuk-2';
}

/** Sudut miring bendera (radian); 0 di luar jendela 3 detik sejak swayStart atau tanpa animasi. */
export function flagAngle(t: number, swayStart: number | null, animate: boolean): number {
  if (swayStart === null || !animate || t < swayStart || t - swayStart >= SWAY_MS) return 0;
  return Math.floor(((t - swayStart) / 1000) * FPS) % 2 === 0 ? 0.05 : -0.05;
}

/** Item baru = ada id item di lantai yang belum ada di setFloor sebelumnya (null = lantai pertama kali dilihat, tidak goyang). */
export function hasNewItem(prev: (string | null)[] | null, next: (string | null)[]): boolean {
  if (!prev) return false;
  return next.some((id) => id !== null && !prev.includes(id));
}
