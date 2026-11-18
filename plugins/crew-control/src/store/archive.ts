// Arsip satu run (F12) dan bahan metrik (F9): hanya baca dari data tersimpan, tanpa rute/layar.
import type { DatabaseSync } from 'node:sqlite';
import { countTokens, type Message, type Run, type RunEvent, type Tokens } from '../contract/index.js';
import type { ActivityRow, BatchRow, EvidenceRow, ItemRow, MilestoneRow, SessionRow } from './types.js';

export interface RunArchive {
  run: Run; // prompt, model, status akhir + reason, startedAt/endedAt
  projectId: string | null; teamId: string | null; commandId: string | null; title: string | null; origin: 'dashboard' | 'desktop';
  durationMs: number | null; // run.durationMs, atau selisih waktu bila belum terisi
  sessions: SessionRow[]; messages: Message[]; events: RunEvent[];
  activities: ActivityRow[]; batches: BatchRow[]; milestones: MilestoneRow[]; items: ItemRow[]; evidence: EvidenceRow[];
  tokens: { total: Tokens; perSession: Record<string, Tokens>; perAgent: Record<string, Tokens> };
}

export const ZERO: Tokens = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 };
export const addTokens = (a: Tokens, b: Tokens): Tokens => ({ input: a.input + b.input, output: a.output + b.output, cacheRead: a.cacheRead + b.cacheRead, cacheWrite: a.cacheWrite + b.cacheWrite });

export function archiveTokens(sessions: SessionRow[], activities: ActivityRow[]): RunArchive['tokens'] {
  const perSession: Record<string, Tokens> = {}, perAgent: Record<string, Tokens> = {};
  let total = ZERO;
  for (const s of sessions) { perSession[s.id] = addTokens(perSession[s.id] ?? ZERO, s.tokens); total = addTokens(total, s.tokens); }
  for (const a of activities) perAgent[a.agent] = addTokens(perAgent[a.agent] ?? ZERO, a.tokens);
  return { total, perSession, perAgent };
}

export function selectRunMeta(db: DatabaseSync, runId: string) {
  const r = db.prepare('SELECT COALESCE(project_id, project) AS pid, team_id, command_id, title, origin FROM runs WHERE id = ?').get(runId) as
    { pid: string | null; team_id: string | null; command_id: string | null; title: string | null; origin: string | null } | undefined;
  return r && { projectId: r.pid, teamId: r.team_id, commandId: r.command_id, title: r.title, origin: (r.origin === 'desktop' ? 'desktop' : 'dashboard') as 'dashboard' | 'desktop' };
}

// ---- Bahan metrik (F9), murni dari RunArchive ----
/** Token (definisi countTokens) per item dari semua aktivitas item itu, termasuk percobaan gagal. */
export function tokensPerItem(a: Pick<RunArchive, 'activities'>): Record<string, number> {
  const out: Record<string, number> = {};
  for (const x of a.activities) if (x.itemKey) out[x.itemKey] = (out[x.itemKey] ?? 0) + countTokens(x.tokens);
  return out;
}
/** Total ms pemilik membuat run menunggu: jumlah (dijawab - masuk) pesan yang sudah dijawab. */
export function ownerWaitMs(a: Pick<RunArchive, 'messages'>): number {
  let t = 0;
  for (const m of a.messages) if (m.answeredAt && m.kind !== 'agent' && m.kind !== 'system' && m.kind !== 'owner') t += Math.max(0, Date.parse(m.answeredAt) - Date.parse(m.createdAt));
  return t;
}
/** Item ditambah selama run: asal `ditambah` atau tercatat di hasil batch (unik). */
export function itemsAdded(a: Pick<RunArchive, 'items' | 'batches'>): string[] {
  const s = new Set<string>(a.items.filter((i) => i.origin === 'ditambah').map((i) => i.itemKey));
  for (const b of a.batches) for (const k of b.result?.added ?? []) s.add(k);
  return [...s];
}
/** Revisi: item perbaikan (fixOf terisi atau asal `perbaikan`). */
export function revisions(a: Pick<RunArchive, 'items'>): number {
  return a.items.filter((i) => i.origin === 'perbaikan' || i.fixOf).length;
}
