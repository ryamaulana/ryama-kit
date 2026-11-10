// Review milestone (ARCHITECTURE 7.C langkah 2): item dari cermin, bukti dipindai saat itu, ringkasan batch, pembanding milestone accepted sejenis.
import { scan } from './evidence/index.js';
import type { Review } from './contract/index.js';
import type { Store } from './store/index.js';
import type { ItemRow, MilestoneRow } from './store/types.js';

export const itemInfo = (i: ItemRow) => ({ id: i.itemKey, title: i.title, status: i.status, agent: i.agent, origin: i.origin, fixOf: i.fixOf });
const total = (t: { input: number; output: number; cacheRead: number; cacheWrite: number }) => t.input + t.output + t.cacheRead + t.cacheWrite;
const span = (b: { startedAt: string; endedAt: string | null }) => (b.endedAt ? Math.max(0, Date.parse(b.endedAt) - Date.parse(b.startedAt)) : 0);

export function buildReview(store: Store, projectDir: string, ms: MilestoneRow, notesOf: Map<string, string[]>): Review {
  const project = store.getProject(ms.projectId);
  const rows = store.listItems(ms.projectId).filter((i) => i.milestoneId === ms.id && i.status !== 'rejected');
  const evidence = scan(projectDir, rows.map((i) => i.itemKey));
  const checkedAt = new Date().toISOString();
  for (const e of evidence) store.saveEvidence({ ...e, projectId: ms.projectId, checkedAt }); // dibutuhkan GET /api/evidence/:id/file
  // item perbaikan di depan, lalu urutan kemunculan
  const sorted = [...rows].sort((a, b) => Number(b.origin === 'perbaikan') - Number(a.origin === 'perbaikan') || a.firstSeenAt.localeCompare(b.firstSeenAt));
  const items = sorted.map((i) => {
    const ev = evidence.filter((e) => e.itemKey === i.itemKey);
    return { item: itemInfo(i), isFix: i.origin === 'perbaikan', notes: notesOf.get(i.itemKey) ?? [], evidence: ev, noEvidence: ev.length === 0 };
  });
  const batchesOf = (m: MilestoneRow) => (m.runId ? store.listBatches(m.runId).filter((b) => b.milestoneId === m.id) : []);
  const batches = batchesOf(ms);
  const keys = new Set(rows.map((i) => i.itemKey));
  const files = new Set((ms.runId ? store.listActivities(ms.runId) : []).filter((a) => a.itemKey && keys.has(a.itemKey)).flatMap((a) => a.files));
  const prev = store.listMilestones(ms.projectId).filter((m) => m.id !== ms.id && m.kind === ms.kind && m.status === 'accepted')
    .sort((a, b) => (b.acceptedAt ?? '').localeCompare(a.acceptedAt ?? ''))[0];
  const pb = prev ? batchesOf(prev) : [];
  return {
    milestone: ms, project: { id: ms.projectId, name: project?.name ?? '' }, items, batches,
    summary: {
      items: items.length, noEvidence: items.filter((i) => i.noEvidence).length, missing: evidence.filter((e) => !e.present).length,
      tokens: batches.reduce((n, b) => n + total(b.tokens), 0), durationMs: batches.reduce((n, b) => n + span(b), 0),
      commits: batches.filter((b) => b.commitHash).length, files: files.size,
      previous: prev && pb.length ? { tokens: pb.reduce((n, b) => n + total(b.tokens), 0), durationMs: pb.reduce((n, b) => n + span(b), 0) } : null,
    },
  };
}
