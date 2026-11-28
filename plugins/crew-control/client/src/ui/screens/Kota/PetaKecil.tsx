import type { MouseEvent } from 'react';
import { KontrolZoom, type Perbesaran } from './KontrolZoom.js';

type Pecahan = { x: number; y: number };
export type PetaKecilData = {
  /** Gambar daratan diperkecil (dari renderer); tanpa src = latar laut. */
  src?: string;
  /** Kotak tinta = bagian kota yang terlihat, pecahan 0-1 dari peta. */
  lihat: Pecahan & { w: number; h: number };
  /** Gedung yang butuh kamu (jingga), termasuk yang di luar layar. */
  tanda: (Pecahan & { id: string; nama: string })[];
};
export type PetaKecilProps = PetaKecilData & {
  jumlahGedung: number;
  perbesaran: Perbesaran;
  onPindah?: (x: number, y: number) => void;
  onPerbesar?: () => void;
  onPerkecil?: () => void;
};

/** Posisi lewat CSSOM (CSP style-src 'self' melarang atribut style). */
const kotak = (p: Pecahan & { w?: number; h?: number }) => (el: HTMLElement | null) => {
  if (!el) return;
  el.style.left = `${p.x * 100}%`;
  el.style.top = `${p.y * 100}%`;
  if (p.w !== undefined) el.style.width = `${p.w * 100}%`;
  if (p.h !== undefined) el.style.height = `${p.h * 100}%`;
};

export function PetaKecil({ src, lihat, tanda, jumlahGedung, perbesaran, onPindah, onPerbesar, onPerkecil }: PetaKecilProps) {
  const klik = (e: MouseEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    // Papan ketik (detail 0) tidak punya titik klik: kamera ke tengah peta.
    if (e.detail === 0) return onPindah?.(0.5, 0.5);
    onPindah?.((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
  };
  return (
    <section className="peta" aria-label="Peta kecil">
      <h2 className="peta__judul">Peta kecil · {jumlahGedung} gedung</h2>
      <KontrolZoom {...perbesaran} onPerbesar={onPerbesar} onPerkecil={onPerkecil} />
      <div className="peta__gambar">
        <button type="button" className="peta__dasar" aria-label="Pindahkan kamera ke titik yang diklik" onClick={klik}>
          {src && <img src={src} alt="" className="pixelated" />}
          <span className="peta__lihat" ref={kotak(lihat)} aria-hidden="true" />
        </button>
        {tanda.map((t) => (
          <button key={t.id} type="button" className="peta__tanda" ref={kotak(t)} aria-label={`Pindah ke ${t.nama}, butuh kamu`} onClick={() => onPindah?.(t.x, t.y)} />
        ))}
      </div>
      <p className="peta__ket">Jingga: butuh kamu · klik untuk pindah</p>
    </section>
  );
}
