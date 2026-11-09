// Pratinjau Kesehatan kit dengan data contoh (bukan API). keadaan: (kosong) lengkap | sebagian | kosong | memuat | galat | kecil
// Angka diturunkan dari baris contoh supaya cocok satu sama lain (dashboard-design: known totals):
// 64 item selesai, 9 punya retry/perbaikan (14%), 12 ditambah ke 39 item awal (31%), median token per item dihitung dari baris.
import { useMemo, useState } from 'react';
import { KitHealthView, type HealthItemRow, type HealthMetric, type HealthIssue, type ItemSortKey, type HealthItemsTable, type CountRow, type ShareRow } from '../screens/KitHealthView.js';
import type { ChartSeries } from '../health/TokenChart.js';

const rb = (n: number) => `${(n / 1000).toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} rb`;
const day = (s: string) => new Date(`${s}T12:00:00`).getTime();

const PROJECTS = ['toconnect', 'crew-control', 'absensi-cabang', 'katalog-toko'];
const MILESTONES: Record<string, string[]> = { toconnect: ['UI', 'API'], 'crew-control': ['UI', 'Fondasi'], 'absensi-cabang': ['UI', 'API'], 'katalog-toko': ['API'] };
const AGENTS = ['be', 'fe', 'ui-designer', 'qa', 'be', 'fe', 'be', 'ui-critic'];
const TITLES = ['Endpoint rekap absensi', 'Halaman daftar cabang', 'Unduhan CSV rekap', 'Saringan tanggal', 'Tes alur masuk', 'Kartu pertanyaan Chat',
  'Migrasi tabel item', 'Galat 409 run sibuk', 'Peta jalur paralel', 'Ringkasan token per run', 'Pencarian katalog', 'Halaman produk',
  'Validasi folder kerja', 'Notifikasi limit', 'Laporan cyber', 'Tabel riwayat run'];

function makeRows(): HealthItemRow[] {
  const rows: HealthItemRow[] = [];
  let seed = 7;
  const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  for (let i = 0; i < 64; i++) {
    const project = PROJECTS[i % 4]!;
    const ms = MILESTONES[project]!;
    const tokens = Math.round((22000 + rnd() * 70000 + (i % 7 === 0 ? 60000 : 0)) / 100) * 100;
    const origin = i < 12 ? 'ditambah' : i < 15 ? 'perbaikan' : 'awal';
    rows.push({
      id: `r${i}`, title: TITLES[i % TITLES.length]!, key: `${project.slice(0, 2)}${String(i + 1).padStart(2, '0')}`,
      href: `/proyek/${project}`, project, milestone: i % 11 === 5 ? null : ms[i % ms.length]!, agent: AGENTS[i % AGENTS.length]!,
      tokens: rb(tokens), retry: i >= 15 && i < 21 ? 1 + (i % 2) : 0, origin, _t: tokens,
    } as HealthItemRow & { _t: number });
  }
  return rows;
}
const ROWS = makeRows() as (HealthItemRow & { _t: number })[];
const sortedT = ROWS.map((r) => r._t).sort((a, b) => a - b);
const MEDIAN = (sortedT[31]! + sortedT[32]!) / 2;
const PREV_MEDIAN = 36800;
const RATIO = MEDIAN / PREV_MEDIAN;
const REVISED = ROWS.filter((r) => r.retry > 0 || r.origin === 'perbaikan').length; // 9
const ADDED = ROWS.filter((r) => r.origin === 'ditambah').length; // 12

