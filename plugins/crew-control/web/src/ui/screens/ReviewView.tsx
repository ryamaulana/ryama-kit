import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import { EvidenceCard, isOpenable, type ReviewItem } from '../review/EvidenceCard.js';
import { Lightbox } from '../review/Lightbox.js';
import { Mark } from '../parts/Mark.js';
import { Icon } from '../parts/icons.js';
import { withSeps } from '../parts/Sep.js';
import './ReviewView.css';

export interface ReviewBatch { id: string; name: string; commit: string; files: number; items: ReviewItem[] }
export interface ReviewSummaryCell { label: string; value: string; compare?: string; emphasis?: string; hint?: string }

export interface ReviewViewProps {
  /** ready = siap review; approved / sent = baca saja. */
  status: 'ready' | 'loading' | 'empty' | 'error' | 'approved' | 'sent';
  project: { name: string; path: string; href: string };
  /** "Review · UI". */
  title: string;
  /** "Siap review", "Disetujui 4 Nov, 16.20", "Perbaikan dikirim". */
  statusLabel: string;
  sampleLabel?: string;
  error?: string;
  /** Empat sel ringkasan (item, token, waktu, perubahan). */
  summary: ReviewSummaryCell[];
  /** Dua baris HP, mis. ["24 item · 2 tanpa bukti · 1 hilang", "1,32 jt token · 5 j 50 mnt · 5 commit"]. */
  summaryShort: [string, string];
  batches: ReviewBatch[];
  /** Catatan perbaikan per id item. */
  notes: Record<string, string>;
  /** Teks di kepala saat baca saja ("Milestone berikutnya mulai otomatis."). */
  doneText?: string;
  caption?: string;
  onNoteSave: (id: string, text: string) => void;
  onNoteDelete: (id: string) => void;
  onApprove: () => void;
  onSendFixes: () => void;
  onRetry: () => void;
  onOpenFile?: (id: string) => void;
  onNavigate: (href: string, e: MouseEvent) => void;
  /** Pengumuman untuk pembaca layar dan toast ("Catatan dihapus"). */
  announce?: string;
}

type StationKind = 'ok' | 'none' | 'missing';
const stationKind = (it: ReviewItem): StationKind => (it.evidence.kind === 'none' ? 'none' : it.evidence.kind === 'missing' ? 'missing' : 'ok');
const stationLabel = (it: ReviewItem, noted: boolean) =>
  `Item ${it.index}: ${it.title}${it.evidence.kind === 'none' ? ', tanpa bukti' : ''}${it.evidence.kind === 'missing' ? ', berkas hilang' : ''}${noted ? ', ada catatan perbaikan' : ''}`;

