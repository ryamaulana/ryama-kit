import { z } from 'zod';

export const LiveEvent = z.discriminatedUnion('type', [
  z.object({ type: z.literal('changed'), buildingIds: z.array(z.string()), waiting: z.boolean(), city: z.boolean() }).strict(),
  z.object({ type: z.literal('hello'), serverStartedAt: z.string() }).strict(),
]);
export type LiveEvent = z.infer<typeof LiveEvent>;
