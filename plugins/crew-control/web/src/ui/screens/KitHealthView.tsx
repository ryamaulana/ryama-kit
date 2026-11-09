import type { MouseEvent } from 'react';
import { ChoiceMenu, type Choice } from '../parts/ChoiceMenu.js';
import { Icon } from '../parts/icons.js';
import { TokenChart, type TokenChartProps } from '../health/TokenChart.js';
import './KitHealthView.css';

export type HealthMetricId = 'tokenPerItem' | 'tokenPerMilestone' | 'waitTime' | 'revisions' | 'backlogGrowth' | 'topAgent';

export interface HealthMetric {
  id: HealthMetricId;
  label: string;
  /** Sudah diformat ("56,1 rb", "14%", "be 44%"). null = "belum ada data" (bukan 0). */
  value: string | null;
  /** Basis < 5: teks pengganti nilai, mis. "dari 3 item" (tanpa persen, tanpa tanda masalah). */
  smallBase?: string;
  /** Baris kedua kecil, mis. "median 12 mnt per pertanyaan". */
  sub?: string;
  /** Nilai periode sebelumnya ("36,8 rb"); null = periode lalu tanpa data. */
  previous?: string | null;
  /** "naik 52%", "turun 4 poin", "sama". */
  change?: string;
  /** Dari data belum lengkap (mis. token sebelum batch tercatat per item). */
  partial?: boolean;
  /** Melewati aturan masalah (UX 6.3). */
  flagged?: boolean;
  /** Teks chip ambang, mis. "> 1,5× median". */
  threshold?: string;
  /** Penjelasan aturan untuk tooltip. */
  rule?: string;
  /** Teks pengganti "belum ada data" bila alasannya khusus, mis. "belum ada pertanyaan". */
  noneLabel?: string;
  /** Daftar asal angka (drill F9). */
  href: string;
}

export interface HealthIssue { id: string; metric: string; text: string; linkLabel: string; href: string }

export interface HealthFilter { id: 'project' | 'team' | 'range'; title: string; choices: Choice[]; value: string }

/** Baris peringkat dengan bilah bagian (token per agent). */
export interface ShareRow { id: string; name: string; value: string; share: number; shareLabel: string; flagged?: boolean; href: string }
/** Baris rincian angka (menunggu per proyek, revisi per agent). */
export interface CountRow { id: string; name: string; value: string; base?: string; href: string }

export type ItemOrigin = 'awal' | 'ditambah' | 'perbaikan';
export interface HealthItemRow {
  id: string;
  title: string;
  /** Kunci item backlog, mis. "kh03". */
  key?: string;
  /** Run asal item. */
  href: string;
  project: string;
  milestone: string | null;
  agent: string;
  /** Sudah diformat; null = "belum ada data". */
  tokens: string | null;
  retry: number;
  origin: ItemOrigin;
}
export type ItemSortKey = 'title' | 'project' | 'milestone' | 'agent' | 'tokens' | 'retry' | 'origin';
export interface HealthItemsTable {
  rows: HealthItemRow[];
  /** Jumlah baris setelah saringan tabel. */
  total: number;
  page: number;
  pageSize: number;
  sort: { key: ItemSortKey; dir: 'asc' | 'desc' };
  origin: 'semua' | ItemOrigin;
  query: string;
}

export interface KitHealthViewProps {
  /** ready = ada data; loading = saringan berubah (data lama diredupkan); empty = belum ada run selesai. */
  status: 'ready' | 'loading' | 'empty';
  /** Galat muat: satu catatan di halaman, data lama tetap tampil. */
  error?: string | null;
  onRetry?: () => void;
  /** "10 Okt – 8 Nov". */
  rangeLabel: string;
  /** "dibanding 10 Sep – 9 Okt". */
  compareLabel?: string;
  sampleLabel?: string;
  filters: HealthFilter[];
  onFilterChange: (id: HealthFilter['id'], value: string) => void;
  /** Enam angka, urutan UX 6.3. */
  metrics: HealthMetric[];
  issues: HealthIssue[];
  chart: TokenChartProps;
  byAgent: ShareRow[];
  waitByProject: CountRow[];
  revisionsByAgent: CountRow[];
  items: HealthItemsTable;
  onSort: (key: ItemSortKey) => void;
  onPage: (page: number) => void;
  onOriginChange: (origin: HealthItemsTable['origin']) => void;
  onQueryChange: (query: string) => void;
  /** Klik tautan apa pun; fe boleh preventDefault lalu navigasi lewat router. */
  onOpen?: (href: string, event: MouseEvent<Element>) => void;
  announce?: string;
}

const ORIGINS: { id: HealthItemsTable['origin']; label: string }[] = [
  { id: 'semua', label: 'Semua' }, { id: 'awal', label: 'Awal' }, { id: 'ditambah', label: 'Ditambah' }, { id: 'perbaikan', label: 'Perbaikan' },
];
const COLS: { key: ItemSortKey; label: string; num?: boolean; wide?: boolean }[] = [
  { key: 'title', label: 'Item' }, { key: 'project', label: 'Proyek', wide: true }, { key: 'milestone', label: 'Milestone', wide: true }, { key: 'agent', label: 'Agent', wide: true },
  { key: 'tokens', label: 'Token', num: true }, { key: 'retry', label: 'Retry', num: true }, { key: 'origin', label: 'Asal', wide: true },
];

