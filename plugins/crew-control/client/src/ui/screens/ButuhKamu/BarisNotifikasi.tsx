import { Tombol } from '../../parts/Tombol.js';
import './butuh-kamu.css';

export type BarisNotifikasiProps = { onNyalakan?: () => void; onTutup: () => void };

/** Ajakan menyalakan notifikasi HP; bisa ditutup. Hanya tampil di HP (CSS). */
export function BarisNotifikasi({ onNyalakan, onTutup }: BarisNotifikasiProps) {
  return (
    <section className="notif" aria-label="Notifikasi">
      <p className="notif__teks">Nyalakan notifikasi supaya izin tidak menunggu lama.</p>
      <div className="notif__aksi">
        <Tombol varian="sekunder" onClick={onNyalakan}>Nyalakan</Tombol>
        <button type="button" className="notif__tutup" onClick={onTutup}>Tutup</button>
      </div>
    </section>
  );
}
