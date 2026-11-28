import type { FaseBacklog } from './contoh.js';

const kataStatus = (f: FaseBacklog) => f.gagal ?? (f.selesai >= f.total ? 'selesai' : f.selesai === 0 ? 'belum mulai' : 'berjalan');

/** Satu baris per fase; fase dengan item gagal disorot (tint + kata, bukan hanya warna). */
export function BacklogFase({ fase }: { fase: FaseBacklog[] }) {
  return (
    <table className="dtl-tabel dtl-backlog">
      <thead>
        <tr><th scope="col">Fase</th><th scope="col">Item selesai / total</th><th scope="col">Status</th></tr>
      </thead>
      <tbody>
        {fase.map((f) => (
          <tr key={f.id} className={f.gagal ? 'dtl-baris--gagal' : undefined}>
            <th scope="row" className="dtl-backlog__fase">{f.nama}</th>
            <td className="dtl-backlog__hitung">{f.selesai} / {f.total}</td>
            <td className="dtl-backlog__status">{kataStatus(f)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
