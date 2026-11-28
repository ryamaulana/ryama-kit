import type { Orang } from './contoh.js';
import { ketOrang } from './PopoverOrang.js';
import './gedung.css';

export type KartuPenghuniProps = { penghuni: Orang[]; tamu: Orang[]; /** orang yang diketuk; label tampil di HP (padanan popover). */ terpilih?: Orang | null };

const daftar = (o: Orang[]) => o.map((x) => (x.letak ? `${x.skill}, ${x.letak}` : x.skill)).join(', ');

/** Penghuni tetap (skill termuat) dan tamu (skill dipanggil) lantai terpilih. */
export function KartuPenghuni({ penghuni, tamu, terpilih = null }: KartuPenghuniProps) {
  return (
    <section className="px kartu-penghuni" aria-labelledby="kartu-penghuni-judul">
      <h3 id="kartu-penghuni-judul" className="kartu-penghuni__judul">Penghuni ({penghuni.length}) dan tamu ({tamu.length})</h3>
      <p>{penghuni.length ? `Penghuni: ${daftar(penghuni)}` : 'Belum ada skill yang termuat di lantai ini.'}</p>
      <p>{tamu.length ? `Tamu: ${daftar(tamu)}` : 'Tidak ada tamu saat ini.'}</p>
      {(penghuni.length > 0 || tamu.length > 0) && <p className="kartu-penghuni__bantu">Ketuk orang atau meja di ruangan untuk melihat rinciannya.</p>}
      {terpilih && (
        <p className="kartu-penghuni__label" aria-live="polite">
          <b>skill: {terpilih.skill} ({terpilih.jenis})</b>
          <span>{ketOrang(terpilih)}</span>
        </p>
      )}
    </section>
  );
}
