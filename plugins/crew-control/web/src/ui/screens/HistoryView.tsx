import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import { PageHead } from './AppShell.js';
import { ChoiceMenu, type Choice } from '../parts/ChoiceMenu.js';
import { Mark, type MarkKind } from '../parts/Mark.js';
import { Icon } from '../parts/icons.js';
import './HistoryView.css';

/** Status akhir run (UX.md 10). Selalu teks + simbol, tidak hanya warna. */
export type RunStatusKind = 'done' | 'stopped' | 'failed' | 'disconnected' | 'review' | 'limit' | 'paused' | 'running' | 'waiting';

export const RUN_STATUS_TEXT: Record<RunStatusKind, string> = {
  done: 'Selesai', stopped: 'Dihentikan', failed: 'Gagal', disconnected: 'Terputus', review: 'Siap review',
  limit: 'Jeda limit', paused: 'Dijeda', running: 'Jalan', waiting: 'Butuh kamu',
};
const RUN_STATUS_MARK: Record<RunStatusKind, MarkKind> = {
  done: 'done', stopped: 'stopped', failed: 'bad', disconnected: 'bad', review: 'review', limit: 'limit', paused: 'stopped', running: 'run', waiting: 'ask',
};

export interface HistoryRun {
  id: string;
  /** Judul dari prompt atau perintah. */
  title: string;
  /** Path relatif ke folder kerja, per segmen (["clients", "toconnect"]). */
  project: string[];
  status: RunStatusKind;
  model: string;
  milestone: { name: string; done: number; total: number } | null;
  /** Ringkas ("412 rb"); angka persis di `tokensExact` (title). null = tidak tercatat, tampil "–" (bukan 0). */
  tokens: string | null;
  tokensExact?: string;
  /** null = tidak tercatat, tampil "–". */
  duration: string | null;
  /** "4 Nov"; lengkap di `startedFull` (title). null = tidak tercatat. */
  started: string | null;
  startedFull?: string;
  /** Tujuan baris: run lama (baca saja) atau Layar proyek untuk run terakhir yang Selesai (fe). */
  href: string;
}

export type HistoryFilterId = 'project' | 'status' | 'query';

export interface HistoryViewProps {
  status: 'ready' | 'loading' | 'empty' | 'error';
  /** Teks galat satu baris (status error). */
  error?: string;
  runs: HistoryRun[];
  /** Jumlah run tanpa saringan (kepala: "4 dari 6 run"). */
  total?: number;
  filters: { project: string; status: string; query: string };
  projectChoices: Choice[];
  statusChoices: Choice[];
  onFilterChange: (id: HistoryFilterId, value: string) => void;
  onClearFilters: () => void;
  selected: string[];
  onSelectedChange: (ids: string[]) => void;
  /** Banding dengan pilihan sekarang; jumlah bukan 2 dijawab CompareView ("Pilih tepat 2 run."). */
  onCompare: () => void;
  /** Buka run. `event` ada bila dari tautan (fe boleh preventDefault lalu navigasi router). */
  onOpen: (run: HistoryRun, event?: MouseEvent<HTMLAnchorElement>) => void;
  /** Hapus dari riwayat sesudah dikonfirmasi di dialog; toast "Run dihapus dari riwayat" 5 dtk tampil di sini. */
  onDelete: (id: string) => void;
  onRetry?: () => void;
  newRunHref?: string;
  onNewRun?: (event: MouseEvent<HTMLAnchorElement>) => void;
  sampleLabel?: string;
  /** Pratinjau: dialog hapus terbuka untuk run ini. */
  defaultConfirmId?: string;
}

const filtered = (f: HistoryViewProps['filters']) => f.project !== 'semua' || f.status !== 'semua' || f.query.trim() !== '';