const series: ChartSeries[] = [
  { kind: 'ui', label: 'UI', points: [
    { id: 'u1', date: day('2026-09-14'), label: 'UI · toconnect, 14 Sep', value: 498000, valueLabel: '498 rb', href: '/proyek/toconnect/review' },
    { id: 'u2', date: day('2026-09-29'), label: 'UI · katalog-toko, 29 Sep', value: 582000, valueLabel: '582 rb', href: '/proyek/katalog-toko/review' },
    { id: 'u3', date: day('2026-10-16'), label: 'UI · absensi-cabang, 16 Okt', value: 571000, valueLabel: '571 rb', href: '/proyek/absensi-cabang/review' },
    { id: 'u4', date: day('2026-10-27'), label: 'UI · crew-control, 27 Okt', value: 604000, valueLabel: '604 rb', partial: true, href: '/proyek/crew-control/review' },
    { id: 'u5', date: day('2026-11-06'), label: 'UI · toconnect, 6 Nov', value: 661000, valueLabel: '661 rb', href: '/proyek/toconnect/review' },
  ] },
  { kind: 'api', label: 'API', points: [
    { id: 'a1', date: day('2026-09-18'), label: 'API · toconnect, 18 Sep', value: 402000, valueLabel: '402 rb', href: '/proyek/toconnect/review' },
    { id: 'a2', date: day('2026-10-08'), label: 'API · absensi-cabang, 8 Okt', value: 455000, valueLabel: '455 rb', href: '/proyek/absensi-cabang/review' },
    { id: 'a3', date: day('2026-10-22'), label: 'API · katalog-toko, 22 Okt', value: 438000, valueLabel: '438 rb', href: '/proyek/katalog-toko/review' },
    { id: 'a4', date: day('2026-11-03'), label: 'API · toconnect, 3 Nov', value: 512000, valueLabel: '512 rb', href: '/proyek/toconnect/review' },
  ] },
  { kind: 'fondasi', label: 'Fondasi', points: [
    { id: 'f1', date: day('2026-09-12'), label: 'Fondasi · crew-control, 12 Sep', value: 288000, valueLabel: '288 rb', href: '/proyek/crew-control/review' },
    { id: 'f2', date: day('2026-10-25'), label: 'Fondasi · crew-control, 25 Okt', value: 341000, valueLabel: '341 rb', href: '/proyek/crew-control/review' },
  ] },
];
const SUMMARY: Record<string, string> = {
  ui: 'Rata-rata UI 612 rb, periode lalu 540 rb', api: 'Rata-rata API 468 rb, periode lalu 402 rb', fondasi: 'Rata-rata Fondasi 341 rb, periode lalu 288 rb',
};

// 3 590 rb token di rentang ini: 1 580 + 826 + 503 + 287 + 215 + 179.
const byAgent: ShareRow[] = [
  { id: 'be', name: 'be', value: '1,58 jt', share: .44, shareLabel: '44%', flagged: true, href: '/kesehatan/agent/be' },
  { id: 'fe', name: 'fe', value: '826 rb', share: .23, shareLabel: '23%', href: '/kesehatan/agent/fe' },
  { id: 'uid', name: 'ui-designer', value: '503 rb', share: .14, shareLabel: '14%', href: '/kesehatan/agent/ui-designer' },
  { id: 'qa', name: 'qa', value: '287 rb', share: .08, shareLabel: '8%', href: '/kesehatan/agent/qa' },
  { id: 'uic', name: 'ui-critic', value: '215 rb', share: .06, shareLabel: '6%', href: '/kesehatan/agent/ui-critic' },
  { id: 'ork', name: 'orkestrator', value: '179 rb', share: .05, shareLabel: '5%', href: '/kesehatan/agent/orkestrator' },
];
// 34 pertanyaan: 14 + 11 + 6 + 3.
const waitByProject: CountRow[] = [
  { id: 'tc', name: 'toconnect', value: '18 mnt', base: 'median dari 14 pertanyaan', href: '/kesehatan/menunggu/toconnect' },
  { id: 'ab', name: 'absensi-cabang', value: '11 mnt', base: 'median dari 6 pertanyaan', href: '/kesehatan/menunggu/absensi-cabang' },
  { id: 'cc', name: 'crew-control', value: '9 mnt', base: 'median dari 11 pertanyaan', href: '/kesehatan/menunggu/crew-control' },
  { id: 'kt', name: 'katalog-toko', value: '7 mnt', base: 'dari 3 pertanyaan', href: '/kesehatan/menunggu/katalog-toko' },
];
function revisionsByAgent(): CountRow[] {
  const m = new Map<string, number>();
  ROWS.forEach((r) => { if (r.retry > 0 || r.origin === 'perbaikan') m.set(r.agent, (m.get(r.agent) ?? 0) + 1); });
  return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([a, n]) => ({
    id: a, name: a, value: `${n} item`, base: `dari ${ROWS.filter((r) => r.agent === a).length} item`, href: `/kesehatan/revisi/${a}`,
  }));
}

