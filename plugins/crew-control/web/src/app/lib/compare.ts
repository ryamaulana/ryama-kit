import type { RunComparison, RunStats, RunV2 } from '../../../../src/contract/runs.js';
import { countTokens } from '../../../../src/contract/common.js';
import { formatDuration, formatTokens } from './format.js';

// Tipe tampilan disalin struktural (lib murni tidak menarik .tsx ke tes).
export type CompareRun = { title: string; project: string[]; team: string; command: string; model: string; date: string; dateFull?: string };
export type CompareMetric = { id: string; label: string; note?: string; a: string | null; b: string | null; diff: string | null; total?: boolean };

/** a dan b dari URL; valid hanya bila keduanya ada dan beda (jumlah run bukan 2 = tidak valid). */
export function parseCompareIds(search: string): { a: string; b: string } | null {
  const p = new URLSearchParams(search);
  const a = p.get('a')?.trim(), b = p.get('b')?.trim();
  return a && b && a !== b ? { a, b } : null;
}

type Fmt = (n: number) => string;
/** Selisih B - A: "+124 rb (+43%)"; persen dibuang bila A = 0. Tanpa warna baik/buruk. */
export function diffText(a: number | null, b: number | null, fmt: Fmt, withPercent = true): string | null {
  if (a === null || b === null) return null;
  const d = b - a;
  if (d === 0) return '0';
  const sign = d > 0 ? '+' : '-';
  const pct = withPercent && a !== 0 ? ` (${sign}${Math.round(Math.abs(d / a) * 100)}%)` : '';
  return `${sign}${fmt(Math.abs(d))}${pct}`;
}

const row = (id: string, label: string, a: number | null, b: number | null, fmt: Fmt, o: { note?: string; total?: boolean; percent?: boolean } = {}): CompareMetric => ({
  id, label, note: o.note, total: o.total,
  a: a === null ? null : fmt(a), b: b === null ? null : fmt(b), diff: diffText(a, b, fmt, o.percent !== false),
});

export function toMetrics(a: RunStats, b: RunStats): CompareMetric[] {
  const n: Fmt = (x) => String(x);
  return [
    row('input', 'Token masuk', a.tokens.input, b.tokens.input, formatTokens),
    row('output', 'Token keluar', a.tokens.output, b.tokens.output, formatTokens),
    row('cacheWrite', 'Cache tulis', a.tokens.cacheWrite, b.tokens.cacheWrite, formatTokens),
    row('cacheRead', 'Cache baca', a.tokens.cacheRead, b.tokens.cacheRead, formatTokens, { note: 'tidak masuk total', percent: false }),
    row('total', 'Token total', countTokens(a.tokens), countTokens(b.tokens), formatTokens, { total: true }),
    row('duration', 'Durasi', a.durationMs, b.durationMs, formatDuration, { percent: false }),
    row('items', 'Item selesai', a.itemsDone, b.itemsDone, n, { percent: false }),
    row('perItem', 'Token per item', a.tokensPerItem, b.tokensPerItem, formatTokens),
    row('wait', 'Menunggu kamu', a.ownerWaitMs, b.ownerWaitMs, formatDuration, { percent: false }),
    row('batches', 'Jumlah batch', a.batches, b.batches, n, { percent: false }),
  ];
}

/** Bidang kartu yang beda; hanya bila server menyatakan tidak sebanding. Kosong -> tampilkan peringatan generik tetap lewat `comparable`. */
export function differsOf(c: Pick<RunComparison, 'comparable' | 'reason'>): ('team' | 'command')[] {
  if (c.comparable) return [];
  const out: ('team' | 'command')[] = [];
  if (c.reason?.includes('tim')) out.push('team');
  if (c.reason?.includes('perintah')) out.push('command');
  return out.length ? out : ['team', 'command'];
}

const dayMonth = (iso: string) => new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });

/** Kartu run; team/command = nama tampilan (jatuh ke id bila nama tak diketahui). */
export function toCompareRun(r: RunV2, relPath: string | undefined, team: string, command: string): CompareRun {
  return {
    title: r.title || r.prompt, project: (relPath || r.projectName).split(/[\/]/).filter(Boolean),
    team, command, model: r.model ?? '—', date: dayMonth(r.startedAt), dateFull: new Date(r.startedAt).toLocaleString('id-ID'),
  };
}
