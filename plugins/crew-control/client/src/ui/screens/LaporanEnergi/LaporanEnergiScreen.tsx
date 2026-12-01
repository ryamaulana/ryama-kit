import { useState } from 'react';
import { Lencana } from '../../parts/Lencana.js';
import { MeterEnergi, type TingkatEnergi } from '../../parts/MeterEnergi.js';
import { PapanAngka } from '../../parts/PapanAngka.js';
import { TabBawah } from '../../parts/TabBawah.js';
import { Tombol } from '../../parts/Tombol.js';
import '../DetailGedung/detail.css';
import { BatangFase } from './BatangFase.js';
import { faseTerboros, type AngkaLaporan, type FaseLaporan, type Lantai, type RunLaporan, type TokenSesi } from './contoh.js';
import { PerLantai } from './PerLantai.js';
import './laporan.css';

export type LaporanEnergiScreenProps = {
  /** kosong = run tanpa backlog (hanya token per sesi); galat = laporan gagal dihitung. */
  keadaan?: 'siap' | 'memuat' | 'kosong' | 'galat';
  gedung: string;
  runBerjalan?: boolean;
  runs: RunLaporan[];
  runId: string;
  /** '' = tanpa pembanding. */
  pembandingId?: string;
  energi: TingkatEnergi;
  angka: AngkaLaporan;
  fase: FaseLaporan[];
  /** Lantai per id fase. */
  lantai: Record<string, Lantai[]>;
  sesi?: TokenSesi[];
  butuhJumlah?: number;
  onPilihRun?: (id: string) => void;
  onPilihPembanding?: (id: string) => void;
  onKembali?: () => void;
  onNav?: (ke: 'kota' | 'butuh' | 'pengaturan') => void;
  /** Lantai dipilih: Detail gedung tersaring ke pemanggilan agent itu pada fase tersebut. */
  onPilihLantai?: (faseId: string, agent: string) => void;
  onCobaLagi?: () => void;
};

const KET_GSD = 'Belum ada data patokan';
const Kerangka = ({ baris }: { baris: number }) => (
  <div className="dtl-kerangka" aria-hidden="true">{Array.from({ length: baris }, (_, i) => <span key={i} />)}</div>
);

