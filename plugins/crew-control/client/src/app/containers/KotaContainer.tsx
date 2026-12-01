import { useEffect, useMemo, useRef, type MouseEvent, type PointerEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { getCity, qk } from '../api.js';
import { loadAtlas } from '../../render/atlas.js';
import type { Camera, View } from '../../render/camera.js';
import { placeBuildings, type CityMap } from '../../render/layout.js';
import { gambarPetaKecil, readTokens } from '../../render/minimap.js';
import { createScene } from '../../render/scene.js';
import { KotaScreen, type GedungKota, type TujuanNav } from '../../ui/screens/Kota/KotaScreen.js';
import { dataPeta, perbesaran, posisiLapisan, useCamera } from '../hooks/useCamera.js';
import { keAngka, keGedungKota, useCity } from '../hooks/useCity.js';
import { gudangPeramban, pulihKamera, simpanKamera } from '../lib/kamera-simpan.js';
import type { BuildingSummary } from '../../../../src/contract/index.js'; // relatif: tsconfig root tidak punya alias @contract

const RUTE: Record<TujuanNav, string> = { kota: '/', butuh: '/tunggu', pengaturan: '/pengaturan' };
const GESER_MIN = 4; // px; di bawah ini dianggap klik
type Aset = Awaited<ReturnType<typeof muatAset>>;
const muatGambar = (src: string) => new Promise<HTMLImageElement>((ok, gagal) => {
  const im = new Image();
  im.onload = () => ok(im);
  im.onerror = () => gagal(new Error('gambar kota tidak termuat'));
  im.src = src;
});
async function muatAset() {
  const [atlas, peta, dasar] = await Promise.all([
    loadAtlas(),
    fetch('/sprites/kota-peta.json').then((r) => { if (!r.ok) throw new Error('peta kota tidak termuat'); return r.json() as Promise<CityMap>; }),
    muatGambar('/sprites/kota-dasar-2x.png'),
  ]);
  return { atlas, peta, dasar };
}

type KanvasProps = {
  aset: Aset; gedung: BuildingSummary[]; kamera: Camera | null; sentuh: 'none' | 'pan-y';
  onUkuran: (v: View) => void; onKamera: (c: Camera) => void; onGeser: (dx: number, dy: number) => void; onMasuk: (id: string) => void;
};

/** Kanvas kota + seret untuk menggeser. Loop rAF dan jeda tab tersembunyi diurus renderer (render/loop.ts). */
function KanvasKota({ aset, gedung, kamera, sentuh, onUkuran, onKamera, onGeser, onMasuk }: KanvasProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const adegan = useRef<ReturnType<typeof createScene> | null>(null);
  const terbaru = useRef({ onMasuk, onKamera, onUkuran });
  terbaru.current = { onMasuk, onKamera, onUkuran };
  const kameraKini = useRef(kamera);
  kameraKini.current = kamera;
  const seret = useRef<{ x: number; y: number; jauh: boolean } | null>(null);

  useEffect(() => {
    const c = ref.current!;
    c.style.touchAction = sentuh;
    const s = createScene(c, { atlas: aset.atlas as never, map: aset.peta, base: aset.dasar, petaKecil: false });
    adegan.current = s;
    s.onHit((h) => (h.kind === 'building' ? terbaru.current.onMasuk(h.id) : terbaru.current.onKamera(h.camera)));
    const ukur = () => {
      const r = c.getBoundingClientRect();
      c.width = Math.round(r.width); c.height = Math.round(r.height);
      if (kameraKini.current) s.setCamera(kameraKini.current); // mengubah ukuran mengosongkan kanvas: gambar ulang
      terbaru.current.onUkuran({ w: c.width, h: c.height });
    };
    const ro = new ResizeObserver(ukur);
    ro.observe(c);
    ukur();
    return () => { ro.disconnect(); s.destroy(); adegan.current = null; };
  }, [aset, sentuh]);

  useEffect(() => { adegan.current?.setBuildings(gedung); }, [gedung, aset]);
  useEffect(() => { if (kamera) adegan.current?.setCamera(kamera); }, [kamera, aset]);

  const turun = (e: PointerEvent) => { seret.current = { x: e.clientX, y: e.clientY, jauh: false }; };
  const gerak = (e: PointerEvent) => {
    const d = seret.current;
    if (!d || e.buttons === 0) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (!d.jauh && Math.hypot(dx, dy) < GESER_MIN) return;
    d.jauh = true; d.x = e.clientX; d.y = e.clientY;
    onGeser(dx, dy);
  };
  // Klik sesudah seretan tidak boleh dianggap klik gedung: dihentikan di fase capture sebelum sampai ke kanvas.
  const klikTangkap = (e: MouseEvent) => { if (seret.current?.jauh) e.stopPropagation(); seret.current = null; };

  return (
    <div onPointerDown={turun} onPointerMove={gerak} onClickCapture={klikTangkap}>
      <canvas ref={ref} aria-hidden="true" />
    </div>
  );
}

/** Data kota, kamera yang diingat, dan masuk gedung; markup ada di KotaScreen. */
export function KotaContainer() {
  const nav = useNavigate();
  const kota = useCity(getCity, qk.city);
  const aset = useQuery({ queryKey: ['aset-kota'], queryFn: muatAset, staleTime: Infinity, retry: 1 });
  const peta = aset.data?.peta ?? null;

  const gudang = useMemo(gudangPeramban, []);
  const pulih = useRef(pulihKamera(gudang));
  const fokus = useRef<string | null>(pulih.current?.fokus ?? null);
  const laptop = useCamera(peta, pulih.current?.kamera ?? null);
  const pita = useCamera(peta, null);

  const ringkasan = kota.urut;
  const placed = useMemo(() => (aset.data ? placeBuildings(ringkasan, aset.data.peta, (n) => aset.data!.atlas.frame(n)) : []), [aset.data, ringkasan]);
  const gambarPeta = useMemo(() => (aset.data
    ? gambarPetaKecil(aset.data.peta, aset.data.dasar, placed, readTokens(document.documentElement), (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h }))
    : undefined), [aset.data, placed]);

  // Jepit kamera pulihan ke ukuran layar sekali, begitu ukuran kanvas diketahui.
  const dijepit = useRef(false);
  useEffect(() => {
    if (!dijepit.current && laptop.kamera && laptop.ukuran.w > 0) { dijepit.current = true; laptop.atur(laptop.kamera); }
  });

  // Pita HP: berpusat awal di gedung berbendera teratas (urutan sama dengan daftar).
  const dipusatkan = useRef(false);
  useEffect(() => {
    const p = ringkasan.map((b) => placed.find((x) => x.id === b.id)).find(Boolean);
    if (dipusatkan.current || !peta || !p || pita.ukuran.w === 0) return;
    dipusatkan.current = true;
    pita.atur({ x: (p.petak.gedung.x - peta.asal.x) / peta.skala, y: (p.petak.gedung.y - peta.asal.y) / peta.skala, zoom: 2 });
  });

  // Ingat kamera tiap perubahan (kunjungan ini + terakhir di perangkat); fokus tombol tetap tersimpan sampai dipakai.
  useEffect(() => {
    if (laptop.kamera && laptop.ukuran.w > 0) simpanKamera(gudang, laptop.kamera, fokus.current);
  }, [gudang, laptop.kamera, laptop.ukuran.w]);

  const masuk = (id: string) => {
    if (laptop.kamera) simpanKamera(gudang, laptop.kamera, id);
    nav(`/gedung/${encodeURIComponent(id)}`);
  };

  const gedung: GedungKota[] = useMemo(() => ringkasan.map((b) => {
    const g = keGedungKota(b);
    const p = placed.find((x) => x.id === b.id);
    return p && laptop.kamera && peta ? { ...g, ...posisiLapisan(p, peta, laptop.kamera, laptop.ukuran) } : g;
  }), [ringkasan, placed, laptop.kamera, laptop.ukuran, peta]);

  // Kembali dari gedung: fokus ke tombol gedung tadi begitu tombolnya ada di layar.
  useEffect(() => {
    const id = fokus.current;
    const b = id ? ringkasan.find((x) => x.id === id) : undefined;
    if (!id || !b) return;
    const tombol = [...document.querySelectorAll<HTMLElement>('.kota__papan, .daftar__baris')]
      .find((el) => el.offsetParent !== null && el.textContent?.includes(b.displayName));
    if (!tombol) return;
    tombol.focus();
    fokus.current = null;
    if (laptop.kamera) simpanKamera(gudang, laptop.kamera, null);
  });

  const nama = (id: string) => ringkasan.find((b) => b.id === id)?.displayName ?? id;
  const tampil = kota.keadaan === 'siap' && !aset.isError;
  const kamera = laptop.kamera;
  const petaKecil = peta && kamera && laptop.ukuran.w > 0
    ? dataPeta(peta, kamera, laptop.ukuran, placed, nama, gambarPeta)
    : { lihat: { x: 0, y: 0, w: 1, h: 1 }, tanda: [] };

  const kanvas = (k: typeof laptop, sentuh: 'none' | 'pan-y') => aset.data && (
    <KanvasKota aset={aset.data} gedung={ringkasan} kamera={k.kamera} sentuh={sentuh}
      onUkuran={k.setUkuran} onKamera={k.atur} onGeser={k.geser} onMasuk={masuk} />
  );

  return (
    <KotaScreen
      keadaan={aset.isError && kota.keadaan === 'siap' ? 'galat' : kota.keadaan}
      angka={kota.data ? keAngka(kota.data) : { menunggu: 0, bekerja: 0, total: 0, boros: 0, antre: 0 }}
      gedung={tampil ? gedung : []}
      sambungan={{ jam: kota.jam, terputus: kota.terputus }}
      perbesaran={perbesaran(kamera ?? { x: 0, y: 0, zoom: 2 })}
      peta={petaKecil}
      kanvas={kanvas(laptop, 'none')}
      pita={kanvas(pita, 'pan-y')}
      onMasuk={masuk}
      onPindah={laptop.keTitikPeta}
      onPerbesar={laptop.perbesar}
      onPerkecil={laptop.perkecil}
      onCobaLagi={() => { kota.muatUlang(); void aset.refetch(); }}
      onNav={(ke) => nav(RUTE[ke])}
    />
  );
}
