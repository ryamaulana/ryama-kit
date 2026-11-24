import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { keepPreviousData, useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type { z } from 'zod';
import type { RunListV2 } from '../../../../src/contract/runs.js';
import { HistoryView, type HistoryFilterId } from '../../ui/screens/HistoryView.js';
import { api } from '../api.js';
import { useProjects } from '../hooks/useProjects.js';
import { compareHref, historySearch, parseHistoryFilters, runsQuery, STATUS_CHOICES, toHistoryRow } from '../lib/history.js';

/** Riwayat (/riwayat): saringan di URL, kursor, hapus lewat modal, klik baris membuka run (UX T7, F12). */
export function HistoryContainer() {
  const { search } = useLocation();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const f = useMemo(() => parseHistoryFilters(search), [search]);
  const [selected, setSelected] = useState<string[]>([]);
  const board = useProjects().data;

  const runs = useInfiniteQuery({
    queryKey: ['history', f],
    initialPageParam: null as string | null,
    queryFn: ({ pageParam }) => api<z.infer<typeof RunListV2>>('GET', `/api/runs?${runsQuery(f, pageParam)}`),
    getNextPageParam: (last) => last.nextCursor,
    placeholderData: keepPreviousData,
  });
  // Tampilan tidak punya tombol "muat lagi": halaman berikut diambil lewat kursor sampai habis.
  useEffect(() => { if (runs.hasNextPage && !runs.isFetchingNextPage && !runs.isError) void runs.fetchNextPage(); }, [runs]);

  const del = useMutation({
    mutationFn: (id: string) => api('DELETE', `/api/runs/${encodeURIComponent(id)}`),
    onSettled: () => qc.invalidateQueries({ queryKey: ['history'] }),
  });

  const all = runs.data?.pages.flatMap((p) => p.runs) ?? [];
  const byId = new Map((board?.projects ?? []).map((p) => [p.id, p]));
  const rows = all.map((r) => toHistoryRow(r, byId.get(r.projectId)));
  const filtered = f.project !== 'semua' || f.status !== 'semua' || f.query.trim() !== '';
  const status = runs.isError && !runs.data ? 'error' : runs.isPending ? 'loading' : rows.length === 0 && !filtered ? 'empty' : 'ready';

  const setFilter = (id: HistoryFilterId, value: string) => {
    setSelected([]);
    navigate(`/riwayat${historySearch({ ...f, [id]: value })}`, { replace: true });
  };

  return (
    <HistoryView
      status={status}
      error={runs.isError ? `Riwayat tidak bisa dimuat. ${(runs.error as Error).message}` : undefined}
      onRetry={() => void runs.refetch()}
      runs={rows}
      total={filtered ? undefined : rows.length}
      filters={f}
      projectChoices={[{ id: 'semua', label: 'Semua proyek' }, ...(board?.projects ?? []).map((p) => ({ id: p.id, label: p.name }))]}
      statusChoices={STATUS_CHOICES}
      onFilterChange={setFilter}
      onClearFilters={() => { setSelected([]); navigate('/riwayat', { replace: true }); }}
      selected={selected}
      onSelectedChange={setSelected}
      onCompare={() => navigate(compareHref(selected, Object.fromEntries(all.map((r) => [r.id, r.startedAt]))))}
      onOpen={(run, e) => { e?.preventDefault(); navigate(run.href); }}
      onDelete={(id) => { setSelected((s) => s.filter((x) => x !== id)); del.mutate(id); }}
      newRunHref="/baru"
      onNewRun={(e) => { e.preventDefault(); navigate('/baru'); }}
    />
  );
}
