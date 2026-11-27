// Penyimpanan di balik satu modul (node:sqlite). Bagian lain hanya memakai kelas ini.
// Setiap tulisan run/pesan sekaligus menjadi event berurutan (seq) untuk SSE dan pemutaran ulang.
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { EventEmitter } from 'node:events';
import { TERMINAL_STATUSES, type Message, type MessageV2, type Run, type RunEvent, type ToolEvent } from '../contract/index.js';
import { migrate } from './migrations.js';
import * as q from './queries.js';
import * as q2 from './queries2.js';
import * as q3 from './queries3.js';
import * as k from './kota.js';
import type { GuestVisitRow, ProjectCity, ResidentRow, RunGapRow, RunQueueRow } from './types.js';
import { archiveTokens, selectRunMeta, type RunArchive } from './archive.js';
import type { ActivityRow, BatchRow, EvidenceRow, ItemRow, NotificationRow, PushSubRow, RuleRow, MilestoneRow, ProjectRow, RunMeta, SessionRow } from './types.js';
export type * from './types.js';
export type { RunArchive } from './archive.js';

const ALL = Symbol('all');

export class Store {
  private db: DatabaseSync;
  private bus = new EventEmitter();

  constructor(file: string) {
    if (file !== ':memory:') fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
    this.db = new DatabaseSync(file);
    this.db.exec('PRAGMA journal_mode = WAL');
    migrate(this.db);
    this.bus.setMaxListeners(100);
  }

  private emit(runId: string, type: RunEvent['type'], data: unknown): RunEvent {
    const at = new Date().toISOString();
    const ev = { seq: q.insertEvent(this.db, runId, type, at, data), runId, at, type, data } as RunEvent;
    this.bus.emit(runId, ev);
    this.bus.emit(ALL, ev);
    return ev;
  }

  /** Perubahan status sekaligus dicatat sebagai event `status` (dari, ke, alasan, waktu), siapa pun penulisnya. */
  saveRun(run: Run, meta: RunMeta = {}): void {
    const from = q.selectRun(this.db, run.id)?.status ?? null;
    q.upsertRun(this.db, run);
    q2.upsertRunMeta(this.db, run, meta);
    this.emit(run.id, 'run', run);
    if (from !== run.status) this.emit(run.id, 'status', { from, to: run.status, reason: run.reason, at: new Date().toISOString() });
  }

  /** Run belum berakhir (semua asal), untuk cek satu run aktif per proyek dan kapasitas. */
  listActiveRuns(): { run: Run; origin: string }[] { return q.selectActiveRuns(this.db); }

  /** team_id run (kolom v2), untuk mencocokkan agent dengan tim saat sesi dilanjutkan. */
  runTeamId(runId: string): string | null {
    return (this.db.prepare('SELECT team_id FROM runs WHERE id = ?').get(runId) as { team_id: string | null } | undefined)?.team_id ?? null;
  }

  getRun(id: string): Run | undefined {
    return q.selectRun(this.db, id);
  }

  listRuns(project?: string, limit = 50): Run[] {
    return q.selectRuns(this.db, project, limit);
  }

  // Entitas v2: hanya simpan dan baca; tidak ada penghapusan atau pemangkasan.
  saveProject(p: ProjectRow): void { q2.upsertProject(this.db, p); }
  getProject(id: string): ProjectRow | undefined { return q2.selectProject(this.db, id); }
  listProjects(): ProjectRow[] { return q2.selectProjects(this.db); }
  saveSession(s: SessionRow): void { q2.upsertSession(this.db, s); }
  getSession(id: string): SessionRow | undefined { return q2.selectSession(this.db, id); }
  listSessions(runId: string): SessionRow[] { return q2.selectSessions(this.db, runId); }
  saveMilestone(m: MilestoneRow): void { q2.upsertMilestone(this.db, m); if (m.runId) this.emit(m.runId, 'milestone', m); }
  getMilestone(id: string): MilestoneRow | undefined { return q2.selectMilestone(this.db, id); }
  listMilestones(projectId: string): MilestoneRow[] { return q2.selectMilestones(this.db, projectId); }
  saveBatch(b: BatchRow): void { q2.upsertBatch(this.db, b); this.emit(b.runId, 'batch', b); }
  listBatches(runId: string): BatchRow[] { return q2.selectBatches(this.db, runId); }
  saveItem(i: ItemRow): void { q2.upsertItem(this.db, i); }
  listItems(projectId: string): ItemRow[] { return q2.selectItems(this.db, projectId); }

