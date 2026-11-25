import { useEffect, useRef, type ReactNode } from 'react';
import { Pips } from '../parts/Pips.js';
import { withSeps } from '../parts/Sep.js';
import { StatusDot, type AgentStatus } from '../parts/StatusDot.js';

export type RunPhase = 'run' | 'paused' | 'stopped' | 'ask' | 'done';

export interface TopBarProps {
  name: string;
  /** Path relatif ke folder kerja, mis. "clients › toconnect". */
  path?: string;
  /** Penanda data contoh (disembunyikan untuk data asli). */
  sampleLabel?: string;
  phase: RunPhase;
  /** Kata status; bawaan menurut phase. */
  statusText?: string;
  /** Milestone: nama, item selesai, total, dikerjakan, batch. Kosong = prompt bebas (teks `freeText`). */
  milestone?: { name: string; done: number; total: number; now?: number; bad?: number; batch?: string };
  freeText?: string;
  /** Perintah/prompt run; hanya tooltip nama (tidak makan tempat di bar). */
  command?: string;
  /** HP: tombol kembali ke daftar proyek. */
  onBack?: () => void;
  tokens?: string;
  duration?: string;
  waiting?: number;
  onJumpWaiting?: () => void;
  /** Sesi desktop: Jeda/Lanjut tidak tampil, hanya Stop (PRD F10). */
  noPause?: boolean;
  onPause?: () => void;
  onResume?: () => void;
  /** Konfirmasi Stop menempel di tombol: terbuka bila stopOpen. */
  stopOpen?: boolean;
  onStopRequest?: () => void;
  onStopConfirm?: () => void;
  onStopCancel?: () => void;
  /** Sesi dari aplikasi desktop (F10): chip "dari desktop" di samping status. */
  fromDesktop?: boolean;
  /** Run lama (F12): chip "Baca saja", tanpa Jeda/Stop; angka run tampil sebagai fakta berlabel. */
  readOnly?: boolean;
  /** Run lama: nama proyek sebagai tautan kembali di atas judul run. */
  parentName?: string;
  facts?: { label: string; value: string }[];
  /** Tombol bar kanan tambahan (mis. Run baru pada run dihentikan). */
  children?: ReactNode;
}

/** Nilai token tanpa kata "token" (labelnya sudah "Token"). */
const bare = (t: string) => t.replace(/\s*token$/i, '');
/** Path tanpa segmen terakhir bila sama dengan nama (nama sudah jadi judul, jangan dobel). */
function parentPath(path: string | undefined, name: string) {
  if (!path) return undefined;
  const parts = path.split('›').map((x) => x.trim()).filter(Boolean);
  if (parts[parts.length - 1] === name) parts.pop();
  return parts.length ? parts.join(' › ') : undefined;
}

const PHASE_TEXT: Record<RunPhase, string> = { run: 'Jalan', paused: 'Dijeda', stopped: 'Dihentikan', ask: 'Butuh kamu', done: 'Selesai' };
const PHASE_DOT: Record<RunPhase, AgentStatus | 'paused' | 'stopped'> = { run: 'run', paused: 'paused', stopped: 'stopped', ask: 'ask', done: 'done' };

function PhaseDot({ phase }: { phase: RunPhase }) {
  const k = PHASE_DOT[phase];
  if (k === 'paused') return <span className="phase-dot phase-dot--paused" aria-hidden="true" />;
  if (k === 'stopped') return <span className="phase-dot phase-dot--stopped" aria-hidden="true" />;
  return <StatusDot status={k} hideLabel />;
}