/** Review milestone `/proyek/:nama/review`: menilai dari bukti, lalu Setujui atau Kirim perbaikan (UX T5). */
export function ReviewView(p: ReviewViewProps) {
  const readOnly = p.status === 'approved' || p.status === 'sent';
  const showBody = p.status === 'ready' || readOnly;
  const items = useMemo(() => p.batches.flatMap((b) => b.items), [p.batches]);
  const openable = useMemo(() => items.filter((i) => isOpenable(i.evidence)), [items]);
  const N = items.length;
  const noteCount = Object.keys(p.notes).length;

  const [lightbox, setLightbox] = useState<number | null>(null);
  const [popOpen, setPopOpen] = useState(false);
  const [here, setHere] = useState(0);
  const [toast, setToast] = useState<{ text: string; undo?: () => void } | null>(null);
  const actionsRef = useRef<HTMLDivElement>(null);
  const approveBtn = useRef<HTMLButtonElement>(null);
  const galleryRef = useRef<HTMLDivElement>(null);
  const lastOpened = useRef<string | null>(null);

  // Posisi item yang sedang dilihat: stasiun (laptop) dan garis 24 ruas (HP).
  useEffect(() => {
    const root = galleryRef.current;
    if (!root || !showBody) return;
    const io = new IntersectionObserver((es) => {
      es.forEach((en) => { if (en.isIntersecting) setHere(Number((en.target as HTMLElement).dataset.i)); });
    }, { rootMargin: '-30% 0px -60% 0px' });
    root.querySelectorAll('.rv-card').forEach((c) => io.observe(c));
    return () => io.disconnect();
  }, [showBody, p.batches]);

  useEffect(() => {
    if (!popOpen) return;
    const away = (e: Event) => { if (!actionsRef.current?.contains(e.target as Node)) setPopOpen(false); };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [popOpen]);

  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), toast.undo ? 6000 : 2400); return () => clearTimeout(t); }, [toast]);

  const open = (id: string) => {
    const k = openable.findIndex((i) => i.id === id);
    if (k >= 0) { lastOpened.current = id; setLightbox(k); }
  };
  const closeBox = () => {
    setLightbox(null);
    const id = openable[lightbox ?? 0]?.id ?? lastOpened.current;
    if (id) requestAnimationFrame(() => {
      const el = document.querySelector<HTMLElement>(`[data-card-media="${id}"]`);
      el?.scrollIntoView({ block: 'nearest' }); el?.focus();
    });
  };
  const jump = (e: MouseEvent, index: number) => {
    e.preventDefault();
    const el = document.getElementById(`item-${index}`);
    el?.scrollIntoView({ block: 'start' });
    (el?.querySelector('button') as HTMLElement | null)?.focus({ preventScroll: true });
  };
  const del = (id: string) => {
    const old = p.notes[id];
    p.onNoteDelete(id);
    setToast({ text: 'Catatan dihapus', undo: old ? () => { p.onNoteSave(id, old); setToast(null); } : undefined });
  };
  const approve = () => { if (noteCount === 0) p.onApprove(); else setPopOpen((o) => !o); };

  const empty = p.status === 'empty';
  const loading = p.status === 'loading';
  const hereItem = items[here];

  return (
    <div className={`rv rv--${p.status}`} aria-busy={loading || undefined}>
      <header className="rv-head">
        <div className="rv-wrap">
          <div className="rv-crumbs">
            <a href={p.project.href} onClick={(e) => p.onNavigate(p.project.href, e)}>{Icon.chevronRight()}{p.project.name}</a>
            <span className="rv-crumbs__path">{p.project.path}</span>
            {p.sampleLabel && <span className="rv-crumbs__sample">{p.sampleLabel}</span>}
          </div>
          <div className="rv-headrow">
            <div className="rv-ttl">
              <h1>{empty ? 'Review' : p.title}</h1>
              {!empty && <span className="rv-status"><span className="rv-ring" aria-hidden="true" />{p.statusLabel}</span>}
            </div>
            {p.status === 'ready' && (
              <div className="rv-actions" ref={actionsRef}>
                {noteCount > 0 && <button className="btn" type="button" onClick={p.onSendFixes}>Kirim perbaikan ({noteCount})</button>}
                <button ref={approveBtn} className="btn btn--primary" type="button" aria-expanded={popOpen} aria-controls="rv-pop" onClick={approve}>Setujui</button>
                {popOpen && (
                  <div className="rv-pop" id="rv-pop" role="dialog" aria-labelledby="rv-pop-q"
                    onKeyDown={(e) => { if (e.key === 'Escape') { setPopOpen(false); approveBtn.current?.focus(); } }}>
                    <p><b id="rv-pop-q">{noteCount} catatan belum dikirim</b>Setujui tanpa perbaikan?</p>
                    <div className="rv-row">
                      <button className="btn btn--primary" type="button" autoFocus onClick={() => { setPopOpen(false); p.onApprove(); }}>Setujui</button>
                      <button className="btn" type="button" onClick={() => { setPopOpen(false); p.onSendFixes(); }}>Kirim perbaikan</button>
                    </div>
                  </div>
                )}
              </div>
            )}
            {readOnly && (
              <div className="rv-done" role="status">
                <p>{p.doneText}</p>
                <a className="btn" href={p.project.href} onClick={(e) => p.onNavigate(p.project.href, e)}>Ke {p.project.name}</a>
              </div>
            )}
          </div>

          {!empty && p.status !== 'error' && (
            <>
              <dl className="rv-sum">
                {p.summary.map((c) => (
                  <div key={c.label}>
                    <dt>{c.label}</dt>
                    <dd><span className="rv-sum__v" title={c.hint}>{c.value}</span>
                      {c.compare && <span className="rv-sum__c">{c.emphasis && <><b>{c.emphasis}</b>{' '}<span className="vh">,</span></>}{withSeps(c.compare)}</span>}</dd>
                  </div>
                ))}
              </dl>
              <details className="rv-sum-m">
                <summary>
                  <span className="rv-sum-m__lines"><span>{withSeps(p.summaryShort[0])}</span><span>{withSeps(p.summaryShort[1])}</span></span>
                  {Icon.chevronRight()}
                </summary>
                <dl>{p.summary.slice(1).map((c) => <div key={c.label}><dt>{c.label}</dt><dd>{[c.emphasis, c.compare].filter(Boolean).join(' · ')}</dd></div>)}</dl>
              </details>
            </>
          )}

          {showBody && (
            <nav className="rv-route" aria-labelledby="rv-route-h">
              <h2 id="rv-route-h">Item milestone<span>klik item untuk melompat ke buktinya</span></h2>
              <ol className="rv-lines">
                {p.batches.map((b, k) => (
                  <li key={b.id} className={b.items.length < 5 ? 'rv-lines__short' : undefined} style={{ flexGrow: Math.max(b.items.length, 1) }}>
                    <span className="rv-bname"><a href={`#batch-${k + 1}`}>{b.name}</a></span>
                    <ol className="rv-stns">
                      {b.items.map((it) => {
                        const kind = stationKind(it), noted = Boolean(p.notes[it.id]);
                        return (
                          <li key={it.id}>
                            <a className={`rv-stn rv-stn--${kind}${noted ? ' rv-stn--noted' : ''}${hereItem?.id === it.id ? ' rv-stn--here' : ''}`} href={`#item-${it.index}`}
                              aria-label={stationLabel(it, noted)} onClick={(e) => jump(e, it.index)}>
                              <i aria-hidden="true">{kind === 'missing' && <Icon.close />}</i><span aria-hidden="true">{it.index}</span>
                            </a>
                          </li>
                        );
                      })}
                    </ol>
                  </li>
                ))}
              </ol>
              <ul className="rv-legend">
                <li><i aria-hidden="true" />Ada bukti</li>
                <li><i className="rv-legend__none" aria-hidden="true" />Tanpa bukti</li>
                <li><Mark kind="bad" small />Berkas hilang</li>
                <li><i className="rv-legend__noted" aria-hidden="true" />Ada catatan perbaikan</li>
              </ul>
            </nav>
          )}
        </div>
      </header>

      {showBody && (
        <div className="rv-counter" aria-hidden="true">
          <p><span>Item {here + 1} dari {N}</span><span>{p.batches.find((b) => b.items.some((i) => i.id === hereItem?.id))?.name}</span></p>
          <ol className="rv-segs">
            {items.map((it, i) => (
              <li key={it.id} className={[it.evidence.kind === 'none' && 'rv-seg--none', it.evidence.kind === 'missing' && 'rv-seg--miss', p.notes[it.id] && 'rv-seg--noted', i === here && 'rv-seg--here'].filter(Boolean).join(' ')} />
            ))}
          </ol>
        </div>
      )}

      <div className="rv-wrap">
        {p.status === 'error' && (
          <section className="rv-state" role="alert">
            <div className="rv-errline"><Mark kind="bad" /><p>{p.error ?? 'Bukti milestone tidak bisa dimuat. Server tidak menjawab.'}</p><button className="btn" type="button" onClick={p.onRetry}>Coba lagi</button></div>
          </section>
        )}
        {empty && (
          <section className="rv-state">
            <p>Belum ada milestone untuk direview.</p>
            <a className="btn" href={p.project.href} onClick={(e) => p.onNavigate(p.project.href, e)}>Ke {p.project.name}</a>
          </section>
        )}
        {(showBody || loading) && (
          <div className="rv-gallery" id="galeri" tabIndex={-1} ref={galleryRef}>
            {loading && (
              <div aria-hidden="true">
                <div className="rv-bh"><span className="rv-bar rv-bar--w2" /></div>
                <div className="rv-grid">{Array.from({ length: 6 }, (_, i) => (
                  <div key={i} className="rv-card"><div className="rv-media" /><div className="rv-body"><div className="rv-bar rv-bar--w1" /><div className="rv-bar rv-bar--w2" /><div className="rv-bar rv-bar--w3" /></div></div>
                ))}</div>
              </div>
            )}
            {showBody && p.batches.map((b, k) => (
              <section key={b.id} className="rv-batch" id={`batch-${k + 1}`} aria-labelledby={`rv-bh-${k}`}>
                <div className="rv-bh">
                  <h2 id={`rv-bh-${k}`}>{b.name}</h2>
                  <p>{withSeps(`Item ${b.items[0]?.index}–${b.items[b.items.length - 1]?.index} · commit `)}<code translate="no">{b.commit}</code>{withSeps(` · ${b.files} file`)}</p>
                </div>
                <div className="rv-grid">
                  {b.items.map((it) => (
                    <EvidenceCard key={it.id} item={it} note={p.notes[it.id]} readOnly={readOnly} onOpen={open} onNoteSave={p.onNoteSave} onNoteDelete={del} onOpenFile={p.onOpenFile} />
                  ))}
                </div>
              </section>
            ))}
            {p.caption && showBody && <p className="rv-caption">{p.caption}</p>}
          </div>
        )}
      </div>

      <Lightbox items={openable} index={lightbox} onIndexChange={(i) => { setLightbox(i); lastOpened.current = openable[i]?.id ?? null; }} onClose={closeBox} />
      <div className={`rv-toast${toast ? ' rv-toast--on' : ''}`} role="status" aria-live="polite">
        <span>{toast?.text ?? p.announce}</span>
        {toast?.undo && <button className="btn btn--sm" type="button" onClick={toast.undo}>Urungkan</button>}
      </div>
    </div>
  );
}
