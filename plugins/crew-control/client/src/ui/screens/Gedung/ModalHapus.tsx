import { Modal } from '../../parts/Modal.js';
import { Tombol } from '../../parts/Tombol.js';

export type ModalHapusProps = { terbuka: boolean; nama: string; menghapus?: boolean; onHapus: () => void; onTutup: () => void };

export function ModalHapus({ terbuka, nama, menghapus, onHapus, onTutup }: ModalHapusProps) {
  return (
    <Modal
      terbuka={terbuka} judul={`Hapus ${nama} dari kota?`} onTutup={onTutup}
      aksi={<>
        <Tombol className="laci-bahaya" disabled={menghapus} onClick={onHapus}>{menghapus ? 'Menghapus…' : 'Hapus dari kota'}</Tombol>
        <Tombol varian="sekunder" onClick={onTutup}>Batal</Tombol>
      </>}
    >
      <p>Folder di disk tidak disentuh. Gedung muncul lagi bila ada sesi baru di folder ini.</p>
    </Modal>
  );
}
