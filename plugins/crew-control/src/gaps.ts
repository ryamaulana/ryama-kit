// Detak server dan data bolong (F1): detak 30 dtk di settings; run desktop yang terbuka saat detak terakhir mendapat rentang bolong.
import crypto from 'node:crypto';
import type { Store } from './store/index.js';

export const HEARTBEAT_MS = 30_000;

/** Tulis detak sekarang lalu tiap 30 dtk. Mengembalikan fungsi berhenti. Panggil recordStartupGap lebih dulu. */
export function startHeartbeat(store: Store, now: () => Date = () => new Date()): () => void {
  store.setHeartbeat(now().toISOString());
  const t = setInterval(() => store.setHeartbeat(now().toISOString()), HEARTBEAT_MS);
  t.unref();
  return () => clearInterval(t);
}

/** Dipanggil sekali saat start: tiap run desktop terbuka mendapat rentang (detak terakhir -> sekarang). Detak lalu dimajukan, jadi aman dipanggil ulang. */
export function recordStartupGap(store: Store, now: () => Date = () => new Date()): number {
  const beat = store.getHeartbeat();
  const to = now().toISOString();
  let n = 0;
  if (beat && beat < to) {
    for (const { run } of store.listActiveRuns().filter((x) => x.origin === 'desktop')) {
      const projectId = store.runMeta(run.id)?.projectId;
      if (!projectId) continue;
      store.addRunGap({ id: crypto.randomUUID(), projectId, runId: run.id, fromAt: run.startedAt > beat ? run.startedAt : beat, toAt: to });
      n++;
    }
  }
  store.setHeartbeat(to);
  return n;
}
