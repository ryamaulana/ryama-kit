import { Lencana } from './Lencana.js';
import { MeterEnergi, type TingkatEnergi } from './MeterEnergi.js';
import '../styles/parts-khusus.css';

export type PapanNamaProps = { nama: string; status: string; energi: TingkatEnergi; menunggu?: number; gagal?: boolean };

/** Bobot mengikuti masalah: garis 2 + bayangan hanya bila menunggu, gagal, atau boros. */
export function PapanNama({ nama, status, energi, menunggu = 0, gagal = false }: PapanNamaProps) {
  const berat = menunggu > 0 || gagal || energi === 'boros';
  return (
    <div className={`papan-nama${berat ? ' papan-nama--berat' : ''}`}>
      <b className="papan-nama__nama">{nama}</b>
      <span className="papan-nama__status">{status}</span>
      {gagal && <Lencana jenis="gagal" />}
      {menunggu > 0 && <Lencana jenis="menunggu" n={menunggu} />}
      <MeterEnergi tingkat={energi} />
    </div>
  );
}
