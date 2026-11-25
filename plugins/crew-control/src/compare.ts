// Riwayat (F12): baris daftar run dan banding dua run. Hanya baca dari Store.
import { countTokens, RunV2, type Run, type RunComparison, type RunStats, type Tokens } from './contract/index.js';
import { effectiveBatchSize } from './board.js';
import { projectId } from './projects.js';
import { addTokens, ownerWaitMs, ZERO } from './store/archive.js';
import type { Store } from './store/index.js';

/** Run tersimpan `running` tetapi sudah berakhir dianggap selesai. */
const shownStatus = (r: Run): Run['status'] => (r.status === 'running' && r.endedAt ? 'done' : r.status);
const sumSessions = (store: Store, runId: string): Tokens | null => {
  const s = store.listSessions(runId);
  return s.length ? s.reduce((t, x) => addTokens(t, x.tokens), ZERO) : null;
};

/** Satu baris Riwayat: Run + proyek, tim, judul, milestone n/N, nomor batch. `miles` menyimpan cache per proyek selama satu permintaan. */
export function runRow(store: Store, run: Run, defaultBatchSize: number, miles = new Map<string, ReturnType<Store['listMilestones']>>()): RunV2 {
  const meta = store.runMeta(run.id);
  const pid = meta?.projectId ?? projectId(run.project);
  if (!miles.has(pid)) miles.set(pid, store.listMilestones(pid));
  const ms = miles.get(pid)!.filter((m) => m.runId === run.id).pop();
  const total = (ms && store.listItems(pid).filter((i) => i.milestoneId === ms.id)) || [];
  const batches = store.listBatches(run.id);
  const extra = run as Run & { limitResetAt?: string | null };
  const merged: Record<string, unknown> = {
    ...run, status: shownStatus(run), origin: meta?.origin ?? run.origin, projectId: pid, teamId: meta?.teamId ?? null, commandId: meta?.commandId ?? null,
    title: meta?.title || run.prompt.slice(0, 80), batchSize: effectiveBatchSize(store, defaultBatchSize, store.getProject(pid)),
    tokens: run.tokens ?? sumSessions(store, run.id),
    milestone: ms ? { id: ms.id, name: ms.name, done: total.filter((i) => i.status === 'done').length, total: total.length || ms.initialItemCount } : null,
    batchNo: batches.length ? Math.max(...batches.map((b) => b.number)) : null, limitResetAt: extra.limitResetAt ?? null,
  };
  // RunV2 ketat: buang field lain yang ikut tersimpan di json run.
  return RunV2.parse(Object.fromEntries(Object.keys(RunV2.shape).map((k) => [k, merged[k]])));
}

function runStats(store: Store, runId: string): RunStats | undefined {
  const a = store.runArchive(runId);
  if (!a) return undefined;
  const tokens = a.sessions.length ? a.tokens.total : a.run.tokens ?? null;
  // Sama dengan kolom milestone n/N di Riwayat (runRow): item milestone run ini berstatus done. Tanpa milestone: dari hasil batch; tanpa keduanya: tak tercatat.
  const ms = a.milestones.filter((m) => m.runId === runId).pop();
  const batchIds = new Set(a.batches.map((b) => b.id));
  const fromBatches = new Set<string>([...a.batches.flatMap((b) => b.result?.done ?? []), ...a.items.filter((i) => i.doneBatchId && batchIds.has(i.doneBatchId)).map((i) => i.itemKey)]);
  const itemsDone = ms ? a.items.filter((i) => i.milestoneId === ms.id && i.status === 'done').length : a.batches.length ? fromBatches.size : null;
  return {
    runId, title: a.title || a.run.prompt.slice(0, 80), tokens, durationMs: a.durationMs, itemsDone,
    tokensPerItem: tokens && itemsDone ? Math.round(countTokens(tokens) / itemsDone) : null, ownerWaitMs: ownerWaitMs(a), batches: a.batches.length || null,
  };
}

/** undefined bila salah satu run tidak ada. Sebanding bila tim dan perintah sama. */
export function compareRuns(store: Store, aId: string, bId: string): RunComparison | undefined {
  const a = runStats(store, aId), b = runStats(store, bId);
  if (!a || !b) return undefined;
  const ma = store.runMeta(aId)!, mb = store.runMeta(bId)!;
  const why = [ma.teamId !== mb.teamId && 'tim', ma.commandId !== mb.commandId && 'perintah'].filter(Boolean);
  return { a, b, comparable: why.length === 0, reason: why.length ? `Beda ${why.join(' dan ')}: angka tidak setara.` : null };
}
