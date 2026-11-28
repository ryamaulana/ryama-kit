// Pemuat atlas sprite: membaca atlas.json lalu gambar atlas-<skala>x.png di folder yang sama.
export type Frame = { x: number; y: number; w: number; h: number; ancora?: { x: number; y: number }; dx?: number; dy?: number };
export type AtlasMeta = { versi: number; skala: number; ukuran: { w: number; h: number }; frames: Record<string, Frame>; susun: unknown; peran: unknown };
export type Atlas<I = unknown> = { meta: AtlasMeta; image: I; frame(name: string): Frame };
export type AtlasDeps<I> = { fetchJson(url: string): Promise<unknown>; loadImage(url: string): Promise<I> };

const browserDeps: AtlasDeps<HTMLImageElement> = {
  async fetchJson(url) {
    const r = await fetch(url);
    if (!r.ok) throw new Error(`atlas ${url}: HTTP ${r.status}`);
    return r.json();
  },
  loadImage: (url) => new Promise((ok, no) => {
    const im = new Image();
    im.onload = () => ok(im);
    im.onerror = () => no(new Error(`gambar atlas gagal dimuat: ${url}`));
    im.src = url;
  }),
};

export async function loadAtlas<I = HTMLImageElement>(url = '/sprites/atlas.json', deps: AtlasDeps<I> = browserDeps as unknown as AtlasDeps<I>): Promise<Atlas<I>> {
  const meta = (await deps.fetchJson(url)) as AtlasMeta;
  if (!meta || typeof meta.skala !== 'number' || !meta.frames) throw new Error(`atlas ${url}: bentuk tidak dikenali`);
  const png = url.replace(/[^/]*$/, `atlas-${meta.skala}x.png`);
  const image = await deps.loadImage(png);
  return {
    meta, image,
    frame(name) {
      const f = meta.frames[name];
      if (!f) throw new Error(`frame atlas tidak ada: ${name}`);
      return f;
    },
  };
}
