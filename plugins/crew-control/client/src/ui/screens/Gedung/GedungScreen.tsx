import { useEffect, useState, type Ref } from 'react';
import { TabBawah } from '../../parts/TabBawah.js';
import { Tombol } from '../../parts/Tombol.js';
import { ketLantai, type Hit, type Lantai, type Orang } from './contoh.js';
import { KanvasRuangan, useLetakPopover } from './KanvasRuangan.js';
import { KartuPenghuni } from './KartuPenghuni.js';
import { Laci, type LaciProps } from './Laci.js';
import { Lift } from './Lift.js';
import { PopoverLantai } from './PopoverLantai.js';
import { PopoverOrang } from './PopoverOrang.js';
import { JudulLantai, Remah } from './Remah.js';
import '../../styles/pixel.css';
import './gedung-screen.css';

export type TujuanNav = 'kota' | 'butuh' | 'pengaturan';
/** Titik label fasad dalam satuan gambar ruangan (dua lantai di bawah lantai terpilih). */
export type TitikFasad = { x: number; y: number };

export type GedungScreenProps = {
  keadaan?: 'siap' | 'memuat' | 'galat';
  /** Jam data terakhir; terputus = koneksi live putus. */
  sambungan: { jam: string; terputus?: boolean };
  /** Item Butuh kamu di semua gedung (tombol bilah atas dan tab HP). */
  menungguTotal: number;
  lantai: Lantai[];
  terpilih: number;
  ruang: { lebar: number; tinggi: number };
  kanvasRef?: Ref<HTMLCanvasElement>;
  hit: Hit[];
  penghuni: Orang[];
  tamu: Orang[];
  /** Laptop saja: letak label fasad lantai di bawah ruangan. */
  fasad?: TitikFasad[];
  laci: Omit<LaciProps, 'sisipan' | 'onKeluar' | 'keadaan' | 'onCobaLagi'>;
  onPilihLantai: (no: number) => void;
  /** Remah "Kota", Keluar (Esc), tombol Kota di HP. */
  onKota: () => void;
  onLihatPemanggilan?: (no: number) => void;
  onCobaLagi?: () => void;
  onNav?: (ke: TujuanNav) => void;
};

/** Laptop: kanvas (remah, Lift, ruangan) + laci 420. Di bawah 1024: satu kolom, ruangan dan Lift disisipkan ke laci. */
const KUERI_HP = '(max-width: 1023.98px)';
function useHp() {
  const [hp, setHp] = useState(() => typeof matchMedia !== 'undefined' && matchMedia(KUERI_HP).matches);
  useEffect(() => {
    const m = matchMedia(KUERI_HP);
    const f = () => setHp(m.matches);
    f();
    m.addEventListener('change', f);
    return () => m.removeEventListener('change', f);
  }, []);
  return hp;
}

function LabelFasad({ l, titik, ruang, onPilih }: { l: Lantai; titik: TitikFasad; ruang: GedungScreenProps['ruang']; onPilih: () => void }) {
  const ref = useLetakPopover(titik.x, titik.y, ruang.lebar, ruang.tinggi);
  return (
    <div ref={ref} className="gedung-fasad">
      <button type="button" className={`px gedung-fasad__tombol gedung-lift__st--${l.status}`} onClick={onPilih}>
        <span className="lift__lampu" aria-hidden="true" />
        Lantai {l.no} · {l.agent} · {ketLantai(l)}
      </button>
    </div>
  );
}

