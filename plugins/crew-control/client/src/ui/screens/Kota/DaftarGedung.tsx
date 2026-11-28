import { Lencana } from '../../parts/Lencana.js';
import { MeterEnergi } from '../../parts/MeterEnergi.js';
import type { GedungKota } from './KotaScreen.js';

export const adaMasalah = (g: GedungKota) => (g.menunggu ?? 0) > 0 || !!g.gagal || g.energi === 'boros';

/** Lencana menunggu dengan umur ("Menunggu 2 · 12 mnt"); kelas sama dengan komponen Lencana. */
export function LencanaMenunggu({ g, umur }: { g: GedungKota; umur?: boolean }) {
  if (!g.menunggu) return null;
  return (
    <span className="lencana">
      <span className="lencana__kotak" aria-hidden="true" />
      Menunggu {g.menunggu}{umur && g.umur ? ` · ${g.umur}` : ''}
    </span>
  );
}

/** Daftar gedung HP; urutan sudah disusun fe (menunggu terlama, gagal, boros, bekerja, diam, lampu mati). */
export function DaftarGedung({ gedung, onMasuk }: { gedung: GedungKota[]; onMasuk: (id: string) => void }) {
  return (
    <ul className="daftar" aria-label="Gedung">
      {gedung.map((g) => (
        <li key={g.id}>
          <button type="button" className={`baris daftar__baris${adaMasalah(g) ? ' baris--masalah' : ''}${g.lampuMati ? ' daftar__baris--mati' : ''}`} onClick={() => onMasuk(g.id)}>
            <span className="daftar__atas">
              <b className="baris__nama">{g.nama}</b>
              <span className="baris__status">{g.status}</span>
            </span>
            <span className="daftar__bawah">
              <LencanaMenunggu g={g} umur />
              {g.gagal && <Lencana jenis="gagal" />}
              {g.bolong && <Lencana jenis="bolong" />}
              <span className="daftar__meter"><MeterEnergi tingkat={g.energi} /></span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
