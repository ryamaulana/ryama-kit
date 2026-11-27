import { z } from 'zod';

export const PushSubscribeRequest = z.object({
  endpoint: z.string().min(1).max(2048).refine((u) => { try { return new URL(u).protocol === 'https:'; } catch { return false; } }, 'harus https'),
  keys: z.object({ p256dh: z.string().min(1).max(256), auth: z.string().min(1).max(64) }).strict(),
  label: z.string().max(80).optional(),
}).strict();
export type PushSubscribeRequest = z.infer<typeof PushSubscribeRequest>;
export const PushUnsubscribeRequest = z.object({ endpoint: z.string().min(1).max(2048) }).strict();
export const PushTestRequest = z.object({}).strict();
