// KitHealth (F9). Dasar (kh01a): sessions + agent_activity. Batch (kh01b, metricsBatch): milestones, batches, items, messages.
// Definisi: token = input + output + cacheWrite (countTokens); giliran = baris sesi (satu proses claude);
// kerja = jumlah durasi sesi selesai; menunggu = jeda antar-sesi berurutan dalam satu run (pemilik/limit/jeda);
// item selesai = punya aktivitas `done`, tokennya semua aktivitas item itu (termasuk percobaan gagal).
import { countTokens, type HEALTH_ITEM_SORTS, type HealthDrill, type HealthItemRow, type HealthItems, type HealthMetricId, type KitHealth } from './contract/index.js';
import type { Store } from './store/index.js';
import type { MilestoneRow } from './store/types.js';
import type { HealthActivity, HealthFilter, HealthSession } from './store/queries3.js';

export type { HealthFilter };
/** value/previous null = "belum ada data". changePct null bila basis salah satu periode < 5. */
export interface Metric { value: number | null; previous: number | null; changePct: number | null; basis: number; flagged: boolean }
export interface AgentShare { agent: string; tokens: number; share: number | null; flagged: boolean }
export interface LongItem { projectId: string; itemKey: string; runId: string; agents: string[]; durationMs: number; tokens: number }
export interface LongRun { runId: string; projectId: string; title: string; durationMs: number; turns: number; tokens: number }
export interface BasicMetrics {
  range: { from: string; to: string }; previousRange: { from: string; to: string };
  tokensPerItem: Metric; tokensTotal: Metric; turns: Metric; workMs: Metric; waitMs: Metric;
  agents: AgentShare[]; agentBasis: number; longestItems: LongItem[]; longestRuns: LongRun[];
}

export const MIN_BASIS = 5;
const ITEM_FLAG_RATIO = 1.5; // UX 6.3: token per item > 1,5x median periode sebelumnya
const AGENT_FLAG_SHARE = 0.4; // UX 6.3: satu agent > 40% token rentang itu
const TOP = 10;

const ms = (a: string, b: string | null) => (b ? Math.max(0, Date.parse(b) - Date.parse(a)) : null);
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
function median(xs: number[]): number | null {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b), h = s.length >> 1;
  return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2;
}

interface Base { tokensPerItem: number | null; items: number; tokensTotal: number | null; turns: number | null; workMs: number | null; waitMs: number | null; sessions: number }

function itemsOf(acts: HealthActivity[]) {
  const by = new Map<string, { projectId: string; itemKey: string; runId: string; agents: Set<string>; durationMs: number; tokens: number; attempts: number; done: boolean }>();
  for (const a of acts) {
    if (!a.itemKey) continue;
    const k = `${a.projectId}\u0000${a.itemKey}`;
    const it = by.get(k) ?? { projectId: a.projectId, itemKey: a.itemKey, runId: a.runId, agents: new Set(), durationMs: 0, tokens: 0, attempts: 0, done: false };
    it.runId = a.runId; // aktivitas terurut waktu: run terakhir item itu
    it.agents.add(a.agent);
    it.durationMs += ms(a.startedAt, a.endedAt) ?? 0;
    it.tokens += countTokens(a.tokens);
    it.attempts++;
    it.done ||= a.status === 'done';
    by.set(k, it);
  }
  return [...by.values()];
}

function base(sessions: HealthSession[], acts: HealthActivity[]): Base {
  const done = itemsOf(acts).filter((i) => i.done);
  const ended = sessions.filter((s) => s.endedAt);
  let wait = 0;
  for (let i = 1; i < sessions.length; i++) {
    const p = sessions[i - 1], c = sessions[i]; // terurut per run lalu waktu mulai
    if (p.runId === c.runId && p.endedAt) wait += ms(p.endedAt, c.startedAt) ?? 0;
  }
  const n = sessions.length;
  return {
    tokensPerItem: median(done.map((i) => i.tokens)), items: done.length,
    tokensTotal: n ? sum(sessions.map((s) => countTokens(s.tokens))) : null, turns: n || null,
    workMs: ended.length ? sum(ended.map((s) => ms(s.startedAt, s.endedAt)!)) : null, waitMs: ended.length ? wait : null, sessions: n,
  };
}

