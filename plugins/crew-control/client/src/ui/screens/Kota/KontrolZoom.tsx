import { Tombol } from '../../parts/Tombol.js';

export type Perbesaran = { nilai: number; min: number; maks: number };
export type KontrolZoomProps = Perbesaran & { onPerbesar?: () => void; onPerkecil?: () => void };

/** Perkecil | "1x · maks 2x" | Perbesar; tombol di ujung skala nonaktif. */
export function KontrolZoom({ nilai, min, maks, onPerbesar, onPerkecil }: KontrolZoomProps) {
  return (
    <div className="zoom">
      <Tombol varian="sekunder" disabled={nilai <= min} onClick={onPerkecil}>Perkecil</Tombol>
      <span className="zoom__ket" aria-live="polite">{nilai}x · maks {maks}x</span>
      <Tombol varian="sekunder" disabled={nilai >= maks} onClick={onPerbesar}>Perbesar</Tombol>
    </div>
  );
}
