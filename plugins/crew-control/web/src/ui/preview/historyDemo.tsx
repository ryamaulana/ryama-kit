// Pratinjau Riwayat dan Banding dengan data contoh (bukan API). Baris 1 (412 rb) dan baris 6 (288 rb) yang dicentang
// = Run B dan Run A di Banding; token total = masuk + keluar + cache tulis (UX U2).
// layar=riwayat keadaan: (kosong) 2 dicentang | awal | memuat | kosong | tanpa-hasil | galat | hapus | masih-jalan
// layar=banding keadaan: (kosong) setara | tidak-setara | galat | masih-jalan
import { useMemo, useState } from 'react';
import { HistoryView, type HistoryRun, type HistoryFilterId } from '../screens/HistoryView.js';
import { CompareView, type CompareMetric, type CompareRun } from '../screens/CompareView.js';

interface Raw { running?: boolean; team: string; command: string; date: string; inTok: number; outTok: number; cacheW: number; cacheR: number; min: number; items: number; wait: number; batches: number }

const RAW: Record<string, Raw> = {
  r1: { team: 'Fullstack', command: 'Lanjut backlog', date: '2026-11-04', inTok: 41000, outTok: 19800, cacheW: 351200, cacheR: 2310000, min: 134, items: 24, wait: 9, batches: 5 },
  r2: { team: 'Fullstack', command: 'Perbaiki bug', date: '2026-11-03', inTok: 9800, outTok: 4100, cacheW: 24300, cacheR: 212000, min: 12, items: 0, wait: 2, batches: 0 },
  r3: { team: 'Fullstack', command: '/fullstack-dev:run', date: '2026-11-02', inTok: 22600, outTok: 14000, cacheW: 119400, cacheR: 980000, min: 63, items: 9, wait: 6, batches: 2 },
  r4: { team: 'Fullstack', command: 'Perintah bebas', date: '2026-11-01', inTok: 3100, outTok: 1900, cacheW: 7600, cacheR: 41000, min: 4, items: 0, wait: 0, batches: 0 },
  r5: { team: 'Fullstack', command: 'Perintah bebas', date: '2026-10-31', inTok: 6200, outTok: 2600, cacheW: 12200, cacheR: 96000, min: 9, items: 0, wait: 1, batches: 0 },
  r6: { team: 'Fullstack', command: 'Lanjut backlog', date: '2026-10-30', inTok: 38200, outTok: 21400, cacheW: 228400, cacheR: 1920000, min: 100, items: 12, wait: 14, batches: 3 },
  /** Run belum selesai: hanya token sementara yang tercatat; durasi, item, batch tampil "–". */
  r7: { running: true, team: 'Fullstack', command: 'Lanjut backlog', date: '2026-11-05', inTok: 12400, outTok: 6200, cacheW: 60100, cacheR: 540000, min: 0, items: 0, wait: 0, batches: 0 },
};

/** Nilai tak tercatat = null (CompareView menulis "–"), bukan 0. */
const show = (n: number | null, fmt: (n: number) => string) => (n === null ? null : fmt(n));
const MINUS = '−';
const num = (n: number, d: number) => n.toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d });
/** "38,2 rb", "412 rb" (>= 100 rb tanpa ",0"), "1,92 jt". */
const tok = (n: number) => {
  if (n >= 1e6) return `${num(n / 1e6, 2)} jt`;
  const s = num(n / 1000, 1);
  return `${n >= 100000 && s.endsWith(',0') ? s.slice(0, -2) : s} rb`;
};
const dur = (m: number) => (m >= 60 ? `${Math.floor(m / 60)} j ${String(m % 60).padStart(2, '0')} mnt` : `${m} mnt`);
const day = (iso: string) => new Date(`${iso}T09:00:00`).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }).replace('.', '');
const dayFull = (iso: string) => new Date(`${iso}T09:00:00`).toLocaleDateString('id-ID', { dateStyle: 'long' });
const total = (r: Raw) => r.inTok + r.outTok + r.cacheW;
const sign = (d: number) => (d > 0 ? '+' : d < 0 ? MINUS : '±');
const diff = (a: number | null, b: number | null, fmt: (n: number) => string, pct = true) => {
  if (a === null || b === null) return null;
  const d = b - a;
  const p = pct && a > 0 ? ` (${sign(d)}${Math.abs(Math.round((d / a) * 100))}%)` : '';
  return `${sign(d)}${fmt(Math.abs(d))}${p}`;
};

