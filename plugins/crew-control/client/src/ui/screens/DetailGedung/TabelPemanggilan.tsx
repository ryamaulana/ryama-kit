import { Lencana } from '../../parts/Lencana.js';
import { KATA_PANGGIL, urutPanggilan, type Panggilan } from './contoh.js';

/** Gagal di atas; baris gagal terbuka berisi kejadian terakhirnya. 375: tiap baris jadi blok bertumpuk (CSS). */
export function TabelPemanggilan({ data }: { data: Panggilan[] }) {
  return (
    <table className="dtl-tabel dtl-panggil">
      <thead>
        <tr>
          <th scope="col">Agent</th><th scope="col">Item</th><th scope="col">Model</th><th scope="col">Token</th>
          <th scope="col">Alat</th><th scope="col">Durasi</th><th scope="col">Status</th>
        </tr>
      </thead>
      {urutPanggilan(data).map((p) => (
        <tbody key={p.id} className="dtl-panggil__grup">
          <tr className={p.status === 'gagal' ? 'dtl-baris--gagal' : undefined}>
            <th scope="row" className="dtl-panggil__agent">{p.agent}</th>
            <td className="dtl-panggil__item">{p.item}</td>
            <td className="dtl-panggil__model">{p.model}</td>
            <td className="dtl-panggil__token">{p.token}</td>
            <td className="dtl-panggil__alat">{p.alat}</td>
            <td className="dtl-panggil__durasi">{p.durasi}</td>
            <td className={`dtl-panggil__status dtl-panggil__status--${p.status}`}>
              {p.status === 'gagal' ? <Lencana jenis="gagal" /> : KATA_PANGGIL[p.status]}
            </td>
          </tr>
          {p.status === 'gagal' && p.kejadianTerakhir && (
            <tr className="dtl-baris--gagal dtl-panggil__rinci">
              <td colSpan={7}><span className="dtl-panggil__rinci-label">Kejadian terakhir</span> {p.kejadianTerakhir}</td>
            </tr>
          )}
        </tbody>
      ))}
    </table>
  );
}
