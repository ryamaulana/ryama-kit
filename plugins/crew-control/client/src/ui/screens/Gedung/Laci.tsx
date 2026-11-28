import { useId, useState, type ReactNode } from 'react';
import { Tombol } from '../../parts/Tombol.js';
import { AngkaFase, type AngkaFaseProps } from './AngkaFase.js';
import { ButuhKamuGedung, type AksiJawab, type ItemGedung } from './ButuhKamuGedung.js';
import { KendaliRun, type KendaliRunProps } from './KendaliRun.js';
import { KepalaGedung, type KepalaGedungProps } from './KepalaGedung.js';
import { ModalHapus } from './ModalHapus.js';
import { ModalHentikan } from './ModalHentikan.js';
import './laci.css';

export type LaciProps = {
  keadaan?: 'siap' | 'memuat' | 'galat';
  kepala: Pick<KepalaGedungProps, 'nama' | 'path' | 'run' | 'ketRun'>;
  butuh: ItemGedung[];
  angka: Omit<AngkaFaseProps, 'hrefLaporan'>;
  kendali: Omit<KendaliRunProps, 'berjalan' | 'onMulai' | 'onBatalAntre'>;
  hrefDetail: string;
  hrefLaporan: string;
  /** Isi yang diselipkan setelah Butuh kamu: ruangan + Lift di HP (urutan 375). Di laptop jangan diisi. */
  sisipan?: ReactNode;
  menghentikan?: boolean;
  galatHenti?: boolean;
  menghapus?: boolean;
  onJawab: (id: string, aksi: AksiJawab, isi?: string) => void;
  onMulai: () => void;
  onBatalAntre?: () => void;
  onHentikan: () => void;
  onHapus: () => void;
  onKeluar?: () => void;
  onCobaLagi?: () => void;
};

export function Laci(p: LaciProps) {
  const [modal, setModal] = useState<'hentikan' | 'hapus' | null>(null);
  const [menu, setMenu] = useState(false);
  const idMenu = useId();
  const berjalan = p.kepala.run === 'berjalan' || p.kepala.run === 'menghentikan';

  if (p.keadaan === 'memuat') return <aside className="laci" aria-busy="true"><p className="laci-kosong" role="status">Memuat gedung…</p></aside>;
  if (p.keadaan === 'galat') {
    return (
      <aside className="laci">
        <p className="kotak__galat" role="alert">Tidak bisa memuat gedung.</p>
        <div><Tombol varian="sekunder" onClick={p.onCobaLagi}>Coba lagi</Tombol></div>
      </aside>
    );
  }
  return (
    <aside className="laci" aria-label={`Panel gedung ${p.kepala.nama}`}>
      <KepalaGedung {...p.kepala} menuTerbuka={menu} idMenu={idMenu} onHentikan={() => setModal('hentikan')} onMenu={() => setMenu(!menu)} onKeluar={p.onKeluar} />
      <ButuhKamuGedung item={p.butuh} onJawab={p.onJawab} />
      {p.sisipan}
      <AngkaFase {...p.angka} hrefLaporan={p.hrefLaporan} />
      <KendaliRun {...p.kendali} berjalan={berjalan} onMulai={p.onMulai} onBatalAntre={p.onBatalAntre} />
      <nav className="laci-tautan" aria-label="Halaman gedung">
        <a className="px tombol tombol--sekunder" href={p.hrefDetail}>Detail gedung</a>
        <a className="px tombol tombol--sekunder" href={p.hrefLaporan}>Laporan energi</a>
      </nav>
      {menu && (
        <div id={idMenu} className="laci-menu">
          <span className="laci-menu__label">Menu Lainnya:</span>
          <Tombol varian="sekunder" disabled={berjalan} aria-describedby={berjalan ? `${idMenu}-b` : undefined} onClick={() => setModal('hapus')}>Hapus dari kota</Tombol>
          {berjalan && <span id={`${idMenu}-b`} className="laci-menu__bantu">Hentikan run dulu untuk menghapus.</span>}
        </div>
      )}
      <ModalHentikan terbuka={modal === 'hentikan'} nama={p.kepala.nama} bekerja={p.angka.bekerja} menghentikan={p.menghentikan} galat={p.galatHenti} onHentikan={p.onHentikan} onTutup={() => setModal(null)} />
      <ModalHapus terbuka={modal === 'hapus'} nama={p.kepala.nama} menghapus={p.menghapus} onHapus={p.onHapus} onTutup={() => setModal(null)} />
    </aside>
  );
}