function metrics(keadaan: string): HealthMetric[] {
  const small = keadaan === 'kecil';
  const partialSlot = keadaan === 'sebagian';
  return [
    { id: 'tokenPerItem', label: 'Token per item selesai', value: rb(MEDIAN), sub: 'median dari 64 item', previous: rb(PREV_MEDIAN),
      change: `naik ${Math.round((RATIO - 1) * 100)}%`, flagged: RATIO > 1.5, threshold: `${RATIO.toLocaleString('id-ID', { maximumFractionDigits: 2 })}× median lalu`,
      rule: 'Ditandai bila lebih dari 1,5× median periode sebelumnya, pada basis minimal 5 item', href: '/kesehatan/drill/token-item',
      ...(small ? { smallBase: 'dari 3 item', flagged: false } : {}) },
    partialSlot
      ? { id: 'tokenPerMilestone', label: 'Token per milestone UI', value: null, href: '/kesehatan/drill/token-milestone' }
      : { id: 'tokenPerMilestone', label: 'Token per milestone UI', value: '612 rb', sub: 'rata-rata 3 milestone', previous: '540 rb', change: 'naik 13%', partial: true,
        rule: 'Sebagian: token batch sebelum 20 Okt belum tercatat per item', href: '/kesehatan/drill/token-milestone' },
    { id: 'waitTime', label: 'Waktu menunggu kamu', value: '6 j 40 mnt', sub: 'median 12 mnt per pertanyaan', previous: '8 j 5 mnt', change: 'turun 18%',
      rule: 'Ditandai bila median per pertanyaan lebih dari 30 menit', href: '/kesehatan/drill/menunggu' },
    { id: 'revisions', label: 'Revisi berulang', value: `${Math.round((REVISED / 64) * 100)}%`, sub: `${REVISED} dari 64 item`, previous: '18%', change: 'turun 4 poin',
      rule: 'Item dengan item perbaikan atau retry. Ditandai bila lebih dari 20%', href: '/kesehatan/drill/revisi',
      ...(small ? { smallBase: 'dari 3 item' } : {}) },
    partialSlot
      ? { id: 'backlogGrowth', label: 'Backlog melar', value: null, href: '/kesehatan/drill/melar' }
      : { id: 'backlogGrowth', label: 'Backlog melar', value: `${Math.round((ADDED / 39) * 100)}%`, sub: `${ADDED} ditambah, 39 item awal`, previous: '22%', change: 'naik 9 poin',
        flagged: !small, threshold: '> 25% item awal', rule: 'Item yang ditambah setelah milestone mulai. Ditandai bila lebih dari 25%', href: '/kesehatan/drill/melar',
        ...(small ? { smallBase: 'dari 2 milestone' } : {}) },
    { id: 'topAgent', label: 'Agent paling boros', value: 'be 44%', sub: '1,58 jt dari 3,59 jt token', previous: 'be 35%', change: 'naik 9 poin',
      flagged: !small, threshold: '> 40% token', rule: 'Ditandai bila satu agent memakai lebih dari 40% token rentang ini', href: '/kesehatan/drill/agent' },
  ];
}
function issues(keadaan: string): HealthIssue[] {
  if (keadaan === 'kecil') return [];
  const list: HealthIssue[] = [
    { id: 'i1', metric: 'Token per item selesai', text: `Median ${rb(MEDIAN)}, periode lalu ${rb(PREV_MEDIAN)}`, linkLabel: '10 item termahal', href: '/kesehatan/drill/token-item' },
    { id: 'i2', metric: 'Backlog melar', text: `${ADDED} item ditambah ke 39 item awal`, linkLabel: 'Item tambahan per milestone', href: '/kesehatan/drill/melar' },
    { id: 'i3', metric: 'Agent paling boros', text: 'be memakai 44% token rentang ini', linkLabel: 'Run termahal be', href: '/kesehatan/drill/agent' },
  ];
  return keadaan === 'sebagian' ? list.filter((i) => i.id !== 'i2') : list;
}

const VAL: Record<ItemSortKey, (r: HealthItemRow & { _t: number }) => string | number> = {
  title: (r) => r.title, project: (r) => r.project, milestone: (r) => r.milestone ?? '', agent: (r) => r.agent, tokens: (r) => r._t, retry: (r) => r.retry, origin: (r) => r.origin,
};

