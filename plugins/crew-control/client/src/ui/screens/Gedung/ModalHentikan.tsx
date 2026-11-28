import { Modal } from '../../parts/Modal.js';
import { Tombol } from '../../parts/Tombol.js';

export type ModalHentikanProps = { terbuka: boolean; nama: string; bekerja: number; menghentikan?: boolean; galat?: boolean; onHentikan: () => void; onTutup: () => void };

export function ModalHentikan({ terbuka, nama, bekerja, menghentikan, galat, onHentikan, onTutup }: ModalHentikanProps) {
  return (
    <Modal
      terbuka={terbuka} judul={`Hentikan run di ${nama}?`} onTutup={onTutup}
      aksi={<>
        <Tombol className="laci-bahaya" disabled={menghentikan} onClick={onHentikan}>{menghentikan ? 'Menghentikan…' : 'Hentikan run'}</Tombol>
        <Tombol varian="sekunder" onClick={onTutup}>Batal</Tombol>
      </>}
    >
      <p>{bekerja} agent sedang bekerja. Run berhenti dalam 5 detik.</p>
      {galat && <p className="kotak__galat" role="alert">Belum berhenti. Coba lagi.</p>}
    </Modal>
  );
}
