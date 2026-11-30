// Laporan energi satu gedung (F5): meter run, perbandingan, per fase, lantai per fase. Rumus di formula.ts/meter.ts; angka fase dari backlog laporan.
import { countTokens, type EnergyReport, type Run, type RunBrief } from '../contract/index.js';
import type { Store } from '../store/index.js';
import { statusOf } from './formula.js';
import { runEnergy, runItems } from './meter.js';
import type { LaporanResult } from './backlog-laporan.js';

export class ReportError extends Error { constructor(public status: number, public code: string, message: string) { super(message); } }

const brief = (r: Run): RunBrief => ({
  id: r.id, status: r.status, origin: r.origin, sessionId: r.sessionId, startedAt: r.startedAt, endedAt: r.endedAt,
  tokens: r.tokens, resumeCommand: r.sessionId ? `claude --resume ${r.sessionId}` : null,
});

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
  // Bawaan pembanding: run sebelum run terpilih (runs terurut terbaru dulu); run tertua tanpa pembanding.
  const cmp = q.compare ? pick(q.compare) : run ? runs[runs.indexOf(run) + 1] ?? null : null;
  const t = store.getEnergyThresholds();
  const cur = run ? runEnergy(store, run.id, t) : null;
  const prev = cmp ? runEnergy(store, cmp.id, t) : null;
  const meter = cur?.meter ?? { status: 'tanpa_data' as const, cacheReadPerItem: null, orchestratorShare: null, totalTokens: 0 };
  const num = (v: number | null | undefined, p: number | null | undefined, threshold: number | null) => ({ value: v ?? null, prev: p ?? null, threshold, gsd: null });

  const arc = run ? store.runArchive(run.id) : undefined;
  const phases: EnergyReport['phases'] = [];
  const floors: EnergyReport['floors'] = [];
  // Fase dari laporan backlog; tanpa run tetap tampil dengan token 0 (tanpa_data).
  if (backlog.hasBacklog) {
    const { laporan } = backlog;
    const tok = new Map<string, number>(), cache = new Map<string, number>(), rework = new Map<string, number>();
    const byAgent = new Map<string, Map<string, number>>(); // fase -> agent -> token
    const doneIn = new Map<string, number>();
    if (arc) {
      // Item selesai dan kerja ulang: aturan dan sumber sama dengan meter (tabel items + docs/backlog.json).
      const { done, rework: reworkKeys } = runItems(store, arc);
      for (const k of done) { const ph = laporan.itemPhase[k]; if (ph) doneIn.set(ph, (doneIn.get(ph) ?? 0) + 1); }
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
    }
    for (const f of laporan.fase) {
      const n = doneIn.get(f.fase) ?? 0, tokens = tok.get(f.fase) ?? 0, c = cache.get(f.fase) ?? 0;
      phases.push({
        phaseId: f.fase, name: laporan.names[f.fase] ?? f.fase, tokens,
        cacheReadPerItem: n > 0 ? c / n : null,
        status: n > 0 ? statusOf(c, n, t.cacheReadPerItem) : 'tanpa_data',
        orchestratorShare: null, reworkShare: tokens > 0 ? ((rework.get(f.fase) ?? 0) * 100) / tokens : null,
        items: f.item, durationMs: f.total, avgPerItemMs: f.rata, parallel: f.par > 0 ? f.par : null, added: f.tambahan, retried: f.ulang,
      });
      const rows = [...(byAgent.get(f.fase) ?? [])].map(([agent, n]) => ({ agent, tokens: n, share: tokens ? (n * 100) / tokens : 0, top: false }))
        .sort((a, b) => b.tokens - a.tokens || a.agent.localeCompare(b.agent));
      if (rows[0]) rows[0].top = true;
      floors.push({ phaseId: f.fase, rows });
    }
  }

  return {
    run: run ? brief(run) : null, compareRun: cmp ? brief(cmp) : null, runs: runs.map(brief), hasBacklog: backlog.hasBacklog, meter,
    numbers: {
      cacheReadPerItem: num(meter.cacheReadPerItem, prev?.meter.cacheReadPerItem, t.cacheReadPerItem),
      orchestratorShare: num(meter.orchestratorShare, prev?.meter.orchestratorShare, t.orchestratorShare),
      reworkShare: num(cur?.reworkShare, prev?.reworkShare, null),
      totalTokens: num(meter.totalTokens, prev?.meter.totalTokens, null),
    },
    phases, floors,
    sessions: arc ? arc.sessions.map((s) => ({ id: s.id, tokens: countTokens(s.tokens) })) : [],
  };
}
