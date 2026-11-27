// Query tabel kota (ARCHITECTURE 5): petak gedung, penghuni, tamu, data bolong, antre run.
import type { DatabaseSync } from 'node:sqlite';
import type { GuestVisitRow, ProjectCity, ResidentRow, RunGapRow, RunQueueRow } from './types.js';

type R = Record<string, any>;

export function selectCity(db: DatabaseSync, id: string): ProjectCity | undefined {
  const r = db.prepare('SELECT kind, plot, hidden_at FROM projects WHERE id = ?').get(id) as R | undefined;
  return r && { kind: r.kind, plot: r.plot, hiddenAt: r.hidden_at };
}

/** Nomor petak bebas terkecil (mulai 1), sekali diberikan tetap; undefined bila gedung tidak ada. */
export function assignPlot(db: DatabaseSync, id: string): number | undefined {
  const cur = selectCity(db, id);
  if (!cur) return undefined;
  if (cur.plot !== null) return cur.plot;
  const used = (db.prepare('SELECT plot FROM projects WHERE plot IS NOT NULL ORDER BY plot').all() as R[]).map((r) => r.plot as number);
  let n = 1;
  for (const u of used) { if (u !== n) break; n++; }
  db.prepare('UPDATE projects SET plot = ? WHERE id = ?').run(n, id);
  return n;
}

export const hideProject = (db: DatabaseSync, id: string, at: string): void => { db.prepare('UPDATE projects SET hidden_at = ? WHERE id = ?').run(at, id); };
export const unhideProject = (db: DatabaseSync, id: string): void => { db.prepare('UPDATE projects SET hidden_at = NULL WHERE id = ?').run(id); };
/** Naik ke fullstack saja; tidak pernah turun lagi. */
export const markFullstack = (db: DatabaseSync, id: string): void => { db.prepare("UPDATE projects SET kind = 'fullstack' WHERE id = ?").run(id); };

export function addResidentLoad(db: DatabaseSync, projectId: string, agent: string, skill: string, at: string): void {
  db.prepare(
    `INSERT INTO residents (project_id, agent, skill, load_count, last_loaded_at) VALUES (?, ?, ?, 1, ?)
     ON CONFLICT(project_id, agent, skill) DO UPDATE SET load_count = load_count + 1, last_loaded_at = excluded.last_loaded_at`,
  ).run(projectId, agent, skill, at);
}
export const selectResidents = (db: DatabaseSync, projectId: string): ResidentRow[] =>
  (db.prepare('SELECT * FROM residents WHERE project_id = ? ORDER BY agent, skill').all(projectId) as R[])
    .map((r) => ({ projectId: r.project_id, agent: r.agent, skill: r.skill, loadCount: r.load_count, lastLoadedAt: r.last_loaded_at }));

export function startVisit(db: DatabaseSync, v: Omit<GuestVisitRow, 'endedAt'>): void {
  db.prepare('INSERT INTO guest_visits (id, project_id, activity_id, agent, skill, started_at) VALUES (?,?,?,?,?,?)')
    .run(v.id, v.projectId, v.activityId, v.agent, v.skill, v.startedAt);
}
/** Mengisi ended_at hanya bila masih terbuka; true bila ada baris yang ditutup. */
export const endVisit = (db: DatabaseSync, id: string, at: string): boolean =>
  Number(db.prepare('UPDATE guest_visits SET ended_at = ? WHERE id = ? AND ended_at IS NULL').run(at, id).changes) > 0;
export const selectVisits = (db: DatabaseSync, projectId: string, openOnly: boolean): GuestVisitRow[] =>
  (db.prepare(`SELECT * FROM guest_visits WHERE project_id = ? ${openOnly ? 'AND ended_at IS NULL' : ''} ORDER BY started_at, rowid`).all(projectId) as R[])
    .map((r) => ({ id: r.id, projectId: r.project_id, activityId: r.activity_id, agent: r.agent, skill: r.skill, startedAt: r.started_at, endedAt: r.ended_at }));

export const insertGap = (db: DatabaseSync, g: RunGapRow): void => {
  db.prepare('INSERT INTO run_gaps (id, project_id, run_id, from_at, to_at) VALUES (?,?,?,?,?)').run(g.id, g.projectId, g.runId, g.fromAt, g.toAt);
};
export const selectGaps = (db: DatabaseSync, projectId: string): RunGapRow[] =>
  (db.prepare('SELECT * FROM run_gaps WHERE project_id = ? ORDER BY from_at, rowid').all(projectId) as R[])
    .map((r) => ({ id: r.id, projectId: r.project_id, runId: r.run_id, fromAt: r.from_at, toAt: r.to_at }));

const queueRow = (r: R): RunQueueRow => ({ id: r.id, projectId: r.project_id, prompt: r.prompt, model: r.model, createdAt: r.created_at, startedRunId: r.started_run_id, cancelledAt: r.cancelled_at });
export const enqueue = (db: DatabaseSync, q: Pick<RunQueueRow, 'id' | 'projectId' | 'prompt' | 'model' | 'createdAt'>): void => {
  db.prepare('INSERT INTO run_queue (id, project_id, prompt, model, created_at) VALUES (?,?,?,?,?)').run(q.id, q.projectId, q.prompt, q.model, q.createdAt);
};
/** Antre menunggu (belum mulai, belum batal), FIFO: created_at lalu urutan sisip. */
export const selectWaiting = (db: DatabaseSync, projectId?: string): RunQueueRow[] =>
  (db.prepare(`SELECT * FROM run_queue WHERE started_run_id IS NULL AND cancelled_at IS NULL ${projectId ? 'AND project_id = ?' : ''} ORDER BY created_at, rowid`)
    .all(...(projectId ? [projectId] : [])) as R[]).map(queueRow);
export const markQueueStarted = (db: DatabaseSync, id: string, runId: string): boolean =>
  Number(db.prepare('UPDATE run_queue SET started_run_id = ? WHERE id = ? AND started_run_id IS NULL AND cancelled_at IS NULL').run(runId, id).changes) > 0;
export const cancelQueued = (db: DatabaseSync, id: string, at: string): boolean =>
  Number(db.prepare('UPDATE run_queue SET cancelled_at = ? WHERE id = ? AND started_run_id IS NULL AND cancelled_at IS NULL').run(at, id).changes) > 0;
