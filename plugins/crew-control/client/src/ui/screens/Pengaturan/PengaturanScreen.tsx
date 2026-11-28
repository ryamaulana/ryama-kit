import { useEffect, useRef, useState } from 'react';
import { KotakPerintah } from '../../parts/KotakPerintah.js';
import { TabBawah } from '../../parts/TabBawah.js';
import { Tombol } from '../../parts/Tombol.js';
import './pengaturan.css';

export type NilaiAmbang = { cacheReadJt: number; porsi: number };
export type StatusNotifikasi = 'nyala' | 'mati' | 'ditolak';
export type TujuanNavPengaturan = 'kota' | 'butuh' | 'pengaturan';
export type PengaturanScreenProps = {
  keadaan?: 'siap' | 'memuat';
  nilai: NilaiAmbang;
  bawaan: NilaiAmbang;
  /** Hanya baca: backend belum bisa mengubahnya (UX T8). */
  batasRun: number;
  notifikasi: StatusNotifikasi;
  jumlahButuh?: number;
  /** Simpan gagal dari server: pesan tampil, nilai ketikan tetap. */
  galatSimpan?: boolean;
  /** Boleh melempar galat atau menolak janji: tampil "Belum tersimpan". */
  onSimpan?: (nilai: NilaiAmbang) => void | Promise<void>;
  onNotifikasi?: (nyala: boolean) => void;
  onKirimTes?: () => void;
  onNav?: (ke: TujuanNavPengaturan) => void;
};

const angka = (n: number) => String(n).replace('.', ',');
const tampilJt = (n: number) => `${angka(n)} jt`;
const tampilPersen = (n: number) => `${angka(n)} %`;
const baca = (s: string) => { const t = s.replace(/[^0-9,.]/g, '').replace(',', '.'); return t === '' ? NaN : Number(t); };
const bulat = (n: number) => Math.round(n * 100) / 100;

const cekCache = (s: string) => { const n = baca(s); return Number.isFinite(n) && n > 0 ? '' : 'Isi angka lebih dari 0.'; };
const cekPorsi = (s: string) => {
  const n = baca(s);
  if (!Number.isFinite(n) || n <= 0) return 'Isi angka lebih dari 0.';
  return n > 100 ? 'Porsi tidak boleh lebih dari 100.' : '';
};