function metric(value: number | null, previous: number | null, basis: number, prevBasis: number, flag?: (v: number, p: number) => boolean): Metric {
  const enough = basis >= MIN_BASIS && prevBasis >= MIN_BASIS && value !== null && previous !== null;
  return {
    value, previous, basis,
    changePct: enough && previous !== 0 ? Math.round(((value! - previous!) / previous!) * 1000) / 10 : null,
    flagged: enough && !!flag && flag(value!, previous!),
  };
}

function validRange(f: HealthFilter): [number, number] {
  const a = Date.parse(f.from), b = Date.parse(f.to);
  if (Number.isNaN(a) || Number.isNaN(b) || a >= b) throw new RangeError('rentang tanggal tidak sah');
  return [a, b];
}

/** Angka dasar Kesehatan kit untuk rentang [from, to) + pembanding periode sama panjang tepat sebelumnya. */
function previousOf(filter: HealthFilter) {
  const [a, b] = validRange(filter);
  return { from: new Date(a - (b - a)).toISOString(), to: new Date(a).toISOString() };
}

export function metricsBasic(store: Pick<Store, 'healthRows'>, filter: HealthFilter): BasicMetrics {
  const previousRange = previousOf(filter);
  const cur = store.healthRows(filter), prev = store.healthRows({ ...filter, ...previousRange });
  const c = base(cur.sessions, cur.activities), p = base(prev.sessions, prev.activities);

  const agentTok = new Map<string, number>();
  for (const x of cur.activities) agentTok.set(x.agent, (agentTok.get(x.agent) ?? 0) + countTokens(x.tokens));
  const total = sum([...agentTok.values()]), agentBasis = cur.activities.length, shareOk = agentBasis >= MIN_BASIS && total > 0;
  const agents = [...agentTok].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0])).map(([agent, tokens]) => {
    const share = shareOk ? tokens / total : null;
    return { agent, tokens, share, flagged: share !== null && share > AGENT_FLAG_SHARE };
  });

  const longestItems = itemsOf(cur.activities).filter((i) => i.durationMs > 0)
    .sort((x, y) => y.durationMs - x.durationMs || y.tokens - x.tokens).slice(0, TOP)
    .map(({ done: _d, ...i }) => ({ ...i, agents: [...i.agents] }));

  const runs = new Map<string, LongRun>();
  for (const s of cur.sessions) {
    const r = runs.get(s.runId) ?? { runId: s.runId, projectId: s.projectId, title: s.title, durationMs: 0, turns: 0, tokens: 0 };
    r.durationMs += ms(s.startedAt, s.endedAt) ?? 0; r.turns++; r.tokens += countTokens(s.tokens);
    runs.set(s.runId, r);
  }
  const longestRuns = [...runs.values()].filter((r) => r.durationMs > 0).sort((x, y) => y.durationMs - x.durationMs || y.tokens - x.tokens).slice(0, TOP);

  return {
    range: { from: filter.from, to: filter.to }, previousRange,
    tokensPerItem: metric(c.tokensPerItem, p.tokensPerItem, c.items, p.items, (v, pv) => v > ITEM_FLAG_RATIO * pv),
    tokensTotal: metric(c.tokensTotal, p.tokensTotal, c.sessions, p.sessions),
    turns: metric(c.turns, p.turns, c.sessions, p.sessions),
    workMs: metric(c.workMs, p.workMs, c.sessions, p.sessions),
    waitMs: metric(c.waitMs, p.waitMs, c.sessions, p.sessions),
    agents, agentBasis, longestItems, longestRuns,
  };
}

