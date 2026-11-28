import { TombolLift, type KeadaanLift } from '../../parts/TombolLift.js';
import { ketLantai, namaLantai, type Lantai } from './contoh.js';
import './gedung.css';

export type LiftProps = { lantai: Lantai[]; terpilih: number; onPilih: (no: number) => void };

const keadaan = (l: Lantai, terpilih: number): KeadaanLift =>
  l.no === terpilih ? 'terpilih' : l.status === 'menunggu' || l.status === 'gagal' || l.status === 'belum' ? l.status : 'biasa';

/** Semua lantai atas ke bawah, lobi paling bawah. Gedung lobi (satu lantai) tidak punya Lift. */
export function Lift({ lantai, terpilih, onPilih }: LiftProps) {
  if (lantai.length <= 1) return null;
  const i = lantai.findIndex((l) => l.no === terpilih);
  return (
    <section className="px gedung-lift" aria-labelledby="gedung-lift-judul">
      <h2 id="gedung-lift-judul" className="gedung-lift__judul">Lift · {lantai.length} lantai</h2>
      <p className="gedung-lift__bantu">Ketuk lantai untuk melihat ruangannya.</p>
      <div className="gedung-lift__naik-turun">
        <button type="button" className="gedung-lift__arah" disabled={i <= 0} onClick={() => onPilih(lantai[i - 1].no)}>
          <span aria-hidden="true">↑</span> Naik
        </button>
        <button type="button" className="gedung-lift__arah" disabled={i < 0 || i >= lantai.length - 1} onClick={() => onPilih(lantai[i + 1].no)}>
          <span aria-hidden="true">↓</span> Turun
        </button>
      </div>
      <ul className="gedung-lift__daftar">
        {lantai.map((l) => (
          <li key={l.no}>
            <TombolLift
              // shortcut: TombolLift.lantai bertipe number, lobi tampil "L"; ubah tipe di parts bila disentuh lagi
              lantai={(l.no === 0 ? 'L' : l.no) as number}
              nama={namaLantai(l)}
              ket={ketLantai(l)}
              aria-label={`${l.no === 0 ? 'Lobi' : `Lantai ${l.no}`}: ${namaLantai(l)}, ${ketLantai(l)}`}
              keadaan={keadaan(l, terpilih)}
              className={`gedung-lift__st--${l.status}`}
              onClick={() => onPilih(l.no)}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