/** Satu kolom 560 di atas pasir: tiga papan (ambang, batas run, notifikasi), lalu Simpan. */
export function PengaturanScreen({ keadaan = 'siap', nilai, bawaan, batasRun, notifikasi, jumlahButuh = 0, galatSimpan = false, onSimpan, onNotifikasi, onKirimTes, onNav }: PengaturanScreenProps) {
  const memuat = keadaan === 'memuat';
  const [cache, setCache] = useState(tampilJt(nilai.cacheReadJt));
  const [porsi, setPorsi] = useState(tampilPersen(nilai.porsi));
  const [galatCache, setGalatCache] = useState('');
  const [galatPorsi, setGalatPorsi] = useState('');
  const [hasil, setHasil] = useState<'' | 'tersimpan' | 'gagal'>(galatSimpan ? 'gagal' : '');
  const [kirim, setKirim] = useState(false);
  const akar = useRef<HTMLDivElement>(null);
  const terakhir = useRef(nilai);

  useEffect(() => {
    terakhir.current = nilai;
    setCache(tampilJt(nilai.cacheReadJt));
    setPorsi(tampilPersen(nilai.porsi));
  }, [nilai.cacheReadJt, nilai.porsi]);
  useEffect(() => { if (galatSimpan) setHasil('gagal'); }, [galatSimpan]);

  const nCache = baca(cache);
  const nPorsi = baca(porsi);
  const bantuCache = Number.isFinite(nCache) && nCache > 0 ? `Hemat sampai angka ini. Boros di atas 1,2 x (${tampilJt(bulat(nCache * 1.2))}).` : 'Hemat sampai angka ini. Boros di atas 1,2 x nilainya.';
  const bantuPorsi = Number.isFinite(nPorsi) && nPorsi > 0 && nPorsi <= 100 ? `Boros di atas ${tampilPersen(bulat(nPorsi * 1.2))}.` : 'Boros di atas 1,2 x nilainya.';

  const ubahCache = (v: string) => { setCache(v); setHasil(''); if (galatCache) setGalatCache(cekCache(v)); };
  const ubahPorsi = (v: string) => { setPorsi(v); setHasil(''); if (galatPorsi) setGalatPorsi(cekPorsi(v)); };

  const simpan = async () => {
    const gc = cekCache(cache);
    const gp = cekPorsi(porsi);
    setGalatCache(gc); setGalatPorsi(gp);
    if (gc || gp) { setHasil(''); requestAnimationFrame(() => akar.current?.querySelector<HTMLInputElement>('[aria-invalid="true"]')?.focus()); return; }
    const baru = { cacheReadJt: bulat(nCache), porsi: bulat(nPorsi) };
    try { await onSimpan?.(baru); terakhir.current = baru; setHasil('tersimpan'); } catch { setHasil('gagal'); }
  };
  const isi = (n: NilaiAmbang) => { setCache(tampilJt(n.cacheReadJt)); setPorsi(tampilPersen(n.porsi)); setGalatCache(''); setGalatPorsi(''); setHasil(''); };

  const nyala = notifikasi === 'nyala';
  const tab = [{ id: 'kota', label: 'Gedung' }, { id: 'butuh', label: jumlahButuh > 0 ? `Butuh kamu · ${jumlahButuh}` : 'Butuh kamu' }, { id: 'pengaturan', label: 'Pengaturan' }];
  const kerangka = <span className="atur__kerangka" aria-hidden="true" />;

  return (
    <div className="atur" ref={akar}>
      <header className="atur__bilah">
        <button type="button" className="atur__merek" onClick={() => onNav?.('kota')}>Crew Control</button>
        <Tombol varian="sekunder" onClick={() => onNav?.('butuh')}>Butuh kamu{jumlahButuh > 0 && <span className="atur__jumlah" aria-hidden="true">{jumlahButuh}</span>}</Tombol>
        <Tombol varian="sekunder" aria-current="page" className="atur__sini" onClick={() => onNav?.('pengaturan')}>Pengaturan</Tombol>
      </header>
      <div className="atur__kepala-hp" aria-hidden="true">Pengaturan</div>

      <main className="atur__isi" aria-busy={memuat}>
        <h1 className="atur__judul">Pengaturan</h1>

        <section className="atur__papan" aria-labelledby="atur-ambang">
          <h2 id="atur-ambang" className="atur__sub">Ambang meter energi</h2>
          {memuat ? <div className="atur__grup" role="status" aria-label="Memuat nilai">{kerangka}{kerangka}</div> : (
            <>
              <KotakPerintah label="Cache read per item" inputMode="decimal" autoComplete="off" value={cache} bantuan={bantuCache} galat={galatCache || undefined}
                onChange={(e) => ubahCache(e.target.value)} onBlur={() => setGalatCache(cekCache(cache))} />
              <KotakPerintah label="Porsi orkestrator" inputMode="decimal" autoComplete="off" value={porsi} bantuan={bantuPorsi} galat={galatPorsi || undefined}
                onChange={(e) => ubahPorsi(e.target.value)} onBlur={() => setGalatPorsi(cekPorsi(porsi))} />
              <div className="atur__aksi">
                <Tombol varian="tenang" onClick={() => isi(bawaan)}>Kembalikan bawaan</Tombol>
                <span className="atur__catatan">Bawaan: {tampilJt(bawaan.cacheReadJt)} dan {tampilPersen(bawaan.porsi)}.</span>
              </div>
            </>
          )}
        </section>

        <section className="atur__papan" aria-labelledby="atur-run">
          <h2 id="atur-run" className="atur__sub">Batas run bersamaan</h2>
          {memuat ? kerangka : <KotakPerintah label="Run bersamaan" value={String(batasRun)} readOnly disabled bantuan="Diatur lewat CREW_MAX_RUNS." />}
        </section>

        <section className="atur__papan" aria-labelledby="atur-notif">
          <h2 id="atur-notif" className="atur__sub">Notifikasi HP</h2>
          <div className="atur__baris">
            <span id="atur-notif-label">Perangkat ini</span>
            <button type="button" role="switch" aria-checked={nyala} aria-labelledby="atur-notif-label" disabled={memuat || notifikasi === 'ditolak'}
              className={`atur__sakelar${nyala ? ' atur__sakelar--nyala' : ''}`} onClick={() => onNotifikasi?.(!nyala)}>
              <span className="atur__jalur" aria-hidden="true"><span className="atur__kenop" /></span>
              <span className="atur__kata">{nyala ? 'nyala' : 'mati'}</span>
            </button>
          </div>
          {notifikasi === 'ditolak' && <p className="atur__catatan">Browser menolak notifikasi. Nyalakan lewat pengaturan situs di browser, lalu muat ulang halaman ini.</p>}
          <div className="atur__aksi">
            <Tombol varian="tenang" disabled={!nyala || memuat} onClick={() => { onKirimTes?.(); setKirim(true); }}>Kirim tes</Tombol>
            {kirim && nyala && <span className="atur__catatan" role="status">Tes terkirim ke perangkat ini.</span>}
          </div>
        </section>

        <div className="atur__simpan">
          {hasil === 'gagal' && <p className="atur__galat" role="alert">Belum tersimpan. Coba lagi. Nilai yang kamu ketik tetap ada.</p>}
          {hasil === 'tersimpan' && <p className="atur__ok" role="status">Tersimpan. Meter semua gedung dihitung ulang.</p>}
          <div className="atur__tombol">
            <Tombol disabled={memuat} onClick={simpan}>Simpan</Tombol>
            <Tombol varian="sekunder" disabled={memuat} onClick={() => isi(terakhir.current)}>Batal</Tombol>
          </div>
        </div>
      </main>

      <TabBawah aktif="pengaturan" tab={tab} onPilih={(id) => onNav?.(id as TujuanNavPengaturan)} />
    </div>
  );
}
