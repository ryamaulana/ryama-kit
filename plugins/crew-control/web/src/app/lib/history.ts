import type { RunV2 } from '../../../../src/contract/runs.js';
import type { RunStatus } from '../../../../src/contract/common.js';
import { countTokens } from '../../../../src/contract/common.js';
import { runTitle } from './runTitle.js';
import { formatDuration, formatNumber, formatTokens } from './format.js';

// Tipe tampilan disalin struktural (lib murni tidak menarik .tsx ke tes).
export type RunStatusKind = 'done' | 'stopped' | 'failed' | 'disconnected' | 'review' | 'limit' | 'paused' | 'running' | 'waiting';
export type HistoryRow = {
  id: string; title: string; project: string[]; status: RunStatusKind; model: string;
  milestone: { name: string; done: number; total: number } | null;
  tokens: string; tokensExact?: string; duration: string; started: string; startedFull?: string; href: string;
};
export type HistoryFilters = { project: string; status: string; query: string };

/** Status API -> status tampilan. Run selesai (done) tidak pernah menjadi 'running'. */
export const KIND: Record<RunStatus, RunStatusKind> = {
  running: 'running', needs_owner: 'waiting', paused: 'paused', limit_paused: 'limit', ready_review: 'review',
  stopped: 'stopped', failed: 'failed', done: 'done', disconnected: 'disconnected',
};
const LABEL: Record<RunStatus, string> = {
  done: 'Selesai', running: 'Jalan', needs_owner: 'Butuh kamu', ready_review: 'Siap review', paused: 'Dijeda',
  limit_paused: 'Jeda limit', stopped: 'Dihentikan', failed: 'Gagal', disconnected: 'Terputus',
};
export const STATUS_CHOICES: { id: string; label: string }[] = [
  { id: 'semua', label: 'Semua status' },
  ...(Object.keys(LABEL) as RunStatus[]).map((s) => ({ id: s, label: LABEL[s] })),
];

/** Saringan dari URL; status tak dikenal jatuh ke "semua". */
export function parseHistoryFilters(search: string): HistoryFilters {
  const p = new URLSearchParams(search);
  const status = p.get('status') ?? 'semua';
  return { project: p.get('proyek') || 'semua', status: STATUS_CHOICES.some((c) => c.id === status) ? status : 'semua', query: p.get('q') ?? '' };
}

/** URL saringan; nilai bawaan dibuang agar URL bersih. */
export function historySearch(f: HistoryFilters): string {
  const p = new URLSearchParams();
  if (f.project !== 'semua') p.set('proyek', f.project);
  if (f.status !== 'semua') p.set('status', f.status);
  if (f.query.trim()) p.set('q', f.query);
  const s = p.toString();
  return s ? `?${s}` : '';
}

/** Query GET /api/runs; kursor dari halaman sebelumnya. */
export function runsQuery(f: HistoryFilters, cursor?: string | null): string {
  const p = new URLSearchParams({ limit: '100' });
  if (f.project !== 'semua') p.set('project', f.project);
  if (f.status !== 'semua') p.set('status', f.status);
  if (f.query.trim()) p.set('q', f.query.trim());
  if (cursor) p.set('cursor', cursor);
  return p.toString();
}

/** Tujuan baris: run TERAKHIR proyek yang berstatus Selesai membuka Layar proyek (bisa dilanjut), selain itu run lama baca saja. */
export function runHref(run: Pick<RunV2, 'id' | 'status' | 'projectId'>, latestRunId: string | null | undefined): string {
  return run.status === 'done' && run.id === latestRunId ? `/proyek/${run.projectId}` : `/riwayat/${run.id}`;
}

const dayMonth = (iso: string) => new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });

export function toHistoryRow(run: RunV2, project: { relPath: string; latestRunId: string | null } | undefined): HistoryRow {
  const total = run.tokens ? countTokens(run.tokens) : null;
  return {
    id: run.id, title: runTitle(run), status: KIND[run.status],
    project: (project?.relPath || run.projectName).split(/[\\/]/).filter(Boolean),
    model: run.model ?? '—',
    milestone: run.milestone ? { name: run.milestone.name, done: run.milestone.done, total: run.milestone.total } : null,
    tokens: total === null ? '—' : formatTokens(total), tokensExact: total === null ? undefined : formatNumber(total),
    duration: run.durationMs === null ? '—' : formatDuration(run.durationMs),
    started: dayMonth(run.startedAt), startedFull: new Date(run.startedAt).toLocaleString('id-ID'),
    href: runHref(run, project?.latestRunId),
  };
}

/** /riwayat/banding?a=&b=; A = run yang lebih lama. Jumlah bukan 2 tetap dikirim apa adanya (layar Banding menjawabnya). */
export function compareHref(ids: string[], startedAt: Record<string, string>): string {
  const [a, b] = [...ids].sort((x, y) => (startedAt[x] ?? '').localeCompare(startedAt[y] ?? ''));
  const p = new URLSearchParams();
  if (a) p.set('a', a);
  if (b) p.set('b', b);
  const s = p.toString();
  return `/riwayat/banding${s ? `?${s}` : ''}`;
}
