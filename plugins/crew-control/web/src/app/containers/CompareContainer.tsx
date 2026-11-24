import { useLocation, useNavigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import type { z } from 'zod';
import type { RunComparison, RunListV2, RunV2 } from '../../../../src/contract/runs.js';
import type { TeamSummary } from '../../../../src/contract/teams.js';
import { PageHead } from '../../ui/screens/AppShell.js';
import { CompareView } from '../../ui/screens/CompareView.js';
import { api } from '../api.js';
import { useProjects } from '../hooks/useProjects.js';
import { differsOf, parseCompareIds, toCompareRun, toMetrics } from '../lib/compare.js';

/** Cari run lewat daftar berhalaman (GET /api/runs tidak punya saringan id). */
async function findRuns(ids: string[]): Promise<RunV2[]> {
  const found = new Map<string, RunV2>();
  let cursor: string | null = null;
  do {
    const page: z.infer<typeof RunListV2> = await api('GET', `/api/runs?limit=100${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`);
    page.runs.forEach((r) => ids.includes(r.id) && found.set(r.id, r));
    cursor = found.size === ids.length ? null : page.nextCursor;
  } while (cursor);
  return ids.flatMap((i) => found.get(i) ?? []);
}

/** Banding dua run (/riwayat/banding?a=&b=, UX T7, F12): GET /api/compare + kartu A/B. */
export function CompareContainer() {
  const { search } = useLocation();
  const navigate = useNavigate();
  const ids = parseCompareIds(search);
  const board = useProjects().data;
  const back = { backHref: '/riwayat', onBack: (e: { preventDefault(): void }) => { e.preventDefault(); navigate('/riwayat'); } };

  const q = useQuery({
    queryKey: ['compare', ids?.a, ids?.b],
    enabled: !!ids,
    retry: false,
    queryFn: async () => {
      const cmp = await api<RunComparison>('GET', `/api/compare?a=${encodeURIComponent(ids!.a)}&b=${encodeURIComponent(ids!.b)}`);
      const runs = await findRuns([ids!.a, ids!.b]);
      const teams = new Map<string, TeamSummary>();
      for (const t of new Set(runs.flatMap((r) => (r.teamId ? [r.teamId] : [])))) {
        try { teams.set(t, await api<TeamSummary>('GET', `/api/teams/${encodeURIComponent(t)}`)); } catch { /* nama jatuh ke id */ }
      }
      return { cmp, runs, teams };
    },
  });

  if (!ids) return <CompareView status="invalid" metrics={[]} {...back} />;
  if (q.isPending) return <><PageHead title="Banding dua run" /><p role="status">Memuat banding…</p></>;
  if (q.isError) {
    return (
      <><PageHead title="Banding dua run" />
        <div role="alert"><p>{q.error.message}</p>
          <button type="button" className="btn" onClick={() => void q.refetch()}>Coba lagi</button>{' '}
          <a href="/riwayat" onClick={(e) => { e.preventDefault(); navigate('/riwayat'); }}>Ke Riwayat</a></div></>
    );
  }
  const { cmp, runs, teams } = q.data;
  const card = (id: string) => {
    const r = runs.find((x) => x.id === id);
    if (!r) return undefined;
    const team = r.teamId ? teams.get(r.teamId) : undefined;
    const rel = board?.projects.find((p) => p.id === r.projectId)?.relPath;
    return toCompareRun(r, rel, team?.name ?? r.teamId ?? '—', team?.commands.find((c) => c.id === r.commandId)?.label ?? r.commandId ?? '—');
  };
  return <CompareView status="ready" a={card(ids.a)} b={card(ids.b)} metrics={toMetrics(cmp.a, cmp.b)} differs={differsOf(cmp)} {...back} />;
}
