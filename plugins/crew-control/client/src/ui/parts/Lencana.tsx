import '../styles/parts.css';

export type JenisLencana = 'izin' | 'keputusan' | 'desain' | 'menunggu' | 'gagal' | 'berjalan' | 'bolong';
const KATA: Record<JenisLencana, string> = { izin: 'Izin', keputusan: 'Keputusan', desain: 'Desain', menunggu: 'Menunggu', gagal: 'Gagal', berjalan: 'Run berjalan', bolong: 'Data bolong' };
const BUTUH = ['izin', 'keputusan', 'desain', 'menunggu'];

/** Bentuk (kotak) + kata; jingga hanya untuk Butuh kamu, merah hanya gagal. */
export function Lencana({ jenis, n }: { jenis: JenisLencana; n?: number }) {
  const kata = jenis === 'menunggu' && n !== undefined ? `Menunggu ${n}` : KATA[jenis];
  return (
    <span className={`lencana${BUTUH.includes(jenis) ? '' : ` lencana--${jenis}`}`}>
      {jenis !== 'bolong' && <span className="lencana__kotak" aria-hidden="true" />}
      {kata}
    </span>
  );
}