// ---- Angka batch (kh01b): milestones + batches + items + messages ----
// Populasi milestone = milestone `accepted` dengan acceptedAt di rentang (angka final, bukan milestone yang masih jalan).
// Token milestone = token sesi batch-nya (ulang limit ikut), atau token baris batch bila batch tanpa sesi.
// Menunggu pemilik = pesan question/permission/milestone/decision yang dijawab pemilik (dashboard/desktop), dibuat di rentang.
// Revisi = item milestone (bukan perbaikan) yang punya item perbaikan (fixOf) atau retry (attempts > 1).
// Melar = item `ditambah` / item awal milestone; milestone dengan item awal 0 (backlog lama) dilewati dan diberi label sebagian.
/** partial = angka dari data belum lengkap ("sebagian"). Persen (revisions, backlogGrowth) hanya bila basis >= 5; selain itu jumlah item. */
export interface BatchMetric extends Metric { partial: boolean }
export interface MilestoneTokens { milestoneId: string; projectId: string; runId: string | null; name: string; kind: string; tokens: number; added: number; initial: number }
export interface OwnerQuestion { messageId: string; runId: string; text: string; ms: number }
export interface RevisedItem { projectId: string; itemKey: string; agent: string; runId: string | null; fixes: number; retries: number }
export interface BatchMetrics {
  tokensPerMilestone: BatchMetric; ownerWaitMs: BatchMetric; ownerWaitMedianMs: BatchMetric; revisions: BatchMetric; backlogGrowth: BatchMetric;
  milestones: MilestoneTokens[]; questions: OwnerQuestion[]; revisedItems: RevisedItem[]; revisionsByAgent: { agent: string; revisions: number }[];
}
export type HealthStore = Pick<Store, 'healthRows' | 'listProjects' | 'listMilestones' | 'listBatches' | 'listSessions' | 'listItems' | 'listMessages' | 'runTeamId'>;

const WAIT_FLAG_MS = 30 * 60_000; // UX 6.3: median menunggu kamu > 30 menit
const REVISION_FLAG_PCT = 20; // UX 6.3: revisi berulang > 20% item
const GROWTH_FLAG_PCT = 25; // UX 6.3: backlog melar > 25% item awal milestone
const OWNER_KINDS = new Set(['question', 'permission', 'milestone', 'decision']);
const within = (t: string | null, a: number, b: number) => { const x = t ? Date.parse(t) : NaN; return x >= a && x < b; };
const share = (n: number, basis: number) => (basis === 0 ? null : basis >= MIN_BASIS ? Math.round((n / basis) * 1000) / 10 : n);
const key = (projectId: string, k: string) => `${projectId}\u0000${k}`;

