import { z } from 'zod';
import { RunStatus, Tokens } from './common.js';
import { Meter, makeEnergyReport } from './energy.js';

const Iso = z.string().nullable();
const Check = z.object({ ok: z.boolean(), reason: z.string().nullable() }).strict();
const LiveRunStatus = z.union([RunStatus, z.literal('stopping')]);

export const RunBrief = z.object({
  id: z.string(), status: LiveRunStatus, origin: z.enum(['dashboard', 'desktop']),
  sessionId: z.string().nullable(), startedAt: z.string(), endedAt: Iso, tokens: Tokens.nullable(), resumeCommand: z.string().nullable(),
}).strict();
export type RunBrief = z.infer<typeof RunBrief>;

export const FloorStatus = z.enum(['diam', 'bekerja', 'menunggu', 'gagal', 'belum_bekerja']);
export const Floor = z.object({
  agent: z.string(), label: z.string(), order: z.number().int(), status: FloorStatus,
  items: z.array(z.string().nullable()), since: Iso,
  residents: z.array(z.object({ skill: z.string(), loadCount: z.number().int(), lastLoadedAt: z.string() }).strict()),
  guests: z.array(z.object({ skill: z.string(), since: z.string(), callCount: z.number().int() }).strict()),
}).strict();
export type Floor = z.infer<typeof Floor>;

export const BuildingSummary = z.object({
  id: z.string(), name: z.string(), displayName: z.string(), path: z.string(), kind: z.enum(['fullstack', 'lobi']),
  plot: z.number().int().nullable(), light: z.enum(['aktif', 'diam', 'mati']), waiting: z.number().int(), oldestWaitingAt: Iso,
  failed: z.boolean(), gap: z.boolean(), workingFloors: z.number().int(), meter: Meter,
  runStatus: LiveRunStatus.nullable(), lastActivityAt: Iso,
}).strict();
export type BuildingSummary = z.infer<typeof BuildingSummary>;

export const City = z.object({
  totals: z.object({
    waiting: z.number().int(), oldestWaitingAt: Iso, working: z.number().int(), wasteful: z.number().int(),
    queued: z.number().int(), expired: z.number().int(),
  }).strict(),
  buildings: z.array(BuildingSummary), plotCount: z.number().int(), generatedAt: z.string(),
}).strict();
export type City = z.infer<typeof City>;

export const Queued = z.object({ id: z.string(), position: z.number().int(), running: z.number().int(), max: z.number().int() }).strict();
export const Building = BuildingSummary.extend({
  floors: z.array(Floor), run: RunBrief.nullable(),
  phase: z.object({ name: z.string(), kind: z.string(), done: z.number().int(), total: z.number().int(), wave: z.number().int().nullable() }).strict().nullable(),
  queued: Queued.nullable(), commandDraft: z.string(), canStart: Check, canDelete: Check, firstFloor: z.string().nullable(),
}).strict();
export type Building = z.infer<typeof Building>;

// WaitingItem penuh dimiliki kontrak "menunggu"; di sini hanya kolom umum yang dibutuhkan detail gedung (passthrough).
const WaitingRef = z.object({
  id: z.string(), buildingId: z.string(), buildingName: z.string(), runId: z.string(), floor: z.string(),
  kind: z.enum(['izin', 'keputusan', 'desain']), createdAt: z.string(), state: z.enum(['menunggu', 'kedaluwarsa']),
}).passthrough();
export const PhaseProgress = z.object({
  id: z.string(), name: z.string(), kind: z.string(), done: z.number().int(), total: z.number().int(), wave: z.number().int().nullable(),
}).strict();
export const Invocation = z.object({
  id: z.string(), agent: z.string(), skill: z.string().nullable(), startedAt: z.string(), endedAt: Iso,
  item: z.string().nullable(), model: z.string().nullable(), tokens: Tokens, toolCount: z.number().int(), // item null = tanpa item (F4)
  status: z.enum(['bekerja', 'selesai', 'gagal']),
}).strict();
export const EventLine = z.object({ at: z.string(), agent: z.string().nullable(), text: z.string() }).strict();
export const Gap = z.object({ id: z.string(), runId: z.string().nullable(), fromAt: z.string(), toAt: z.string() }).strict();

export const BuildingDetail = z.object({
  building: Building, runs: z.array(RunBrief).max(50), run: RunBrief.nullable(),
  numbers: z.object({
    runTokens: z.number(), cacheReadPerItem: z.number().nullable(), itemsDone: z.number().int(), itemsTotal: z.number().int(),
    durationMs: z.number().nullable(), reworkItems: z.number().int(), buildingTokens: z.number(), prevRunTokens: z.number().nullable(),
  }).strict(),
  waiting: z.array(WaitingRef), phases: z.array(PhaseProgress).nullable(), backlogError: z.enum(['tidak_ada', 'rusak']).nullable(),
  invocations: z.array(Invocation), events: z.array(EventLine).max(50), otherSessions: z.array(RunBrief), gaps: z.array(Gap),
}).strict();
export type BuildingDetail = z.infer<typeof BuildingDetail>;
export const DetailQuery = z.object({ run: z.string().min(1).optional(), agent: z.string().min(1).optional(), phase: z.string().min(1).optional() }).strict();

export const EnergyReport = makeEnergyReport(RunBrief);
export type EnergyReport = z.infer<typeof EnergyReport>;
