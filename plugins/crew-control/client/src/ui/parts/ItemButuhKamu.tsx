import { useState } from 'react';
import { Lencana } from './Lencana.js';
import { Pilihan } from './Pilihan.js';
import { Tombol } from './Tombol.js';
import { CatatanUbah } from './CatatanUbah.js';
import '../styles/parts-khusus.css';

export type StatusItem = 'default' | 'memuat' | 'galat' | 'kedaluwarsa' | 'dijawab';
export type ItemButuhKamuProps = {
  jenis: 'izin' | 'keputusan' | 'desain';
  sumber: string; waktu: string; judul: string;
  perintah?: string;
  opsi?: string[];
  gambar?: { src: string; nama: string; alt: string };
  status?: StatusItem;
  /** Aturan satu tombol berisi per layar: hanya item teratas yang belum dijawab memberi true. */
  berisi?: boolean;
  onJawab?: (aksi: 'izinkan' | 'tolak' | 'kirim' | 'setuju' | 'ubah' | 'tutup', isi?: string) => void;
};

export function ItemButuhKamu({ jenis, sumber, waktu, judul, perintah, opsi, gambar, status = 'default', berisi = false, onJawab }: ItemButuhKamuProps) {
  const [pilih, setPilih] = useState<string>();
  const [ubah, setUbah] = useState(false);
  const [catatan, setCatatan] = useState('');
  const [galatCatatan, setGalatCatatan] = useState<string>();
  const lewat = status === 'kedaluwarsa';
  const kunci = status === 'memuat';
  const varian = berisi ? 'utama' : 'tenang';
  const kirimUbah = () => {
    if (!catatan.trim()) return setGalatCatatan('Tulis apa yang perlu diubah.');
    onJawab?.('ubah', catatan.trim());
  };
  return (
    <article className={`butuh${lewat ? ' butuh--lewat' : ''}`}>
      <header className="butuh__kepala">
        {lewat ? <span className="butuh__lewat">Kedaluwarsa</span> : <Lencana jenis={jenis} />}
        <b>{sumber}</b><span className="butuh__waktu">{waktu}</span>
      </header>
      <p className={`butuh__judul${lewat ? ' butuh__judul--redup' : ''}`}>{judul}</p>
      {perintah && !lewat && <code className="butuh__kode">{perintah}</code>}
      {opsi && !lewat && (
        <div className="butuh__opsi" role="radiogroup" aria-label={judul}>
          {opsi.map((o) => <Pilihan key={o} label={o} name={`opsi-${judul}`} checked={pilih === o} disabled={kunci || status === 'dijawab'} onChange={() => setPilih(o)} />)}
        </div>
      )}
      {gambar && !lewat && (
        <>
          <img className="butuh__gambar" src={gambar.src} alt={gambar.alt} />
          <a className="butuh__tautan" href={gambar.src} target="_blank" rel="noreferrer">Perbesar {gambar.nama}</a>
        </>
      )}
      {ubah && <CatatanUbah untuk={sumber.split(' · ')[1] ?? sumber} value={catatan} galat={galatCatatan} onChange={(e) => { setCatatan(e.target.value); setGalatCatatan(undefined); }} />}
      {lewat ? (
        <div className="butuh__aksi"><Tombol varian="sekunder" onClick={() => onJawab?.('tutup')}>Tutup</Tombol></div>
      ) : status === 'dijawab' ? (
        <p className="butuh__info">Sudah dijawab di terminal</p>
      ) : (
        <div className="butuh__aksi">
          {jenis === 'izin' && <>
            <Tombol varian={varian} disabled={kunci} onClick={() => onJawab?.('izinkan')}>{kunci ? 'Mengirim…' : 'Izinkan'}</Tombol>
            <Tombol varian="sekunder" disabled={kunci} onClick={() => onJawab?.('tolak')}>Tolak</Tombol>
          </>}
          {jenis === 'keputusan' && <>
            <Tombol varian={pilih ? 'utama' : 'tenang'} disabled={kunci || !pilih} onClick={() => onJawab?.('kirim', pilih)}>{kunci ? 'Mengirim…' : 'Kirim'}</Tombol>
            <span className="butuh__info">{pilih ? `Terpilih: ${pilih}` : 'Pilih opsi, lalu Kirim.'}</span>
          </>}
          {jenis === 'desain' && <>
            <Tombol varian={ubah ? 'tenang' : varian} disabled={kunci} onClick={() => (ubah ? kirimUbah() : onJawab?.('setuju'))}>{ubah ? 'Kirim' : 'Setuju'}</Tombol>
            <Tombol varian="sekunder" disabled={kunci} onClick={() => setUbah(!ubah)}>{ubah ? 'Batal' : 'Ubah'}</Tombol>
          </>}
        </div>
      )}
      {status === 'galat' && <span className="kotak__galat" role="alert">Belum terkirim. Coba lagi.</span>}
    </article>
  );
}
