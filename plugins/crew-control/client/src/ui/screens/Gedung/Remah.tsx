import { KATA_STATUS, type Lantai } from './contoh.js';
import './gedung.css';

export type RemahProps = { gedung: string; onKota: () => void };

/** "Kota > gedung" + bantuan Esc. Di HP disembunyikan: kepala sudah punya tombol "Kota". */
export function Remah({ gedung, onKota }: RemahProps) {
  return (
    <div className="remah">
      <nav aria-label="Remah">
        <ol className="remah__daftar">
          <li><button type="button" className="remah__kota" onClick={onKota}>Kota</button></li>
          <li aria-current="page">{gedung}</li>
        </ol>
      </nav>
      <span className="remah__esc">Esc untuk kembali ke kota</span>
    </div>
  );
}

/** "Lantai 7 · ui-designer" + status berkata. Lobi: "Lobi · orkestrator". */
export function JudulLantai({ lantai }: { lantai: Lantai }) {
  const judul = lantai.no === 0 ? `Lobi · ${lantai.agent}` : `Lantai ${lantai.no} · ${lantai.agent}`;
  const ket = lantai.item ? `${KATA_STATUS[lantai.status]} · item ${lantai.item}` : KATA_STATUS[lantai.status];
  return (
    <div className="judul-lantai">
      <h2 className="judul-lantai__nama">{judul}</h2>
      <p className={`judul-lantai__ket judul-lantai__ket--${lantai.status}`}>{ket}</p>
    </div>
  );
}
