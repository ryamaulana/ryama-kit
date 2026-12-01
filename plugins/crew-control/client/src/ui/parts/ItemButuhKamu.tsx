import { Fragment, useId, useState } from 'react';
import { jawabanLengkap, type Soal } from '../../app/lib/jawab.js';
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
  /** Satu pertanyaan tanpa teks sendiri (judul = pertanyaannya); `soal` menang bila ada. */
  opsi?: string[];
  soal?: Soal[];
  gambar?: { src: string; nama: string; alt: string }[];
  status?: StatusItem;
  /** Aturan satu tombol berisi per layar: hanya item teratas yang belum dijawab memberi true. */
  berisi?: boolean;
  onJawab?: (aksi: 'izinkan' | 'tolak' | 'kirim' | 'setuju' | 'ubah' | 'tutup', isi?: string) => void;
};

export function ItemButuhKamu({ jenis, sumber, waktu, judul, perintah, opsi, soal, gambar, status = 'default', berisi = false, onJawab }: ItemButuhKamuProps) {
  const [pilih, setPilih] = useState<string[][]>([]);
  const idKartu = useId();
  const daftarSoal: Soal[] = soal ?? (opsi ? [{ pertanyaan: judul, multi: false, opsi }] : []);
  const jawaban = jawabanLengkap(daftarSoal, pilih);
  const pilihOpsi = (n: number, s: Soal, o: string) => setPilih((lama) => {
    const baru = [...lama];
    const kini = lama[n] ?? [];
    // Multi: urutan jawaban mengikuti urutan opsi, bukan urutan ketuk.
    baru[n] = !s.multi ? [o] : s.opsi.filter((x) => (x === o ? !kini.includes(o) : kini.includes(x)));
    return baru;
  });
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
      {/* tabIndex: isi panjang bisa digulir lewat keyboard. */}
      {perintah && !lewat && <code className="butuh__kode" tabIndex={0} role="region" aria-label="Isi permintaan">{perintah}</code>}
      {!lewat && daftarSoal.map((s, n) => (
        <Fragment key={n}>
          {n > 0 && <p className="butuh__judul">{s.pertanyaan}</p>}
          {s.multi && <p className="butuh__info">Boleh pilih lebih dari satu.</p>}
          <div className="butuh__opsi" role={s.multi ? 'group' : 'radiogroup'} aria-label={s.pertanyaan}>
            {s.opsi.map((o) => {
              const p = { name: `${idKartu}-${n}`, checked: !!pilih[n]?.includes(o), disabled: kunci || status === 'dijawab', onChange: () => pilihOpsi(n, s, o) };
              return s.multi
                ? <label key={o} className="pilihan"><input type="checkbox" {...p} /><span>{o}</span></label>
                : <Pilihan key={o} label={o} {...p} />;
            })}
          </div>
        </Fragment>
      ))}
      {!lewat && gambar?.map((g) => (
        <Fragment key={g.src}>
          <img className="butuh__gambar" src={g.src} alt={g.alt} />
          <a className="butuh__tautan" href={g.src} target="_blank" rel="noreferrer">Perbesar {g.nama}</a>
        </Fragment>
      ))}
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
            <Tombol varian={jawaban ? 'utama' : 'tenang'} disabled={kunci || !jawaban} onClick={() => jawaban && onJawab?.('kirim', JSON.stringify(jawaban))}>{kunci ? 'Mengirim…' : 'Kirim'}</Tombol>
            <span className="butuh__info">{jawaban ? `Terpilih: ${Object.values(jawaban).flat().join(', ')}` : daftarSoal.length > 1 ? 'Jawab semua pertanyaan, lalu Kirim.' : 'Pilih opsi, lalu Kirim.'}</span>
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
