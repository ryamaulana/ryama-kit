// Meter energi satu run (F5): kumpulkan angka dari Store, hitung lewat formula.ts.
import { countTokens, type Meter } from '../contract/index.js';
import type { Store } from '../store/index.js';
import { energyOf, type Energy, type Thresholds } from './formula.js';

export type { Thresholds, Energy } from './formula.js';

/** Meter + porsi kerja ulang + jumlah item selesai run. Run tidak dikenal = tanpa_data dengan nol token. */
export function runEnergy(store: Store, runId: string, t: Thresholds = store.getEnergyThresholds()): Energy {
  const a = store.runArchive(runId);
  if (!a) return energyOf({ cacheRead: 0, sessionTokens: 0, agentTokens: 0, itemsDone: 0, itemTokens: 0, reworkTokens: 0 }, t);
  const perItem: Record<string, number> = {};
  for (const x of a.activities) if (x.itemKey) perItem[x.itemKey] = (perItem[x.itemKey] ?? 0) + countTokens(x.tokens);
  // Item selesai milik run ini: selesai lewat batch run, tercatat done di hasil batch, atau dikerjakan agent di run ini.
  const batchIds = new Set(a.batches.map((b) => b.id));
  const inRun = new Set([...a.batches.flatMap((b) => b.result?.done ?? []), ...Object.keys(perItem)]);
  const done = a.items.filter((i) => i.status === 'done' && ((i.doneBatchId && batchIds.has(i.doneBatchId)) || inRun.has(i.itemKey)));
  const rework = new Set(a.items.filter((i) => i.origin === 'perbaikan' || i.fixOf).map((i) => i.itemKey));
  const sum = (xs: number[]) => xs.reduce((s, n) => s + n, 0);
  return energyOf({
    cacheRead: sum(a.sessions.map((s) => s.tokens.cacheRead)),
    sessionTokens: sum(a.sessions.map((s) => countTokens(s.tokens))),
    agentTokens: sum(a.activities.map((x) => countTokens(x.tokens))),
    itemsDone: done.length,
    itemTokens: sum(Object.values(perItem)),
    reworkTokens: sum(Object.entries(perItem).filter(([k]) => rework.has(k)).map(([, n]) => n)),
  }, t);
}

/** Meter gedung untuk satu run (kontrak `Meter`). */
export const meterOf = (store: Store, runId: string, t?: Thresholds): Meter => runEnergy(store, runId, t).meter;
