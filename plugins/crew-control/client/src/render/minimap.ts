// Peta kecil: daratan diperkecil sekali ke kanvas luar layar; penanda butuh kamu dan kotak layar digambar di atasnya tiap kali.
import type { Camera, View } from './camera.js';
import { miniMarkers, miniRect, miniSize, miniViewBox, toMini, type CityMap, type Placed } from './layout.js';

export type Tokens = { outline: string; wait: string; surface: string; sea: string; font: string };

/** Warna dan font dari token CSS; tidak ada nilai visual di sini. */
export function readTokens(el: Element): Tokens {
  const cs = getComputedStyle(el);
  const v = (n: string) => cs.getPropertyValue(n).trim();
  return { outline: v('--outline') || v('--text'), wait: v('--wait-fill'), surface: v('--surface'), sea: v('--sea'), font: v('--font-display') };
}

export function prerenderMini(m: CityMap, base: CanvasImageSource, make: (w: number, h: number) => HTMLCanvasElement): HTMLCanvasElement {
  const s = miniSize(m), src = m.petakKecil.sumber;
  const c = make(s.w, s.h);
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = true; // diperkecil 12x: dihaluskan, berbeda dari sprite
  ctx.drawImage(base, src.x, src.y, src.w, src.h, 0, 0, s.w, s.h);
  return c;
}

/** Isi peta kecil untuk layar (DOM): daratan diperkecil + satu kotak bergaris per gedung, sebagai data URL. Penanda jingga digambar layar. */
export function gambarPetaKecil(m: CityMap, base: CanvasImageSource, placed: Placed[], t: Pick<Tokens, 'outline' | 'surface'>, make: (w: number, h: number) => HTMLCanvasElement): string {
  const c = prerenderMini(m, base, make);
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = t.surface; ctx.strokeStyle = t.outline; ctx.lineWidth = 1;
  for (const p of placed) { const k = toMini(m, p.petak.gedung); ctx.fillRect(k.x - 3, k.y - 3, 6, 6); ctx.strokeRect(k.x - 3.5, k.y - 3.5, 7, 7); }
  return c.toDataURL();
}

/** Gambar di ruang layar (transform identitas). */
export function drawMini(ctx: CanvasRenderingContext2D, mini: HTMLCanvasElement | null, m: CityMap, placed: Placed[], cam: Camera, view: View, t: Tokens): void {
  const r = miniRect(m, view);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = t.surface;
  ctx.fillRect(r.x - 2, r.y - 2, r.w + 4, r.h + 4);
  if (mini) ctx.drawImage(mini, r.x, r.y);
  ctx.beginPath(); ctx.rect(r.x, r.y, r.w, r.h); ctx.clip();
  ctx.fillStyle = t.wait; ctx.strokeStyle = t.outline; ctx.lineWidth = 1;
  for (const k of miniMarkers(m, placed)) { ctx.fillRect(r.x + k.x - 3, r.y + k.y - 3, 6, 6); ctx.strokeRect(r.x + k.x - 3.5, r.y + k.y - 3.5, 7, 7); }
  const b = miniViewBox(m, cam, view);
  ctx.lineWidth = 2;
  ctx.strokeRect(r.x + b.x, r.y + b.y, b.w, b.h);
  ctx.restore();
  ctx.save(); ctx.strokeStyle = t.outline; ctx.lineWidth = 2; ctx.strokeRect(r.x - 1, r.y - 1, r.w + 2, r.h + 2); ctx.restore();
}
