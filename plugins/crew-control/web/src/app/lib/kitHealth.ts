import type { KitHealth, HealthItems, HealthDrill } from '../../../../src/contract/health.js';
import { formatDuration, formatTokens } from './format.js';

// Lib murni Kesehatan kit (UX 6.3): saringan <-> URL, bentuk respons -> props tampilan. Tipe tampilan disalin struktural.
export const RANGES = [{ id: '7', label: '7 hari terakhir' }, { id: '30', label: '30 hari terakhir' }, { id: '90', label: '90 hari terakhir' }];
export const SORT_OF = { title: 'itemKey', project: 'projectId', tokens: 'tokens', retry: 'attempts' } as const;
type ViewSort = keyof typeof SORT_OF | 'milestone' | 'agent' | 'origin';
const DAY = 86_400_000;

export interface Filters {
  project: string; team: string; range: string;
  sort: ViewSort; dir: 'asc' | 'desc'; page: number; origin: string; query: string; kind: string; drill: string | null;
}
export const DEFAULTS: Filters = { project: 'semua', team: 'semua', range: '30', sort: 'tokens', dir: 'desc', page: 1, origin: 'semua', query: '', kind: 'ui', drill: null };

export function parseFilters(search: string): Filters {
  const q = new URLSearchParams(search);
  const d = DEFAULTS;
  const range = q.get('rentang');
  const sort = q.get('urut') as ViewSort | null;
  const page = Number(q.get('hal') ?? 1);
  return {
    project: q.get('proyek') || d.project, team: q.get('tim') || d.team,
    range: RANGES.some((r) => r.id === range) ? range! : d.range,
    sort: sort && (sort in SORT_OF || sort === 'milestone' || sort === 'agent' || sort === 'origin') ? sort : d.sort,
    dir: q.get('arah') === 'asc' ? 'asc' : 'desc',
    page: Number.isInteger(page) && page >= 1 && page <= 100000 ? page : 1,
    origin: q.get('asal') || d.origin, query: q.get('cari') ?? '', kind: q.get('jenis') || d.kind, drill: q.get('drill'),
  };
}

type Patch = Partial<Record<'proyek' | 'tim' | 'rentang' | 'urut' | 'arah' | 'hal' | 'asal' | 'cari' | 'jenis' | 'drill', string | number | null>>;
const DEFS: Record<string, string> = { proyek: 'semua', tim: 'semua', rentang: '30', urut: 'tokens', arah: 'desc', hal: '1', asal: 'semua', cari: '', jenis: 'ui' };

/** Salin search dengan perubahan; nilai bawaan dibuang agar URL pendek. Mengubah saringan/urutan mengembalikan ke hal. 1. */
export function withParams(search: string, patch: Patch): string {
  const q = new URLSearchParams(search);
  if (Object.keys(patch).some((k) => k !== 'hal' && k !== 'jenis' && k !== 'drill')) q.delete('hal');
  for (const [k, v] of Object.entries(patch)) {
    if (v === null || v === undefined || String(v) === DEFS[k]) q.delete(k); else q.set(k, String(v));
  }
  const s = q.toString();
  return s ? `?${s}` : '';
}

/** Query API: `to` = now, `from` = now - N hari. project/team hanya bila dipilih. */
export function apiQuery(f: Filters, now: number, extra?: Record<string, string>): string {
  const q = new URLSearchParams({ from: new Date(now - Number(f.range) * DAY).toISOString(), to: new Date(now).toISOString() });
  if (f.project !== 'semua') q.set('project', f.project);
  if (f.team !== 'semua') q.set('team', f.team);
  for (const [k, v] of Object.entries(extra ?? {})) q.set(k, v);
  return q.toString();
}

const pct = (n: number) => `${Math.round(n * 100)}%`;
const change = (c: number | null) => (c === null ? undefined : c === 0 ? 'sama' : `${c > 0 ? 'naik' : 'turun'} ${Math.abs(Math.round(c))}%`);
const drillHref = (id: string) => `/kesehatan?drill=${id}`;
const orNull = (v: number | null, f: (n: number) => string) => (v === null ? null : f(v));

