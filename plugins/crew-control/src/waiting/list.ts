// Daftar "Butuh kamu" lintas gedung: gabungan pesan Harness dan DesktopSessions (keduanya tersimpan di Store).
import type { Message, Run, WaitingItem, WaitingList } from '../contract/index.js';
import type { Store } from '../store/index.js';
import { classify } from './classify.js';
import { addDismissed, dismissedSet, visibility } from './expire.js';

export class WaitingError extends Error {
  constructor(public code: string, message: string, public status: number) { super(message); }
}

// shortcut: memindai 500 run terbaru, bukan indeks pesan pending; ganti bila run lama masih punya pesan menunggu.
const SCAN_RUNS = 500;
const MAX_EXPIRED = 50;

const buildingOf = (store: Store, run: Run) => store.runMeta(run.id)?.projectId ?? run.project;

function toItem(store: Store, m: Message, run: Run, state: WaitingItem['state']): WaitingItem | null {
  const buildingId = buildingOf(store, run);
  const body = classify(m, run.project, store.runMeta(run.id)?.origin ?? run.origin);
  if (!body) return null;
  return { id: m.id, buildingId, buildingName: store.getProject(buildingId)?.name ?? run.projectName, runId: run.id,
    floor: m.agent || 'orkestrator', createdAt: m.createdAt, state, ...body };
}

export function list(store: Store, building?: string): WaitingList {
  const dismissed = dismissedSet(store);
  const items: WaitingItem[] = [], expired: WaitingItem[] = [];
  for (const run of store.listRuns(undefined, SCAN_RUNS)) {
    if (building && buildingOf(store, run) !== building) continue;
    for (const m of store.listMessages(run.id)) {
      const v = visibility(m, run, dismissed);
      if (!v) continue;
      const it = toItem(store, m, run, v);
      if (it) (v === 'menunggu' ? items : expired).push(it);
    }
  }
  const byTime = (a: WaitingItem, b: WaitingItem) => a.createdAt.localeCompare(b.createdAt);
  return { items: items.sort(byTime), expired: expired.sort(byTime).reverse().slice(0, MAX_EXPIRED) };
}

export function dismiss(store: Store, id: string): void {
  const m = store.getMessage(id);
  const run = m && store.getRun(m.runId);
  if (!m || !run || (m.kind !== 'permission' && m.kind !== 'question')) throw new WaitingError('not_found', 'Item tidak ditemukan.', 404);
  const dismissed = dismissedSet(store);
  if (dismissed.has(id)) return; // sudah ditutup: idempoten
  if (visibility(m, run, dismissed) !== 'kedaluwarsa') throw new WaitingError('not_expired', 'Hanya item kedaluwarsa yang bisa ditutup.', 409);
  addDismissed(store, id);
}
