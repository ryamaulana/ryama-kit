// Pemandangan kota di kanvas: daratan + petak dipra-render sekali; hanya gedung, tanda, dan peta kecil digambar ulang. Diam dan tidak bisa diklik selain gedung dan peta kecil.
import type { BuildingSummary } from '../../../src/contract/index.js';
import type { Atlas } from './atlas.js';
import { clampCamera, type Camera, type View } from './camera.js';
import { hitBuilding } from './hit.js';
import { flagText, landOf, miniClickCamera, placeBuildings, pxToWorld, worldToPx, type CityMap, type Placed } from './layout.js';
import { createLoop } from './loop.js';
import { drawMini, prerenderMini, readTokens } from './minimap.js';

export type SceneHit = { kind: 'building'; id: string } | { kind: 'minimap'; camera: Camera };
/** petaKecil: false bila layar menggambar peta kecilnya sendiri (DOM). */
export type SceneOpts = { atlas: Atlas<CanvasImageSource>; map: CityMap; base?: CanvasImageSource; baseUrl?: string; petaKecil?: boolean };

const loadBase = (url: string) => new Promise<HTMLImageElement>((ok, no) => {
  const im = new Image();
  im.onload = () => ok(im);
  im.onerror = () => no(new Error(`gambar daratan gagal dimuat: ${url}`));
  im.src = url;
});
const canvasOf = (w: number, h: number) => Object.assign(document.createElement('canvas'), { width: w, height: h });

export function createScene(canvas: HTMLCanvasElement, { atlas, map, base, baseUrl = '/sprites/kota-dasar-2x.png', petaKecil = true }: SceneOpts) {
  const ctx = canvas.getContext('2d')!;
  const tokens = readTokens(canvas);
  const land = landOf(map);
  const view = (): View => ({ w: canvas.width, h: canvas.height });
  const la = map.layarAwal;
  let cam: Camera = la ? { ...pxToWorld(map, { x: la.x + la.w / 2, y: la.y + la.h / 2 }), zoom: 2 } : { x: 0, y: 0, zoom: 2 };
  let placed: Placed[] = [];
  let ground: HTMLCanvasElement | null = null;
  let mini: HTMLCanvasElement | null = null;
  let hitCb: (h: SceneHit) => void = () => {};
  let dead = false;

  const frameOf = (n: string) => atlas.frame(n);
  const blit = (c: CanvasRenderingContext2D, name: string, x: number, y: number) => {
    const f = frameOf(name);
    c.drawImage(atlas.image, f.x, f.y, f.w, f.h, x, y, f.w, f.h);
  };

  // pra-render sekali: daratan dasar + semua petak kosong
  const prerender = (img: CanvasImageSource) => {
    const g = canvasOf(map.daratan.w, map.daratan.h);
    const c = g.getContext('2d')!;
    c.imageSmoothingEnabled = false;
    c.drawImage(img, 0, 0);
    for (const p of map.petak) blit(c, 'petak', p.atas.x - (frameOf('petak').ancora?.x ?? 0), p.atas.y);
    ground = g;
    if (petaKecil) mini = prerenderMini(map, img, canvasOf);
    loop.invalidate();
  };

  const draw = () => {
    const v = view();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    // laut di balik gambar daratan: terlihat saat petak tepi dibawa ke tengah layar
    ctx.fillStyle = tokens.sea;
    ctx.fillRect(0, 0, v.w, v.h);
    ctx.imageSmoothingEnabled = false;
    const k = cam.zoom / map.skala, c = worldToPx(map, cam);
    ctx.setTransform(k, 0, 0, k, v.w / 2 - c.x * k, v.h / 2 - c.y * k);
    if (ground) ctx.drawImage(ground, 0, 0);
    for (const b of placed) for (const s of b.sprites) blit(ctx, s.frame, s.x, s.y);
    ctx.fillStyle = tokens.outline;
    ctx.font = `24px ${tokens.font}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const b of placed) if (b.flag) { const r = b.flag.kain; ctx.fillText(flagText(b.flag.count), r.x + r.w / 2, r.y + r.h / 2, r.w - 4); }
    if (petaKecil) drawMini(ctx, mini, map, placed, cam, v, tokens);
  };
  const loop = createLoop(draw);

  const point = (e: MouseEvent) => {
    const r = canvas.getBoundingClientRect();
    return { x: ((e.clientX - r.left) * canvas.width) / (r.width || canvas.width), y: ((e.clientY - r.top) * canvas.height) / (r.height || canvas.height) };
  };
  const onClick = (e: MouseEvent) => {
    const p = point(e), v = view();
    const next = petaKecil ? miniClickCamera(map, p, cam, v) : null;
    if (next) { cam = next; loop.invalidate(); hitCb({ kind: 'minimap', camera: next }); return; }
    const id = hitBuilding(p, cam, v, placed.map((b) => b.hit));
    if (id) hitCb({ kind: 'building', id });
  };
  canvas.addEventListener('click', onClick);

  const ready = base ? (prerender(base), Promise.resolve()) : loadBase(baseUrl).then((img) => { if (!dead) prerender(img); });
  loop.invalidate();

  return {
    ready,
    setBuildings(list: BuildingSummary[]) { placed = placeBuildings(list, map, frameOf); loop.invalidate(); },
    setCamera(c: Camera) { cam = clampCamera(c, view(), land); loop.invalidate(); },
    onHit(cb: (h: SceneHit) => void) { hitCb = cb; },
    destroy() { dead = true; canvas.removeEventListener('click', onClick); loop.destroy(); },
  };
}
