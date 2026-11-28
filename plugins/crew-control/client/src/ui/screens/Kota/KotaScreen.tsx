import type { ReactNode } from 'react';
import { Lencana } from '../../parts/Lencana.js';
import { MeterEnergi, type TingkatEnergi } from '../../parts/MeterEnergi.js';
import { PapanAngka } from '../../parts/PapanAngka.js';
import { TabBawah } from '../../parts/TabBawah.js';
import { Tombol } from '../../parts/Tombol.js';
import { DaftarGedung, LencanaMenunggu, adaMasalah } from './DaftarGedung.js';
import type { Perbesaran } from './KontrolZoom.js';
import { PetaKecil, type PetaKecilData } from './PetaKecil.js';
import { PitaKota } from './PitaKota.js';
import './kota.css';

type Titik = { x: number; y: number };
export type GedungKota = {
  id: string;
  nama: string;
  /** "aktif · 3 bekerja" | "diam" | "diam · lobi saja" | "lampu mati" */
  status: string;
  energi: TingkatEnergi;
  menunggu?: number;
  /** Umur item menunggu tertua, mis. "12 mnt" (daftar HP). */
  umur?: string;
  gagal?: boolean;
  bolong?: boolean;
  lampuMati?: boolean;
  /** Pojok kiri atas papan nama di lapisan kanvas (px); tanpa = di luar layar. */
  papan?: Titik;
  /** Pojok kiri atas bendera atap (px); hanya gedung yang menunggu. */
  bendera?: Titik;
};
export type AngkaKota = { menunggu: number; terlama?: string; bekerja: number; total: number; boros: number; borosNama?: string; antre: number };
export type TujuanNav = 'kota' | 'butuh' | 'pengaturan';
export type KotaScreenProps = {
  keadaan?: 'siap' | 'memuat' | 'kosong' | 'galat';
  angka: AngkaKota;
  gedung: GedungKota[];
  /** terputus: koneksi live putus, data terakhir tetap tampil. */
  sambungan: { jam: string; terputus?: boolean };
  perbesaran: Perbesaran;
  peta: PetaKecilData;
  /** Slot kanvas renderer laptop (memenuhi area kota). */
  kanvas?: ReactNode;
  /** Slot kanvas renderer untuk pita HP. */
  pita?: ReactNode;
  onMasuk: (id: string) => void;
  onPindah?: (x: number, y: number) => void;
  onPerbesar?: () => void;
  onPerkecil?: () => void;
  onCobaLagi?: () => void;
  onNav?: (ke: TujuanNav) => void;
};

/** Posisi di lapisan kanvas lewat CSSOM (CSP style-src 'self'). */
const taruh = (p: Titik) => (el: HTMLElement | null) => {
  if (el) { el.style.left = `${p.x}px`; el.style.top = `${p.y}px`; }
};

const LEGENDA = ['Jendela kuning: lantai bekerja', 'Bendera jingga: menunggu kamu', 'Asap ungu: boros', 'Jendela merah: gagal', 'Gedung abu: lampu mati', 'Pudar: pemandangan, tidak bisa diklik'];

