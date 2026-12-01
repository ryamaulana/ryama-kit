// GET /api/buildings/:id/detail (F8, UX 6.3). Hanya baca: Store + docs/backlog.json; angka token memakai rumus meter yang sama dengan laporan energi.
import fs from 'node:fs';
import path from 'node:path';
import type { BuildingDetail, RunBrief } from '../contract/index.js';
type EventLine = BuildingDetail['events'][number];
import { runEnergy } from '../energy/meter.js';
import type { ProjectRow } from '../store/index.js';
import { list as listWaiting } from '../waiting/index.js';
import { brief, buildingView, type BuildingDeps } from './building.js';

export class DetailError extends Error { constructor(public status: number, public code: string, message: string) { super(message); } }
export interface DetailQuery { run?: string; agent?: string; phase?: string }

interface BItem { id: string; status: string; milestone?: string; origin?: string; fixOf?: string }
type Backlog = { items: BItem[]; milestones: { id: string; name: string; kind: string }[] };
const COUNTED = (i: BItem) => i.status !== 'rejected' && i.status !== 'parked'; // sama dengan backlog.js
const INVOCATION_STATUS = { running: 'bekerja', done: 'selesai', failed: 'gagal' } as const;

function readBacklog(dir: string, file: string): { db: Backlog | null; error: BuildingDetail['backlogError'] } {
  const f = path.resolve(dir, file), rel = path.relative(path.resolve(dir), f);
  if (rel.startsWith('..') || path.isAbsolute(rel) || !fs.existsSync(f)) return { db: null, error: 'tidak_ada' };
  try {
    const j = JSON.parse(fs.readFileSync(f, 'utf8')) as Partial<Backlog>;
    const items = Array.isArray(j.items) ? j.items : [];
    const legacy = !Array.isArray(j.milestones) || j.milestones.length === 0;
    const milestones = legacy ? [{ id: 'backlog', name: 'Backlog', kind: 'Backlog' }] : j.milestones!;
    return { db: { items: items.map((i) => ({ ...i, milestone: legacy || !i.milestone ? milestones[0]!.id : i.milestone })), milestones }, error: null };
  } catch { return { db: null, error: 'rusak' }; }
}

export function detailView(deps: BuildingDeps & { backlogFile: string }, p: ProjectRow, q: DetailQuery, now: Date): BuildingDetail {
  const { store } = deps;
  const building = buildingView(deps, p, now);
  const mine = store.listRuns(p.path, 1000).filter((r) => (store.runMeta(r.id)?.projectId ?? p.id) === p.id); // terbaru dulu
  let run = building.run ? mine.find((r) => r.id === building.run!.id) ?? null : null;
  if (q.run) {
    run = mine.find((r) => r.id === q.run) ?? null;
    if (!run) throw new DetailError(404, 'not_found', 'Run tidak ditemukan.');
  }
  const { db, error } = readBacklog(p.path, deps.backlogFile);
  const items = db?.items.filter(COUNTED) ?? [];
  const t = store.getEnergyThresholds();
  const energy = run ? runEnergy(store, run.id, t) : null;
  const idx = run ? mine.findIndex((r) => r.id === run!.id) : -1;
  const prev = idx >= 0 && mine[idx + 1] ? runEnergy(store, mine[idx + 1]!.id, t).meter.totalTokens : null;
  const arc = run ? store.runArchive(run.id) : undefined;

  const visits = new Map(store.listGuestVisits(p.id).filter((v) => v.activityId).map((v) => [v.activityId!, v.skill]));
  const phaseOf = (key: string | null) => (key ? db?.items.find((i) => i.id === key)?.milestone : undefined);
  const invocations = (arc?.activities ?? [])
    .filter((a) => (!q.agent || a.agent === q.agent) && (!q.phase || phaseOf(a.itemKey) === q.phase))
    .sort((a, b) => Number(b.status === 'failed') - Number(a.status === 'failed') || b.startedAt.localeCompare(a.startedAt))
    .map((a) => ({
      id: a.id, agent: a.agent, skill: visits.get(a.id) ?? null, startedAt: a.startedAt, endedAt: a.endedAt,
      item: a.itemKey, model: a.modelUsed, tokens: a.tokens, toolCount: a.toolCount, status: INVOCATION_STATUS[a.status],
    }));

  const keyToId = new Map(store.listMilestones(p.id).map((m) => [m.backlogKey, m.id]));
  const batches = run ? store.listBatches(run.id) : [];
  const phases = db ? db.milestones.map((m) => {
    const mi = db.items.filter((i) => i.milestone === m.id && COUNTED(i));
    const wave = Math.max(0, ...batches.filter((b) => b.milestoneId === keyToId.get(m.id)).map((b) => b.number));
    return { id: m.id, name: m.name, kind: m.kind, done: mi.filter((i) => i.status === 'done').length, total: mi.length, wave: wave || null };
  }) : null;

  const events = (arc?.events ?? []).flatMap((e): EventLine[] => {
    if (e.type === 'status') return [{ at: e.at, agent: null, text: `Status ${e.data.from ?? '-'} -> ${e.data.to}${e.data.reason ? `: ${e.data.reason}` : ''}` }];
    if (e.type === 'activity') return [{ at: e.at, agent: e.data.agent, text: `${e.data.agent} ${e.data.status}${e.data.itemKey ? ` (${e.data.itemKey})` : ''}` }];
    if (e.type === 'batch') return [{ at: e.at, agent: null, text: `Gelombang ${e.data.number}${e.data.endedAt ? ' selesai' : ' mulai'}` }];
    if (e.type === 'milestone') return [{ at: e.at, agent: null, text: `Fase ${e.data.name}: ${e.data.status}` }];
    return [];
  }).slice(-50).reverse();

  const runs: RunBrief[] = mine.slice(0, 50).map((r) => brief(store, r));
  const other: RunBrief[] = mine.filter((r) => r.id !== run?.id && (store.runMeta(r.id)?.origin ?? r.origin) === 'desktop').slice(0, 50).map((r) => brief(store, r));
  const duration = run ? arc?.durationMs ?? (run.endedAt ? null : Math.max(0, now.getTime() - Date.parse(run.startedAt))) : null;

  return {
    building, runs, run: run ? brief(store, run) : null,
    numbers: {
      runTokens: energy?.meter.totalTokens ?? 0, cacheReadPerItem: energy?.meter.cacheReadPerItem ?? null,
      itemsDone: items.filter((i) => i.status === 'done').length, itemsTotal: items.length, durationMs: duration,
      reworkItems: items.filter((i) => i.origin === 'perbaikan' || i.fixOf).length,
      buildingTokens: mine.reduce((s, r) => s + runEnergy(store, r.id, t).meter.totalTokens, 0), prevRunTokens: prev,
    },
    waiting: listWaiting(store, p.id).items, phases, backlogError: error, invocations, events, otherSessions: other,
    gaps: store.listRunGaps(p.id).filter((g) => !g.runId || g.runId === run?.id).map(({ id, runId, fromAt, toAt }) => ({ id, runId, fromAt, toAt })),
  };
}