function batchBase(store: HealthStore, f: HealthFilter) {
  const [a, b] = validRange(f);
  const { sessions, activities } = store.healthRows(f);
  const projects = f.projectId ? [f.projectId]
    : [...new Set([...store.listProjects().map((p) => p.id), ...sessions.map((s) => s.projectId), ...activities.map((x) => x.projectId)])];
  const teamOk = (runId: string | null) => !f.teamId || (!!runId && store.runTeamId(runId) === f.teamId);
  const allMs = projects.flatMap((p) => store.listMilestones(p)).filter((m) => teamOk(m.runId));
  const accepted = allMs.filter((m) => m.status === 'accepted' && within(m.acceptedAt, a, b))
    .sort((x, y) => Date.parse(x.acceptedAt!) - Date.parse(y.acceptedAt!));
  const items = projects.flatMap((p) => store.listItems(p));

  let tokenPartial = false;
  const milestoneOf = (m: MilestoneRow): MilestoneTokens => {
    const batches = m.runId ? store.listBatches(m.runId).filter((x) => x.milestoneId === m.id) : [];
    const ses = m.runId ? store.listSessions(m.runId) : [];
    let tokens = 0;
    if (!batches.length) tokenPartial = true;
    for (const bt of batches) {
      const own = ses.filter((s) => s.batchId === bt.id);
      const t = own.length ? sum(own.map((s) => countTokens(s.tokens))) : countTokens(bt.tokens);
      if (!t) tokenPartial = true;
      tokens += t;
    }
    const added = items.filter((i) => i.projectId === m.projectId && i.milestoneId === m.id && i.origin === 'ditambah').length;
    return { milestoneId: m.id, projectId: m.projectId, runId: m.runId, name: m.name, kind: m.kind, tokens, added, initial: m.initialItemCount };
  };
  const milestones = accepted.map(milestoneOf);

  const runOf = new Map(accepted.map((m) => [key(m.projectId, m.id), m.runId]));
  const fixes = new Map<string, number>();
  for (const i of items) if (i.fixOf) fixes.set(key(i.projectId, i.fixOf), (fixes.get(key(i.projectId, i.fixOf)) ?? 0) + 1);
  const pop = items.filter((i) => i.milestoneId && runOf.has(key(i.projectId, i.milestoneId)) && i.origin !== 'perbaikan');
  const revisedItems: RevisedItem[] = pop.map((i) => ({
    projectId: i.projectId, itemKey: i.itemKey, agent: i.agent ?? 'tanpa agent', runId: runOf.get(key(i.projectId, i.milestoneId!)) ?? null,
    fixes: fixes.get(key(i.projectId, i.itemKey)) ?? 0, retries: Math.max(0, i.attempts - 1),
  })).filter((i) => i.fixes + i.retries > 0);

  const counted = milestones.filter((m) => m.initial > 0), growthBasis = sum(counted.map((m) => m.initial));

  // shortcut: run dipilih dari sesi/aktivitas di rentang + run milestone proyek; run bebas tanpa sesi di rentang terlewat, tambah query pesan per rentang bila perlu.
  const runIds = new Set([...sessions.map((s) => s.runId), ...activities.map((x) => x.runId), ...allMs.flatMap((m) => (m.runId ? [m.runId] : []))]);
  const questions: OwnerQuestion[] = [];
  let pending = false;
  for (const runId of runIds) for (const m of store.listMessages(runId)) {
    if (!OWNER_KINDS.has(m.kind) || !within(m.createdAt, a, b)) continue;
    if (m.state === 'pending') pending = true;
    else if (m.state === 'answered' && m.answeredAt && m.answer?.from !== 'agent' && m.answer?.from !== 'system')
      questions.push({ messageId: m.id, runId, text: m.text, ms: ms(m.createdAt, m.answeredAt)! });
  }
  const anyWait = questions.length > 0 || sessions.length > 0 || pending;

  return {
    milestones, questions, revisedItems,
    tokensPerMilestone: milestones.length ? Math.round(sum(milestones.map((m) => m.tokens)) / milestones.length) : null, tokenPartial,
    waitTotal: anyWait ? sum(questions.map((q) => q.ms)) : null, waitMedian: median(questions.map((q) => q.ms)), pending,
    revisions: share(revisedItems.length, pop.length), revBasis: pop.length, revPartial: pop.some((i) => i.status === 'done' && i.attempts === 0),
    growth: share(sum(counted.map((m) => m.added)), growthBasis), growthBasis, growthPartial: counted.length < milestones.length,
  };
}

function batchMetric(value: number | null, previous: number | null, basis: number, prevBasis: number, partial: boolean, over?: number): BatchMetric {
  // Ambang mutlak UX 6.3: hanya basis periode ini yang harus >= 5.
  return { ...metric(value, previous, basis, prevBasis), flagged: over !== undefined && basis >= MIN_BASIS && value !== null && value > over, partial };
}