  // Kota (ARCHITECTURE 5)
  projectCity(id: string): ProjectCity | undefined { return k.selectCity(this.db, id); }
  /** Nomor petak bebas terkecil; tetap sekali diberikan, walau gedung disembunyikan. */
  assignPlot(projectId: string): number | undefined { return k.assignPlot(this.db, projectId); }
  hideProject(id: string, at = new Date().toISOString()): void { k.hideProject(this.db, id, at); }
  unhideProject(id: string): void { k.unhideProject(this.db, id); }
  markFullstack(id: string): void { k.markFullstack(this.db, id); }
  addResidentLoad(projectId: string, agent: string, skill: string, at = new Date().toISOString()): void { k.addResidentLoad(this.db, projectId, agent, skill, at); }
  listResidents(projectId: string): ResidentRow[] { return k.selectResidents(this.db, projectId); }
  startGuestVisit(v: Omit<GuestVisitRow, 'endedAt'>): void { k.startVisit(this.db, v); }
  endGuestVisit(id: string, at = new Date().toISOString()): boolean { return k.endVisit(this.db, id, at); }
  listGuestVisits(projectId: string, openOnly = false): GuestVisitRow[] { return k.selectVisits(this.db, projectId, openOnly); }
  addRunGap(g: RunGapRow): void { k.insertGap(this.db, g); }
  listRunGaps(projectId: string): RunGapRow[] { return k.selectGaps(this.db, projectId); }
  enqueueRun(q: Pick<RunQueueRow, 'id' | 'projectId' | 'prompt' | 'model' | 'createdAt'>): void { k.enqueue(this.db, q); }
  /** Antrean menunggu, terlama dulu (FIFO). */
  listQueuedRuns(projectId?: string): RunQueueRow[] { return k.selectWaiting(this.db, projectId); }
  markQueuedStarted(id: string, runId: string): boolean { return k.markQueueStarted(this.db, id, runId); }
  cancelQueuedRun(id: string, at = new Date().toISOString()): boolean { return k.cancelQueued(this.db, id, at); }
  getEnergyThresholds(): { cacheReadPerItem: number; orchestratorShare: number } {
    const n = (key: string, d: number) => { const raw = this.getSetting(key); const v = Number(raw); return raw !== undefined && Number.isFinite(v) ? v : d; };
    return { cacheReadPerItem: n('energy.cache_read_per_item', 2040000), orchestratorShare: n('energy.orchestrator_share', 20) };
  }
  setHeartbeat(at = new Date().toISOString()): void { this.setSetting('server.heartbeat_at', at); }
  getHeartbeat(): string | undefined { return this.getSetting('server.heartbeat_at'); }

  saveMessage(m: Message | MessageV2): void {
    q.upsertMessage(this.db, m);
    this.emit(m.runId, 'message', m as Message);
  }

  getMessage(id: string): Message | undefined {
    return q.selectMessage(this.db, id);
  }

  listMessages(runId: string): Message[] {
    return q.selectMessages(this.db, runId);
  }

  saveEvidence(e: EvidenceRow): void { q3.upsertEvidence(this.db, e); }
  getEvidence(id: string): EvidenceRow | undefined { return q3.selectEvidenceById(this.db, id); }
  listEvidence(projectId: string, itemKey?: string): EvidenceRow[] { return q3.selectEvidence(this.db, projectId, itemKey); }
  saveActivity(a: ActivityRow): void { q3.upsertActivity(this.db, a); this.emit(a.runId, 'activity', a); }
  listActivities(runId: string): ActivityRow[] { return q3.selectActivities(this.db, runId); }
  saveRule(r: RuleRow): void { q3.upsertRule(this.db, r); }
  listRules(projectId: string, includeRevoked = false): RuleRow[] { return q3.selectRules(this.db, projectId, includeRevoked); }
  savePushSub(s: PushSubRow): void { q3.upsertPushSub(this.db, s); }
  listPushSubs(): PushSubRow[] { return q3.selectPushSubs(this.db); }
  runMeta(runId: string) { return selectRunMeta(this.db, runId); }
  /** true bila kunci baru (belum pernah dikirim); false bila duplikat, jadi pemicu sama tidak dikirim dua kali (F6). */
  saveNotification(n: NotificationRow): boolean { return q3.upsertNotification(this.db, n); }
  getNotification(key: string): NotificationRow | undefined { return q3.selectNotification(this.db, key); }
  setSetting(key: string, value: string): void { q3.upsertSetting(this.db, key, value); }
  getSetting(key: string): string | undefined { return q3.selectSetting(this.db, key); }
  /** Baris sesi + aktivitas agent dalam rentang [from, to) untuk KitHealth. */
  healthRows(f: q3.HealthFilter) { return q3.selectHealth(this.db, f); }

