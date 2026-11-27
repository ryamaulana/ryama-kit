// Ringkasan kota (UX 6.1): totals + BuildingSummary per gedung. Hanya baca Store; plot diberikan sekali bila belum ada.
import { INACTIVE_DAYS, TERMINAL_STATUSES, type BuildingSummary, type City, type Run } from '../contract/index.js';
import { runEnergy } from '../energy/index.js';
import type { ProjectRow, Store } from '../store/index.js';
import { list as listWaiting } from '../waiting/index.js';
import { displayNames } from './naming.js';

const DAY = 86_400_000;
const isActive = (r: Run) => !TERMINAL_STATUSES.includes(r.status);

export function summarize(store: Store, p: ProjectRow, displayName: string, waiting: { count: number; oldest: string | null }, now: Date): BuildingSummary {
  const city = store.projectCity(p.id);
  const runs = store.listRuns(p.path, 50).filter((r) => (store.runMeta(r.id)?.projectId ?? p.id) === p.id);
  const active = runs.filter(isActive);
  const current = active[0] ?? runs[0] ?? null; // berjalan, kalau tidak ada yang terakhir
  const working = new Set<string>();
  let failed = false;
  for (const r of active) for (const a of store.listActivities(r.id)) if (a.status === 'running') working.add(a.agent);
  if (current) {
    const last = new Map<string, string>(); // status aktivitas terakhir per agent pada run ini
    for (const a of [...store.listActivities(current.id)].sort((x, y) => x.startedAt.localeCompare(y.startedAt))) last.set(a.agent, a.status);
    failed = [...last.values()].includes('failed');
  }
  // Orkestrator (lobi) bekerja bila run berjalan tetapi tidak ada subagent yang bekerja.
  const workingFloors = working.size || (active.some((r) => r.status === 'running') ? 1 : 0);
  const stale = !p.lastActivityAt || now.getTime() - Date.parse(p.lastActivityAt) >= INACTIVE_DAYS * DAY;
  const light = active.length ? (workingFloors > 0 ? 'aktif' : 'diam') : stale ? 'mati' : 'diam';
  return {
    id: p.id, name: p.name, displayName, path: p.path, kind: city?.kind ?? 'lobi', plot: store.assignPlot(p.id) ?? null, light,
    waiting: waiting.count, oldestWaitingAt: waiting.oldest, failed, gap: store.listRunGaps(p.id).length > 0, workingFloors,
    meter: runEnergy(store, current?.id ?? '').meter, runStatus: current?.status ?? null, lastActivityAt: p.lastActivityAt,
  };
}

export function cityView(store: Store, now: Date = new Date()): City {
  const shown = store.listProjects().filter((p) => !store.projectCity(p.id)?.hiddenAt);
  const names = displayNames(shown);
  const w = listWaiting(store);
  const per = new Map<string, { count: number; oldest: string | null }>();
  for (const it of w.items) {
    const c = per.get(it.buildingId) ?? { count: 0, oldest: null };
    c.count++; if (!c.oldest || it.createdAt < c.oldest) c.oldest = it.createdAt;
    per.set(it.buildingId, c);
  }
  const buildings = shown.map((p) => summarize(store, p, names.get(p.id)!, per.get(p.id) ?? { count: 0, oldest: null }, now));
  const oldest = w.items.map((i) => i.createdAt).sort()[0] ?? null;
  const plots = store.listProjects().map((p) => store.projectCity(p.id)?.plot ?? 0);
  return {
    totals: {
      waiting: w.items.length, oldestWaitingAt: oldest, working: buildings.filter((b) => b.workingFloors > 0).length,
      wasteful: buildings.filter((b) => b.meter.status === 'boros').length, queued: store.listQueuedRuns().length, expired: w.expired.length,
    },
    buildings, plotCount: Math.max(0, ...plots), generatedAt: now.toISOString(),
  };
}