/** Angka batch Kesehatan kit untuk rentang [from, to) + pembanding periode sebelumnya. RangeError bila rentang tidak sah. */
export function metricsBatch(store: HealthStore, filter: HealthFilter): BatchMetrics {
  const c = batchBase(store, filter), p = batchBase(store, { ...filter, ...previousOf(filter) });
  const q = c.questions.length, pq = p.questions.length;
  const byAgent = new Map<string, number>();
  for (const i of c.revisedItems) byAgent.set(i.agent, (byAgent.get(i.agent) ?? 0) + 1);
  return {
    tokensPerMilestone: batchMetric(c.tokensPerMilestone, p.tokensPerMilestone, c.milestones.length, p.milestones.length, c.tokenPartial),
    ownerWaitMs: batchMetric(c.waitTotal, p.waitTotal, q, pq, c.pending),
    ownerWaitMedianMs: batchMetric(c.waitMedian, p.waitMedian, q, pq, c.pending, WAIT_FLAG_MS),
    revisions: batchMetric(c.revisions, p.revisions, c.revBasis, p.revBasis, c.revPartial, REVISION_FLAG_PCT),
    backlogGrowth: batchMetric(c.growth, p.growth, c.growthBasis, p.growthBasis, c.growthPartial, GROWTH_FLAG_PCT),
    milestones: c.milestones, questions: c.questions, revisedItems: c.revisedItems,
    revisionsByAgent: [...byAgent].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0])).map(([agent, revisions]) => ({ agent, revisions })),
  };
}

// ---- API (kh02): bentuk respons mengikuti contract/health.ts ----
const IDS = ['tokensPerItem', 'tokensTotal', 'turns', 'workMs', 'waitMs'] as const;
type Rows = HealthDrill['rows'];

/** Jeda antar-sesi dalam satu run (sesi terurut per run lalu waktu mulai). */
function gaps(sessions: HealthSession[]) {
  const out: { runId: string; projectId: string; title: string; ms: number }[] = [];
  for (let i = 1; i < sessions.length; i++) {
    const p = sessions[i - 1], c = sessions[i];
    if (p.runId === c.runId && p.endedAt) out.push({ runId: c.runId, projectId: c.projectId, title: c.title, ms: ms(p.endedAt, c.startedAt) ?? 0 });
  }
  return out;
}

const BATCH_IDS = ['tokensPerMilestone', 'ownerWaitMs', 'ownerWaitMedianMs', 'revisions', 'backlogGrowth'] as const;
const BATCH_ISSUES = {
  ownerWaitMedianMs: 'Median waktu menunggu kamu lebih dari 30 menit.',
  revisions: 'Revisi berulang lebih dari 20% item.',
  backlogGrowth: 'Backlog melar lebih dari 25% dari item awal milestone.',
} as const;

export function kitHealth(store: HealthStore, filter: HealthFilter): KitHealth {
  const m = metricsBasic(store, filter), mb = metricsBatch(store, filter);
  const metrics = [
    ...IDS.map((id) => ({ id, value: m[id].value, base: m[id].basis, previous: m[id].previous, changePct: m[id].changePct, partial: false, flagged: m[id].flagged })),
    ...BATCH_IDS.map((id) => ({ id, value: mb[id].value, base: mb[id].basis, previous: mb[id].previous, changePct: mb[id].changePct, partial: mb[id].partial, flagged: mb[id].flagged })),
  ];
  const issues: KitHealth['issues'] = [];
  if (m.tokensPerItem.flagged) issues.push({ metric: 'tokensPerItem', text: 'Token per item melebihi 1,5x median periode sebelumnya.', link: '/kesehatan?drill=tokensPerItem' });
  for (const a of m.agents) if (a.flagged) issues.push({ metric: 'agents', text: `Agent ${a.agent} memakai lebih dari 40% token.`, link: '/kesehatan?drill=agents' });
  for (const [id, text] of Object.entries(BATCH_ISSUES) as [keyof typeof BATCH_ISSUES, string][]) if (mb[id].flagged) issues.push({ metric: id, text, link: `/kesehatan?drill=${id}` });
  const waitBy = new Map<string, number>();
  for (const g of gaps(store.healthRows(filter).sessions)) waitBy.set(g.projectId, (waitBy.get(g.projectId) ?? 0) + g.ms);
  return {
    range: m.range, previousRange: m.previousRange, metrics, issues,
    tokensPerMilestone: mb.milestones.map((x) => ({ milestoneId: x.milestoneId, kind: x.kind, tokens: x.tokens })), byAgent: m.agents,
    waitByProject: [...waitBy].map(([projectId, waitMs]) => ({ projectId, waitMs })).sort((a, b) => b.waitMs - a.waitMs),
    revisionsByAgent: mb.revisionsByAgent,
  };
}