  /** Id run terbaru dulu menurut saringan riwayat (F12). */
  searchRuns(f: q3.RunSearch) { return q3.searchRuns(this.db, f); }
  /** Hapus run dan data dashboard turunannya (F12). Pemanggil menolak run yang masih aktif. */
  deleteRun(id: string): void { q3.deleteRun(this.db, id); }

  /** Satu run lengkap untuk riwayat (F12) dan bahan metrik (F9). Hanya baca; undefined bila run tidak ada. */
  runArchive(runId: string): RunArchive | undefined {
    const run = this.getRun(runId);
    const meta = selectRunMeta(this.db, runId);
    if (!run || !meta) return undefined;
    const sessions = this.listSessions(runId), activities = this.listActivities(runId), batches = this.listBatches(runId);
    const miles = new Set(batches.map((b) => b.milestoneId).filter((x): x is string => !!x));
    const milestones = meta.projectId ? this.listMilestones(meta.projectId).filter((m) => m.runId === runId || miles.has(m.id)) : [];
    const keys = new Set<string>([...batches.flatMap((b) => [...b.itemKeys, ...(b.result?.added ?? []), ...(b.result?.done ?? []), ...(b.result?.failed ?? [])]), ...activities.map((a) => a.itemKey).filter((x): x is string => !!x)]);
    const ids = new Set(milestones.map((m) => m.id));
    const items = meta.projectId ? this.listItems(meta.projectId).filter((i) => keys.has(i.itemKey) || (i.milestoneId !== null && ids.has(i.milestoneId))) : [];
    const evidence = meta.projectId ? this.listEvidence(meta.projectId).filter((e) => items.some((i) => i.itemKey === e.itemKey)) : [];
    return {
      run, ...meta, sessions, activities, batches, milestones, items, evidence, messages: this.listMessages(runId),
      events: this.eventsAfter(runId, 0, Number.MAX_SAFE_INTEGER),
      durationMs: run.durationMs ?? (run.endedAt ? Math.max(0, Date.parse(run.endedAt) - Date.parse(run.startedAt)) : null),
      tokens: archiveTokens(sessions, activities),
    };
  }

  addTool(runId: string, t: ToolEvent): void {
    this.emit(runId, 'tool', t);
  }

  /** Langkah alat satu agent, digabung per toolUseId (mulai + hasil), <= `limit` terakhir. */
  agentSteps(runId: string, agent: string, limit = 200): ToolEvent[] { return q.selectAgentSteps(this.db, runId, agent, limit); }

  eventsAfter(runId: string, after: number, limit = 5000): RunEvent[] {
    return q.selectEventsAfter(this.db, runId, after, limit);
  }

  /** Replay lalu langganan dalam satu putaran sinkron, jadi tidak ada event yang terlewat di antaranya. */
  replayAndSubscribe(runId: string, after: number, fn: (e: RunEvent) => void): () => void {
    // Berhalaman sampai habis (halaman penuh = mungkin masih ada); semuanya sinkron sebelum langganan.
    const PAGE = 5000;
    for (;;) {
      const page = this.eventsAfter(runId, after, PAGE);
      for (const e of page) fn(e);
      if (page.length < PAGE) break;
      after = page[page.length - 1].seq;
    }
    this.bus.on(runId, fn);
    return () => this.bus.off(runId, fn);
  }

  /** Semua event semua run, hanya yang baru (tanpa replay); untuk Notifier. */
  subscribeAll(fn: (e: RunEvent) => void): () => void {
    this.bus.on(ALL, fn);
    return () => this.bus.off(ALL, fn);
  }

  /** Dipanggil saat server mulai: run yang masih "hidup" di data berarti prosesnya sudah tidak ada (Terputus). */
  markDisconnected(): number {
    let n = 0;
    for (const run of this.listRuns(undefined, 100000)) {
      if (TERMINAL_STATUSES.includes(run.status)) continue;
      // limit_paused tidak punya proses (dijadwal ulang main.ts); tanpa sesi berarti tak pernah punya proses: tidak ada yang terputus
      if (run.status === 'limit_paused' || (['ready_review', 'needs_owner'].includes(run.status) && !run.sessionId)) continue;
      for (const m of this.listMessages(run.id)) {
        if (m.state === 'pending' || m.state === 'queued') {
          this.saveMessage({ ...m, state: 'cancelled', answer: m.answer ?? { from: 'system', answers: null, decision: null, reason: null } });
        }
      }
      const endedAt = new Date().toISOString();
      this.saveRun({
        ...run, status: 'disconnected', pending: 0, endedAt, durationMs: Date.parse(endedAt) - Date.parse(run.startedAt),
        reason: 'Server dashboard berhenti atau dimulai ulang saat run berjalan.',
      });
      n++;
    }
    return n;
  }

  close() {
    this.db.close();
  }
}