export function KitHealthView(p: KitHealthViewProps) {
  const empty = p.status === 'empty';
  const open = (e: MouseEvent<HTMLAnchorElement>) => p.onOpen?.(e.currentTarget.getAttribute('href') ?? '', e);
  const it = p.items;
  const from = it.total ? (it.page - 1) * it.pageSize + 1 : 0;
  const to = Math.min(it.total, it.page * it.pageSize);
  const pages = Math.max(1, Math.ceil(it.total / it.pageSize));
  const issues = empty ? [] : p.issues;
  const thresholds = p.metrics.filter((m) => m.threshold);

  return (
    <div className={`kh${p.status === 'loading' ? ' kh--busy' : ''}`} aria-busy={p.status === 'loading'}>
      <header className="kh-head">
        <div className="kh-title">
          <h1>Kesehatan kit</h1>
          <p>{p.rangeLabel}{p.compareLabel && <><span className="sep" aria-hidden="true" />{p.compareLabel}</>}
            {p.sampleLabel && <span className="kh-sample">{p.sampleLabel}</span>}</p>
        </div>
        <div className="kh-filters" aria-label="Saringan" role="group">
          {p.filters.map((f, i) => (
            <ChoiceMenu key={f.id} title={f.title} choices={f.choices} value={f.value} onChange={(v) => p.onFilterChange(f.id, v)} align={i === p.filters.length - 1 ? 'end' : 'start'} />
          ))}
        </div>
      </header>

      {p.error && (
        <p className="kh-line kh-line--bad" role="alert">{Icon.alert()}<span>{p.error}</span>
          {p.onRetry && <button type="button" className="link-btn" onClick={p.onRetry}>Coba lagi</button>}</p>
      )}
      {empty && <p className="kh-line">Angka muncul setelah run pertama selesai.</p>}

      <ul className="kh-kpis" aria-label="Enam angka kesehatan kit">
        {p.metrics.map((m) => {
          const none = m.value === null && !m.smallBase;
          const bad = m.flagged && !none && !m.smallBase;
          return (
            <li key={m.id} className={`kh-kpi${bad ? ' kh-kpi--bad' : ''}`}>
              <a href={m.href} onClick={open} title={m.rule} aria-label={none ? `${m.label}: ${m.noneLabel ?? 'belum ada data'}` : undefined}>
                <span className="kh-kpi__label"><span className="kh-kpi__name">{m.label}</span><span className="kh-kpi__go" aria-hidden="true">{Icon.chevronRight()}</span></span>
                {none ? <span className="kh-kpi__none">{m.noneLabel ?? 'belum ada data'}</span>
                  : m.smallBase ? <span className="kh-kpi__none">{m.smallBase}</span>
                  : <b className="kh-kpi__num">{m.value}</b>}
                {!none && !m.smallBase && (m.sub || m.partial) && <span className="kh-kpi__sub">{m.sub}{m.partial && <span className="kh-chip" title={m.rule}>sebagian</span>}</span>}
                {bad && m.threshold && <span className="kh-flag">{Icon.warn()}{m.threshold}</span>}
                {!none && !m.smallBase && m.previous !== undefined && (
                  <span className="kh-kpi__cmp">{m.previous === null ? 'lalu belum ada data' : <>lalu {m.previous}{m.change && <><span className="sep" aria-hidden="true" />{m.change}</>}</>}</span>
                )}
              </a>
            </li>
          );
        })}
      </ul>

      <div className="kh-main">
        <section className="kh-panel kh-chart" aria-labelledby="tc-judul">
          <TokenChart {...p.chart} series={empty ? [] : p.chart.series} onOpen={p.onOpen} />
        </section>
        <section className="kh-panel kh-issues" aria-labelledby="kh-urus">
          <h2 id="kh-urus">Yang perlu diurus {issues.length > 0 && <span>{issues.length}</span>}</h2>
          {issues.length > 0 ? (
            <ul>
              {issues.map((i) => (
                <li key={i.id}>
                  <span className="kh-issue__icon">{Icon.warn()}</span>
                  <div>
                    <span className="kh-issue__metric">{i.metric}</span>
                    <p className="kh-issue__text">{i.text}</p>
                    <a className="kh-link" href={i.href} onClick={open}>{i.linkLabel}</a>
                  </div>
                </li>
              ))}
            </ul>
          ) : <p className="kh-issues__ok">{Icon.check()}Tidak ada yang melewati ambang</p>}
          {thresholds.length > 0 && (
            <div className="kh-thr">
              <h3>Ambang yang dipantau</h3>
              <dl>{thresholds.map((m) => <div key={m.id}><dt>{m.label}</dt><dd>{m.threshold}</dd></div>)}</dl>
            </div>
          )}
        </section>
      </div>

      <section className="kh-detail" aria-labelledby="kh-rinci">
        <h2 id="kh-rinci" className="vh">Rincian</h2>
        <div className="kh-panel">
          <h3>Token per agent</h3>
          {p.byAgent.length === 0 ? <p className="kh-none">Belum ada data</p> : (
            <ol className="kh-rank">
              {p.byAgent.map((r) => (
                <li key={r.id} className={r.flagged ? 'kh-rank--bad' : undefined}>
                  <a href={r.href} onClick={open}>{r.name}</a>
                  <span className="kh-rank__val">{r.value}</span>
                  <span className="kh-rank__share">{r.shareLabel}</span>
                  <span className="kh-bar" aria-hidden="true"><span style={{ width: `${Math.round(r.share * 100)}%` }} /></span>
                </li>
              ))}
            </ol>
          )}
        </div>
        <CountPanel title="Menunggu kamu per proyek" rows={p.waitByProject} open={open} />
        <CountPanel title="Revisi per agent" rows={p.revisionsByAgent} open={open} />
      </section>

      <section className="kh-table" aria-labelledby="kh-item">
        <div className="kh-table__head">
          <h2 id="kh-item">Semua item <span>{it.total}</span></h2>
          <div className="kh-table__tools">
            <div className="kh-seg" role="group" aria-label="Asal item">
              {ORIGINS.map((o) => (
                <button key={o.id} type="button" aria-pressed={it.origin === o.id} onClick={() => p.onOriginChange(o.id)}>{o.label}</button>
              ))}
            </div>
            <label className="kh-search">
              <span className="vh">Cari item</span>
              {Icon.search()}
              <input type="search" name="cari-item" autoComplete="off" spellCheck={false} value={it.query} placeholder="Cari judul atau kunci…" onChange={(e) => p.onQueryChange(e.target.value)} />
            </label>
          </div>
        </div>
        <div className="kh-panel kh-scroll">
          <table>
            <thead>
              <tr>
                {COLS.map((c) => {
                  const on = it.sort.key === c.key;
                  return (
                    <th key={c.key} scope="col" className={[c.num && 'num', c.wide && 'kh-wide'].filter(Boolean).join(' ') || undefined} aria-sort={on ? (it.sort.dir === 'asc' ? 'ascending' : 'descending') : undefined}>
                      <button type="button" onClick={() => p.onSort(c.key)}>
                        {c.label}{on && <span className={`kh-sort kh-sort--${it.sort.dir}`} aria-hidden="true">{Icon.chevronDown()}</span>}
                      </button>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {it.rows.length === 0 ? (
                <tr><td colSpan={COLS.length} className="kh-empty">
                  {empty ? 'Belum ada item selesai.' : 'Tidak ada item yang cocok.'}
                  {!empty && (it.query || it.origin !== 'semua') && <button type="button" className="link-btn" onClick={() => { p.onQueryChange(''); p.onOriginChange('semua'); }}>Hapus saringan</button>}
                </td></tr>
              ) : it.rows.map((r) => (
                <tr key={r.id}>
                  <td className="kh-td-item" title={r.title}><a href={r.href} onClick={open}>{r.title}</a>{r.key && <span>{r.key}</span>}</td>
                  <td data-label="Proyek">{r.project}</td>
                  <td data-label="Milestone">{r.milestone ?? <span className="kh-dim"><span aria-hidden="true">–</span><span className="vh">tanpa milestone</span></span>}</td>
                  <td data-label="Agent">{r.agent}</td>
                  <td className="num" data-label="Token">{r.tokens ?? <span className="kh-dim">belum ada data</span>}</td>
                  <td className="num" data-label="Retry">{r.retry || <span className="kh-dim">0</span>}</td>
                  <td data-label="Asal">{r.origin}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {it.total > 0 && (
          <nav className="kh-pages" aria-label="Halaman tabel">
            <span>{from}–{to} dari {it.total}</span>
            <button type="button" className="btn btn--sm" disabled={it.page <= 1} onClick={() => p.onPage(it.page - 1)}>Sebelumnya</button>
            <button type="button" className="btn btn--sm" disabled={it.page >= pages} onClick={() => p.onPage(it.page + 1)}>Berikutnya</button>
          </nav>
        )}
      </section>
      <p className="vh" role="status">{p.announce}</p>
    </div>
  );
}

function CountPanel({ title, rows, open }: { title: string; rows: CountRow[]; open: (e: MouseEvent<HTMLAnchorElement>) => void }) {
  return (
    <div className="kh-panel">
      <h3>{title}</h3>
      {rows.length === 0 ? <p className="kh-none">Belum ada data</p> : (
        <ol className="kh-count">
          {rows.map((r) => (
            <li key={r.id}>
              <a href={r.href} onClick={open}>{r.name}</a>
              <span className="kh-count__val">{r.value}</span>
              {r.base && <span className="kh-count__base">{r.base}</span>}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
