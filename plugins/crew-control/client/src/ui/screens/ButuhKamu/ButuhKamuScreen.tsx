import { useEffect, useState, type MouseEvent } from 'react';
import { ItemButuhKamu, type ItemButuhKamuProps } from '../../parts/ItemButuhKamu.js';
import { TabBawah } from '../../parts/TabBawah.js';
import { Tombol } from '../../parts/Tombol.js';
import { BarisNotifikasi } from './BarisNotifikasi.js';
import { ModalGambar, type GambarBesar } from './ModalGambar.js';
import './butuh-kamu.css';

export type ItemLaci = Omit<ItemButuhKamuProps, 'onJawab' | 'berisi'> & { id: string; gedung: string };
export type AksiJawab = Parameters<NonNullable<ItemButuhKamuProps['onJawab']>>[0];
export type TujuanNav = 'kota' | 'butuh' | 'pengaturan';
export type ButuhKamuScreenProps = {
  keadaan?: 'siap' | 'memuat' | 'kosong' | 'galat';
  item: ItemLaci[];
  /** Tampilkan baris Nyalakan notifikasi (HP) sampai ditutup. */
  tawarNotifikasi?: boolean;
  onJawab: (id: string, aksi: AksiJawab, isi?: string) => void;
  /** Laptop: menutup laci (Esc). */
  onTutup?: () => void;
  onNyalakan?: () => void;
  onCobaLagi?: () => void;
  onNav?: (ke: TujuanNav) => void;
};

/** Laci 420 dari bilah atas di laptop (kota tetap di belakang), tab penuh di HP (< 720). */
export function ButuhKamuScreen({ keadaan = 'siap', item, tawarNotifikasi = true, onJawab, onTutup, onNyalakan, onCobaLagi, onNav }: ButuhKamuScreenProps) {
  const [gedung, setGedung] = useState('');
  const [notifTutup, setNotifTutup] = useState(false);
  const [besar, setBesar] = useState<GambarBesar | null>(null);

  useEffect(() => {
    if (!onTutup) return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape' && !besar) onTutup(); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onTutup, besar]);

  const semua = keadaan === 'siap' ? item : [];
  const saring = (i: ItemLaci) => !gedung || i.gedung === gedung;
  const aktif = semua.filter((i) => i.status !== 'kedaluwarsa' && saring(i));
  const lewat = semua.filter((i) => i.status === 'kedaluwarsa' && saring(i));
  const menunggu = semua.filter((i) => i.status !== 'kedaluwarsa').length;
  const daftarGedung = [...new Set(semua.map((i) => i.gedung))];
  // Satu tombol berisi: item teratas yang belum dijawab.
  const teratas = aktif.find((i) => i.status !== 'dijawab')?.id;

  // Tautan Perbesar milik ItemButuhKamu dibuka sebagai modal layar penuh, bukan tab baru.
  const klikDaftar = (e: MouseEvent) => {
    const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a.butuh__tautan');
    if (!a) return;
    e.preventDefault();
    const img = a.parentElement?.querySelector<HTMLImageElement>('img.butuh__gambar');
    setBesar({ src: a.getAttribute('href') ?? '', nama: (a.textContent ?? '').replace('Perbesar ', ''), alt: img?.alt ?? '' });
  };

  const kartu = (i: ItemLaci) => {
    const { id, gedung: _g, ...p } = i;
    return <li key={id}><ItemButuhKamu {...p} berisi={id === teratas} onJawab={(a, isi) => onJawab(id, a, isi)} /></li>;
  };

  return (
    <aside className="butuhk" aria-label="Butuh kamu" aria-busy={keadaan === 'memuat'}>
      <header className="butuhk__kepala">
        <h1 className="butuhk__judul">Butuh kamu</h1>
        {keadaan === 'siap' && menunggu > 0 && <span className="butuhk__jumlah">{menunggu} menunggu</span>}
        {onTutup && <Tombol varian="sekunder" className="butuhk__tutup" onClick={onTutup}>Tutup (Esc)</Tombol>}
      </header>

      <div className="butuhk__isi">
        {keadaan === 'siap' && (
          <div className="butuhk__saring">
            <label htmlFor="saring-gedung" className="butuhk__label">Gedung</label>
            <select id="saring-gedung" className="kotak__isi butuhk__pilih" value={gedung} onChange={(e) => setGedung(e.target.value)}>
              <option value="">Semua gedung</option>
              {daftarGedung.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
          </div>
        )}

        {keadaan === 'siap' && tawarNotifikasi && !notifTutup && <BarisNotifikasi onNyalakan={onNyalakan} onTutup={() => setNotifTutup(true)} />}

        {keadaan === 'memuat' && (
          <ul className="butuhk__daftar" role="status" aria-label="Memuat daftar">
            {[0, 1, 2].map((n) => <li key={n} className="butuhk__kerangka" />)}
          </ul>
        )}
        {keadaan === 'kosong' && <p className="butuhk__pesan" role="status">Tidak ada yang menunggu kamu.</p>}
        {keadaan === 'galat' && (
          <div className="butuhk__pesan" role="alert">
            <p>Tidak bisa memuat daftar.</p>
            <Tombol onClick={onCobaLagi}>Coba lagi</Tombol>
          </div>
        )}
        {keadaan === 'siap' && aktif.length === 0 && lewat.length === 0 && <p className="butuhk__pesan" role="status">Tidak ada yang menunggu kamu.</p>}

        {aktif.length > 0 && <ul className="butuhk__daftar" onClick={klikDaftar}>{aktif.map(kartu)}</ul>}

        {lewat.length > 0 && (
          <section className="butuhk__lewat" aria-labelledby="judul-lewat">
            <h2 id="judul-lewat" className="butuhk__sub">Kedaluwarsa · {lewat.length}</h2>
            <ul className="butuhk__daftar">{lewat.map(kartu)}</ul>
          </section>
        )}
      </div>

      <div className="butuhk__tab">
        <TabBawah aktif="butuh" onPilih={(id) => onNav?.(id as TujuanNav)}
          tab={[{ id: 'kota', label: 'Gedung' }, { id: 'butuh', label: menunggu > 0 ? `Butuh kamu · ${menunggu}` : 'Butuh kamu' }, { id: 'pengaturan', label: 'Pengaturan' }]} />
      </div>
      <ModalGambar gambar={besar} onTutup={() => setBesar(null)} />
    </aside>
  );
}
