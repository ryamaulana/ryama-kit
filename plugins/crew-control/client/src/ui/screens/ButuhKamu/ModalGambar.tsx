import { Modal } from '../../parts/Modal.js';
import { Tombol } from '../../parts/Tombol.js';
import './butuh-kamu.css';

export type GambarBesar = { src: string; nama: string; alt: string };

/** Desain diperbesar sebesar layar; Esc atau Tutup mengembalikan fokus ke tautan Perbesar. */
export function ModalGambar({ gambar, onTutup }: { gambar: GambarBesar | null; onTutup: () => void }) {
  return (
    <Modal terbuka={!!gambar} judul={gambar?.nama ?? ''} onTutup={onTutup} aksi={<Tombol varian="sekunder" onClick={onTutup}>Tutup</Tombol>}>
      {gambar && <img className="modal-gambar" src={gambar.src} alt={gambar.alt} />}
    </Modal>
  );
}
