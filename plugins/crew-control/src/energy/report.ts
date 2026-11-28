// Laporan energi satu gedung (F5): meter run, perbandingan, per fase, per lantai. Rumus di formula.ts/meter.ts; angka fase dari backlog laporan.
import { countTokens, type EnergyReport, type Run, type RunBrief } from '../contract/index.js';
import type { Store } from '../store/index.js';
import { statusOf } from './formula.js';
import { runEnergy } from './meter.js';
import type { LaporanResult } from './backlog-laporan.js';

export class ReportError extends Error { constructor(public status: number, public code: string, message: string) { super(message); } }

const brief = (r: Run): RunBrief => ({
  id: r.id, status: r.status, origin: r.origin, sessionId: r.sessionId, startedAt: r.startedAt, endedAt: r.endedAt,
  tokens: r.tokens, resumeCommand: r.sessionId ? `claude --resume ${r.sessionId}` : null,
});
const RANK = { tanpa_data: 0, hemat: 1, normal: 2, boros: 3 } as const;

export function report(store: Store, projectId: string, q: { run?: string; compare?: string }, backlog: LaporanResult): EnergyReport {
  const project = store.getProject(projectId);
  if (!project) throw new ReportError(404, 'not_found', 'Gedung tidak ditemukan.');
  const runs = store.listRuns(project.path, 1000);
  const pick = (id: string) => {
    const r = runs.find((x) => x.id === id);
    if (!r) throw new ReportError(404, 'not_found', 'Run tidak ditemukan.');
    return r;
  };
  // Bawaan: run berjalan, kalau tidak ada run terakhir (runs terurut terbaru dulu).
  const run = q.run ? pick(q.run) : runs.find((r) => r.status === 'running') ?? runs[0] ?? null;
  const cmp = q.compare ? pick(q.compare) : null;
  const t = store.getEnergyThresholds();
  const cur = run ? runEnergy(store, run.id, t) : null;
  const prev = cmp ? runEnergy(store, cmp.id, t) : null;
  const meter = cur?.meter ?? { status: 'tanpa_data' as const, cacheReadPerItem: null, orchestratorShare: null, totalTokens: 0 };
  const num = (v: number | null | undefined, p: number | null | undefined, threshold: number | null) => ({ value: v ?? null, prev: p ?? null, threshold, gsd: null });

  const arc = run ? store.runArchive(run.id) : undefined;
  const phases: EnergyReport['phases'] = [];
  const byAgent = new Map<string, Map<string, number>>(); // fase -> agent -> token
  if (backlog.hasBacklog && arc) {
    const { laporan } = backlog;
    const tok = new Map<string, number>(), cache = new Map<string, number>(), rework = new Map<string, number>();
    const reworkKeys = new Set(arc.items.filter((i) => i.origin === 'perbaikan' || i.fixOf).map((i) => i.itemKey));
    // Item selesai milik run ini per fase (aturan sama dengan meter.ts runEnergy).
    const batchIds = new Set(arc.batches.map((b) => b.id));
    const inRun = new Set([...arc.batches.flatMap((b) => b.result?.done ?? []), ...arc.activities.flatMap((a) => (a.itemKey ? [a.itemKey] : []))]);
    const doneIn = new Map<string, number>();
    for (const i of arc.items) {
      const ph = laporan.itemPhase[i.itemKey];
      if (ph && i.status === 'done' && ((i.doneBatchId && batchIds.has(i.doneBatchId)) || inRun.has(i.itemKey))) doneIn.set(ph, (doneIn.get(ph) ?? 0) + 1);
    }
    for (const a of arc.activities) {
      const ph = a.itemKey ? laporan.itemPhase[a.itemKey] : undefined;
      if (!ph) continue;
      tok.set(ph, (tok.get(ph) ?? 0) + countTokens(a.tokens));
      cache.set(ph, (cache.get(ph) ?? 0) + a.tokens.cacheRead);
      if (a.itemKey && reworkKeys.has(a.itemKey)) rework.set(ph, (rework.get(ph) ?? 0) + countTokens(a.tokens));
      const m = byAgent.get(ph) ?? new Map<string, number>();
      m.set(a.agent, (m.get(a.agent) ?? 0) + countTokens(a.tokens));
      byAgent.set(ph, m);
    }
    for (const f of laporan.fase) {
      if (!tok.has(f.fase)) continue;
      const n = doneIn.get(f.fase) ?? 0, tokens = tok.get(f.fase)!;
      phases.push({
        phaseId: f.fase, name: laporan.names[f.fase] ?? f.fase, tokens,
        cacheReadPerItem: n > 0 ? cache.get(f.fase)! / n : null,
        status: n > 0 ? statusOf(cache.get(f.fase)!, n, t.cacheReadPerItem) : 'tanpa_data',
        orchestratorShare: null, reworkShare: tokens > 0 ? ((rework.get(f.fase) ?? 0) * 100) / tokens : null,
        items: f.item, durationMs: f.total, avgPerItemMs: f.rata, parallel: f.par > 0 ? f.par : null, added: f.tambahan, retried: f.ulang,
      });
    }
  }
  // Lantai untuk fase terboros (status terburuk, lalu token terbesar) = fase terpilih bawaan.
  const top = [...phases].sort((a, b) => RANK[b.status] - RANK[a.status] || b.tokens - a.tokens)[0];
  const rows = top ? [...byAgent.get(top.phaseId)!].map(([agent, tokens]) => ({ agent, tokens, share: top.tokens ? (tokens * 100) / top.tokens : 0, top: false }))
    .sort((a, b) => b.tokens - a.tokens || a.agent.localeCompare(b.agent)) : [];
  if (rows[0]) rows[0].top = true;

  return {
    run: run ? brief(run) : null, compareRun: cmp ? brief(cmp) : null, runs: runs.map(brief), hasBacklog: backlog.hasBacklog, meter,
    numbers: {
      cacheReadPerItem: num(meter.cacheReadPerItem, prev?.meter.cacheReadPerItem, t.cacheReadPerItem),
      orchestratorShare: num(meter.orchestratorShare, prev?.meter.orchestratorShare, t.orchestratorShare),
      reworkShare: num(cur?.reworkShare, prev?.reworkShare, null),
      totalTokens: num(meter.totalTokens, prev?.meter.totalTokens, null),
    },
    phases, floors: top ? { phaseId: top.phaseId, rows } : null,
    sessions: arc ? arc.sessions.map((s) => ({ id: s.id, tokens: countTokens(s.tokens) })) : [],
  };
}
