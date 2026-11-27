// Satu aliran kabar global: event Store digabung per jendela (250 ms) jadi satu LiveEvent 'changed'.
import type { LiveEvent } from './contract/live.js';
import type { Store } from './store/index.js';

export const COALESCE_MS = 250;
export type Changed = Extract<LiveEvent, { type: 'changed' }>;

export function createLiveHub(store: Store, o: { windowMs?: number } = {}) {
  const subs = new Set<(e: Changed) => void>();
  let ids = new Set<string>(), waiting = false, city = false, timer: NodeJS.Timeout | null = null;
  const flush = () => {
    timer = null;
    const ev: Changed = { type: 'changed', buildingIds: [...ids], waiting, city };
    ids = new Set(); waiting = false; city = false;
    for (const fn of subs) fn(ev);
  };
  const off = store.subscribeAll((e) => {
    if (!subs.size) return;
    const project = store.getRun(e.runId)?.project;
    if (project) ids.add(project);
    if (e.type === 'message' || e.type === 'run' || e.type === 'status') waiting = true; // item menunggu lahir dari pesan dan perubahan status run
    if (e.type !== 'message' && e.type !== 'tool') city = true;
    timer ??= setTimeout(flush, o.windowMs ?? COALESCE_MS);
  });
  return {
    subscribe(fn: (e: Changed) => void) { subs.add(fn); return () => { subs.delete(fn); }; },
    close() { off(); if (timer) clearTimeout(timer); subs.clear(); },
  };
}
