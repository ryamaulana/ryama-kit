import { z } from 'zod';
import { Batch, Milestone } from './messages.js';
import { Evidence } from './evidence.js';

// Review milestone (ARCHITECTURE 6.2 "Review dan bukti"). Id item = id di backlog.json (huruf kecil, angka, tanda minus).
const ItemId = z.string().regex(/^[a-z0-9][a-z0-9-]{0,63}$/);
export const ReviewItemInfo = z.object({
  id: z.string(), title: z.string(), status: z.string(), agent: z.string().nullable(), origin: z.enum(['asli', 'perbaikan', 'ditambah']), fixOf: z.string().nullable(),
}).strict();
export type ReviewItemInfo = z.infer<typeof ReviewItemInfo>;
export const ReviewItem = z.object({
  item: ReviewItemInfo, isFix: z.boolean(), notes: z.array(z.string()), evidence: z.array(Evidence), noEvidence: z.boolean(),
}).strict();
export const Review = z.object({
  milestone: Milestone,
  project: z.object({ id: z.string(), name: z.string() }).strict(),
  items: z.array(ReviewItem),
  batches: z.array(Batch),
  summary: z.object({
    items: z.number().int(), noEvidence: z.number().int(), missing: z.number().int(), tokens: z.number().int(), durationMs: z.number().int(),
    commits: z.number().int(), files: z.number().int(),
    previous: z.object({ tokens: z.number().int(), durationMs: z.number().int() }).strict().nullable(),
  }).strict(),
}).strict();
export type Review = z.infer<typeof Review>;

// Catatan tidak boleh diawali "--": nilainya dikirim sebagai argumen CLI backlog.
export const FixesRequest = z.object({
  notes: z.array(z.object({
    itemId: ItemId,
    note: z.string().trim().min(1).max(2000).refine((s) => !s.startsWith('--'), 'catatan tidak boleh diawali "--"'),
  }).strict()).min(1).max(50),
}).strict();
export type FixesRequest = z.infer<typeof FixesRequest>;
export const FixesResponse = z.object({ milestone: Milestone, fixItems: z.array(ReviewItemInfo) }).strict();
export type FixesResponse = z.infer<typeof FixesResponse>;