function toRun(r: { id: string; title: string; project: string[]; status: string; model: string; milestone: HistoryRun['milestone'] }): HistoryRun {
  const raw = RAW[r.id]!;
  const t = total(raw);
  return { ...r, status: r.status as HistoryRun['status'], tokens: tok(t), tokensExact: `${t.toLocaleString('id-ID')} token`, duration: raw.running ? null : dur(raw.min),
    started: day(raw.date), startedFull: dayFull(raw.date), href: `/riwayat/${r.id}` };
}

const RUN_LIVE = { id: 'r7', title: 'Lanjut backlog, batch 4', project: ['clients', 'toconnect'], status: 'running', model: 'Opus', milestone: { name: 'UI', done: 6, total: 24 } };
const RUNS: HistoryRun[] = [
  { id: 'r1', title: 'Lanjut backlog, fase 1 sampai milestone UI', project: ['clients', 'toconnect'], status: 'done', model: 'Opus', milestone: { name: 'UI', done: 24, total: 24 } },
  { id: 'r2', title: 'Perbaiki login lewat cookie', project: ['clients', 'toconnect'], status: 'stopped', model: 'Sonnet', milestone: null },
  { id: 'r3', title: '/fullstack-dev:run 5', project: ['plugins', 'flow-viewer'], status: 'failed', model: 'Opus', milestone: { name: 'Core', done: 9, total: 15 } },
  { id: 'r4', title: 'Rapikan README dan changelog', project: ['plugins', 'crew-control'], status: 'done', model: 'Haiku', milestone: null },
  { id: 'r5', title: 'Uji spike izin desktop', project: ['plugins', 'crew-control'], status: 'disconnected', model: 'Sonnet', milestone: null },
  { id: 'r6', title: 'Lanjut backlog, batch 3', project: ['clients', 'toconnect'], status: 'done', model: 'Opus', milestone: { name: 'API', done: 12, total: 12 } },
].map(toRun);

const PROJECTS = [{ id: 'semua', label: 'Semua proyek' }, { id: 'clients/toconnect', label: 'toconnect' }, { id: 'plugins/flow-viewer', label: 'flow-viewer' }, { id: 'plugins/crew-control', label: 'crew-control' }];
const STATUSES = [{ id: 'semua', label: 'Semua status' }, { id: 'done', label: 'Selesai' }, { id: 'failed', label: 'Gagal' }, { id: 'disconnected', label: 'Terputus' }, { id: 'stopped', label: 'Dihentikan' }];
const SAMPLE = 'Data contoh';

function compareOf(ids: string[], all: HistoryRun[]) {
  const pair = ids.map((id) => all.find((r) => r.id === id)!).filter(Boolean)
    .sort((x, y) => RAW[x.id]!.date.localeCompare(RAW[y.id]!.date));
  const [ra, rb] = pair;
  if (pair.length !== 2 || !ra || !rb) return null;
  const A = RAW[ra.id]!, B = RAW[rb.id]!;
  const card = (r: HistoryRun, x: Raw): CompareRun => ({ title: r.title, project: r.project, team: x.team, command: x.command, model: r.model, date: day(x.date), dateFull: dayFull(x.date), running: x.running });
  const fin = (x: Raw, n: number) => (x.running ? null : n);
  const per = (x: Raw) => (x.items && !x.running ? total(x) / x.items : null);
  const pa = per(A), pb = per(B);
  const metrics: CompareMetric[] = [
    { id: 'in', label: 'Token masuk', a: tok(A.inTok), b: tok(B.inTok), diff: diff(A.inTok, B.inTok, tok) },
    { id: 'out', label: 'Token keluar', a: tok(A.outTok), b: tok(B.outTok), diff: diff(A.outTok, B.outTok, tok) },
    { id: 'cw', label: 'Cache tulis', a: tok(A.cacheW), b: tok(B.cacheW), diff: diff(A.cacheW, B.cacheW, tok) },
    { id: 'cr', label: 'Cache baca', note: 'tidak masuk total', a: tok(A.cacheR), b: tok(B.cacheR), diff: diff(A.cacheR, B.cacheR, tok, false) },
    { id: 'total', label: 'Token total', total: true, a: tok(total(A)), b: tok(total(B)), diff: diff(total(A), total(B), tok) },
    { id: 'dur', label: 'Durasi', a: show(fin(A, A.min), dur), b: show(fin(B, B.min), dur), diff: diff(fin(A, A.min), fin(B, B.min), dur, false) },
    { id: 'items', label: 'Item selesai', a: show(fin(A, A.items), String), b: show(fin(B, B.items), String), diff: diff(fin(A, A.items), fin(B, B.items), String, false) },
    { id: 'per', label: 'Token per item', a: pa === null ? null : tok(pa), b: pb === null ? null : tok(pb), diff: pa === null || pb === null ? null : diff(pa, pb, tok) },
    { id: 'wait', label: 'Menunggu kamu', a: show(fin(A, A.wait), dur), b: show(fin(B, B.wait), dur), diff: diff(fin(A, A.wait), fin(B, B.wait), dur, false) },
    { id: 'batch', label: 'Jumlah batch', a: show(fin(A, A.batches), String), b: show(fin(B, B.batches), String), diff: diff(fin(A, A.batches), fin(B, B.batches), String, false) },
  ];
  const differs = [A.team !== B.team && 'team', A.command !== B.command && 'command'].filter(Boolean) as ('team' | 'command')[];
  return { a: card(ra, A), b: card(rb, B), metrics, differs };
}

