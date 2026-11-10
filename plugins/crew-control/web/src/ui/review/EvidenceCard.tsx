import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Mark } from '../parts/Mark.js';
import { withSeps } from '../parts/Sep.js';
import './review.css';

/** Isi bukti satu kartu (hasil memuat bukti.json + berkasnya; pemuatan dan pembersihan milik fe). */
export type EvidenceBody =
  | { kind: 'image'; src: string; alt: string; fit?: boolean; width?: number; height?: number }
  /** Lebih dari 5 MB: kartu pratinjau, tanpa memuat gambar. */
  | { kind: 'large'; label: string; detail: string; fileKind: 'image' | 'video' }
  | { kind: 'mockup'; src: string; title: string }
  /** `svg` = keluaran Mermaid mode strict yang sudah dibersihkan oleh pemuat. */
  | { kind: 'mermaid'; svg: string; alt: string }
  | { kind: 'chart'; type: 'line' | 'bar'; x: (string | number)[]; series: { name: string; values: number[] }[]; unit?: string; alt: string }
  | { kind: 'tests'; passed: number; failed: number; skipped?: number; command: string; files: string[]; note?: string }
  /** Ringkasan: baris pendek (diff, temuan, skor). `mono` = kolom kiri berupa path. */
  | { kind: 'summary'; rows: [string, string][]; mono?: boolean; note?: string }
  | { kind: 'video'; src: string; label: string }
  /** Ringkasan markdown: `node` dibuat pemuat lewat renderer aman (app/lib/Markdown). */
  | { kind: 'markdown'; node: ReactNode }
  | { kind: 'none' }
  | { kind: 'missing'; path: string };

export interface ReviewItem {
  id: string;
  /** Nomor urut dalam milestone (mulai 1). */
  index: number;
  title: string;
  agent: string;
  /** Keterangan satu kalimat dari bukti.json. */
  description: string;
  /** "Screenshot", "Diagram", ...; kosong = turunan dari jenis. */
  kindLabel?: string;
  evidence: EvidenceBody;
}

export const KIND_LABEL: Record<string, string> = {
  image: 'Screenshot', large: 'Berkas besar', mockup: 'Mockup', mermaid: 'Diagram', chart: 'Grafik', tests: 'Hasil tes',
  summary: 'Ringkasan', markdown: 'Ringkasan', video: 'Rekaman', none: 'tanpa bukti', missing: 'berkas hilang',
};
export const kindLabelOf = (it: ReviewItem) => it.kindLabel ?? KIND_LABEL[it.evidence.kind] ?? '';
/** Bisa dibuka di Lightbox? (bukan kosong, hilang, atau berkas besar). */
export const isOpenable = (b: EvidenceBody) => b.kind !== 'none' && b.kind !== 'missing' && b.kind !== 'large';

/* ---------- Grafik: garis atau batang dengan label langsung ---------- */
function Chart({ b }: { b: Extract<EvidenceBody, { kind: 'chart' }> }) {
  const W = 480, H = 300, L = 56, R = 440, T = 40, B = 250;
  const all = b.series.flatMap((s) => s.values);
  const max = Math.max(...all, 1);
  const fmt = (n: number) => `${n.toLocaleString('id-ID')}${b.unit ? ` ${b.unit}` : ''}`;
  if (b.type === 'bar') {
    const vals = b.series[0]!.values;
    const step = (B - T) / vals.length;
    return (
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={b.alt}>
        {vals.map((v, i) => {
          const y = T + i * step + step / 2;
          const w = (v / max) * 280;
          return (
            <g key={i}>
              <text className="rv-c-lbl" x={112} y={y + 4} textAnchor="end">{String(b.x[i])}</text>
              <rect className="rv-c-bar" x={124} y={y - 10} width={w} height={20} rx={2} />
              <text className="rv-c-val" x={132 + w} y={y + 4}>{fmt(v)}</text>
            </g>
          );
        })}
      </svg>
    );
  }
  const n = b.x.length;
  const X = (i: number) => L + (n === 1 ? 0 : (i / (n - 1)) * (R - L));
  const Y = (v: number) => B - (v / max) * (B - T - 20);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={b.alt}>
      <path className="rv-c-ax" d={`M${L} ${B}H${R + 20}`} />
      {b.series.map((s, k) => (
        <g key={s.name}>
          <path className={k === 0 ? 'rv-c-line' : 'rv-c-line rv-c-line--alt'} d={`M${s.values.map((v, i) => `${X(i)} ${Y(v)}`).join(' L')}`} />
          {s.values.map((v, i) => (i === 0 || i === n - 1 || v === Math.max(...s.values)) && (
            <g key={i}>
              <circle className={k === 0 ? 'rv-c-pt' : 'rv-c-pt rv-c-pt--alt'} cx={X(i)} cy={Y(v)} r={4} />
              <text className="rv-c-val" x={X(i)} y={Y(v) - 12} textAnchor={i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}>{fmt(v)}</text>
            </g>
          ))}
          {b.series.length > 1 && <text className="rv-c-lbl" x={R + 20} y={Y(s.values[n - 1]!) + 4} textAnchor="end" dy={k === 0 ? -20 : 20}>{s.name}</text>}
        </g>
      ))}
      {b.x.map((x, i) => <text key={i} className="rv-c-lbl" x={X(i)} y={B + 22} textAnchor="middle">{String(x)}</text>)}
    </svg>
  );
}

