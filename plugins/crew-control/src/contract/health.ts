import { z } from 'zod';

// Kesehatan kit (F9, ARCHITECTURE 6.2). null = "belum ada data"; partial = angka dari data belum lengkap.
const Range = z.object({ from: z.string(), to: z.string() });
export const HEALTH_METRICS = ['tokensPerItem', 'tokensTotal', 'turns', 'workMs', 'waitMs', 'agents'] as const;
/** Angka batch (kh01b). revisions/backlogGrowth: value = persen (1 desimal) bila base >= 5, selain itu jumlah item (bukan persen). */
export const HEALTH_BATCH_METRICS = ['tokensPerMilestone', 'ownerWaitMs', 'ownerWaitMedianMs', 'revisions', 'backlogGrowth'] as const;
export const HealthMetricId = z.enum([...HEALTH_METRICS, ...HEALTH_BATCH_METRICS]);
export type HealthMetricId = z.infer<typeof HealthMetricId>;
const Share = z.object({ agent: z.string(), tokens: z.number(), share: z.number().nullable(), flagged: z.boolean() });

export const KitHealth = z.object({
  range: Range, previousRange: Range,
  metrics: z.array(z.object({
    id: HealthMetricId, value: z.number().nullable(), base: z.number(), previous: z.number().nullable(),
    changePct: z.number().nullable(), partial: z.boolean(), flagged: z.boolean(),
  })),
  issues: z.array(z.object({ metric: HealthMetricId, text: z.string(), link: z.string() })),
  tokensPerMilestone: z.array(z.object({ milestoneId: z.string(), kind: z.string(), tokens: z.number() })),
  byAgent: z.array(Share),
  waitByProject: z.array(z.object({ projectId: z.string(), waitMs: z.number() })),
  revisionsByAgent: z.array(z.object({ agent: z.string(), revisions: z.number() })),
});
export type KitHealth = z.infer<typeof KitHealth>;

export const HealthItemRow = z.object({
  projectId: z.string(), itemKey: z.string(), runId: z.string(), agents: z.array(z.string()),
  tokens: z.number(), durationMs: z.number(), attempts: z.number(), done: z.boolean(),
});
export type HealthItemRow = z.infer<typeof HealthItemRow>;
export const HEALTH_ITEM_SORTS = ['tokens', 'durationMs', 'attempts', 'itemKey', 'projectId'] as const;
export const HealthItems = z.object({ items: z.array(HealthItemRow), total: z.number() });
export type HealthItems = z.infer<typeof HealthItems>;

export const HealthDrill = z.object({
  rows: z.array(z.object({
    label: z.string(), value: z.number(), runId: z.string(),
    itemKey: z.string().optional(), messageId: z.string().optional(), milestoneId: z.string().optional(),
  })),
});
export type HealthDrill = z.infer<typeof HealthDrill>;

export const HealthQuery = z.object({
  project: z.string().min(1).max(200).optional(), team: z.string().min(1).max(100).optional(),
  from: z.string().datetime({ offset: true }).optional(), to: z.string().datetime({ offset: true }).optional(),
});
export const HealthItemsQuery = HealthQuery.extend({
  sort: z.enum(HEALTH_ITEM_SORTS).default('tokens'), dir: z.enum(['asc', 'desc']).default('desc'),
  page: z.coerce.number().int().min(1).max(100000).default(1),
});