const ITEM_PAGE = 50;
export function healthItems(store: Pick<Store, 'healthRows'>, filter: HealthFilter, sort: (typeof HEALTH_ITEM_SORTS)[number], dir: 'asc' | 'desc', page: number): HealthItems {
  validRange(filter);
  const all: HealthItemRow[] = itemsOf(store.healthRows(filter).activities).map((i) => ({ ...i, agents: [...i.agents] }));
  const k = dir === 'asc' ? 1 : -1;
  all.sort((x, y) => {
    const a = x[sort], b = y[sort];
    const c = typeof a === 'string' ? a.localeCompare(b as string) : (a as number) - (b as number);
    return k * c || x.projectId.localeCompare(y.projectId) || x.itemKey.localeCompare(y.itemKey);
  });
  return { items: all.slice((page - 1) * ITEM_PAGE, page * ITEM_PAGE), total: all.length };
}

/** Baris asal sebuah angka (maks 10); id tak dikenal ditolak di rute. */
export function healthDrill(store: HealthStore, metric: HealthMetricId, filter: HealthFilter): HealthDrill {
  validRange(filter);
  const { sessions, activities } = store.healthRows(filter);
  const top = (r: Rows) => ({ rows: r.filter((x) => x.value > 0).sort((a, b) => b.value - a.value || a.label.localeCompare(b.label)).slice(0, TOP) });
  const perRun = (f: (r: LongRun) => number) => {
    const runs = new Map<string, LongRun>();
    for (const s of sessions) {
      const r = runs.get(s.runId) ?? { runId: s.runId, projectId: s.projectId, title: s.title, durationMs: 0, turns: 0, tokens: 0 };
      r.durationMs += ms(s.startedAt, s.endedAt) ?? 0; r.turns++; r.tokens += countTokens(s.tokens);
      runs.set(s.runId, r);
    }
    return top([...runs.values()].map((r) => ({ label: r.title, value: f(r), runId: r.runId })));
  };
  switch (metric) {
    case 'tokensPerItem': return top(itemsOf(activities).filter((i) => i.done).map((i) => ({ label: `${i.projectId}/${i.itemKey}`, value: i.tokens, runId: i.runId, itemKey: i.itemKey })));
    case 'tokensTotal': return perRun((r) => r.tokens);
    case 'turns': return perRun((r) => r.turns);
    case 'workMs': return perRun((r) => r.durationMs);
    case 'waitMs': return top(gaps(sessions).map((g) => ({ label: g.title, value: g.ms, runId: g.runId })));
    case 'agents': {
      const by = new Map<string, { agent: string; runId: string; tokens: number }>();
      for (const a of activities) {
        const k = `${a.agent}\u0000${a.runId}`, e = by.get(k) ?? { agent: a.agent, runId: a.runId, tokens: 0 };
        e.tokens += countTokens(a.tokens); by.set(k, e);
      }
      return top([...by.values()].map((e) => ({ label: e.agent, value: e.tokens, runId: e.runId })));
    }
    case 'tokensPerMilestone': return top(batchBase(store, filter).milestones.map((x) => ({ label: x.name, value: x.tokens, runId: x.runId ?? '', milestoneId: x.milestoneId })));
    case 'backlogGrowth': return top(batchBase(store, filter).milestones.map((x) => ({ label: x.name, value: x.added, runId: x.runId ?? '', milestoneId: x.milestoneId })));
    case 'revisions': return top(batchBase(store, filter).revisedItems.map((i) => ({ label: `${i.projectId}/${i.itemKey}`, value: i.fixes + i.retries, runId: i.runId ?? '', itemKey: i.itemKey })));
    case 'ownerWaitMs': case 'ownerWaitMedianMs':
      return top(batchBase(store, filter).questions.map((x) => ({ label: x.text.slice(0, 120), value: x.ms, runId: x.runId, messageId: x.messageId })));
  }
}
