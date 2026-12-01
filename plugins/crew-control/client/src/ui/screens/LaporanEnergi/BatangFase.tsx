import { MeterEnergi } from '../../parts/MeterEnergi.js';
import type { FaseLaporan } from './contoh.js';

const KOLOM = ['Cache/item', 'Porsi orkestrator', 'Porsi perbaikan', 'Token', 'Item', 'Durasi', 'Rata-rata/item', 'Paralel', 'Tambahan', 'Ulang'] as const;

/** Tabel per fase (kronologis). Memilih fase = tombol di sel nama; fase terpilih tersorot tint + garis kiri, bukan hanya warna. */
export function BatangFase({ fase, terpilih, onPilih }: { fase: FaseLaporan[]; terpilih?: string; onPilih?: (id: string) => void }) {
  return (
    <div className="lpr-gulir">
      <table className="dtl-tabel lpr-fase">
        <thead>
          <tr><th scope="col">Fase</th><th scope="col">Status</th>{KOLOM.map((k) => <th key={k} scope="col">{k}</th>)}</tr>
        </thead>
        <tbody>
          {fase.map((f) => {
            const sel = f.id === terpilih;
            const nilai = [f.cache, f.orkestrator, f.kerjaUlang, f.token, f.item, f.waktu, f.rata, f.paralel, f.tambahan, f.ulang];
            return (
              <tr key={f.id} className={sel ? 'lpr-fase__baris lpr-fase__baris--pilih' : 'lpr-fase__baris'}>
                <th scope="row" className="lpr-fase__nama">
                  <button type="button" className="lpr-fase__tombol" aria-pressed={sel} onClick={() => onPilih?.(f.id)}>
                    {f.nama}{f.berjalan && <span className="lpr-fase__jalan">berjalan</span>}
                  </button>
                </th>
                <td className="lpr-fase__status"><MeterEnergi tingkat={f.status} /></td>
                {nilai.map((n, i) => <td key={KOLOM[i]} className="lpr-fase__n" data-l={KOLOM[i].toLowerCase()}>{n == null || n === '' ? 'tanpa data' : n}</td>)}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
