// Notifier (F6): berlangganan Store.subscribeAll, memilih pemicu, dedupe per kunci, kirim lewat PushSender.
import type { RunEvent } from '../contract/index.js';
import type { PushSubRow, Store } from '../store/index.js';

export interface PushPayload { title: string; body: string; url: string; tag: string; resolve: boolean }
/** Seam kirim: web-push (nt02) atau tiruan di tes. Galat boleh membawa `statusCode` (404/410 = langganan mati). */
export interface PushSender { send(sub: PushSubRow, payload: PushPayload): Promise<void> }

const SEND_TIMEOUT_MS = 10_000;
/** Store tanpa DELETE: langganan mati (404/410) ditandai failures >= DEAD dan dilewati; dibersihkan manual/oleh nt02. */
export const DEAD = 5;
const PENDING_KINDS = new Set(['question', 'permission', 'milestone', 'decision']);
const RUN_TRIGGERS = new Set(['ready_review', 'failed', 'disconnected', 'limit_paused']);
const cut = (s: string, n = 120) => (s.length > n ? s.slice(0, n - 1) + '…' : s);

/** Kirim ke semua langganan hidup; kembalikan jumlah yang dicoba. Galat mengubah failures (404/410 = mati). */
export async function deliver(store: Store, sender: PushSender, payload: PushPayload): Promise<number> {
  let tried = 0;
  for (const sub of store.listPushSubs()) {
    if (sub.failures >= DEAD) continue;
    tried++;
    let timer: NodeJS.Timeout | undefined;
    try {
      await Promise.race([
        sender.send(sub, payload),
        new Promise((_, rej) => { timer = setTimeout(() => rej(new Error('timeout')), SEND_TIMEOUT_MS); }),
      ]);
      if (sub.failures) store.savePushSub({ ...sub, failures: 0, lastOkAt: new Date().toISOString() });
    } catch (err) {
      const code = (err as { statusCode?: number }).statusCode;
      store.savePushSub({ ...sub, failures: code === 404 || code === 410 ? DEAD : sub.failures + 1 });
    } finally { clearTimeout(timer); }
  }
  return tried;
}

export function startNotifier(store: Store, sender: PushSender): { stop(): void; idle(): Promise<void> } {
  const rounds = new Map<string, number>(); // runId -> reviewRound terakhir dari event milestone
  const tasks = new Set<Promise<unknown>>();

  function payload(runId: string, key: string, body: string, msgId: string | null, resolve: boolean): PushPayload {
    const projectName = store.getRun(runId)?.projectName ?? '';
    const pid = store.runMeta(runId)?.projectId ?? '';
    return {
      title: `Butuh kamu · ${projectName}`, body: cut(body), tag: key, resolve,
      url: `/proyek/${encodeURIComponent(pid)}` + (msgId ? `?m=${encodeURIComponent(msgId)}` : ''),
    };
  }
  function track(p: Promise<unknown>): void { tasks.add(p); void p.finally(() => tasks.delete(p)); }

  /** Catat kunci; kirim hanya bila baru. */
  function fire(e: RunEvent, key: string, kind: string, body: string, msgId: string | null): void {
    if (!store.saveNotification({ key, runId: e.runId, kind, sentAt: e.at, resolvedAt: null })) return;
    track(deliver(store, sender, payload(e.runId, key, body, msgId, false)));
  }
  function resolveKey(e: RunEvent, key: string, msgId: string): void {
    const n = store.getNotification(key);
    if (!n || n.resolvedAt) return;
    store.saveNotification({ ...n, resolvedAt: e.at });
    track(deliver(store, sender, payload(e.runId, key, 'Sudah dijawab', msgId, true)));
  }

  const off = store.subscribeAll((e) => {
    if (e.type === 'message') {
      const m = e.data;
      if (!PENDING_KINDS.has(m.kind)) return;
      if (m.state === 'pending') fire(e, `msg:${m.id}`, m.kind, m.text, m.id);
      else if (m.state === 'answered' || m.state === 'cancelled') resolveKey(e, `msg:${m.id}`, m.id);
    } else if (e.type === 'milestone') {
      if (e.data.runId) rounds.set(e.data.runId, e.data.reviewRound);
    } else if (e.type === 'status' && RUN_TRIGGERS.has(e.data.to)) {
      const to = e.data.to;
      // ready_review: satu per putaran review; lainnya: satu per kejadian (waktu event)
      const suffix = to === 'ready_review' ? (rounds.get(e.runId) ?? 0) : e.data.at;
      fire(e, `run:${e.runId}:${to}:${suffix}`, to, e.data.reason ?? `Run ${to}`, null);
    }
  });
  return { stop: off, idle: async () => { while (tasks.size) await Promise.all([...tasks]); } };
}
