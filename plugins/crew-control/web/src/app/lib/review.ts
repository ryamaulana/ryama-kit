import type { z } from 'zod';
import type { Review, FixesRequest } from '../../../../src/contract/review.js';
import type { EvidenceBody, ReviewItem } from '../../ui/review/EvidenceCard.js';
import type { ReviewBatch, ReviewSummary, ReviewViewProps } from '../../ui/screens/ReviewView.js';
import { formatDuration, formatTokens } from './format.js';

type R = z.infer<typeof Review>;

/** Item -> kartu per batch. `bodies` = isi bukti yang sudah dimuat (id bukti -> isi).
 *  shortcut: item dengan beberapa entri bukti hanya menampilkan yang pertama; tambah galeri bila perlu. */
export function toReviewItems(r: R, bodies: Map<string, EvidenceBody>): { batches: ReviewBatch[]; fileOf: Map<string, string> } {
  const byKey = new Map(r.items.map((i) => [i.item.id, i]));
  const placed = new Set<string>();
  const fileOf = new Map<string, string>();
  let n = 0;
  const card = (key: string): ReviewItem | null => {
    const it = byKey.get(key);
    if (!it || placed.has(key)) return null;
    placed.add(key);
    const e = it.evidence[0];
    if (e) fileOf.set(key, e.id);
    return {
      id: key, index: ++n, title: it.item.title, agent: it.item.agent ?? '-', description: e?.caption ?? '',
      evidence: !e || it.noEvidence ? { kind: 'none' } : bodies.get(e.id) ?? { kind: 'missing', path: e.path },
    };
  };
  const withEvidence = (items: ReviewItem[]) => items.filter((i) => i.evidence.kind !== 'none').length;
  const out: ReviewBatch[] = r.batches.map((b) => {
    const items = b.itemKeys.map(card).filter((x): x is ReviewItem => !!x);
    return { id: b.id, name: `Batch ${b.number}`, commit: b.commitHash?.slice(0, 7) ?? 'tanpa commit', files: withEvidence(items), items };
  }).filter((b) => b.items.length);
  const rest = r.items.map((i) => card(i.item.id)).filter((x): x is ReviewItem => !!x);
  if (rest.length) out.push({ id: 'lain', name: 'Item lain', commit: 'tanpa commit', files: withEvidence(rest), items: rest });
  return { batches: out, fileOf };
}

export function summaryOf(r: R): ReviewSummary {
  const s = r.summary;
  const rest = [
    s.noEvidence > 0 && `${s.noEvidence} tanpa bukti`, s.missing > 0 && `${s.missing} berkas hilang`,
    `${formatTokens(s.tokens)} token`, formatDuration(s.durationMs), `${s.commits} commit`, `${s.files} berkas`,
  ].filter(Boolean).join(' · ');
  const p = s.previous;
  return { lead: `${s.items} item`, rest, hint: p ? `Milestone sebelumnya: ${formatTokens(p.tokens)} token, ${formatDuration(p.durationMs)}` : undefined };
}

export const statusOf = (r: R, outcome: 'approved' | 'sent' | null): ReviewViewProps['status'] =>
  outcome ?? (r.milestone.status === 'accepted' ? 'approved' : 'ready');

/** Catatan per item -> badan kirim perbaikan; catatan kosong dibuang. */
export const fixesBody = (notes: Record<string, string>): z.infer<typeof FixesRequest> => ({
  notes: Object.entries(notes).map(([itemId, note]) => ({ itemId, note: note.trim() })).filter((n) => n.note),
});
