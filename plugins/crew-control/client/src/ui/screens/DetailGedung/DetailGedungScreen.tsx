import type { ReactNode } from 'react';
import { ItemButuhKamu } from '../../parts/ItemButuhKamu.js';
import { Lencana } from '../../parts/Lencana.js';
import { MeterEnergi, type TingkatEnergi } from '../../parts/MeterEnergi.js';
import { PapanAngka } from '../../parts/PapanAngka.js';
import { TabBawah } from '../../parts/TabBawah.js';
import { Tombol } from '../../parts/Tombol.js';
import { BacklogFase } from './BacklogFase.js';
import { TabelPemanggilan } from './TabelPemanggilan.js';
import type { AngkaRun, ButuhKamuDetail, FaseBacklog, Kejadian, Panggilan, RunPilihan, SesiLain } from './contoh.js';
import { useWaiting } from '../../../app/hooks/useWaiting.js';
import './detail.css';

export type BagianDetail = 'angka' | 'butuh' | 'backlog' | 'panggilan' | 'kejadian' | 'sesi';
const NAMA_BAGIAN: Record<BagianDetail, string> = { angka: 'angka run', butuh: 'daftar Butuh kamu', backlog: 'backlog', panggilan: 'pemanggilan agent', kejadian: 'kejadian', sesi: 'sesi lain' };

export type DetailGedungScreenProps = {
  /** kosong = run tanpa backlog dan tanpa kejadian (teks UX 9). */
  keadaan?: 'siap' | 'memuat' | 'kosong';
  gedung: string;
  runBerjalan?: boolean;
  runs: RunPilihan[];
  runId: string;
  energi: TingkatEnergi;
  angka: AngkaRun;
  butuh: ButuhKamuDetail[];
  backlog: FaseBacklog[];
  /** backlog.json rusak: angka token tetap tampil. */
  backlogRusak?: boolean;
  panggilan: Panggilan[];
  kejadian: Kejadian[];
  sesi: SesiLain[];
  /** Galat per bagian: bagian lain tetap tampil. */
  galat?: Partial<Record<BagianDetail, boolean>>;
  onPilihRun?: (id: string) => void;
  onKembali?: () => void;
  onNav?: (ke: 'kota' | 'butuh' | 'pengaturan' | 'laporan') => void;
  onJawab?: (id: string, aksi: string, isi?: string) => void;
  onCobaLagi?: (bagian: BagianDetail) => void;
};

// shortcut: ButuhKamuDetail dari useDetail tidak membawa soal, gambar, dan status kirim, jadi dilengkapi dari daftar menunggu
// (query yang sama); hapus bila useDetail meneruskan hasil keItemLaci utuh.
function DaftarButuh({ butuh, onJawab }: Pick<DetailGedungScreenProps, 'butuh' | 'onJawab'>) {
  const lengkap = new Map(useWaiting().item.map((x) => [x.id, x]));
  return <>{butuh.map((b, i) => <ItemButuhKamu {...b} {...lengkap.get(b.id)} key={b.id} berisi={i === 0} onJawab={(aksi, isi) => onJawab?.(b.id, aksi, isi)} />)}</>;
}

function Bagian({ id, judul, galat, onCobaLagi, aksi, children }: { id: BagianDetail; judul: string; galat?: boolean; onCobaLagi?: (b: BagianDetail) => void; aksi?: ReactNode; children: ReactNode }) {
  return (
    <section className="dtl-bagian" aria-labelledby={`dtl-${id}`}>
      <div className="dtl-bagian__kepala">
        <h2 id={`dtl-${id}`} className="dtl-bagian__judul">{judul}</h2>
        {aksi}
      </div>
      {galat ? (
        <div className="dtl-pesan" role="alert">
          <p>Tidak bisa memuat {NAMA_BAGIAN[id]}.</p>
          <Tombol onClick={() => onCobaLagi?.(id)}>Coba lagi</Tombol>
        </div>
      ) : children}
    </section>
  );
}

const Kerangka = ({ baris }: { baris: number }) => (
  <div className="dtl-kerangka" aria-hidden="true">{Array.from({ length: baris }, (_, i) => <span key={i} />)}</div>
);