/** Bar atas layar proyek (56): nama + path, status, deret item, token, durasi, menunggu, Jeda/Lanjut dan Stop. */
export function TopBar(p: TopBarProps) {
  const popRef = useRef<HTMLDivElement>(null);
  const stopRef = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);
  useEffect(() => {
    if (p.stopOpen) popRef.current?.querySelector<HTMLButtonElement>('button:last-of-type')?.focus();
    else if (wasOpen.current) stopRef.current?.focus();
    wasOpen.current = !!p.stopOpen;
  }, [p.stopOpen]);

  const m = p.milestone;
  const shownPath = parentPath(p.path, p.name);
  const stopped = p.phase === 'stopped';
  const progressText = m
    ? `${m.name} · ${m.done}/${m.total} item${m.batch ? ` · ${m.batch}` : ''}`
    : p.freeText;
  return (
    <header className={`topbar topbar--${p.phase}${p.readOnly ? ' topbar--readonly' : ''}${p.parentName ? ' topbar--crumb' : ''}`}>
      {!p.parentName && <a className="topbar__back" href="/" aria-label="Kembali ke daftar proyek" onClick={(e) => { if (p.onBack) { e.preventDefault(); p.onBack(); } }}>
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 3.5L5.5 8l4.5 4.5" /></svg>
      </a>}
      <div className="topbar__title">
        {p.parentName && (
          <a className="topbar__crumb" href="/" onClick={(e) => { if (p.onBack) { e.preventDefault(); p.onBack(); } }}>
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 3.5L5.5 8l4.5 4.5" /></svg>
            <span className="vh">Kembali ke proyek </span>{p.parentName}
          </a>
        )}
        <h1 title={p.command}>{p.name}</h1>
        {shownPath && !p.parentName && <span className="topbar__path">{shownPath}</span>}
        {p.sampleLabel && <span className="topbar__sample">{p.sampleLabel}</span>}
      </div>
      <span className="topbar__status">
        <PhaseDot phase={p.phase} />
        <span>{p.statusText ?? PHASE_TEXT[p.phase]}</span>
        {p.fromDesktop && <span className="topbar__chip topbar__chip--ink">dari desktop</span>}
        {p.readOnly && <span className="topbar__chip">Baca saja</span>}
        {p.sampleLabel && <span className="topbar__sample topbar__sample--hp">{p.sampleLabel}</span>}
      </span>
      {(m || p.freeText) && (
        <div className="topbar__progress">
          {m && <Pips total={m.total} done={m.done} now={m.now} bad={m.bad} />}
          <span className="topbar__progress-text"><b>{progressText && withSeps(progressText)}</b></span>
        </div>
      )}
      {p.facts && (
        <dl className="topbar__facts">
          {p.facts.map((f) => <div key={f.label}><dt>{f.label}</dt><dd>{withSeps(f.value)}</dd></div>)}
        </dl>
      )}
      {!p.facts && (p.tokens || p.duration) && (
        <dl className="topbar__meta">
          {p.tokens && <div><dt>Token</dt><dd>{bare(p.tokens)}</dd></div>}
          {p.duration && <div><dt>Durasi</dt><dd>{p.duration}</dd></div>}
        </dl>
      )}
      {!!p.waiting && (
        <button type="button" className="topbar__waiting" onClick={p.onJumpWaiting}>
          <span className="topbar__ring" aria-hidden="true" />
          {p.waiting} menunggu kamu
        </button>
      )}
      <div className="topbar__controls">
        {p.children}
        {!stopped && !p.readOnly && (
          <>
            {!p.noPause && (
              <button type="button" className="btn" onClick={p.phase === 'paused' ? p.onResume : p.onPause}>
                {p.phase === 'paused' ? 'Lanjut' : 'Jeda'}
              </button>
            )}
            <button
              ref={stopRef}
              type="button"
              className="btn"
              aria-expanded={!!p.stopOpen}
              aria-controls="stop-pop"
              onClick={p.stopOpen ? p.onStopCancel : p.onStopRequest}
            >
              Stop
            </button>
            {p.stopOpen && (
              <div
                ref={popRef}
                id="stop-pop"
                className="topbar__pop"
                role="dialog"
                aria-labelledby="stop-q"
                onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); p.onStopCancel?.(); } }}
              >
                <p><b id="stop-q">Hentikan run?</b>Pekerjaan yang belum di-commit tetap di folder.</p>
                <div className="topbar__pop-row">
                  <button type="button" className="btn btn--primary" onClick={p.onStopConfirm}>Hentikan</button>
                  <button type="button" className="btn" onClick={p.onStopCancel}>Batal</button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </header>
  );
}
