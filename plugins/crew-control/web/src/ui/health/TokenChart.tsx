import { useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import './TokenChart.css';

/** Satu milestone selesai pada garis jenisnya. */
export interface ChartPoint {
  id: string;
  /** Waktu milestone selesai (ms epoch). */
  date: number;
  /** Nama untuk title dan pembaca layar, mis. "UI · toconnect, 6 Nov". */
  label: string;
  value: number;
  /** Sudah diformat, mis. "661 rb". */
  valueLabel: string;
  /** Token batch belum tercatat lengkap: titik berongga + "sebagian". */
  partial?: boolean;
  /** Tautan ke milestone (Review / layar proyek). */
  href: string;
}

export interface ChartSeries { kind: string; label: string; points: ChartPoint[] }

export interface TokenChartProps {
  /** Satu garis per jenis milestone. Kosong = "Belum ada data", sumbu tetap. */
  series: ChartSeries[];
  /** Jenis yang ditebalkan; lainnya abu sebagai pembanding. */
  kind: string;
  onKindChange: (kind: string) => void;
  /** Awal periode pembanding, batas periode, akhir rentang (ms epoch). */
  start: number;
  split: number;
  end: number;
  startLabel: string;
  splitLabel: string;
  endLabel: string;
  previousLabel?: string;
  currentLabel?: string;
  /** Ringkasan angka di bawah judul, mis. "Rata-rata UI 612 rb, periode lalu 540 rb". */
  summary?: string;
  formatTick?: (n: number) => string;
  onOpen?: (href: string, event: MouseEvent<Element>) => void;
}

const H = 288;
const PAD = { top: 40, right: 88, bottom: 36, left: 56 };

function niceMax(v: number) {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  const n = v / p;
  return (n <= 2 ? 2 : n <= 4 ? 4 : n <= 5 ? 5 : n <= 8 ? 8 : 10) * p;
}
const tickId = (n: number) => (n === 0 ? '0' : n >= 1e6 ? `${(n / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 })} jt` : `${Math.round(n / 1e3)} rb`);

/** Garis token per milestone dari waktu ke waktu (DESIGN: garis 3 px + titik stasiun, label langsung, periode lalu berlatar --sunk). */
export function TokenChart(p: TokenChartProps) {
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(880);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    setW(Math.max(280, el.clientWidth));
    const ro = new ResizeObserver(([e]) => { if (e) setW(Math.max(280, Math.round(e.contentRect.width))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const narrow = w < 560;
  const pad = narrow ? { ...PAD, right: 48, left: 44 } : PAD;
  const fmt = p.formatTick ?? tickId;
  const all = p.series.flatMap((s) => s.points);
  const max = niceMax(Math.max(0, ...all.map((pt) => pt.value)) * 1.1);
  const x = (t: number) => pad.left + ((t - p.start) / (p.end - p.start)) * (w - pad.left - pad.right);
  const y = (v: number) => pad.top + (1 - v / max) * (H - pad.top - pad.bottom);
  const ticks = [0, max / 2, max];
  const empty = all.length === 0;
  const ordered = [...p.series].sort((a, b) => (a.kind === p.kind ? 1 : 0) - (b.kind === p.kind ? 1 : 0));
  const sel = p.series.find((s) => s.kind === p.kind);

  // Label ujung garis: urut menurut y, jarak minimum 16 supaya tidak bertumpuk.
  const ends = p.series
    .filter((s) => s.points.length)
    .map((s) => { const last = s.points[s.points.length - 1]!; return { kind: s.kind, label: s.label, x: x(last.date), y: y(last.value) }; })
    .sort((a, b) => a.y - b.y);
  for (let i = 1; i < ends.length; i++) if (ends[i]!.y - ends[i - 1]!.y < 16) ends[i]!.y = ends[i - 1]!.y + 16;

  return (
    <div className="tc">
      <div className="tc-head">
        <div>
          <h2 id="tc-judul">Token per milestone</h2>
          {p.summary && !empty && <p className="tc-sum">{p.summary}</p>}
        </div>
        {p.series.length > 1 && (
          <div className="tc-kinds" role="group" aria-label="Jenis milestone">
            {p.series.map((s) => (
              <button key={s.kind} type="button" className="tc-kind" aria-pressed={s.kind === p.kind} onClick={() => p.onKindChange(s.kind)}>{s.label}</button>
            ))}
          </div>
        )}
      </div>
      <div className="tc-box" ref={box}>
        <svg width={w} height={H} role="img" aria-labelledby="tc-judul" aria-describedby="tc-isi">
          <rect className="tc-prev" x={x(p.start)} y={pad.top - 24} width={x(p.split) - x(p.start)} height={H - pad.top - pad.bottom + 24} />
          {p.previousLabel && <text className="tc-period" x={x(p.start) + 8} y={pad.top - 8}>{p.previousLabel}</text>}
          {p.currentLabel && <text className="tc-period" x={x(p.split) + 8} y={pad.top - 8}>{p.currentLabel}</text>}
          {ticks.map((t) => (
            <g key={t}>
              <line className="tc-grid" x1={pad.left} x2={w - pad.right} y1={y(t)} y2={y(t)} />
              <text className="tc-tick" x={pad.left - 8} y={y(t) + 4} textAnchor="end">{fmt(t)}</text>
            </g>
          ))}
          <text className="tc-tick" x={x(p.start)} y={H - 12}>{p.startLabel}</text>
          <text className="tc-tick" x={x(p.split)} y={H - 12} textAnchor="middle">{p.splitLabel}</text>
          <text className="tc-tick" x={x(p.end)} y={H - 12} textAnchor="end">{p.endLabel}</text>
          {empty && <text className="tc-empty" x={(pad.left + w - pad.right) / 2} y={H / 2} textAnchor="middle">Belum ada data</text>}

          {ordered.map((s) => {
            const on = s.kind === p.kind;
            const d = s.points.map((pt, i) => `${i ? 'L' : 'M'}${x(pt.date).toFixed(1)} ${y(pt.value).toFixed(1)}`).join(' ');
            return (
              <g key={s.kind} className={on ? 'tc-s tc-s--on' : 'tc-s'}>
                <path d={d} />
                {s.points.map((pt) => on ? (
                  <a key={pt.id} href={pt.href} className="tc-pt" aria-label={`${pt.label}: ${pt.valueLabel} token${pt.partial ? ', sebagian' : ''}`}
                    onClick={(e) => p.onOpen?.(pt.href, e)}>
                    <title>{`${pt.label}: ${pt.valueLabel}${pt.partial ? ' (sebagian)' : ''}`}</title>
                    <circle className="tc-hit" cx={x(pt.date)} cy={y(pt.value)} r={narrow ? 22 : 16} />
                    <circle className={pt.partial ? 'tc-dot tc-dot--part' : 'tc-dot'} cx={x(pt.date)} cy={y(pt.value)} r={6} />
                    {!narrow && <text className="tc-val" x={x(pt.date)} y={y(pt.value) - 14} textAnchor="middle">{pt.valueLabel}{pt.partial ? ' (sebagian)' : ''}</text>}
                  </a>
                ) : (
                  <circle key={pt.id} className="tc-dot tc-dot--off" cx={x(pt.date)} cy={y(pt.value)} r={3}><title>{`${pt.label}: ${pt.valueLabel}`}</title></circle>
                ))}
              </g>
            );
          })}
          {ends.map((e) => (
            <text key={e.kind} className={e.kind === p.kind ? 'tc-end tc-end--on' : 'tc-end'} x={e.x + 12} y={e.y + 4}>{e.label}</text>
          ))}
        </svg>
      </div>
      <ul id="tc-isi" className="vh">
        {sel?.points.map((pt) => <li key={pt.id}>{pt.label}: {pt.valueLabel} token{pt.partial ? ', sebagian' : ''}</li>)}
      </ul>
    </div>
  );
}
