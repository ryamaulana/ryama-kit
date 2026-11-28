import type { ButtonHTMLAttributes } from 'react';
import { Lencana } from './Lencana.js';
import { MeterEnergi, type TingkatEnergi } from './MeterEnergi.js';
import '../styles/parts-khusus.css';

export type BarisGedungProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & { nama: string; status: string; energi: TingkatEnergi; menunggu?: number; gagal?: boolean };

/** Baris daftar gedung di HP (tinggi min 56). Garis 4 px bila ada masalah. */
export function BarisGedung({ nama, status, energi, menunggu = 0, gagal = false, className = '', type = 'button', ...rest }: BarisGedungProps) {
  const berat = menunggu > 0 || gagal || energi === 'boros';
  return (
    <button type={type} className={`baris${berat ? ' baris--masalah' : ''} ${className}`} {...rest}>
      <b className="baris__nama">{nama}</b>
      <span className="baris__status">{status}</span>
      <span className="baris__lencana">{gagal && <Lencana jenis="gagal" />}{menunggu > 0 && <Lencana jenis="menunggu" n={menunggu} />}</span>
      <span className="baris__meter"><MeterEnergi tingkat={energi} /></span>
    </button>
  );
}
