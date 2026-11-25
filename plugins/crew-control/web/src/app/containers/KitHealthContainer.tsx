import { useMemo } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import type { z } from 'zod';
import type { KitHealth, HealthItems, HealthDrill } from '../../../../src/contract/health.js';
import type { Config, RunList } from '../../../../src/contract/runs.js';
import { KitHealthView, type ItemSortKey } from '../../ui/screens/KitHealthView.js';
import { api } from '../api.js';
import { useProjects } from '../hooks/useProjects.js';
import { teamProblems } from '../lib/newRun.js';
import { RANGES, SORT_OF, apiQuery, buildMetrics, byAgentRows, drillLinks, issueRows, itemRows, milestoneSeries, parseFilters, withParams } from '../lib/kitHealth.js';

const DAY = 86_400_000;
const fmt = (ms: number) => new Date(ms).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });

/** Kesehatan kit (/kesehatan): saringan di URL, angka dan masalah bertaut ke asalnya (UX 6.3, F9). */
export function KitHealthContainer() {
  const { search } = useLocation();
  const navigate = useNavigate();
  const f = useMemo(() => parseFilters(search), [search]);
  const now = useMemo(() => Math.ceil(Date.now() / 60_000) * 60_000, // ke atas: data yang baru masuk tetap masuk rentang
     [f.project, f.team, f.range]); // eslint-disable-line react-hooks/exhaustive-deps
  const qs = apiQuery(f, now);
  const keep = { placeholderData: keepPreviousData };

  const health = useQuery({ queryKey: ['kh', qs], queryFn: () => api<z.infer<typeof KitHealth>>('GET', `/api/kit-health?${qs}`), ...keep });
  const sortKey = f.sort in SORT_OF ? SORT_OF[f.sort as keyof typeof SORT_OF] : 'tokens';
  const iq = apiQuery(f, now, { sort: sortKey, dir: f.dir, page: String(f.page) });
  const items = useQuery({ queryKey: ['kh-items', iq], queryFn: () => api<z.infer<typeof HealthItems>>('GET', `/api/kit-health/items?${iq}`), ...keep });
  const drill = useQuery({ queryKey: ['kh-drill', f.drill, qs], enabled: !!f.drill, queryFn: () => api<z.infer<typeof HealthDrill>>('GET', `/api/kit-health/drill/${encodeURIComponent(f.drill!)}?${qs}`) });
  const runs = useQuery({ queryKey: ['runs'], enabled: !!f.drill, queryFn: () => api<z.infer<typeof RunList>>('GET', '/api/runs') });
  const cfg = useQuery({ queryKey: ['config'], queryFn: () => api<z.infer<typeof Config>>('GET', '/api/config') });
  const board = useProjects().data;

  const go = (patch: Parameters<typeof withParams>[1]) => navigate(`/kesehatan${withParams(search, patch)}`, { replace: true });
  const projectHref = (id: string) => (board?.projects.some((p) => p.id === id) ? `/proyek/${id}` : null);
  const projectOfRun = (runId: string) => {
    const path = runs.data?.runs.find((r) => r.id === runId)?.project;
    return board?.projects.find((p) => p.path === path)?.id ?? null;
  };

  const kh = health.data;
  const empty = !!kh && kh.metrics.every((m) => m.value === null) && kh.byAgent.length === 0;
  const to = now, from = now - Number(f.range) * DAY, prev = from - Number(f.range) * DAY;
  const table = items.data ? itemRows(items.data, (id) => projectHref(id) ?? `/proyek/${id}`, f, (id) => board?.projects.find((p) => p.id === id)?.name ?? 'proyek tidak dikenal') : { rows: [], total: 0 };

  return (
    <>
      {f.drill && (
        <section aria-labelledby="kh-drill" className="kh-drill">
          <h2 id="kh-drill">Asal angka</h2>
          {drill.isPending ? <p role="status">Memuat…</p>
            : drill.isError ? <p role="alert">Tidak bisa memuat daftar. {(drill.error as Error).message} <button type="button" onClick={() => drill.refetch()}>Coba lagi</button></p>
            : drill.data.rows.length === 0 ? <p>belum ada data</p>
            : <ol>{drillLinks(f.drill, drill.data, projectOfRun).map((r) => (
                <li key={r.id}>{r.href ? <Link to={r.href}>{r.label}</Link> : r.label}{' '}<span>{r.value}</span></li>))}</ol>}
          <Link to={`/kesehatan${withParams(search, { drill: null })}`}>Tutup daftar</Link>
        </section>
      )}
      <KitHealthView
        status={!kh || health.isFetching && health.isPlaceholderData ? 'loading' : empty ? 'empty' : 'ready'}
        error={health.isError ? `Angka tidak bisa dimuat. ${(health.error as Error).message}` : teamProblems(cfg.data?.teams ?? [])}
        onRetry={() => void health.refetch()}
        rangeLabel={`${fmt(from)} – ${fmt(to)}`} compareLabel={`dibanding ${fmt(prev)} – ${fmt(from)}`}
        filters={[
          { id: 'project', title: 'Proyek', value: f.project, choices: [{ id: 'semua', label: 'Semua proyek' }, ...(board?.projects ?? []).map((p) => ({ id: p.id, label: p.name }))] },
          { id: 'team', title: 'Tim', value: f.team, choices: [{ id: 'semua', label: 'Semua tim' }, ...(cfg.data?.teams ?? []).filter((t) => t.valid).map((t) => ({ id: t.id, label: t.name }))] },
          { id: 'range', title: 'Rentang', value: f.range, choices: RANGES.map((r) => ({ id: r.id, label: r.label })) },
        ]}
        onFilterChange={(id, v) => go({ [({ project: 'proyek', team: 'tim', range: 'rentang' } as const)[id]]: v })}
        metrics={kh ? buildMetrics(kh) : buildMetrics({ metrics: [], byAgent: [] } as unknown as z.infer<typeof KitHealth>)}
        issues={kh ? issueRows(kh) : []}
        // shortcut: garis token per milestone kosong sampai kh01b mengisi tanggal milestone.
        chart={{ series: kh ? milestoneSeries(kh, from, to) : [], kind: f.kind, onKindChange: (k) => go({ jenis: k }), start: prev, split: from, end: to, startLabel: fmt(prev), splitLabel: fmt(from), endLabel: fmt(to) }}
        byAgent={kh ? byAgentRows(kh) : []}
        waitByProject={(kh?.waitByProject ?? []).map((w) => ({ id: w.projectId, name: board?.projects.find((p) => p.id === w.projectId)?.name ?? w.projectId, value: `${Math.round(w.waitMs / 60_000)} mnt`, href: '/kesehatan?drill=waitMs' }))}
        revisionsByAgent={(kh?.revisionsByAgent ?? []).map((r) => ({ id: r.agent, name: r.agent, value: `${r.revisions} item`, href: '/kesehatan?drill=revisions' }))}
        items={{ rows: table.rows, total: table.total, page: f.page, pageSize: 50, sort: { key: f.sort as ItemSortKey, dir: f.dir }, origin: f.origin as 'semua', query: f.query }}
        onSort={(k) => go({ urut: k, arah: f.sort === k && f.dir === 'desc' ? 'asc' : 'desc' })}
        onPage={(p) => go({ hal: p })}
        onOriginChange={(o) => go({ asal: o })}
        onQueryChange={(q) => go({ cari: q })}
        onOpen={(href, e) => { e.preventDefault(); navigate(href); }}
      />
    </>
  );
}