export function DetailGedungScreen({ keadaan = 'siap', gedung, runBerjalan = false, runs, runId, energi, angka, butuh, backlog, backlogRusak, panggilan, kejadian, sesi, galat = {}, onPilihRun, onKembali, onNav, onJawab, onCobaLagi }: DetailGedungScreenProps) {
  const memuat = keadaan === 'memuat';
  const kosong = keadaan === 'kosong';
  const tanpaBacklog = kosong || backlog.length === 0;
  const item = tanpaBacklog ? 'tanpa data' : `${angka.itemSelesai} / ${angka.itemTotal}`;
  const tab = [{ id: 'kota', label: 'Gedung' }, { id: 'butuh', label: butuh.length > 0 ? `Butuh kamu · ${butuh.length}` : 'Butuh kamu' }, { id: 'pengaturan', label: 'Pengaturan' }];

  return (
    <div className="dtl">
      <header className="dtl__bilah">
        <button type="button" className="dtl__merek" onClick={() => onNav?.('kota')}>Crew Control</button>
        <Tombol varian="sekunder" onClick={() => onNav?.('butuh')}>Butuh kamu{butuh.length > 0 && <span className="dtl__jumlah" aria-hidden="true">{butuh.length}</span>}</Tombol>
        <Tombol varian="sekunder" onClick={() => onNav?.('pengaturan')}>Pengaturan</Tombol>
      </header>
      <header className="dtl__kepala-hp">
        <button type="button" className="dtl__kembali" onClick={onKembali}>‹ {gedung}</button>
        <span className="dtl__kepala-hp-judul">Detail gedung</span>
      </header>

      <main className="dtl__isi" aria-busy={memuat}>
        <button type="button" className="dtl__kembali dtl__kembali--laptop" onClick={onKembali}>‹ {gedung}</button>

        <div className="dtl__judul-baris">
          <h1 className="dtl__judul">Detail gedung</h1>
          {runBerjalan && <Lencana jenis="berjalan" />}
          <div className="dtl__run">
            <label className="dtl__pilih">
              <span className="dtl__sr">Pilih run</span>
              <select className="px dtl__select" value={runId} onChange={(e) => onPilihRun?.(e.target.value)}>
                {runs.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
              </select>
            </label>
            <button type="button" className="dtl__meter" onClick={() => onNav?.('laporan')} aria-label="Buka Laporan energi">
              <span className="dtl__meter-label">Meter energi</span><MeterEnergi tingkat={memuat ? 'none' : energi} />
            </button>
          </div>
        </div>

        <section className="dtl__angka" aria-label="Angka run">
          {galat.angka ? (
            <div className="dtl-pesan" role="alert"><p>Tidak bisa memuat {NAMA_BAGIAN.angka}.</p><Tombol onClick={() => onCobaLagi?.('angka')}>Coba lagi</Tombol></div>
          ) : memuat ? <Kerangka baris={5} /> : (
            <>
              <PapanAngka label="Token run" nilai={angka.tokenRun} keterangan={angka.tokenSebelumnya ? `sebelumnya ${angka.tokenSebelumnya}` : 'sebelumnya: tanpa data'} />
              <PapanAngka label="Item" nilai={item} keterangan={tanpaBacklog ? 'tanpa backlog' : angka.fase} />
              <PapanAngka label="Durasi run" nilai={angka.durasi} keterangan={`mulai ${angka.mulai}`} />
              <PapanAngka label="Kerja ulang" nilai={tanpaBacklog ? 'tanpa data' : `${angka.kerjaUlang} item`} keterangan="item perbaikan" />
              <PapanAngka label="Total token gedung" nilai={angka.tokenGedung} keterangan="semua sesi di folder ini" />
            </>
          )}
        </section>

        {!memuat && butuh.length > 0 && (
          <Bagian id="butuh" judul="Butuh kamu" galat={galat.butuh} onCobaLagi={onCobaLagi}>
            <div className="dtl-butuh">
              <DaftarButuh butuh={butuh} onJawab={onJawab} />
            </div>
          </Bagian>
        )}

        <Bagian id="backlog" judul="Backlog per fase" galat={galat.backlog} onCobaLagi={onCobaLagi}>
          {memuat ? <Kerangka baris={4} /> : backlogRusak ? (
            <p className="dtl-kosong" role="status">backlog.json tidak bisa dibaca</p>
          ) : tanpaBacklog ? (
            <p className="dtl-kosong" role="status">Tidak ada backlog di folder ini</p>
          ) : <BacklogFase fase={backlog} />}
        </Bagian>

        <Bagian id="panggilan" judul="Pemanggilan agent" galat={galat.panggilan} onCobaLagi={onCobaLagi}
          aksi={<span className="dtl-bagian__ket">terbaru dulu, yang gagal di atas</span>}>
          {memuat ? <Kerangka baris={5} /> : panggilan.length === 0 ? (
            <p className="dtl-kosong" role="status">Belum ada pemanggilan agent</p>
          ) : <TabelPemanggilan data={panggilan} />}
        </Bagian>

        <Bagian id="kejadian" judul="Kejadian terbaru" galat={galat.kejadian} onCobaLagi={onCobaLagi}>
          {memuat ? <Kerangka baris={3} /> : kosong || kejadian.length === 0 ? (
            <p className="dtl-kosong" role="status">Belum ada kejadian</p>
          ) : (
            <ul className="dtl-daftar">
              {kejadian.map((k) => <li key={k.jam + k.teks}><time className="dtl-daftar__jam">{k.jam}</time><span>{k.teks}</span></li>)}
            </ul>
          )}
        </Bagian>

        <Bagian id="sesi" judul="Sesi lain di folder ini" galat={galat.sesi} onCobaLagi={onCobaLagi}>
          {memuat ? <Kerangka baris={2} /> : sesi.length === 0 ? (
            <p className="dtl-kosong" role="status">Tidak ada sesi lain di folder ini</p>
          ) : (
            <ul className="dtl-daftar dtl-daftar--sesi">
              {sesi.map((s) => <li key={s.id}><b className="dtl-daftar__nama">{s.nama}</b><span>{s.ket}</span></li>)}
            </ul>
          )}
        </Bagian>
      </main>

      <TabBawah aktif="kota" onPilih={(id) => onNav?.(id as 'kota' | 'butuh' | 'pengaturan')} tab={tab} />
    </div>
  );
}