export function GedungScreen(p: GedungScreenProps) {
  const { keadaan = 'siap', lantai, terpilih, ruang, hit } = p;
  const hp = useHp();
  const [aktif, setAktif] = useState<string | null>(null);
  const siap = keadaan === 'siap';
  const lt = lantai.find((l) => l.no === terpilih) ?? lantai[0];
  const nama = p.laci.kepala.nama;

  // Ganti lantai = tutup popover.
  useEffect(() => setAktif(null), [terpilih]);

  // Esc: tutup popover dulu, baru kembali ke kota. Tidak bila modal laci terbuka (modal menangani Esc sendiri).
  useEffect(() => {
    const esc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || document.querySelector('dialog[open], .modal')) return;
      if (aktif) setAktif(null); else p.onKota();
    };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [aktif, p.onKota]);

  const semuaOrang = [...p.penghuni, ...p.tamu];
  const orangAktif = semuaOrang.find((o) => o.id === aktif) ?? null;
  const hitAktif = hit.find((h) => h.id === aktif);
  const ketuk = (id: string) => setAktif(aktif === id ? null : id);

  // Popover di kanan atas kotak yang diketuk, dijaga tetap di dalam ruangan.
  const letak = hitAktif && {
    x: Math.min(hitAktif.x + hitAktif.w + 8, ruang.lebar - 240),
    y: Math.max(8, orangAktif ? hitAktif.y : hitAktif.y - 150),
    lebar: ruang.lebar,
    tinggi: ruang.tinggi,
  };

  const i = lantai.findIndex((l) => l.no === terpilih);
  const bawah = i < 0 ? [] : lantai.slice(i + 1, i + 3);

  const ruangan = lt && (
    <KanvasRuangan lebar={ruang.lebar} tinggi={ruang.tinggi} kanvasRef={p.kanvasRef} hit={hit} aktif={aktif} onHit={ketuk}
      label={`Ruangan ${lt.no === 0 ? 'lobi' : `lantai ${lt.no}`} ${lt.agent}: ${ketLantai(lt)}, ${p.penghuni.length} penghuni, ${p.tamu.length} tamu`}>
      {!hp && letak && aktif === 'meja' && <PopoverLantai lantai={lt} letak={letak} onLihat={() => p.onLihatPemanggilan?.(lt.no)} />}
      {!hp && letak && orangAktif && <PopoverOrang orang={orangAktif} letak={letak} />}
      {!hp && p.fasad && bawah.map((l, k) => p.fasad![k] && (
        <LabelFasad key={l.no} l={l} titik={p.fasad![k]} ruang={ruang} onPilih={() => p.onPilihLantai(l.no)} />
      ))}
    </KanvasRuangan>
  );
  const kartu = <KartuPenghuni penghuni={p.penghuni} tamu={p.tamu} terpilih={hp ? orangAktif : null} />;
  const lift = <Lift lantai={lantai} terpilih={terpilih} onPilih={p.onPilihLantai} />;

  const laci = (
    <Laci {...p.laci} keadaan={keadaan} onCobaLagi={p.onCobaLagi} onKeluar={hp ? undefined : p.onKota}
      sisipan={hp && siap && lt ? (
        <section className="gedung-sisip" aria-label="Ruangan dan Lift">
          <JudulLantai lantai={lt} />
          <div className="gedung-sisip__ruang">{ruangan}</div>
          {kartu}
          {lift}
        </section>
      ) : undefined} />
  );

  if (hp) {
    return (
      <div className="gedung gedung--hp">
        <header className="gedung__kepala-hp">
          <button type="button" className="gedung__kembali" onClick={p.onKota}><span className="gedung__panah" aria-hidden="true" />Kota</button>
          <h1 className="gedung__nama-hp">{nama}</h1>
        </header>
        {p.sambungan.terputus && <p className="gedung__putus" role="status">Terputus. Data terakhir {p.sambungan.jam}. Menyambung ulang otomatis.</p>}
        <main className="gedung__isi-hp">{laci}</main>
        <TabBawah aktif="kota" onPilih={(id) => p.onNav?.(id as TujuanNav)}
          tab={[{ id: 'kota', label: 'Gedung' }, { id: 'butuh', label: p.menungguTotal > 0 ? `Butuh kamu · ${p.menungguTotal}` : 'Butuh kamu' }, { id: 'pengaturan', label: 'Pengaturan' }]} />
      </div>
    );
  }

  return (
    <div className="gedung">
      <header className="gedung__bilah">
        <button type="button" className="gedung__merek" onClick={() => p.onNav?.('kota')}>Crew Control</button>
        <span className="gedung__judul">{nama}</span>
        <span className={`gedung__status${p.sambungan.terputus ? ' gedung__status--putus' : ''}`}>
          {p.sambungan.terputus ? 'Terputus' : 'Terhubung'} · data {p.sambungan.jam}
        </span>
        <Tombol varian="sekunder" onClick={() => p.onNav?.('butuh')} aria-label={`Butuh kamu, ${p.menungguTotal} menunggu`}>
          Butuh kamu{p.menungguTotal > 0 && <span className="gedung__jumlah" aria-hidden="true">{p.menungguTotal}</span>}
        </Tombol>
        <Tombol varian="sekunder" onClick={() => p.onNav?.('pengaturan')}>Pengaturan</Tombol>
      </header>
      {p.sambungan.terputus && <p className="gedung__putus" role="status">Terputus. Data terakhir {p.sambungan.jam}. Menyambung ulang otomatis.</p>}
      <div className="gedung__badan">
        <main className="gedung__kanvas" aria-busy={keadaan === 'memuat'}>
          <div className="gedung__kepala">
            <Remah gedung={nama} onKota={p.onKota} />
            {siap && lt && <JudulLantai lantai={lt} />}
          </div>
          {siap && (
            <>
              <div className="gedung__kiri">{lift}{kartu}</div>
              <div className="gedung__ruang">{ruangan}</div>
            </>
          )}
        </main>
        {laci}
      </div>
    </div>
  );
}
