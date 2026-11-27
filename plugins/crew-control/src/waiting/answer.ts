// Jawab item "Butuh kamu": terjemahkan AnswerWaiting ke AnswerRequest lalu salurkan ke Harness atau DesktopSessions.
import type { AnswerRequest, AnswerWaiting, Message } from '../contract/index.js';
import type { Store } from '../store/index.js';
import { classify } from './classify.js';
import { dismissedSet, visibility } from './expire.js';
import { WaitingError } from './list.js';

export interface Answerer { answer(runId: string, messageId: string, body: AnswerRequest): Message }
export interface AnswerDeps { store: Store; harness: Answerer; desktop: Answerer & { owns(runId: string): boolean } }

const SETUJU = 'Setuju';
const KIND_OF = { izin: 'izin', keputusan: 'keputusan', desain: 'desain' } as const;

export function answer(d: AnswerDeps, id: string, body: AnswerWaiting): { sent: true; buildingName: string } {
  const m = d.store.getMessage(id);
  const run = m && d.store.getRun(m.runId);
  if (!m || !run || (m.kind !== 'permission' && m.kind !== 'question')) throw new WaitingError('not_found', 'Item tidak ditemukan.', 404);
  const origin = d.store.runMeta(run.id)?.origin ?? run.origin;
  const c = classify(m, run.project, origin);
  if (!c) throw new WaitingError('not_found', 'Item tidak ditemukan.', 404);
  if (body.kind !== KIND_OF[c.kind]) throw new WaitingError('wrong_kind', `Item ini bertipe ${c.kind}, bukan ${body.kind}.`, 400);

  const v = visibility(m, run, dismissedSet(d.store));
  if (v === 'kedaluwarsa') throw new WaitingError('expired', 'Permintaan ini sudah kedaluwarsa.', 410);
  if (m.state !== 'pending' || !v) throw new WaitingError('already_answered', 'Sudah dijawab, mungkin di terminal.', 409);

  let req: AnswerRequest;
  if (body.kind === 'izin') {
    // Server yang memutuskan: "always" hanya bila policy.ts membolehkan (tidak untuk perintah berisiko atau sesi desktop).
    if (body.decision === 'always' && !c.permission?.canAlways) throw new WaitingError('rule_not_allowed', 'Selalu setujui tidak tersedia untuk perintah ini. Pilih Izinkan atau Tolak.', 400);
    req = { kind: 'permission', decision: body.decision, ...(body.reason ? { reason: body.reason } : {}) };
  } else if (body.kind === 'keputusan') {
    req = { kind: 'question', answers: body.answers };
  } else {
    const text = body.verdict === 'setuju' ? SETUJU : `Ubah: ${body.note}`;
    req = { kind: 'question', answers: Object.fromEntries((m.questions ?? []).map((q) => [q.question, text])) };
  }

  const target = d.desktop.owns(run.id) ? d.desktop : d.harness;
  try { target.answer(run.id, m.id, req); } catch (e) {
    // sesi sudah mati: menurut kontrak jadi kedaluwarsa (410), bukan konflik
    if ((e as { code?: string }).code === 'not_active') throw new WaitingError('expired', 'Permintaan ini sudah kedaluwarsa.', 410);
    throw e;
  }
  const bid = d.store.runMeta(run.id)?.projectId ?? run.project;
  return { sent: true, buildingName: d.store.getProject(bid)?.name ?? run.projectName };
}
