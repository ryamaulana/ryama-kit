import type { ButtonHTMLAttributes } from 'react';
import '../styles/parts-khusus.css';

export type KeadaanLift = 'biasa' | 'terpilih' | 'menunggu' | 'gagal' | 'belum';
export type TombolLiftProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & { lantai: number; nama: string; ket: string; keadaan?: KeadaanLift };

/** Satu lantai di lift: nomor, lampu (bentuk), nama, keterangan. Keadaan lewat bentuk + garis, bukan warna saja. */
export function TombolLift({ lantai, nama, ket, keadaan = 'biasa', className = '', type = 'button', ...rest }: TombolLiftProps) {
  return (
    <button type={type} className={`lift lift--${keadaan} ${className}`} aria-pressed={keadaan === 'terpilih'} {...rest}>
      <span className="lift__no">{lantai}</span>
      <span className="lift__lampu" aria-hidden="true" />
      <span className="lift__teks"><b>{nama}</b><span>{ket}</span></span>
    </button>
  );
}