export function HistoryDemo({ layar, keadaan }: { layar: 'riwayat' | 'banding'; keadaan: string }) {
  const startIds = layar === 'banding'
    ? (keadaan === 'tidak-setara' ? ['r3', 'r6'] : keadaan === 'galat' ? ['r1', 'r3', 'r6'] : keadaan === 'masih-jalan' ? ['r6', 'r7'] : ['r1', 'r6'])
    : keadaan === '' || keadaan === 'hapus' ? ['r1', 'r6'] : [];
  const [view, setView] = useState<'list' | 'compare'>(layar === 'banding' ? 'compare' : 'list');
  const [runs, setRuns] = useState(keadaan === 'masih-jalan' ? [toRun(RUN_LIVE), ...RUNS] : RUNS);
  const [selected, setSelected] = useState<string[]>(startIds);
  const [filters, setFilters] = useState({ project: 'semua', status: 'semua', query: keadaan === 'tanpa-hasil' ? 'deploy produksi' : '' });
  const [status, setStatus] = useState<'ready' | 'loading' | 'empty' | 'error'>(
    keadaan === 'memuat' ? 'loading' : keadaan === 'kosong' ? 'empty' : keadaan === 'galat' && layar === 'riwayat' ? 'error' : 'ready');

  const shown = useMemo(() => runs.filter((r) => {
    const q = filters.query.trim().toLowerCase();
    return (filters.project === 'semua' || r.project.join('/') === filters.project)
      && (filters.status === 'semua' || r.status === filters.status)
      && (!q || r.title.toLowerCase().includes(q) || RAW[r.id]!.command.toLowerCase().includes(q));
  }), [runs, filters]);

  if (view === 'compare') {
    const c = compareOf(selected, runs);
    return (
      <CompareView status={c ? 'ready' : 'invalid'} a={c?.a} b={c?.b} metrics={c?.metrics ?? []} differs={c?.differs}
        sampleLabel={SAMPLE} onBack={(e) => { e.preventDefault(); setView('list'); }} />
    );
  }
  return (
    <HistoryView
      status={status}
      error="Riwayat tidak bisa dimuat. Server tidak menjawab."
      onRetry={() => setStatus('ready')}
      runs={status === 'ready' ? shown : []}
      total={runs.length}
      filters={filters}
      projectChoices={PROJECTS}
      statusChoices={STATUSES}
      onFilterChange={(id: HistoryFilterId, v) => setFilters((f) => ({ ...f, [id]: v }))}
      onClearFilters={() => setFilters({ project: 'semua', status: 'semua', query: '' })}
      selected={selected}
      onSelectedChange={setSelected}
      onCompare={() => setView('compare')}
      onOpen={(_r, e) => e?.preventDefault()}
      onDelete={(id) => setRuns((rs) => rs.filter((r) => r.id !== id))}
      onNewRun={(e) => e.preventDefault()}
      sampleLabel={SAMPLE}
      defaultConfirmId={keadaan === 'hapus' ? 'r2' : undefined}
    />
  );
}