export interface MetricView {
  id: 'tokenPerItem' | 'tokenPerMilestone' | 'waitTime' | 'revisions' | 'backlogGrowth' | 'topAgent';
  label: string; value: string | null; smallBase?: string; sub?: string; previous?: string | null; change?: string;
  partial?: boolean; flagged?: boolean; threshold?: string; rule?: string; href: string; noneLabel?: string; 
}

type BatchM = KitHealth['metrics'][number] | undefined;
/** Revisi/melar: persen bila basis >= 5, selain itu jumlah item (kontrak health.ts). */
function shareView(m: BatchM) {
  const fmtN = (n: number) => (m!.base >= 5 ? `${n.toLocaleString('id-ID')}%` : `${n} item`);
  return { value: m && m.value !== null ? fmtN(m.value) : null, previous: m && m.previous !== null ? fmtN(m.previous) : undefined, change: change(m?.changePct ?? null), flagged: m?.flagged, partial: m?.partial, smallBase: m && m.value !== null && m.base < 5 ? `dari ${m.base} item` : undefined };
}

/** Enam angka urutan UX 6.3. Tanpa data (atau menunggu kh01b) = value null ("belum ada data"), bukan 0. */
export function buildMetrics(kh: KitHealth): MetricView[] {
  const item = kh.metrics.find((x) => x.id === 'tokensPerItem'), wait = kh.metrics.find((x) => x.id === 'ownerWaitMs'), mile = kh.metrics.find((x) => x.id === 'tokensPerMilestone'), rev = kh.metrics.find((x) => x.id === 'revisions'), grow = kh.metrics.find((x) => x.id === 'backlogGrowth'), top = kh.byAgent[0], agentSum = kh.byAgent.reduce((n, a) => n + a.tokens, 0);
  const itemSmall = item && item.base > 0 && item.base < 5 ? `dari ${item.base} item` : undefined;
  return [
    { id: 'tokenPerItem', label: 'Token per item selesai', value: orNull(item?.value ?? null, formatTokens), sub: item?.base ? `median dari ${item.base} item` : undefined,
      previous: orNull(item?.previous ?? null, formatTokens), change: change(item?.changePct ?? null), flagged: item?.flagged, threshold: '> 1,5× median lalu',
      smallBase: itemSmall, rule: 'Ditandai bila lebih dari 1,5× median periode sebelumnya, pada basis minimal 5 item', href: drillHref('tokensPerItem') },
    { id: 'tokenPerMilestone', label: 'Token per milestone', value: orNull(mile?.value ?? null, formatTokens), sub: mile?.base ? `rata-rata dari ${mile.base} milestone` : undefined, previous: mile?.previous != null ? formatTokens(mile.previous) : undefined, // tanpa pembanding = baris 'lalu' disembunyikan
      change: change(mile?.changePct ?? null), partial: mile?.partial, href: drillHref('tokensPerMilestone') },
    { id: 'waitTime', label: 'Waktu menunggu kamu', value: wait?.value ? formatDuration(wait.value) : null, noneLabel: wait?.value === 0 ? 'belum ada pertanyaan' : undefined, previous: orNull(wait?.previous ?? null, formatDuration),
      change: change(wait?.changePct ?? null), flagged: wait?.flagged, href: drillHref('waitMs'), rule: 'Total jeda antar sesi dalam satu run' },
    { id: 'revisions', label: 'Revisi berulang', ...shareView(rev), threshold: '> 20% item', href: drillHref('revisions') },
    { id: 'backlogGrowth', label: 'Backlog melar', ...shareView(grow), threshold: '> 25% item awal', href: drillHref('backlogGrowth') },
    { id: 'topAgent', label: 'Agent paling boros', value: top?.share != null ? `${top.agent} ${pct(top.share)}` : null,
      smallBase: top && top.share === null ? 'data masih sedikit' : undefined,
      sub: top?.share != null ? `${formatTokens(top.tokens)} dari ${formatTokens(agentSum)} token` : undefined, flagged: top?.flagged, threshold: '> 40% token',
      rule: 'Ditandai bila satu agent memakai lebih dari 40% token rentang ini', href: drillHref('agents') },
  ];
}