function ProjectPath({ segments }: { segments: string[] }) {
  return (
    <span className="hv-path" translate="no">
      {segments.map((s, i) => (
        <span key={i} className={i === segments.length - 1 ? 'hv-path__last' : undefined}>
          {i > 0 && <span className="hv-path__gt" aria-hidden="true">›</span>}
          {i > 0 && <span className="vh">/</span>}
          {s}
        </span>
      ))}
    </span>
  );
}

export function RunStatus({ status }: { status: RunStatusKind }) {
  return (
    <span className={`hv-status hv-status--${status}`}>
      <Mark kind={RUN_STATUS_MARK[status]} small />
      <span>{RUN_STATUS_TEXT[status]}</span>
    </span>
  );
}

/** Nilai tak tercatat: "–" untuk mata, "tidak tercatat" untuk pembaca layar. Tidak pernah 0. */
const Dash = () => <span className="hv-dim"><span aria-hidden="true">–</span><span className="vh">tidak tercatat</span></span>;

const dots = (
  <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><circle cx="3.5" cy="8" r="1.4" /><circle cx="8" cy="8" r="1.4" /><circle cx="12.5" cy="8" r="1.4" /></svg>
);

function RowMenu({ run, onOpen, onDelete }: { run: HistoryRun; onOpen: HistoryViewProps['onOpen']; onDelete: () => void }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (!open) return;
    (list.current?.querySelector('[role="menuitem"]') as HTMLElement | null)?.focus();
    const outside = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);

  const onKey = (e: KeyboardEvent) => {
    const items = [...(list.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])];
    const i = items.indexOf(document.activeElement as HTMLElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); items[(i + 1) % items.length]?.focus(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); items[(i - 1 + items.length) % items.length]?.focus(); }
    else if (e.key === 'Escape') { e.preventDefault(); setOpen(false); btn.current?.focus(); }
    else if (e.key === 'Tab') setOpen(false);
  };

  return (
    <div className="hv-menu" ref={root}>
      <button ref={btn} id={`hv-menu-${run.id}`} type="button" className="icon-btn hv-menu__btn" aria-haspopup="menu" aria-expanded={open} aria-controls={open ? `hv-menu-list-${run.id}` : undefined}
        aria-label={`Menu run: ${run.title}`} title="Buka atau hapus" onClick={() => setOpen((o) => !o)}>
        {dots}
      </button>
      {open && (
        <ul ref={list} id={`hv-menu-list-${run.id}`} className="hv-menu__list" role="menu" aria-label={run.title} onKeyDown={onKey}>
          <li role="none"><a role="menuitem" href={run.href} onClick={(e) => { setOpen(false); onOpen(run, e); }}>Buka</a></li>
          <li role="none"><button role="menuitem" type="button" className="hv-menu__bad" onClick={() => { setOpen(false); onDelete(); }}>Hapus dari riwayat</button></li>
        </ul>
      )}
    </div>
  );
}

