// Kamera kota: state, perbesaran, dan terjemahan ke peta kecil serta posisi papan di lapisan kanvas. Fungsi murni diekspor untuk tes.
import { useState } from 'react';
import { clampCamera, pan, worldToScreen, zoomAt, ZOOM_MAX, ZOOM_MIN, type Camera, type View } from '../../render/camera.js';
import { landOf, miniMarkers, miniSize, miniViewBox, pxToWorld, type CityMap, type Placed } from '../../render/layout.js';

type Titik = { x: number; y: number };
const TAK_ADA: View = { w: 0, h: 0 };

/** Kamera awal: tengah layarAwal peta, perbesaran terkecil. */
export function kameraAwal(m: CityMap): Camera {
  const la = m.layarAwal;
  return la ? { ...pxToWorld(m, { x: la.x + la.w / 2, y: la.y + la.h / 2 }), zoom: ZOOM_MIN } : { x: 0, y: 0, zoom: ZOOM_MIN };
}

/** Kamera berpusat di titik pecahan (0-1) peta kecil. */
export function kameraDariPeta(m: CityMap, fx: number, fy: number, cam: Camera, view: View): Camera {
  const s = m.petakKecil.sumber;
  return clampCamera({ ...cam, ...pxToWorld(m, { x: s.x + fx * s.w, y: s.y + fy * s.h }) }, view, landOf(m));
}

/** Data PetaKecil (pecahan 0-1): gambar isi, kotak layar (dipotong di tepi gambar), dan penanda butuh kamu, termasuk yang di luar layar. */
export function dataPeta(m: CityMap, cam: Camera, view: View, placed: Placed[], nama: (id: string) => string, src?: string) {
  const s = miniSize(m), v = miniViewBox(m, cam, view);
  const potong = (n: number) => Math.min(1, Math.max(0, n));
  const x = potong(v.x / s.w), y = potong(v.y / s.h);
  return {
    src,
    lihat: { x, y, w: potong((v.x + v.w) / s.w) - x, h: potong((v.y + v.h) / s.h) - y },
    tanda: miniMarkers(m, placed).map((k) => ({ id: k.id, nama: nama(k.id), x: k.x / s.w, y: k.y / s.h })),
  };
}

const PAPAN = { w: 152, h: 72, jarak: 16 }; // lebar dan tiang (jarak) = kota.css .kota__papan; tinggi dugaan, hanya untuk uji terlihat
const BENDERA = { w: 64, h: 48 }; // kota.css .kota__bendera

/** Pojok kiri atas papan (di bawah sudut depan petak, tidak menutupi gedung) dan bendera (di atas kain), piksel kanvas; undefined bila di luar layar. */
export function posisiLapisan(p: Placed, m: CityMap, cam: Camera, view: View): { papan?: Titik; bendera?: Titik } {
  const kena = (t: Titik, w: number, h: number) => (t.x + w > 0 && t.y + h > 0 && t.x < view.w && t.y < view.h ? t : undefined);
  const kaki = worldToScreen(pxToWorld(m, p.petak.depan), cam, view);
  const out: { papan?: Titik; bendera?: Titik } = {
    papan: kena({ x: kaki.x - PAPAN.w / 2, y: kaki.y + PAPAN.jarak }, PAPAN.w, PAPAN.h),
  };
  if (p.flag) {
    const k = p.flag.kain;
    const c = worldToScreen(pxToWorld(m, { x: k.x + k.w / 2, y: k.y + k.h / 2 }), cam, view);
    out.bendera = kena({ x: c.x - BENDERA.w / 2, y: c.y - BENDERA.h / 2 }, BENDERA.w, BENDERA.h);
  }
  return out;
}

/** "1x · maks 3x": satu langkah zoom atlas 2x = 1x. */
export const perbesaran = (cam: Camera) => ({ nilai: cam.zoom / ZOOM_MIN, min: 1, maks: ZOOM_MAX / ZOOM_MIN });

export function useCamera(peta: CityMap | null, awal: Camera | null) {
  const [cam, setCam] = useState<Camera | null>(awal);
  const [ukuran, setUkuran] = useState<View>(TAK_ADA);
  const kamera = cam ?? (peta ? (ukuran.w > 0 ? clampCamera(kameraAwal(peta), ukuran, landOf(peta)) : kameraAwal(peta)) : null);
  const ada = !!peta && !!kamera && ukuran.w > 0 && ukuran.h > 0;
  const ubah = (f: (c: Camera, m: CityMap) => Camera) => { if (ada) setCam(f(kamera, peta)); };
  const tengah = { x: ukuran.w / 2, y: ukuran.h / 2 };
  return {
    kamera, ukuran,
    setUkuran: (v: View) => setUkuran((s) => (s.w === v.w && s.h === v.h ? s : v)),
    atur: (c: Camera) => ubah((_, m) => clampCamera(c, ukuran, landOf(m))),
    geser: (dx: number, dy: number) => ubah((c, m) => pan(c, dx, dy, ukuran, landOf(m))),
    perbesar: () => ubah((c, m) => zoomAt(c, 1, tengah, ukuran, landOf(m))),
    perkecil: () => ubah((c, m) => zoomAt(c, -1, tengah, ukuran, landOf(m))),
    keTitikPeta: (fx: number, fy: number) => ubah((c, m) => kameraDariPeta(m, fx, fy, c, ukuran)),
  };
}
