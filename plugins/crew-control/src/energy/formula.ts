// Rumus energi (ARCHITECTURE 5), murni: satu tempat untuk meter gedung dan laporan fase.
import { WASTE_FACTOR, type Meter } from '../contract/index.js';

export interface Thresholds { cacheReadPerItem: number; orchestratorShare: number }
export interface EnergyInput {
  cacheRead: number;      // jumlah cacheRead semua sesi run
  sessionTokens: number;  // countTokens semua sesi run
  agentTokens: number;    // countTokens semua agent_activity run
  itemsDone: number;      // item selesai di run ini
  itemTokens: number;     // token semua item run
  reworkTokens: number;   // token item perbaikan run
}
export interface Energy { meter: Meter; reworkShare: number | null; itemsDone: number }

type Status = Meter['status'];
const RANK: Record<Status, number> = { tanpa_data: 0, hemat: 1, normal: 2, boros: 3 };
const W10 = Math.round(WASTE_FACTOR * 10); // 12: banding num*10 <= 12*t*den, supaya tepat 1,2x tidak tergelincir galat pecahan

/** Status rasio num/den terhadap ambang: <= ambang hemat, <= 1,2x normal, di atasnya boros. */
export function statusOf(num: number, den: number, threshold: number): Status {
  if (num <= threshold * den) return 'hemat';
  return num * 10 <= W10 * threshold * den ? 'normal' : 'boros';
}

export const worst = (...s: Status[]): Status => s.reduce((a, b) => (RANK[b] > RANK[a] ? b : a), 'tanpa_data');

export function energyOf(x: EnergyInput, t: Thresholds): Energy {
  const orchestrator = Math.max(0, x.sessionTokens - x.agentTokens);
  const orchestratorShare = x.sessionTokens > 0 ? (orchestrator * 100) / x.sessionTokens : null;
  const reworkShare = x.itemTokens > 0 ? (x.reworkTokens * 100) / x.itemTokens : null;
  const base = { orchestratorShare, totalTokens: x.sessionTokens };
  if (x.itemsDone <= 0) return { meter: { status: 'tanpa_data', cacheReadPerItem: null, ...base }, reworkShare, itemsDone: 0 };
  const status = worst(
    statusOf(x.cacheRead, x.itemsDone, t.cacheReadPerItem),
    x.sessionTokens > 0 ? statusOf(orchestrator * 100, x.sessionTokens, t.orchestratorShare) : 'tanpa_data',
  );
  return { meter: { status, cacheReadPerItem: x.cacheRead / x.itemsDone, ...base }, reworkShare, itemsDone: x.itemsDone };
}
