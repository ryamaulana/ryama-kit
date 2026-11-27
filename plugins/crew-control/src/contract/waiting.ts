import { z } from 'zod';
import { Question } from './messages.js';

export const WaitingItem = z.object({
  id: z.string(), buildingId: z.string(), buildingName: z.string(), runId: z.string(),
  floor: z.string(), // id agent atau 'orkestrator'
  kind: z.enum(['izin', 'keputusan', 'desain']),
  createdAt: z.string(),
  state: z.enum(['menunggu', 'kedaluwarsa']),
  permission: z.object({ tool: z.string(), summary: z.string(), why: z.string(), canAlways: z.boolean() }).strict().optional(),
  questions: z.array(Question).optional(),
  design: z.object({
    gate: z.enum(['lofi', 'hifi']).nullable(), question: z.string(),
    images: z.array(z.object({ n: z.number().int(), name: z.string() }).strict()),
  }).strict().optional(),
}).strict();
export type WaitingItem = z.infer<typeof WaitingItem>;

export const WaitingList = z.object({ items: z.array(WaitingItem), expired: z.array(WaitingItem) }).strict();
export type WaitingList = z.infer<typeof WaitingList>;

export const WaitingQuery = z.object({ building: z.string().max(100).optional() }).strict();

const Ans = z.union([z.string().trim().min(1).max(2000), z.array(z.string().trim().min(1).max(2000)).min(1).max(20)]);
export const AnswerWaiting = z.union([
  z.object({ kind: z.literal('izin'), decision: z.enum(['allow', 'deny', 'always']), reason: z.string().trim().max(1000).optional() }).strict(),
  z.object({ kind: z.literal('keputusan'), answers: z.record(z.string().max(2000), Ans) }).strict(),
  z.discriminatedUnion('verdict', [
    z.object({ kind: z.literal('desain'), verdict: z.literal('setuju') }).strict(),
    z.object({ kind: z.literal('desain'), verdict: z.literal('ubah'), note: z.string().trim().min(1).max(2000) }).strict(),
  ]),
]);
export type AnswerWaiting = z.infer<typeof AnswerWaiting>;

export const AnswerWaitingResponse = z.object({ sent: z.literal(true), buildingName: z.string() }).strict();
