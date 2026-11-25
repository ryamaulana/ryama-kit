import type { MouseEvent } from 'react';
import { Icon } from '../parts/icons.js';
import { Mark } from '../parts/Mark.js';
import './CompareView.css';

export interface CompareRun {
  title: string;
  /** Path relatif per segmen (["clients", "toconnect"]). */
  project: string[];
  team: string;
  command: string;
  model: string;
  /** "30 Okt"; lengkap di `dateFull` (title). */
  date: string;
  dateFull?: string;
  /** Run belum selesai: kartu berlabel "Masih jalan"; angkanya sementara, yang tak tercatat "–". */
  running?: boolean;
}

export interface CompareMetric {
  id: string;
  label: string;
  /** Keterangan kecil di bawah label (mis. Cache baca: "tidak masuk total"). */
  note?: string;
  /** Nilai siap tampil; null = tidak ada (ditulis "–"). */
  a: string | null;
  b: string | null;
  /** Selisih B - A siap tampil ("+124 rb (+43%)"); tanpa warna baik/buruk. */
  diff: string | null;
  /** Baris yang ditonjolkan (Token total). */
  total?: boolean;
}

export interface CompareViewProps {
  /** invalid = jumlah run terpilih bukan 2: "Pilih tepat 2 run." + Ke Riwayat. */
  status: 'ready' | 'invalid';
  /** A = run lebih lama, B = lebih baru. */
  a?: CompareRun;
  b?: CompareRun;
  metrics: CompareMetric[];
  /** Field kartu yang berbeda; tidak kosong = baris "Tidak setara: tim atau perintah berbeda." */
  differs?: ('team' | 'command')[];
  backHref?: string;
  onBack?: (event: MouseEvent<HTMLAnchorElement>) => void;
  sampleLabel?: string;
}

const back = (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9.5 4.5L6 8l3.5 3.5" /></svg>
);

/** Urutan baku (lo-fi): rincian token dulu, Token total sesudah komponennya, lalu ukuran kerja. Id lain mengikuti urutan masuk. */
const ORDER = ['in', 'out', 'cw', 'cr', 'total', 'dur', 'items', 'per', 'wait', 'batch'];
const rank = (id: string) => { const i = ORDER.indexOf(id); return i < 0 ? ORDER.length : i; };

const Dash = () => <span className="cv-dim"><span aria-hidden="true">–</span><span className="vh">tidak ada</span></span>;

function RunCard({ side, run, differs }: { side: 'A' | 'B'; run: CompareRun; differs: ('team' | 'command')[] }) {
  const mark = (k: 'team' | 'command', text: string) => (
    <span className="cv-unit" translate={k === 'command' ? 'no' : undefined}>{differs.includes(k)
      ? <span className="cv-diff">{text}<span className="vh"> (berbeda)</span></span> : text}</span>
  );
  return (
    <section className="cv-card" aria-label={`Run ${side}`}>
      <p className="cv-card__side">Run {side}{run.running && <span className="cv-live"><Mark kind="run" small /><span>Masih jalan</span></span>}</p>
      <h2 className="cv-card__title" title={run.title}>{run.title}</h2>
      <p className="cv-card__path" translate="no">
        {run.project.map((s, i) => <span key={i}>{i > 0 && <span className="cv-gt" aria-hidden="true">›</span>}{i > 0 && <span className="vh">/</span>}{s}</span>)}
      </p>
      <p className="cv-card__meta">Tim {mark('team', run.team)}<span className="sep" aria-hidden="true" /><span className="vh">, perintah </span>{mark('command', run.command)}</p>
      <p className="cv-card__meta"><span translate="no">{run.model}</span><span className="sep" aria-hidden="true" /><span className="vh">, </span><span title={run.dateFull}>{run.date}</span></p>
    </section>
  );
}

/** Banding dua run `/riwayat/banding`: kartu A/B, tabel metrik A, B, selisih (HP: baris per metrik). */
export function CompareView(p: CompareViewProps) {
  const differs = p.differs ?? [];
  return (
    <div className="cv">
      <header className="cv-head">
        <a className="cv-back" href={p.backHref ?? '/riwayat'} onClick={p.onBack}>{back}Riwayat</a>
        <div className="cv-title"><h1>Banding dua run</h1>{p.sampleLabel && <p className="cv-sample">{p.sampleLabel}</p>}</div>
      </header>

      {p.status === 'invalid' || !p.a || !p.b ? (
        <div className="cv-invalid" role="alert">
          <p>Pilih tepat 2 run.</p>
          <a className="btn btn--primary" href={p.backHref ?? '/riwayat'} onClick={p.onBack}>Ke Riwayat</a>
        </div>
      ) : (
        <>
          {differs.length > 0 && (
            <p className="cv-warn">{Icon.warn()}<span>Tidak setara: tim atau perintah berbeda.</span></p>
          )}
          <div className="cv-grid cv-cards">
            <p className="cv-cards__lbl" aria-hidden="true">Pembanding</p>
            <RunCard side="A" run={p.a} differs={differs} />
            <RunCard side="B" run={p.b} differs={differs} />
            <p className="cv-cards__lbl cv-cards__lbl--diff" aria-hidden="true">Selisih (B − A)</p>
          </div>
          <div className="cv-panel">
            <table className="cv-table">
              <caption className="vh">Metrik Run A dan Run B, dengan selisih B dikurangi A</caption>
              <colgroup><col className="cv-col-lbl" /><col /><col /><col /></colgroup>
              <thead>
                <tr><th scope="col">Metrik</th><th scope="col" className="num">Run A</th><th scope="col" className="num">Run B</th><th scope="col" className="num">Selisih</th></tr>
              </thead>
              <tbody>
                {[...p.metrics].sort((x, y) => rank(x.id) - rank(y.id)).map((m) => (
                  <tr key={m.id} className={m.total ? 'cv-total' : undefined}>
                    <th scope="row" className="cv-c-lbl">{m.label}{m.note && <span className="cv-note">{m.note}</span>}</th>
                    <td className="num cv-c-a" data-label="A">{m.a ?? <Dash />}</td>
                    <td className="num cv-c-b" data-label="B">{m.b ?? <Dash />}</td>
                    <td className="num cv-c-d" data-label="Selisih">{m.diff ?? <Dash />}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="cv-foot">Token total = masuk + keluar + cache tulis. Cache baca dicatat terpisah.</p>
        </>
      )}
    </div>
  );
}
