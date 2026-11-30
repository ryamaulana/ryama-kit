// Meter energi satu run (F5): kumpulkan angka dari Store, hitung lewat formula.ts.
import fs from 'node:fs';
import path from 'node:path';
import { countTokens, type Meter } from '../contract/index.js';
import type { Store } from '../store/index.js';
import { energyOf, type Energy, type Thresholds } from './formula.js';

export type { Thresholds, Energy } from './formula.js';

// shortcut: path tetap sama dengan backlogCfg.file di server.ts; jadikan parameter bila berkas backlog bisa diatur per proyek.
const BACKLOG_FILE = path.join('docs', 'backlog.json');
interface BacklogItem { id: string; status: string; origin?: string; fixOf?: string }
const cache = new Map<string, { mtimeMs: number; items: BacklogItem[] }>();

/** Item docs/backlog.json proyek, di-cache per mtime (Kota memanggil ini tiap gedung). Tidak ada atau rusak = []. */
function backlogItems(projectDir: string): BacklogItem[] {
  const file = path.resolve(projectDir, BACKLOG_FILE);
  try {
    const mtimeMs = fs.statSync(file).mtimeMs;
    const hit = cache.get(file);
    if (hit && hit.mtimeMs === mtimeMs) return hit.items;
    const j = JSON.parse(fs.readFileSync(file, 'utf8')) as { items?: unknown };
    const items = (Array.isArray(j.items) ? j.items : []).filter((i): i is BacklogItem =>
      !!i && typeof i === 'object' && typeof (i as BacklogItem).id === 'string' && typeof (i as BacklogItem).status === 'string');
    cache.set(file, { mtimeMs, items });
    return items;
  } catch { return []; }
}

type Archive = NonNullable<ReturnType<Store['runArchive']>>;

/** Item selesai dan item kerja ulang milik satu run (dipakai meter dan laporan per fase, satu aturan).
 *  Selesai di run ini: selesai lewat batch run, tercatat done di hasil batch, atau dikerjakan agent di run ini.
 *  Sumber status: tabel items (jalur batch) digabung docs/backlog.json proyek (sesi terminal dan Mulai baru tidak mengisi tabel). */
export function runItems(store: Store, a: Archive): { done: Set<string>; rework: Set<string> } {
  const batchIds = new Set(a.batches.map((b) => b.id));
  const inRun = new Set([...a.batches.flatMap((b) => b.result?.done ?? []), ...a.activities.flatMap((x) => (x.itemKey ? [x.itemKey] : []))]);
  const projectDir = (a.projectId ? store.getProject(a.projectId)?.path : undefined) ?? a.run.project;
  const fromBacklog = backlogItems(projectDir).filter((i) => inRun.has(i.id));
  const done = new Set([
    ...a.items.filter((i) => i.status === 'done' && ((i.doneBatchId && batchIds.has(i.doneBatchId)) || inRun.has(i.itemKey))).map((i) => i.itemKey),
    ...fromBacklog.filter((i) => i.status === 'done').map((i) => i.id),
  ]);
  const rework = new Set([
    ...a.items.filter((i) => i.origin === 'perbaikan' || i.fixOf).map((i) => i.itemKey),
    ...fromBacklog.filter((i) => i.origin === 'perbaikan' || i.fixOf).map((i) => i.id),
  ]);
  return { done, rework };
}

/** Meter + porsi kerja ulang + jumlah item selesai run. Run tidak dikenal = tanpa_data dengan nol token. */
export function runEnergy(store: Store, runId: string, t: Thresholds = store.getEnergyThresholds()): Energy {
  const a = store.runArchive(runId);
  if (!a) return energyOf({ cacheRead: 0, sessionTokens: 0, agentTokens: 0, itemsDone: 0, itemTokens: 0, reworkTokens: 0 }, t);
  const perItem: Record<string, number> = {};
  for (const x of a.activities) if (x.itemKey) perItem[x.itemKey] = (perItem[x.itemKey] ?? 0) + countTokens(x.tokens);
  const { done, rework } = runItems(store, a);
  const sum = (xs: number[]) => xs.reduce((s, n) => s + n, 0);
  return energyOf({
    cacheRead: sum(a.sessions.map((s) => s.tokens.cacheRead)),
    sessionTokens: sum(a.sessions.map((s) => countTokens(s.tokens))),
    agentTokens: sum(a.activities.map((x) => countTokens(x.tokens))),
    itemsDone: done.size,
    itemTokens: sum(Object.values(perItem)),
    reworkTokens: sum(Object.entries(perItem).filter(([k]) => rework.has(k)).map(([, n]) => n)),
  }, t);
}

/** Meter gedung untuk satu run (kontrak `Meter`). */
export const meterOf = (store: Store, runId: string, t?: Thresholds): Meter => runEnergy(store, runId, t).meter;