export function LaporanEnergiScreen({ keadaan = 'siap', gedung, runBerjalan = false, runs, runId, pembandingId = '', energi, angka, fase, lantai, sesi = [], butuhJumlah = 0, onPilihRun, onPilihPembanding, onKembali, onNav, onPilihLantai, onCobaLagi }: LaporanEnergiScreenProps) {
  const memuat = keadaan === 'memuat';
  const kosong = keadaan === 'kosong' || (keadaan === 'siap' && fase.length === 0);
  const galat = keadaan === 'galat';
  const terboros = faseTerboros(fase);
  const [pilih, setPilih] = useState<string | undefined>();
  const aktif = fase.find((f) => f.id === pilih) ?? terboros;
  const sebelum = (t?: string) => t ?? 'tanpa data';
  const tab = [{ id: 'kota', label: 'Gedung' }, { id: 'butuh', label: butuhJumlah > 0 ? `Butuh kamu · ${butuhJumlah}` : 'Butuh kamu' }, { id: 'pengaturan', label: 'Pengaturan' }];
  const pilihPembanding = runs.filter((r) => r.id !== runId);
  const lantaiAktif = aktif ? lantai[aktif.id] ?? [] : [];

  return (
    <div className="dtl lpr">
      <header className="dtl__bilah">
        <button type="button" className="dtl__merek" onClick={() => onNav?.('kota')}>Crew Control</button>
        <Tombol varian="sekunder" onClick={() => onNav?.('butuh')}>Butuh kamu{butuhJumlah > 0 && <span className="dtl__jumlah" aria-hidden="true">{butuhJumlah}</span>}</Tombol>
        <Tombol varian="sekunder" onClick={() => onNav?.('pengaturan')}>Pengaturan</Tombol>
      </header>
      <header className="dtl__kepala-hp">
        <button type="button" className="dtl__kembali" onClick={onKembali}>‹ {gedung}</button>
        <span className="dtl__kepala-hp-judul">Laporan energi</span>
      </header>

      <main className="dtl__isi" aria-busy={memuat}>
        <button type="button" className="dtl__kembali dtl__kembali--laptop" onClick={onKembali}>‹ {gedung}</button>

        {galat ? (
          <div className="lpr-tengah" role="alert">
            <h1 className="dtl__sr">Laporan energi</h1>
            <p>Tidak bisa menghitung laporan.</p>
            <Tombol onClick={onCobaLagi}>Coba lagi</Tombol>
          </div>
        ) : (
          <>
            <div className="dtl__judul-baris">
              <h1 className="dtl__judul">Laporan energi</h1>
              {runBerjalan && <Lencana jenis="berjalan" />}
              <div className="dtl__run">
                <label className="dtl__pilih">
                  <span className="dtl__sr">Pilih run</span>
                  <select className="px dtl__select" value={runId} onChange={(e) => onPilihRun?.(e.target.value)}>
                    {runs.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
                  </select>
                </label>
                <label className="dtl__pilih">
                  <span className="dtl__sr">Run pembanding</span>
                  <select className="px dtl__select" value={pembandingId} onChange={(e) => onPilihPembanding?.(e.target.value)}>
                    <option value="">Pembanding: run sebelumnya</option>
                    {pilihPembanding.map((r) => <option key={r.id} value={r.id}>Bandingkan: {r.label}</option>)}
                  </select>
                </label>
                <span className="lpr__meter"><span className="lpr__meter-label">Meter energi</span><MeterEnergi tingkat={memuat || kosong ? 'none' : energi} /></span>
              </div>
            </div>

            {kosong ? (
              <section className="lpr-tengah" aria-label="Run tanpa backlog" role="status">
                <p>Laporan fase butuh backlog. Run ini hanya punya token per sesi.</p>
                {sesi.length > 0 && (
                  <ul className="dtl-daftar dtl-daftar--sesi lpr-sesi">
                    {sesi.map((s) => <li key={s.id}><b className="dtl-daftar__nama">{s.nama}</b><span>{s.token} token</span></li>)}
                  </ul>
                )}
              </section>
            ) : (
              <>
                <section className="lpr__angka" aria-label="Angka run">
                  {memuat ? (
                    <>
                      {['Cache read per item', 'Porsi orkestrator', 'Porsi kerja ulang', 'Total token run'].map((l) => <PapanAngka key={l} label={l} nilai="…" />)}
                    </>
                  ) : (
                    <>
                      <PapanAngka label="Cache read per item" nilai={angka.cacheItem} keterangan={`ambang ${angka.ambangCache} · sebelumnya ${sebelum(angka.sebelumCache)}`} />
                      <PapanAngka label="Porsi orkestrator" nilai={angka.orkestrator} keterangan={`ambang ${angka.ambangOrkestrator} · sebelumnya ${sebelum(angka.sebelumOrkestrator)}`} />
                      <PapanAngka label="Porsi kerja ulang" nilai={angka.kerjaUlang} keterangan={`sebelumnya ${sebelum(angka.sebelumKerjaUlang)}`} />
                      <div className="lpr__gsd" title={KET_GSD}>
                        <PapanAngka label="Total token run" nilai={angka.totalToken} keterangan={`sebelumnya ${sebelum(angka.sebelumTotal)} · patokan GSD tanpa data`} />
                      </div>
                    </>
                  )}
                </section>

                <section className="dtl-bagian" aria-labelledby="lpr-fase">
                  <div className="dtl-bagian__kepala">
                    <h2 id="lpr-fase" className="dtl-bagian__judul">Per fase</h2>
                    <span className="dtl-bagian__ket">urut kronologis, pilih fase untuk melihat lantainya</span>
                  </div>
                  {memuat ? <Kerangka baris={4} /> : <BatangFase fase={fase} terpilih={aktif?.id} onPilih={setPilih} />}
                  <p className="dtl-bagian__ket">Porsi kerja ulang tanpa warna: PRD tidak memberi ambang.</p>
                </section>

                <section className="dtl-bagian" aria-labelledby="lpr-lantai">
                  <div className="dtl-bagian__kepala">
                    <h2 id="lpr-lantai" className="dtl-bagian__judul">Per lantai{aktif ? ` · ${aktif.nama}` : ''}</h2>
                    {aktif && aktif.id === terboros?.id && aktif.status === 'boros' && <span className="dtl-bagian__ket">fase terboros</span>}
                  </div>
                  {memuat ? <Kerangka baris={5} /> : lantaiAktif.length === 0 ? (
                    <p className="dtl-kosong" role="status">Fase ini belum punya token per lantai</p>
                  ) : (
                    <>
                      <PerLantai lantai={lantaiAktif} boros={aktif?.status === 'boros'} onPilih={(agent) => aktif && onPilihLantai?.(aktif.id, agent)} />
                      <p className="dtl-bagian__ket">Porsi dari total token fase. Pilih lantai untuk membuka pemanggilannya di Detail gedung.</p>
                    </>
                  )}
                </section>

                <div><Tombol varian="tenang" onClick={() => onNav?.('pengaturan')}>Ubah ambang di Pengaturan</Tombol></div>
              </>
            )}
          </>
        )}
      </main>

      <TabBawah aktif="kota" onPilih={(id) => onNav?.(id as 'kota' | 'butuh' | 'pengaturan')} tab={tab} />
    </div>
  );
}