/** Isi bukti tanpa pembungkus tombol (dipakai kartu dan Lightbox). */
export function EvidenceMedia({ body, full = false }: { body: EvidenceBody; full?: boolean }): ReactNode {
  switch (body.kind) {
    case 'image':
      return <img src={body.src} width={body.width} height={body.height} alt={body.alt} className={body.fit ? 'rv-fit' : undefined} loading={full ? 'eager' : 'lazy'} />;
    case 'mockup':
      return <iframe className="rv-frame" src={body.src} title={body.title} sandbox="allow-scripts" loading="lazy" tabIndex={full ? 0 : -1} />;
    case 'mermaid':
      return <div className="rv-svg" role="img" aria-label={body.alt} dangerouslySetInnerHTML={{ __html: body.svg }} />;
    case 'chart':
      return <Chart b={body} />;
    case 'tests':
      return (
        <div className="rv-pad">
          <div className="rv-bign">{body.passed} lulus<span>{body.failed > 0 ? <em className="rv-fail">{body.failed} gagal</em> : `${body.failed} gagal`}{body.skipped ? `, ${body.skipped} dilewati` : ''}</span></div>
          <code className="rv-file" translate="no">{body.files.join(', ')}</code>
          <span className="rv-note-line">{body.note ?? body.command}</span>
        </div>
      );
    case 'summary':
      return (
        <div className="rv-pad">
          <ul>{body.rows.map(([a, v]) => <li key={a}>{body.mono ? <code translate="no">{a}</code> : <span>{a}</span>}<b>{v}</b></li>)}</ul>
          {body.note && <span className="rv-note-line">{body.note}</span>}
        </div>
      );
    case 'markdown':
      return <div className="rv-pad rv-md">{body.node}</div>;
    case 'video':
      return <video src={body.src} controls preload="metadata" aria-label={body.label} />;
    default:
      return null;
  }
}

export interface EvidenceCardProps {
  item: ReviewItem;
  /** Catatan perbaikan yang sudah disimpan untuk kartu ini. */
  note?: string;
  /** Hanya baca (milestone sudah disetujui atau perbaikan dikirim): tanpa "Minta perbaikan". */
  readOnly?: boolean;
  onOpen: (id: string) => void;
  onNoteSave: (id: string, text: string) => void;
  onNoteDelete: (id: string) => void;
  /** Buka berkas asli (berkas besar atau video). */
  onOpenFile?: (id: string) => void;
}

