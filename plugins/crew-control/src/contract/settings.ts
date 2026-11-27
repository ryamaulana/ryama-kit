import { z } from 'zod';

export const EnergySettings = z.object({
  cacheReadPerItem: z.number().int().min(1).max(1e9), orchestratorShare: z.number().min(1).max(100),
}).strict();
export const Settings = z.object({
  energy: EnergySettings,
  defaults: EnergySettings,
  maxRuns: z.object({ value: z.number().int(), editable: z.literal(false), source: z.literal('CREW_MAX_RUNS') }).strict(),
  pushPublicKey: z.string().nullable(),
}).strict();
export type Settings = z.infer<typeof Settings>;
export const EnergySettingsRequest = EnergySettings;