export function KotaScreen({ keadaan = 'siap', angka, gedung, sambungan, perbesaran, peta, kanvas, pita, onMasuk, onPindah, onPerbesar, onPerkecil, onCobaLagi, onNav }: KotaScreenProps) {
  const siap = keadaan === 'siap';
  const status = `${sambungan.terputus ? 'Terputus' : 'Terhubung'} · data ${sambungan.jam}`;

  const papanAngka = siap && (
    <div className={`kota__angka${angka.boros > 0 ? ' kota__angka--boros' : ''}`}>
      <PapanAngka label="Menunggu kamu" nilai={angka.menunggu} keterangan={angka.terlama && `terlama ${angka.terlama}`} menunggu={angka.menunggu > 0} />
      <PapanAngka label="Gedung bekerja" nilai={angka.bekerja} keterangan={`dari ${angka.total} gedung`} />
      <PapanAngka label="Gedung boros" nilai={angka.boros} keterangan={angka.boros === 1 ? angka.borosNama : undefined} />
      {angka.antre > 0 && <PapanAngka label="Run antre" nilai={angka.antre} keterangan="menunggu slot" />}
    </div>
  );

  const pesan = keadaan === 'kosong' ? (
    <div className="kota__pesan" role="status"><p>Belum ada gedung. Jalankan Claude Code di folder mana pun; gedungnya muncul di sini.</p></div>
  ) : keadaan === 'galat' ? (
    <div className="kota__pesan" role="alert">
      <p>Tidak bisa memuat kota.</p>
      <Tombol onClick={onCobaLagi}>Coba lagi</Tombol>
    </div>
  ) : keadaan === 'memuat' ? <p className="kota__sr" role="status">Memuat kota</p> : null;

  return (
    <div className="kota">
      <header className="kota__bilah">
        <button type="button" className="kota__merek" onClick={() => onNav?.('kota')}>Crew Control</button>
        <span className="kota__judul">Kota</span>
        <span className={`kota__status${sambungan.terputus ? ' kota__status--putus' : ''}`}>{status}</span>
        <Tombol varian="sekunder" onClick={() => onNav?.('butuh')} aria-label={`Butuh kamu, ${angka.menunggu} menunggu`}>
          Butuh kamu{angka.menunggu > 0 && <span className="kota__jumlah" aria-hidden="true">{angka.menunggu}</span>}
        </Tombol>
        <Tombol varian="sekunder" onClick={() => onNav?.('pengaturan')}>Pengaturan</Tombol>
      </header>

      <header className="kota__kepala">
        <h1 className="kota__kepala-judul">Gedung</h1>
        <span className={`kota__status${sambungan.terputus ? ' kota__status--putus' : ''}`}>{status}</span>
      </header>

      {sambungan.terputus && (
        <p className="kota__putus" role="status">Terputus. Data terakhir {sambungan.jam}. Menyambung ulang otomatis.</p>
      )}

      <main className="kota__kanvas" aria-busy={keadaan === 'memuat'}>
        <h1 className="kota__sr">Kota</h1>
        <div className="kota__slot">{kanvas}</div>
        {siap && (
          <div className="kota__lapisan">
            {gedung.filter((g) => g.bendera).map((g) => (
              // Bendera hanya penunjuk mata; papan nama di bawahnya adalah tombol yang bisa difokus.
              <button key={`b-${g.id}`} type="button" tabIndex={-1} aria-hidden="true" className="kota__bendera" ref={taruh(g.bendera!)} onClick={() => onMasuk(g.id)}>{g.menunggu}</button>
            ))}
            {gedung.filter((g) => g.papan).map((g) => (
              <button key={g.id} type="button" ref={taruh(g.papan!)} onClick={() => onMasuk(g.id)}
                className={`papan-nama kota__papan${adaMasalah(g) ? ' papan-nama--berat' : ''}${g.lampuMati ? ' kota__papan--mati' : ''}`}>
                <b className="papan-nama__nama">{g.nama}</b>
                <span className="papan-nama__status">{g.status}</span>
                <LencanaMenunggu g={g} />
                {g.gagal && <Lencana jenis="gagal" />}
                {g.bolong && <Lencana jenis="bolong" />}
                <MeterEnergi tingkat={g.energi} />
              </button>
            ))}
          </div>
        )}
        {papanAngka}
        {keadaan !== 'galat' && (
          <div className="kota__peta">
            <PetaKecil {...peta} tanda={siap ? peta.tanda : []} jumlahGedung={gedung.length} perbesaran={perbesaran} onPindah={onPindah} onPerbesar={onPerbesar} onPerkecil={onPerkecil} />
          </div>
        )}
        {siap && (
          <ul className="kota__legenda" aria-label="Legenda">
            {LEGENDA.map((l) => <li key={l}>{l}</li>)}
          </ul>
        )}
        {pesan}
      </main>

      <div className="kota__hp">
        <PitaKota>{pita}</PitaKota>
        <main className="kota__hp-isi">
          {papanAngka}
          {siap && <p className="kota__urut">Urut: menunggu (terlama dulu), gagal, boros, bekerja, diam, lampu mati</p>}
          {siap && <DaftarGedung gedung={gedung} onMasuk={onMasuk} />}
          {pesan}
        </main>
        <TabBawah aktif="kota" onPilih={(id) => onNav?.(id as TujuanNav)}
          tab={[{ id: 'kota', label: 'Gedung' }, { id: 'butuh', label: angka.menunggu > 0 ? `Butuh kamu · ${angka.menunggu}` : 'Butuh kamu' }, { id: 'pengaturan', label: 'Pengaturan' }]} />
      </div>
    </div>
  );
}