/** Satu kartu bukti: pratinjau besar di atas; nomor, judul, agent, jenis, keterangan di bawah; catatan perbaikan di kaki. */
export function EvidenceCard({ item, note, readOnly = false, onOpen, onNoteSave, onNoteDelete, onOpenFile }: EvidenceCardProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [invalid, setInvalid] = useState(false);
  const area = useRef<HTMLTextAreaElement>(null);
  const askBtn = useRef<HTMLButtonElement>(null);
  const editBtn = useRef<HTMLButtonElement>(null);
  const [refocus, setRefocus] = useState<'ask' | 'edit' | null>(null);
  const b = item.evidence;
  const open = isOpenable(b);
  const label = kindLabelOf(item);

  useEffect(() => { if (editing) area.current?.focus(); }, [editing]);
  useEffect(() => {
    if (editing || !refocus) return;
    (refocus === 'ask' ? askBtn : editBtn).current?.focus();
    setRefocus(null);
  }, [editing, refocus, note]);

  const start = () => { setDraft(note ?? ''); setInvalid(false); setEditing(true); };
  const stop = () => { setEditing(false); setRefocus(note ? 'edit' : 'ask'); };
  const submit = () => {
    const v = draft.trim();
    if (!v) { setInvalid(true); area.current?.focus(); return; }
    onNoteSave(item.id, v); setEditing(false); setRefocus('edit');
  };
  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); submit(); }
    if (e.key === 'Escape') { e.stopPropagation(); stop(); }
  };

  const cls = ['rv-card', b.kind === 'none' && 'rv-card--none', b.kind === 'missing' && 'rv-card--miss', b.kind === 'tests' && b.failed > 0 && 'rv-card--miss', note && 'rv-card--noted'].filter(Boolean).join(' ');
  const inner = <EvidenceMedia body={b} />;
  const zoom = <span className="rv-zoom" aria-hidden="true">Lihat penuh</span>;

  return (
    <article className={cls} id={`item-${item.index}`} data-i={item.index - 1} aria-labelledby={`rv-t-${item.id}`}>
      {open && b.kind !== 'video' && (
        <button className="rv-media" type="button" onClick={() => onOpen(item.id)} aria-label={`Lihat penuh: ${item.title}`} data-card-media={item.id}>
          {inner}{zoom}
        </button>
      )}
      {b.kind === 'video' && <div className="rv-media rv-media--video">{inner}</div>}
      {b.kind === 'none' && (
        <div className="rv-media rv-media--none"><div className="rv-pad"><b>Tanpa bukti</b><p>Agent tidak menyimpan hasil yang bisa dilihat untuk item ini.</p></div></div>
      )}
      {b.kind === 'missing' && (
        <div className="rv-media rv-media--missing"><div className="rv-pad"><b>Berkas tidak ditemukan</b><code className="rv-file" translate="no">{b.path}</code></div></div>
      )}
      {b.kind === 'large' && (
        <div className="rv-media">
          <div className="rv-pad">
            <div className="rv-bigrow">
              <span className="rv-play" aria-hidden="true"><svg viewBox="0 0 20 20" fill="currentColor"><path d="M7 4.5v11l9-5.5z" /></svg></span>
              <p><b>{b.label}</b>{b.detail}</p>
            </div>
            <div><button className="btn btn--sm" type="button" onClick={() => onOpenFile?.(item.id)}>Buka berkas asli</button></div>
          </div>
        </div>
      )}
      <div className="rv-body">
        <h3 id={`rv-t-${item.id}`}>
          <span className="rv-dot" aria-hidden="true">{(b.kind === 'missing' || (b.kind === 'tests' && b.failed > 0)) && <Mark kind="bad" small />}</span>
          {item.title}
        </h3>
        <p className="rv-meta">{withSeps(`Item ${item.index} · `)}<b>{item.agent}</b>{withSeps(` · ${label}`)}</p>
        <p className="rv-desc">{item.description}</p>
      </div>

      {!readOnly && !editing && !note && (
        <div className="rv-foot"><button ref={askBtn} className="rv-ask" type="button" onClick={start}>Minta perbaikan</button></div>
      )}
      {editing && (
        <form className="rv-form" noValidate onSubmit={(e) => { e.preventDefault(); submit(); }}>
          <label htmlFor={`rv-n-${item.id}`}>Catatan untuk item {item.index}</label>
          <textarea id={`rv-n-${item.id}`} ref={area} rows={3} autoComplete="off" value={draft} onChange={(e) => { setDraft(e.target.value); if (invalid) setInvalid(false); }}
            onKeyDown={onKey} aria-invalid={invalid || undefined} aria-describedby={invalid ? `rv-e-${item.id}` : undefined} />
          {invalid && <p className="rv-err" id={`rv-e-${item.id}`}>Tulis apa yang perlu diubah.</p>}
          <div className="rv-row"><button className="btn btn--primary btn--sm" type="submit">Simpan catatan</button><button className="btn btn--sm" type="button" onClick={stop}>Batal</button></div>
        </form>
      )}
      {!editing && note && (
        <div className="rv-note">
          <h4>Catatan perbaikan</h4>
          <p>{note}</p>
          {!readOnly && (
            <div className="rv-row">
              <button ref={editBtn} className="btn btn--sm rv-quiet" type="button" onClick={start}>Ubah</button>
              <button className="btn btn--sm rv-quiet" type="button" onClick={() => { onNoteDelete(item.id); setRefocus('ask'); }}>Hapus</button>
            </div>
          )}
        </div>
      )}
    </article>
  );
}