/** Riwayat `/riwayat`: saringan, tabel run (HP: kartu), pilih 2 lalu Banding, menu Buka / Hapus dari riwayat. */
export function HistoryView(p: HistoryViewProps) {
  const [confirmId, setConfirmId] = useState<string | null>(p.defaultConfirmId ?? null);
  const [toast, setToast] = useState<string | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const confirmRun = p.runs.find((r) => r.id === confirmId) ?? null;
  const isFiltered = filtered(p.filters);
  const n = p.selected.length;
  const total = p.total ?? p.runs.length;

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (confirmRun && !d.open) d.showModal();
    if (!confirmRun && d.open) d.close();
  }, [confirmRun]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 5000); return () => clearTimeout(t); }, [toast]);

  const closeDialog = (deleted: boolean) => {
    const id = confirmId;
    setConfirmId(null);
    requestAnimationFrame(() => {
      if (deleted) search.current?.focus();
      else if (id) document.getElementById(`hv-menu-${id}`)?.focus();
    });
  };
  const confirmDelete = () => {
    if (!confirmRun) return;
    p.onDelete(confirmRun.id);
    p.onSelectedChange(p.selected.filter((id) => id !== confirmRun.id));
    setToast('Run dihapus dari riwayat');
    closeDialog(true);
  };
  const toggle = (id: string, on: boolean) => p.onSelectedChange(on ? [...p.selected, id] : p.selected.filter((x) => x !== id));
  const rowClick = (run: HistoryRun) => (e: MouseEvent<HTMLTableRowElement>) => {
    if ((e.target as HTMLElement).closest('a, button, input, label, [role="menu"]')) return;
    p.onOpen(run);
  };

  const sub = p.status !== 'ready' ? undefined
    : isFiltered ? `${p.runs.length} dari ${total} run` : `${total} run, terbaru di atas`;
  const showTable = p.status === 'ready' && p.runs.length > 0;
  /** Belum ada run: Run baru hanya di tengah (satu aksi), tidak juga di kepala. */
  const firstRun = p.status === 'empty' || (p.status === 'ready' && p.runs.length === 0 && !isFiltered);

  return (
    <div className={`hv${n > 0 ? ' hv--picking' : ''}`}>
      <PageHead title="Riwayat"
        sub={sub && <>{sub}{p.sampleLabel && <span className="hv-sample">{p.sampleLabel}</span>}</>}
        actions={firstRun ? undefined : <a className="btn hv-new" href={p.newRunHref ?? '/baru'} onClick={p.onNewRun}>Run baru</a>} />

      <div className="hv-body" aria-busy={p.status === 'loading'}>
        <div className="hv-filters" role="group" aria-label="Saringan">
          <ChoiceMenu title="Proyek" choices={p.projectChoices} value={p.filters.project} onChange={(v) => p.onFilterChange('project', v)} />
          <ChoiceMenu title="Status" choices={p.statusChoices} value={p.filters.status} onChange={(v) => p.onFilterChange('status', v)} align="end" />
          <label className="hv-search">
            <span className="vh">Cari judul run atau perintah</span>
            {Icon.search()}
            <input ref={search} type="search" name="cari-run" autoComplete="off" spellCheck={false} value={p.filters.query}
              placeholder="Cari judul run atau perintah…" onChange={(e) => p.onFilterChange('query', e.target.value)} />
          </label>
        </div>

        {n > 0 && (
          <div className="hv-pick" role="region" aria-label="Run dipilih">
            <p className="hv-pick__count" aria-live="polite"><b>{n}</b> run dipilih</p>
            {n !== 2 && <p className="hv-pick__hint">Banding butuh tepat 2 run.</p>}
            <button type="button" className="link-btn hv-pick__clear" onClick={() => p.onSelectedChange([])}>Batal pilih</button>
            <button type="button" className="btn btn--primary hv-pick__go" onClick={p.onCompare}>Banding</button>
          </div>
        )}

        {p.status === 'error' && (
          <p className="hv-line" role="alert">{Icon.alert()}<span>{p.error ?? 'Riwayat tidak bisa dimuat.'}</span>
            {p.onRetry && <button type="button" className="link-btn" onClick={p.onRetry}>Coba lagi</button>}</p>
        )}

        {(p.status === 'empty' || (p.status === 'ready' && p.runs.length === 0)) && (
          <div className="hv-empty">
            {firstRun ? (
              <><p>Belum ada run.</p><a className="btn btn--primary" href={p.newRunHref ?? '/baru'} onClick={p.onNewRun}>Run baru</a></>
            ) : (
              <><p>Tidak ada run yang cocok.</p><button type="button" className="btn" onClick={p.onClearFilters}>Hapus saringan</button></>
            )}
          </div>
        )}

        {(showTable || p.status === 'loading') && (
          <div className="hv-panel">
            <table className="hv-table">
              <caption className="vh">Run, terbaru di atas</caption>
              <thead>
                <tr>
                  <th scope="col" className="hv-c-check"><span className="vh">Pilih</span></th>
                  <th scope="col">Judul run</th>
                  <th scope="col">Proyek</th>
                  <th scope="col">Status</th>
                  <th scope="col">Model</th>
                  <th scope="col">Milestone</th>
                  <th scope="col" className="num">Token</th>
                  <th scope="col" className="num">Durasi</th>
                  <th scope="col">Mulai</th>
                  <th scope="col" className="hv-c-menu"><span className="vh">Menu</span></th>
                </tr>
              </thead>
              <tbody>
                {p.status === 'loading' ? Array.from({ length: 6 }, (_, i) => (
                  <tr key={i} className="hv-skel" aria-hidden="true">
                    <td className="hv-c-check" /><td className="hv-c-title"><span className="skel" /></td><td className="hv-c-proj"><span className="skel" /></td>
                    <td className="hv-c-st"><span className="skel" /></td><td className="hv-c-mo" /><td className="hv-c-ms" /><td className="hv-c-tok" /><td className="hv-c-du" /><td className="hv-c-da" /><td className="hv-c-menu" />
                  </tr>
                )) : p.runs.map((r) => {
                  const on = p.selected.includes(r.id);
                  return (
                    <tr key={r.id} className={on ? 'hv-row hv-row--on' : 'hv-row'} onClick={rowClick(r)}>
                      <td className="hv-c-check">
                        <label className="hv-check">
                          <input type="checkbox" checked={on} onChange={(e) => toggle(r.id, e.target.checked)} />
                          <span className="hv-box" aria-hidden="true">{on && Icon.check()}</span>
                          <span className="vh">Pilih {r.title}</span>
                        </label>
                      </td>
                      <td className="hv-c-title"><a href={r.href} title={r.title} onClick={(e) => p.onOpen(r, e)}>{r.title}</a></td>
                      <td className="hv-c-proj"><ProjectPath segments={r.project} /></td>
                      <td className="hv-c-st"><RunStatus status={r.status} /></td>
                      <td className="hv-c-mo" translate="no">{r.model}</td>
                      <td className="hv-c-ms">{r.milestone
                        ? <>{r.milestone.name}<span className="sep" aria-hidden="true" /><span className="vh">, </span>{r.milestone.done}/{r.milestone.total}</>
                        : <span className="hv-dim"><span aria-hidden="true">–</span><span className="vh">tanpa milestone</span></span>}</td>
                      <td className="hv-c-tok num" title={r.tokensExact}><span className="hv-lbl">Token </span>{r.tokens ?? <Dash />}</td>
                      <td className="hv-c-du num"><span className="hv-lbl">Durasi </span>{r.duration ?? <Dash />}</td>
                      <td className="hv-c-da" title={r.startedFull}><span className="hv-lbl">Mulai </span>{r.started ?? <Dash />}</td>
                      <td className="hv-c-menu"><RowMenu run={r} onOpen={p.onOpen} onDelete={() => setConfirmId(r.id)} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <dialog ref={dialog} className="hv-dialog" aria-labelledby="hv-dlg-t" aria-describedby="hv-dlg-d"
        onClose={() => { if (confirmId) closeDialog(false); }} onClick={(e) => { if (e.target === e.currentTarget) closeDialog(false); }}>
        {confirmRun && (
          <div className="hv-dialog__body">
            <h2 id="hv-dlg-t">Hapus dari riwayat?</h2>
            <p id="hv-dlg-d"><b>{confirmRun.title}</b> tidak tampil lagi di Riwayat.</p>
            <div className="hv-dialog__actions">
              <button type="button" className="btn" autoFocus onClick={() => closeDialog(false)}>Batal</button>
              <button type="button" className="btn hv-btn-bad" onClick={confirmDelete}>Hapus dari riwayat</button>
            </div>
          </div>
        )}
      </dialog>

      <div className={`hv-toast${toast ? ' hv-toast--on' : ''}`} role="status" aria-live="polite">{toast}</div>
    </div>
  );
}
