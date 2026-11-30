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
// Hanya jenis ini yang muncul di GET /api/waiting (waiting/classify.ts); id item = id pesan.
const WAITING_KINDS = new Set(['question', 'permission']);
const RUN_TRIGGERS = new Set(['ready_review', 'failed', 'disconnected', 'limit_paused']);
// Jenis yang aman ditampilkan di layar kunci; teks pesan/alasan tidak pernah masuk payload (F6, threat model).
const KIND_LABEL: Record<string, string> = {
  question: 'Pertanyaan', permission: 'Izin', milestone: 'Milestone', decision: 'Keputusan',
  ready_review: 'Siap ditinjau', failed: 'Gagal', disconnected: 'Terputus', limit_paused: 'Batas tercapai',
};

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

  function payload(runId: string, key: string, kind: string, msgId: string | null, resolve: boolean): PushPayload {
    const projectName = store.getRun(runId)?.projectName ?? '';
    return {
      title: `Butuh kamu · ${projectName}`, body: `${projectName} · ${KIND_LABEL[kind] ?? kind}`, tag: key, resolve,
      url: '/tunggu' + (msgId && WAITING_KINDS.has(kind) ? `#${encodeURIComponent(msgId)}` : ''),
    };
  }
  function track(p: Promise<unknown>): void { tasks.add(p); void p.finally(() => tasks.delete(p)); }

  /** Catat kunci; kirim hanya bila baru. */
  function fire(e: RunEvent, key: string, kind: string, msgId: string | null): void {
    if (!store.saveNotification({ key, runId: e.runId, kind, sentAt: e.at, resolvedAt: null })) return;
    track(deliver(store, sender, payload(e.runId, key, kind, msgId, false)));
  }
  function resolveKey(e: RunEvent, key: string, kind: string, msgId: string): void {
    const n = store.getNotification(key);
    if (!n || n.resolvedAt) return;
    store.saveNotification({ ...n, resolvedAt: e.at });
    track(deliver(store, sender, payload(e.runId, key, kind, msgId, true)));
  }

  const off = store.subscribeAll((e) => {
    if (e.type === 'message') {
      const m = e.data;
      if (!PENDING_KINDS.has(m.kind)) return;
      if (m.state === 'pending') fire(e, `msg:${m.id}`, m.kind, m.id);
      else if (m.state === 'answered' || m.state === 'cancelled') resolveKey(e, `msg:${m.id}`, m.kind, m.id);
    } else if (e.type === 'milestone') {
      if (e.data.runId) rounds.set(e.data.runId, e.data.reviewRound);
    } else if (e.type === 'status' && RUN_TRIGGERS.has(e.data.to)) {
      const to = e.data.to;
      // ready_review: satu per putaran review; lainnya: satu per kejadian (waktu event)
      const suffix = to === 'ready_review' ? (rounds.get(e.runId) ?? 0) : e.data.at;
      fire(e, `run:${e.runId}:${to}:${suffix}`, to, null);
    }
  });
  return { stop: off, idle: async () => { while (tasks.size) await Promise.all([...tasks]); } };
}