export const byAgentRows = (kh: KitHealth) => kh.byAgent.map((a) => ({
  id: a.agent, name: a.agent, value: formatTokens(a.tokens), share: a.share ?? 0, shareLabel: a.share === null ? '' : pct(a.share), flagged: a.flagged, href: drillHref('agents'),
}));

export const issueRows = (kh: KitHealth) => kh.issues.map((i, n) => ({ id: `${i.metric}${n}`, metric: i.metric, text: i.text, linkLabel: 'Lihat asalnya', href: i.link }));

/** Baris tabel item. Asal/milestone/judul belum ada di API (kh01b): kunci item jadi judul. */
export function itemRows(res: HealthItems, projectHref: (projectId: string) => string | null, f: Pick<Filters, 'origin' | 'query'>, projectName: (projectId: string) => string = (id) => id) {
  const q = f.query.trim().toLowerCase();
  const rows = res.items.map((i) => ({
    id: `${i.projectId}/${i.itemKey}`, title: i.itemKey, key: undefined, href: projectHref(i.projectId) ?? '#', project: projectName(i.projectId), milestone: null as string | null,
    agent: i.agents.join(', '), tokens: formatTokens(i.tokens) as string | null, retry: Math.max(0, i.attempts - 1), origin: 'awal' as const,
  })).filter((r) => (f.origin === 'semua' || r.origin === f.origin) && (!q || r.title.toLowerCase().includes(q)));
  // shortcut: saringan teks/asal hanya pada halaman ini; pindah ke server saat kh01b memberi asal item.
  return { rows, total: f.origin === 'semua' && !q ? res.total : rows.length };
}

/** Nilai baris drill per angka: waktu untuk waktu, token lainnya, hitungan untuk turns. */
export const drillValue = (metric: string, v: number) => (metric === 'waitMs' || metric === 'workMs' ? formatDuration(v) : metric === 'turns' ? String(v) : formatTokens(v));

/** Baris drill -> tautan ke run asal (2 langkah dari angka: angka -> daftar -> proyek/run, pesan lewat ?pesan=). href null = proyek run tak dikenal. */
export function drillLinks(metric: string, d: HealthDrill, projectOfRun: (runId: string) => string | null) {
  return d.rows.map((r, n) => {
    const p = projectOfRun(r.runId);
    const qs = r.messageId ? `?pesan=${encodeURIComponent(r.messageId)}` : r.itemKey ? `?item=${encodeURIComponent(r.itemKey)}` : '';
    return { id: `${r.runId}-${n}`, label: r.label, value: drillValue(metric, r.value), href: p ? `/proyek/${p}${qs}` : null };
  });
}

/** Garis token per milestone per jenis. shortcut: API belum memberi tanggal selesai, titik disebar rata menurut urutan di rentang; beri tanggal bila kontrak menambahnya. */
export function milestoneSeries(kh: KitHealth, from: number, to: number) {
  const kinds = new Map<string, KitHealth['tokensPerMilestone']>();
  for (const m of kh.tokensPerMilestone) kinds.set(m.kind.toLowerCase(), [...(kinds.get(m.kind.toLowerCase()) ?? []), m]);
  const n = kh.tokensPerMilestone.length; let i = 0;
  return [...kinds].map(([kind, ms]) => ({ kind, label: ms[0]!.kind, points: ms.map((m) => ({ id: m.milestoneId, date: from + ((to - from) * (++i)) / (n + 1), label: `${m.kind} ${m.milestoneId}`, value: m.tokens, valueLabel: formatTokens(m.tokens), href: drillHref('tokensPerMilestone') })) }));
}
