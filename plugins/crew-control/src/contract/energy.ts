import { z } from 'zod';

export const MeterStatus = z.enum(['hemat', 'normal', 'boros', 'tanpa_data']);
export const Meter = z.object({
  status: MeterStatus, cacheReadPerItem: z.number().nullable(), orchestratorShare: z.number().nullable(), totalTokens: z.number(),
}).strict();
export type Meter = z.infer<typeof Meter>;

const Num = z.object({ value: z.number().nullable(), prev: z.number().nullable(), threshold: z.number().nullable(), gsd: z.null() }).strict();
export const PhaseEnergy = z.object({
  phaseId: z.string(), name: z.string(), status: MeterStatus, tokens: z.number(), cacheReadPerItem: z.number().nullable(),
  orchestratorShare: z.null(), // v1: selalu null (lihat ARCHITECTURE "Keputusan PhaseEnergy")
  reworkShare: z.number().nullable(), items: z.number().int(), durationMs: z.number(), avgPerItemMs: z.number(),
  parallel: z.number().nullable(), added: z.number().int(), retried: z.number().int(),
}).strict();

// RunBrief ada di city.ts; diteruskan sebagai parameter agar tidak ada impor melingkar.
export const makeEnergyReport = <R extends z.ZodTypeAny>(run: R) => z.object({
  run: run.nullable(), compareRun: run.nullable(), runs: z.array(run), hasBacklog: z.boolean(), meter: Meter,
  numbers: z.object({ cacheReadPerItem: Num, orchestratorShare: Num, reworkShare: Num, totalTokens: Num }).strict(),
  phases: z.array(PhaseEnergy),
  // Lantai per fase (satu entri untuk setiap fase di phases, rows kosong bila fase tanpa pemanggilan); tanpa backlog = [].
  floors: z.array(z.object({
    phaseId: z.string(),
    rows: z.array(z.object({ agent: z.string(), tokens: z.number(), share: z.number(), top: z.boolean() }).strict()),
  }).strict()),
  sessions: z.array(z.object({ id: z.string(), tokens: z.number() }).strict()),
}).strict();

export const EnergyQuery = z.object({ run: z.string().min(1).optional(), compare: z.string().min(1).optional() }).strict();
