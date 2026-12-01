// GET /api/buildings/:id (UX 6.2): ringkasan + lantai + run + fase berjalan + antrean + tombol Mulai/Hapus dengan alasan. Hanya baca Store.
import { TERMINAL_STATUSES, type Building, type Run, type RunBrief } from '../contract/index.js';
import { effectiveBatchSize } from '../board.js';
import { nextFor } from '../commands/index.js';
import type { ProjectRow, Store } from '../store/index.js';
import type { TeamCatalog } from '../teams/catalog.js';
import { list as listWaiting } from '../waiting/index.js';
import { floorsOf, lobbyOf } from './floors.js';
import { displayNames } from './naming.js';
import { summarize } from './summary.js';

export interface BuildingDeps { store: Store; catalog: TeamCatalog; maxRuns: number; defaultBatchSize?: number }

export const brief = (store: Store, r: Run): RunBrief => ({
  id: r.id, status: r.status, origin: store.runMeta(r.id)?.origin ?? r.origin, sessionId: r.sessionId, startedAt: r.startedAt,
  endedAt: r.endedAt, tokens: r.tokens, resumeCommand: r.sessionId ? `claude --resume ${r.sessionId}` : null,
});

export function buildingView({ store, catalog, maxRuns, defaultBatchSize = 5 }: BuildingDeps, p: ProjectRow, now: Date): Building {
  const kind = store.projectCity(p.id)?.kind ?? 'lobi';
  const team = kind === 'lobi' ? null : (p.teamId ? catalog.get(p.teamId) : null) ?? catalog.get('fullstack') ?? catalog.list().map((t) => catalog.get(t.id)).find((t) => t?.valid) ?? null;
  const shown = store.listProjects().filter((x) => !store.projectCity(x.id)?.hiddenAt);
  const w = listWaiting(store, p.id).items; // urut dari yang tertua = item teratas di laci
  const runs = store.listRuns(p.path, 50).filter((r) => (store.runMeta(r.id)?.projectId ?? p.id) === p.id);
  const active = runs.filter((r) => !TERMINAL_STATUSES.includes(r.status));
  const current = active[0] ?? runs[0] ?? null;
  const floors = floorsOf({ store, projectId: p.id, team, runs, waitingFloors: w.map((i) => i.floor) }, kind === 'lobi');
  const lobi = lobbyOf(team).id;
  const summary = summarize(store, p, displayNames(shown).get(p.id) ?? p.name, { count: w.length, oldest: w[0]?.createdAt ?? null }, now);

  const ms = store.listMilestones(p.id), items = store.listItems(p.id);
  const open = ms.find((m) => m.status === 'running');
  const wave = open?.runId ? Math.max(0, ...store.listBatches(open.runId).filter((b) => b.milestoneId === open.id).map((b) => b.number)) || null : null;
  const phase = open ? {
    name: open.name, kind: open.kind, wave, total: items.filter((i) => i.milestoneId === open.id).length,
    done: items.filter((i) => i.milestoneId === open.id && i.status === 'done').length,
  } : null;

  const all = store.listQueuedRuns(), mine = all.find((q) => q.projectId === p.id);
  const queued = mine ? { id: mine.id, position: all.indexOf(mine) + 1, running: store.listActiveRuns().filter((a) => a.origin !== 'desktop').length, max: maxRuns } : null;
  const canStart = active.length ? { ok: false, reason: 'Gedung ini sedang menjalankan run.' } : queued ? { ok: false, reason: 'Gedung ini sudah mengantre.' } : { ok: true, reason: null };
  const canDelete = active.length ? { ok: false, reason: 'Gedung masih punya run aktif.' } : { ok: true, reason: null };
  const failed = floors.filter((f) => f.status === 'gagal').at(-1), working = floors.filter((f) => f.status === 'bekerja').at(-1);
  const firstFloor = floors.find((f) => f.agent === w[0]?.floor)?.agent ?? failed?.agent ?? working?.agent ?? lobi;
  const key = (id: string | null) => ms.find((m) => m.id === id)?.backlogKey ?? '';

  return {
    ...summary, floors, run: current ? brief(store, current) : null, phase, queued,
    commandDraft: nextFor({ template: catalog.backlogTemplate(team?.id ?? null), batchSize: effectiveBatchSize(store, defaultBatchSize, p), milestones: ms.map((m) => ({ id: m.backlogKey })), items: items.map((i) => ({ status: i.status, milestone: key(i.milestoneId) })) }),
    canStart, canDelete, firstFloor,
  };
}