export function HealthDemo({ keadaan }: { keadaan: string }) {
  const [filters, setFilters] = useState({ project: 'semua', team: 'fullstack', range: '30' });
  const [kind, setKind] = useState('ui');
  const [sort, setSort] = useState<HealthItemsTable['sort']>({ key: 'tokens', dir: 'desc' });
  const [page, setPage] = useState(1);
  const [origin, setOrigin] = useState<HealthItemsTable['origin']>('semua');
  const [query, setQuery] = useState('');
  const [error, setError] = useState(keadaan === 'galat' ? 'Angka tidak bisa dimuat ulang. Ini data pukul 10.48.' : null);
  const [why, setWhy] = useState('');
  const empty = keadaan === 'kosong';
  const small = keadaan === 'kecil';

  const filtered = useMemo(() => {
    if (empty) return [];
    const q = query.trim().toLowerCase();
    let rows = ROWS.filter((r) => (origin === 'semua' || r.origin === origin) && (!q || r.title.toLowerCase().includes(q) || (r.key ?? '').includes(q)));
    if (small) rows = rows.filter((r) => r.project === 'katalog-toko').slice(0, 3);
    const f = VAL[sort.key];
    return [...rows].sort((a, b) => { const x = f(a), y = f(b); const c = x < y ? -1 : x > y ? 1 : 0; return sort.dir === 'asc' ? c : -c; });
  }, [empty, small, query, origin, sort]);

  const none = (m: HealthMetric): HealthMetric => ({ id: m.id, label: m.label, value: null, href: m.href });
  return (
    <KitHealthView
      status={empty ? 'empty' : keadaan === 'memuat' ? 'loading' : 'ready'}
      error={error}
      onRetry={() => { setError(null); setWhy('Angka dimuat ulang.'); }}
      rangeLabel={filters.range === '7' ? '2 Nov – 8 Nov' : filters.range === '90' ? '11 Agu – 8 Nov' : '10 Okt – 8 Nov'}
      compareLabel={filters.range === '30' ? 'dibanding 10 Sep – 9 Okt' : 'dibanding periode sebelumnya'}
      sampleLabel="Data contoh"
      filters={[
        { id: 'project', title: 'Proyek', value: small ? 'katalog-toko' : filters.project, choices: [{ id: 'semua', label: 'Semua proyek' }, ...PROJECTS.map((p) => ({ id: p, label: p }))] },
        { id: 'team', title: 'Tim', value: filters.team, choices: [{ id: 'fullstack', label: 'Tim Fullstack', description: 'Tim bawaan kit' }] },
        { id: 'range', title: 'Rentang', value: filters.range, choices: [
          { id: '7', label: '7 hari terakhir' }, { id: '30', label: '30 hari terakhir' }, { id: '90', label: '90 hari terakhir' }] },
      ]}
      onFilterChange={(id, v) => { setFilters((f) => ({ ...f, [id]: v })); setPage(1); setWhy('Saringan diganti.'); }}
      metrics={empty ? metrics('').map(none) : metrics(keadaan)}
      issues={issues(keadaan)}
      chart={{
        series: keadaan === 'sebagian' ? [] : series, kind, onKindChange: setKind,
        start: day('2026-09-10'), split: day('2026-10-10'), end: day('2026-11-08'),
        startLabel: '10 Sep', splitLabel: '10 Okt', endLabel: '8 Nov', previousLabel: 'Periode sebelumnya', currentLabel: '30 hari terakhir',
        summary: SUMMARY[kind],
      }}
      byAgent={empty ? [] : byAgent}
      waitByProject={empty ? [] : small ? waitByProject.slice(3) : waitByProject}
      revisionsByAgent={empty ? [] : revisionsByAgent()}
      items={{ rows: filtered.slice((page - 1) * 50, page * 50), total: filtered.length, page, pageSize: 50, sort, origin, query }}
      onSort={(key) => { setSort((s) => ({ key, dir: s.key === key && s.dir === 'desc' ? 'asc' : 'desc' })); setPage(1); }}
      onPage={setPage}
      onOriginChange={(o) => { setOrigin(o); setPage(1); }}
      onQueryChange={(q) => { setQuery(q); setPage(1); }}
      onOpen={(href, e) => { e.preventDefault(); setWhy(`Membuka ${href}`); }}
      announce={why}
    />
  );
}
