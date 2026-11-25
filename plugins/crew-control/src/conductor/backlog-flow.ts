// BacklogFlow (ARCHITECTURE 7.B langkah 1-3): run "lanjut backlog" sampai milestone disetujui.
// start: snapshot -> usulan milestone di Chat, run needs_owner tanpa sesi. approve: milestone + run running.
// change (Ubah): sesi singkat agent backlog, lalu snapshot dibaca ulang dan usulan baru menggantikan yang lama.
// Batch (langkah 4, bk04): snapshot -> sesi baru `--crew --milestone` -> snapshot -> diff -> commit -> Batch + item cermin + pesan sistem.
// Keputusan sesudah batch (langkah 5-6, bk05): decide(); jawaban checkpoint lewat answerDecision, jeda commit gagal dilanjutkan lewat resume.
import crypto from 'node:crypto';
import type { Message, MessageV2, Run } from '../contract/index.js';
import { BacklogOp, type BacklogConfig, type BacklogPort, type BacklogSnapshot } from '../backlog/index.js';
import { HarnessError, type Harness } from '../harness/index.js';
import { projectId } from '../projects.js';
import type { Store } from '../store/index.js';
import type { BatchRow, ItemRow, MilestoneRow, RunMeta } from '../store/types.js';
import { commitBatch, GitError } from '../git.js';
import type { Conductor } from './index.js';
import { canTransition } from './status.js';
import { backlogPrompts } from '../teams/catalog.js';

const CLOSED = ['done', 'rejected', 'parked'];
const ACTIVE: MilestoneRow['status'][] = ['running', 'ready_review'];
const now = () => new Date().toISOString();

const ORIGINS: ItemRow['origin'][] = ['asli', 'perbaikan', 'ditambah'];
/** Masih bisa dikerjakan batch berikutnya (gagal tidak: keputusannya di bk05). */
const open = (status: string) => !CLOSED.includes(status) && status !== 'failed';
const ZERO = () => ({ input: 0, output: 0, cacheRead: 0, cacheWrite: 0 });

export interface BacklogFlowOptions {
  store: Store; harness: Harness; conductor: Conductor; port: BacklogPort;
  /** Konfigurasi backlog tim run (team.json `backlog`). */
  config: (teamId: string | null) => BacklogConfig;
  /** Template perintah backlog tim run (team.json, perintah `kind: backlog`); undefined = tim tidak punya. */
  template: (teamId: string | null) => string | undefined;
  /** Ukuran batch efektif proyek (pengaturan proyek, lalu bawaan). */
  batchSize: (projectId: string) => number;
  /** Pengganti git.commitBatch (tes). */
  commit?: (dir: string, message: string) => { hash: string } | GitError;
}

export class BacklogFlow {
  private editing = new Set<string>(); // run yang sedang menjalankan sesi Ubah

  constructor(private o: BacklogFlowOptions) {
    const prev = o.harness.onSessionDone;
    o.harness.onSessionDone = (run) => prev?.(run) || this.afterEdit(run) || this.afterBatch(run);
    const prevLimit = o.harness.limitRestart;
    o.harness.limitRestart = (run) => prevLimit?.(run) ?? this.repeatBatch(run);
    // 'end' = proses sesi sudah keluar (semua jenis akhir): tulis yang diantrekan selama sesi diterapkan sebelum onSessionDone membaca snapshot
    const prevTurn = o.harness.onTurn;
    o.harness.onTurn = (runId, ev) => { prevTurn?.(runId, ev); if (ev === 'end') this.flushQueued(runId); };
  }

  /** Antrean tulis port (selama sesi berjalan) dijalankan; galat dicatat di Chat agar tidak hilang diam-diam. */
  private flushQueued(runId: string) {
    const run = this.o.store.getRun(runId);
    if (!run || !this.o.port.pending(run.project)) return;
    try {
      const r = this.o.port.flush(run.project, this.cfg(runId));
      this.system(runId, `${r.applied} perubahan backlog yang tertunda diterapkan.`);
    } catch (e) {
      console.error(e);
      this.system(runId, `Perubahan backlog yang tertunda gagal diterapkan: ${(e as Error).message}`);
    }
  }

  /** projectDir sudah divalidasi (resolveProject). 409 no_backlog bila tanpa backlog atau tanpa item tersisa. */
  start(spec: { projectDir: string; model?: string; meta: RunMeta }): Run {
    const cfg = this.o.config(spec.meta.teamId ?? null);
    const snap = this.o.port.snapshot(spec.projectDir, cfg);
    const pid = projectId(spec.projectDir);
    const target = snap && this.pick(pid, snap);
    if (!target) throw new HarnessError('no_backlog', snap ? 'Backlog tidak punya item tersisa.' : 'Folder ini belum punya docs/backlog.json.', 409);
    this.o.conductor.admit(spec.projectDir, null);
    const run: Run = {
      id: crypto.randomUUID(), project: spec.projectDir, projectName: spec.projectDir.split(/[\\/]/).pop()!, prompt: spec.meta.title ?? 'Lanjut backlog',
      model: spec.model ?? null, origin: 'dashboard', status: 'needs_owner', reason: null, lastLog: null, sessionId: null,
      pending: 1, tokens: null, startedAt: now(), endedAt: null, durationMs: null,
    };
    this.o.store.saveRun(run, { ...spec.meta, projectId: pid, origin: 'dashboard' });
    this.propose(run, target);
    return run;
  }

  /** Run tertahan tanpa sesi yang menunggu usulan milestone (pesan pemilik = Ubah). */
  holds(runId: string): boolean {
    const run = this.o.store.getRun(runId);
    return !!run && run.status === 'needs_owner' && !run.sessionId && !!this.pendingProposal(runId);
  }

  /** Setujui usulan: milestone running, run running. Jawaban pertama menang (cek + tulis sinkron, tanpa await di antaranya). */
  approve(runId: string, messageId: string): MessageV2 {
    const msg = this.o.store.getMessage(messageId) as MessageV2 | undefined;
    if (!msg || msg.runId !== runId) throw new HarnessError('not_found', 'Pesan tidak ditemukan.', 404);
    if (msg.kind !== 'milestone') throw new HarnessError('wrong_kind', 'Pesan ini bukan usulan milestone.', 400);
    if (msg.state !== 'pending') throw new HarnessError('already_answered', 'Usulan ini sudah dijawab.', 409, { state: msg.state });
    const run = this.o.store.getRun(runId)!;
    const ms = this.o.store.getMilestone(msg.ref?.milestoneId ?? '');
    if (!ms) throw new HarnessError('not_found', 'Milestone tidak ditemukan.', 404);
    const other = this.o.store.listMilestones(ms.projectId).find((m) => m.id !== ms.id && ACTIVE.includes(m.status));
    if (other) throw new HarnessError('invalid_transition', `Milestone "${other.name}" masih berjalan atau menunggu review.`, 409, { activeMilestoneId: other.id });
    if (!canTransition(run.status, 'running')) throw new HarnessError('invalid_transition', `Status run tidak bisa berubah dari ${run.status} ke running.`, 409, { from: run.status, to: 'running' });
    this.o.conductor.admit(run.project, runId); // kapasitas dicek sebelum ada yang ditulis
    const at = now();
    this.o.store.saveMilestone({ ...ms, status: 'running', approvedAt: at, runningAt: at, runId, initialItemCount: msg.proposal?.items.length ?? 0 });
    const answered: MessageV2 = { ...msg, state: 'answered', answeredAt: at, answer: { from: 'dashboard', answers: null, decision: null, reason: null } };
    this.o.store.saveMessage(answered);
    this.o.store.saveRun({ ...run, status: 'running', reason: null, pending: 0 });
    this.nextBatch(runId, this.o.store.getMilestone(ms.id)!);
    return answered;
  }

  /** Ubah: pesan pemilik dijalankan sebagai sesi singkat agent backlog; selesai -> usulan dibaca ulang (afterEdit). */
  change(runId: string, text: string): Message {
    if (!this.holds(runId)) throw new HarnessError('run_not_active', 'Run ini tidak sedang menunggu usulan milestone.', 409);
    const run = this.o.store.getRun(runId)!;
    const ms = this.o.store.getMilestone(this.pendingProposal(runId)!.ref?.milestoneId ?? '');
    this.o.conductor.admit(run.project, runId);
    const prompt = this.prompts(runId).edit.replace('{milestone}', () => ms?.backlogKey ?? '').replace('{note}', () => text);
    this.editing.add(runId);
    try { this.o.harness.startSession(runId, prompt); } catch (e) { this.editing.delete(runId); throw e; }
    const m: Message = { id: crypto.randomUUID(), runId, kind: 'owner', text, createdAt: now(), state: 'sent', questions: null, tool: null, answer: null, answeredAt: null, sentOnResume: false };
    this.o.store.saveMessage(m);
    return m;
  }

  /** Stop run tertahan tanpa sesi: usulan dibatalkan, proyek dilepas. Milestone tetap proposed. */
  stop(runId: string): Run {
    const run = this.o.store.getRun(runId);
    if (!run) throw new HarnessError('not_found', 'Run tidak ditemukan.', 404);
    if (!this.holds(runId) && !this.parked(runId)) throw new HarnessError('run_not_active', 'Run ini tidak sedang menunggu usulan milestone.', 409);
    this.cancelProposal(runId);
    for (const d of this.pendingDecisions(runId)) this.o.store.saveMessage({ ...d, state: 'cancelled', answer: { from: 'system', answers: null, decision: null, reason: null } });
    const endedAt = now();
    const next: Run = { ...run, status: 'stopped', reason: 'Dihentikan oleh pemilik.', pending: 0, endedAt, durationMs: Date.parse(endedAt) - Date.parse(run.startedAt) };
    this.o.store.saveRun(next);
    this.system(runId, 'Run dihentikan.');
    return next;
  }

  /** Catatan pemilik per item asal (dari item perbaikan di backlog.json). Backlog tak terbaca = kosong. */
  fixNotes(projectDir: string, teamId: string | null): Map<string, string[]> {
    const out = new Map<string, string[]>();
    try {
      for (const i of this.o.port.snapshot(projectDir, this.o.config(teamId))?.items ?? []) {
        if (i.origin === 'perbaikan' && typeof i.fixOf === 'string' && typeof i.notes === 'string') out.set(i.fixOf, [...(out.get(i.fixOf) ?? []), i.notes]);
      }
    } catch { /* tampilan review tetap jalan tanpa catatan */ }
    return out;
  }

  /** Setujui review: milestone accepted; bila run menunggu review, milestone berikutnya diusulkan (menunggu persetujuan pemilik) atau backlog habis. */
  accept(milestoneId: string): MilestoneRow {
    const ms = this.o.store.getMilestone(milestoneId);
    if (!ms) throw new HarnessError('not_found', 'Milestone tidak ditemukan.', 404);
    if (ms.status === 'accepted') throw new HarnessError('already_answered', 'Milestone ini sudah disetujui.', 409);
    if (ms.status !== 'ready_review') throw new HarnessError('milestone_not_ready', 'Milestone ini belum siap direview.', 409, { status: ms.status });
    const accepted: MilestoneRow = { ...ms, status: 'accepted', acceptedAt: now() };
    this.o.store.saveMilestone(accepted);
    const run = ms.runId ? this.o.store.getRun(ms.runId) : undefined;
    if (run?.status !== 'ready_review') return accepted;
    this.system(run.id, `Milestone ${ms.name} disetujui.`);
    try {
      const snap = this.o.port.snapshot(run.project, this.cfg(run.id));
      const target = snap && this.pick(ms.projectId, snap);
      if (target) {
        this.o.conductor.admit(run.project, run.id);
        const held: Run = { ...run, status: 'needs_owner', reason: null, sessionId: null, pending: 1 };
        this.o.store.saveRun(held);
        this.propose(held, target);
      } else {
        const endedAt = now();
        this.o.store.saveRun({ ...run, status: 'done', reason: 'Backlog habis', sessionId: null, pending: 0, endedAt, durationMs: Date.parse(endedAt) - Date.parse(run.startedAt) });
        this.system(run.id, 'Backlog habis.');
      }
    } catch (e) {
      this.system(run.id, `Milestone berikutnya belum bisa diusulkan: ${(e as Error).message}`);
    }
    return accepted;
  }

  /** Kirim perbaikan: tiap catatan jadi item `perbaikan` (argv, bukan shell), milestone kembali running (review_round + 1), batch jalan lagi. */
  requestFixes(milestoneId: string, notes: { itemId: string; note: string }[]): { milestone: MilestoneRow; fixItems: ItemRow[] } {
    const ms = this.o.store.getMilestone(milestoneId);
    if (!ms) throw new HarnessError('not_found', 'Milestone tidak ditemukan.', 404);
    if (ms.status !== 'ready_review') throw new HarnessError('milestone_not_ready', 'Milestone ini belum siap direview.', 409, { status: ms.status });
    const mine = new Set(this.o.store.listItems(ms.projectId).filter((i) => i.milestoneId === ms.id).map((i) => i.itemKey));
    const bad = notes.filter((n) => !mine.has(n.itemId)).map((n) => n.itemId);
    if (bad.length) throw new HarnessError('item_not_in_milestone', 'Ada item yang bukan bagian milestone ini.', 400, { itemIds: bad });
    const run = ms.runId ? this.o.store.getRun(ms.runId) : undefined;
    if (!run || !canTransition(run.status, 'running')) throw new HarnessError('run_not_active', 'Run milestone ini sudah tidak bisa dilanjutkan.', 409);
    this.o.conductor.admit(run.project, run.id); // kapasitas dicek sebelum ada yang ditulis
    const round = ms.reviewRound + 1;
    const ids = notes.map((n, i) => `${n.itemId.slice(0, 40)}-fix${round}${i + 1}`);
    const ops = notes.map((n, i) => ({ op: 'add', id: ids[i], title: `Perbaikan: ${n.note.split(/\r?\n/)[0]!.slice(0, 100)}`, notes: n.note, milestone: ms.backlogKey, origin: 'perbaikan', fixOf: n.itemId }));
    try { this.o.port.apply(run.project, this.cfg(run.id), ops); } catch (e) {
      console.error(e); // detail hanya di log server
      throw new HarnessError('internal_error', 'Item perbaikan gagal ditulis ke backlog.', 500);
    }
    const snap = this.o.port.snapshot(run.project, this.cfg(run.id));
    if (!snap) throw new HarnessError('no_backlog', 'Folder ini belum punya docs/backlog.json.', 409);
    const next: MilestoneRow = { ...ms, status: 'running', reviewRound: round, readyReviewAt: null };
    this.o.store.saveMilestone(next);
    this.mirror(ms.projectId, snap, next, null, true);
    this.o.store.saveRun({ ...run, status: 'running', reason: null, endedAt: null, durationMs: null, pending: 0 });
    this.system(run.id, `Perbaikan diminta (${notes.length} item), putaran ${round}.`);
    this.nextBatch(run.id, next);
    const fixItems = this.o.store.listItems(ms.projectId).filter((i) => ids.includes(i.itemKey));
    return { milestone: this.o.store.getMilestone(ms.id)!, fixItems };
  }

  private afterEdit(run: Run): boolean {
    if (!this.editing.delete(run.id)) return false;
    const cfg = this.o.config(this.o.store.runTeamId(run.id));
    const pid = projectId(run.project);
    let target: ReturnType<BacklogFlow['pick']> = null;
    try { const snap = this.o.port.snapshot(run.project, cfg); target = snap && this.pick(pid, snap); } catch (e) {
      // backlog.json rusak setelah diubah agent: run tetap menunggu usulan lama, alasan di Chat
      this.o.store.saveRun({ ...run, status: 'needs_owner', sessionId: null, pending: 1 });
      this.system(run.id, `Backlog tidak bisa dibaca ulang: ${(e as Error).message}`);
      return true;
    }
    this.cancelProposal(run.id);
    if (!target) {
      const endedAt = now();
      this.o.store.saveRun({ ...run, status: 'done', reason: 'Backlog habis', sessionId: null, pending: 0, endedAt, durationMs: Date.parse(endedAt) - Date.parse(run.startedAt) });
      this.system(run.id, 'Backlog habis.');
      return true;
    }
    const held: Run = { ...run, status: 'needs_owner', sessionId: null, pending: 1 };
    this.o.store.saveRun(held);
    this.propose(held, target);
    return true;
  }

  /** Batch baru: snapshot sebelum (dicerminkan ke `items`) lalu sesi baru. Galat (backlog rusak, kapasitas) = run failed + alasan. */
  private nextBatch(runId: string, ms: MilestoneRow) {
    const run = this.o.store.getRun(runId)!;
    const pid = projectId(run.project);
    try {
      const snap = this.o.port.snapshot(run.project, this.cfg(runId));
      if (!snap) throw new Error('docs/backlog.json tidak ditemukan.');
      const first = !this.o.store.listBatches(runId).some((b) => b.milestoneId === ms.id);
      this.mirror(pid, snap, ms, null, !first);
      const size = this.o.batchSize(pid);
      const planned = snap.items.filter((i) => i.milestone === ms.backlogKey && open(i.status)).slice(0, size).map((i) => i.id);
      const started = this.o.harness.startSession(runId, this.batchPrompt(runId, ms));
      const b: BatchRow = { id: crypto.randomUUID(), runId, milestoneId: ms.id, number: this.o.store.listBatches(runId).length + 1, sessionId: started.sessionId,
        itemKeys: planned, commitHash: null, commitError: null, startedAt: now(), endedAt: null, tokens: ZERO(), result: null };
      this.o.store.saveBatch(b);
      this.tagSession(started.sessionId, b.id);
    } catch (e) {
      this.fail(runId, `Batch tidak bisa dimulai: ${(e as Error).message}`);
    }
  }

  /** Perintah sesi dari data tim run; tim tanpa perintah backlog = galat jelas (bukan menebak nama perintah). */
  private prompts(runId: string) {
    const t = this.o.template(this.o.store.runTeamId(runId));
    if (!t) throw new HarnessError('no_backlog', 'Tim run ini tidak punya perintah backlog di team.json.', 409);
    return backlogPrompts(t);
  }

  private batchPrompt(runId: string, ms: MilestoneRow) {
    const pid = projectId(this.o.store.getRun(runId)!.project);
    return this.prompts(runId).batch.replace('{batchSize}', () => String(this.o.batchSize(pid))).replace('{milestone}', () => ms.backlogKey);
  }

  /** Batch yang belum berakhir di run ini (dari DB, bukan memori: bertahan saat server restart). */
  private openBatch(runId: string) {
    return this.o.store.listBatches(runId).find((b) => !b.endedAt && b.milestoneId);
  }

  /** Limit di tengah batch: batch yang sama diulang di sesi baru (perintah run menangani item yang tertinggal). */
  private repeatBatch(run: Run): string | null {
    const b = this.openBatch(run.id);
    const ms = b && this.o.store.getMilestone(b.milestoneId!);
    return ms ? this.batchPrompt(run.id, ms) : null;
  }

  /** Sesi batch selesai: snapshot sesudah, diff terhadap cermin (= snapshot sebelum), commit, simpan, lalu keputusan. */
  private afterBatch(run: Run): boolean {
    const b = this.openBatch(run.id);
    if (!b) return false;
    const ms = this.o.store.getMilestone(b.milestoneId!)!;
    const pid = projectId(run.project);
    this.tagSession(run.sessionId, b.id);
    const tokens = ZERO();
    for (const x of this.o.store.listSessions(run.id)) if (x.batchId === b.id) for (const k of Object.keys(tokens) as (keyof typeof tokens)[]) tokens[k] += x.tokens[k];
    let after: BacklogSnapshot | null = null, why = 'docs/backlog.json tidak ditemukan.';
    try { after = this.o.port.snapshot(run.project, this.cfg(run.id)); } catch (e) { why = (e as Error).message; }
    if (!after) {
      this.o.store.saveBatch({ ...b, sessionId: run.sessionId, endedAt: now(), tokens });
      this.fail(run.id, `Backlog tidak bisa dibaca setelah batch ${b.number}: ${why}`);
      return true;
    }
    const before = { project: '', milestones: [], items: this.o.store.listItems(pid).map((i) => ({ id: i.itemKey, title: i.title, status: i.status, milestone: '' })) };
    const d = this.o.port.diff(before, after);
    const touched = d.changed.filter((c) => c.to === 'done' || c.to === 'failed');
    const result = { done: touched.filter((c) => c.to === 'done').map((c) => c.id), failed: touched.filter((c) => c.to === 'failed').map((c) => c.id), added: d.added };
    this.mirror(pid, after, ms, b.id, true);
    const keys = touched.length ? touched.map((c) => c.id) : b.itemKeys;
    const c = (this.o.commit ?? commitBatch)(run.project, `crew: ${ms.backlogKey} batch ${b.number} (${keys.join(', ')})`);
    const commitError = c instanceof GitError ? (c.kind === 'empty' ? null : c.message) : null;
    this.o.store.saveBatch({ ...b, sessionId: run.sessionId, itemKeys: keys, endedAt: now(), tokens, result, commitHash: c instanceof GitError ? null : c.hash, commitError });
    const sum = `${result.done.length} selesai, ${result.failed.length} gagal, ${result.added.length} ditambah`;
    this.system(run.id, `Batch ${b.number} selesai: ${sum}.${commitError ? ` Commit gagal: ${commitError}` : ''}`);
    this.decide(run.id, ms, after, touched.length + d.added.length > 0, commitError);
    return true;
  }

  /** Run backlog tertahan tanpa sesi di antara batch: dijeda (commit gagal) atau menunggu keputusan checkpoint. */
  parked(runId: string): boolean {
    const run = this.o.store.getRun(runId);
    return !!run && ['paused', 'needs_owner'].includes(run.status) && this.o.harness.activeRunId(run.project) !== runId
      && !this.openBatch(runId) && !!this.runningMilestone(run);
  }

  /** Lanjut dari jeda commit gagal: keputusan langkah 5 diulang dari snapshot sekarang (perubahan yang belum ter-commit ikut batch berikutnya). */
  resume(runId: string): Run {
    const run = this.o.store.getRun(runId)!;
    if (run.status !== 'paused' || !this.parked(runId)) throw new HarnessError('run_not_active', 'Run ini tidak sedang dijeda di antara batch.', 409);
    this.o.conductor.admit(run.project, runId);
    this.o.store.saveRun({ ...run, status: 'running', reason: null, pending: 0 });
    this.system(runId, 'Dilanjutkan.');
    this.proceed(runId);
    return this.o.store.getRun(runId)!;
  }

  /**
   * Jawaban item checkpoint (langkah 6). Dicatat dulu; `backlog decide` dijalankan di antara batch (decide), tidak saat sesi menulis backlog.json.
   * Run yang sedang menunggu keputusan terakhir langsung diteruskan. Jawaban pertama menang (cek + tulis sinkron).
   */
  answerDecision(runId: string, messageId: string, answer: string): MessageV2 {
    const msg = this.o.store.getMessage(messageId) as MessageV2 | undefined;
    if (!msg || msg.runId !== runId) throw new HarnessError('not_found', 'Pesan tidak ditemukan.', 404);
    if (msg.kind !== 'decision') throw new HarnessError('wrong_kind', 'Pesan ini bukan keputusan item.', 400);
    if (msg.state !== 'pending') throw new HarnessError('already_answered', 'Keputusan ini sudah dijawab.', 409, { state: msg.state });
    const op = BacklogOp.safeParse({ op: 'decide', id: msg.ref?.itemId, answer });
    if (!op.success) throw new HarnessError('invalid_answer', 'Jawaban tidak sah (1-2000 karakter, tidak diawali "--").', 400);
    const run = this.o.store.getRun(runId)!;
    const waiting = run.status === 'needs_owner' && this.parked(runId);
    const last = this.pendingDecisions(runId).length === 1;
    if (waiting && last) this.o.conductor.admit(run.project, runId); // kapasitas dicek sebelum ada yang ditulis
    const answered: MessageV2 = { ...msg, state: 'answered', answeredAt: now(), answer: { from: 'dashboard', answers: { [msg.text]: answer }, decision: null, reason: null } };
    this.o.store.saveMessage(answered);
    if (!waiting) return answered;
    if (!last) { this.o.store.saveRun({ ...run, pending: run.pending - 1 }); return answered; }
    this.o.store.saveRun({ ...run, status: 'running', reason: null, pending: 0 });
    this.proceed(runId);
    return answered;
  }

  private runningMilestone(run: Run) {
    return this.o.store.listMilestones(projectId(run.project)).find((m) => m.runId === run.id && m.status === 'running');
  }

  /** Keputusan langkah 5 di luar afterBatch (Lanjut, jawaban terakhir): snapshot sekarang, dianggap ada kemajuan. */
  private proceed(runId: string) {
    const run = this.o.store.getRun(runId)!;
    const ms = this.runningMilestone(run)!;
    let snap: BacklogSnapshot | null = null, why = 'docs/backlog.json tidak ditemukan.';
    try { snap = this.o.port.snapshot(run.project, this.cfg(runId)); } catch (e) { why = (e as Error).message; }
    if (!snap) return this.fail(runId, `Backlog tidak bisa dibaca: ${why}`);
    this.decide(runId, ms, snap, true, null);
  }

  private decisions(runId: string) {
    return (this.o.store.listMessages(runId) as MessageV2[]).filter((m) => m.kind === 'decision');
  }
  private pendingDecisions(runId: string) { return this.decisions(runId).filter((m) => m.state === 'pending'); }

  /** Jawaban yang sudah dicatat tetapi item-nya belum done di backlog: `backlog decide` sekarang (tidak ada sesi yang menulis). */
  private applyDecisions(run: Run, snap: BacklogSnapshot): number {
    const byId = new Map(snap.items.map((i) => [i.id, i]));
    const ops = this.decisions(run.id).filter((m) => m.state === 'answered' && m.ref?.itemId && byId.get(m.ref.itemId)?.status !== 'done' && byId.has(m.ref.itemId))
      .map((m) => ({ op: 'decide', id: m.ref!.itemId!, answer: Object.values(m.answer?.answers ?? {})[0] ?? '' }));
    if (ops.length) this.o.port.apply(run.project, this.cfg(run.id), ops);
    return ops.length;
  }

  // Langkah 5, berurutan: commit gagal -> paused; item failed (gagal 2x) -> run failed; checkpoint siap -> pesan decision;
  // semua item milestone selesai -> ready_review; backlog habis -> done; item bisa dikerjakan + kemajuan -> batch berikutnya;
  // hanya keputusan menunggu -> needs_owner tanpa sesi; selain itu failed (cegah berputar tanpa kemajuan).
  private decide(runId: string, ms: MilestoneRow, snap: BacklogSnapshot, progress: boolean, commitError: string | null) {
    const run = this.o.store.getRun(runId)!;
    if (commitError) {
      this.o.store.saveRun({ ...run, status: 'paused', reason: `Commit gagal: ${commitError}`, pending: 0 });
      this.system(runId, `Run dijeda. Commit gagal: ${commitError}. Perbaiki repo lalu tekan Lanjut.`);
      return;
    }
    const failed = snap.items.filter((i) => i.milestone === ms.backlogKey && i.status === 'failed');
    if (failed.length) {
      return this.fail(runId, failed.map((i) => `Item ${i.id} gagal 2 kali (agent ${typeof i.agent === 'string' ? i.agent : '-'}): ${typeof i.lastFailure === 'string' ? i.lastFailure : 'tanpa alasan'}.`).join(' '));
    }
    try {
      if (this.applyDecisions(run, snap)) { snap = this.o.port.snapshot(run.project, this.cfg(runId)) ?? snap; progress = true; }
    } catch (e) {
      return this.fail(runId, `Keputusan tidak bisa diterapkan ke backlog: ${(e as Error).message}`);
    }
    const all = new Map(snap.items.map((i) => [i.id, i]));
    const mine = snap.items.filter((i) => i.milestone === ms.backlogKey);
    const asked = new Set(this.decisions(runId).map((m) => m.ref?.itemId));
    for (const i of mine) {
      const ready = i.status === 'todo' && ((i.needs as string[] | undefined) ?? []).every((n) => all.get(n)?.status === 'done');
      if (typeof i.checkpoint === 'string' && i.checkpoint && ready && !asked.has(i.id)) this.ask(runId, ms, i.id, i.checkpoint);
    }
    if (!mine.some((i) => !CLOSED.includes(i.status))) {
      if (mine.length || snap.items.some((i) => !CLOSED.includes(i.status))) {
        this.o.store.saveMilestone({ ...this.o.store.getMilestone(ms.id)!, status: 'ready_review', readyReviewAt: now() });
        this.o.store.saveRun({ ...this.o.store.getRun(runId)!, status: 'ready_review', reason: null, sessionId: null, pending: 0 });
        return this.system(runId, `Milestone ${ms.name} siap review.`);
      }
      // milestone kosong dan backlog tidak punya item tersisa: tidak ada yang perlu direview
      this.o.store.saveMilestone({ ...this.o.store.getMilestone(ms.id)!, status: 'accepted', acceptedAt: now() });
      const endedAt = now();
      this.o.store.saveRun({ ...this.o.store.getRun(runId)!, status: 'done', reason: 'Backlog habis', sessionId: null, pending: 0, endedAt, durationMs: Date.parse(endedAt) - Date.parse(run.startedAt) });
      return this.system(runId, 'Backlog habis.');
    }
    if (progress && mine.some((i) => open(i.status) && !i.checkpoint)) return this.nextBatch(runId, ms);
    const waiting = this.pendingDecisions(runId).length;
    if (waiting) {
      this.o.store.saveRun({ ...this.o.store.getRun(runId)!, status: 'needs_owner', reason: null, sessionId: null, pending: waiting });
      return;
    }
    const left = mine.filter((i) => !CLOSED.includes(i.status));
    this.fail(runId, `Item belum selesai tanpa kemajuan: ${left.map((i) => `${i.id} (${i.status})`).join(', ')}.`);
  }

  private ask(runId: string, ms: MilestoneRow, itemId: string, question: string) {
    const m: MessageV2 = {
      id: crypto.randomUUID(), runId, kind: 'decision', source: 'backlog', text: question.slice(0, 2000), createdAt: now(), state: 'pending',
      questions: null, tool: null, answer: null, answeredAt: null, sentOnResume: false, ref: { itemId, milestoneId: ms.id }, proposal: null,
    };
    this.o.store.saveMessage(m);
  }

  /** Cermin `items` dari snapshot. Item baru di milestone berjalan setelah batch pertama dimulai = asal `ditambah` (bahan metrik F9). */
  private mirror(pid: string, snap: BacklogSnapshot, ms: MilestoneRow, batchId: string | null, midMilestone: boolean) {
    const rows = new Map(this.o.store.listItems(pid).map((i) => [i.itemKey, i]));
    const msIds = new Map(this.o.store.listMilestones(pid).map((m) => [m.backlogKey, m.id]));
    const at = now();
    for (const i of snap.items) {
      const row = rows.get(i.id);
      const status = String(i.status);
      const title = String(i.title ?? i.id);
      if (row && row.status === status && row.title === title) continue;
      const declared = ORIGINS.find((o) => o === i.origin);
      const finished = (status === 'done' || status === 'failed') && row?.status !== status;
      this.o.store.saveItem({
        projectId: pid, itemKey: i.id, milestoneId: msIds.get(i.milestone) ?? null, title,
        agent: typeof i.agent === 'string' ? i.agent : row?.agent ?? null, type: typeof i.type === 'string' ? i.type : row?.type ?? null, status,
        attempts: typeof i.attempts === 'number' ? i.attempts : (row?.attempts ?? 0) + (finished && batchId ? 1 : 0),
        origin: row?.origin ?? declared ?? (midMilestone && i.milestone === ms.backlogKey ? 'ditambah' : 'asli'),
        fixOf: row?.fixOf ?? (typeof i.fixOf === 'string' ? i.fixOf : null), firstSeenAt: row?.firstSeenAt ?? at,
        doneAt: status === 'done' ? row?.doneAt ?? at : null, doneBatchId: status === 'done' ? row?.doneBatchId ?? batchId : null, tokens: row?.tokens ?? ZERO(),
      });
    }
  }

  private tagSession(sessionId: string | null, batchId: string) {
    const row = sessionId ? this.o.store.getSession(sessionId) : undefined;
    if (row && row.batchId !== batchId) this.o.store.saveSession({ ...row, batchId, kind: 'batch' });
  }

  private fail(runId: string, reason: string) {
    const run = this.o.store.getRun(runId)!;
    const endedAt = now();
    this.o.store.saveRun({ ...run, status: 'failed', reason, sessionId: run.sessionId, pending: 0, endedAt, durationMs: Date.parse(endedAt) - Date.parse(run.startedAt) });
    this.system(runId, `Run gagal. ${reason}`);
  }

  private cfg(runId: string) { return this.o.config(this.o.store.runTeamId(runId)); }

  /** Milestone pertama (urutan backlog) yang masih punya item tersisa; baris DB dibuat `proposed` bila belum ada. */
  private pick(pid: string, snap: BacklogSnapshot) {
    const rows = this.o.store.listMilestones(pid);
    for (const sm of snap.milestones) {
      const items = snap.items.filter((i) => i.milestone === sm.id && !CLOSED.includes(i.status)).map((i) => ({ id: i.id, title: String(i.title ?? i.id) }));
      if (!items.length) continue;
      const row = rows.find((r) => r.backlogKey === sm.id);
      if (row?.status === 'accepted') continue;
      if (row && row.status !== 'proposed') throw new HarnessError('invalid_transition', `Milestone "${row.name}" sudah ${row.status}.`, 409, { milestoneId: row.id });
      const ms: MilestoneRow = row ? { ...row, name: sm.name, kind: sm.kind } : {
        id: crypto.randomUUID(), projectId: pid, backlogKey: sm.id, name: sm.name, kind: sm.kind, status: 'proposed', reviewRound: 0, runId: null,
        initialItemCount: 0, proposedAt: now(), approvedAt: null, runningAt: null, readyReviewAt: null, acceptedAt: null,
      };
      return { ms, items };
    }
    return null;
  }

  private propose(run: Run, t: { ms: MilestoneRow; items: { id: string; title: string }[] }) {
    this.o.store.saveMilestone({ ...t.ms, runId: run.id, initialItemCount: t.items.length });
    const m: MessageV2 = {
      id: crypto.randomUUID(), runId: run.id, kind: 'milestone', source: 'backlog', text: `Usulan milestone: ${t.ms.name} (${t.items.length} item).`,
      createdAt: now(), state: 'pending', questions: null, tool: null, answer: null, answeredAt: null, sentOnResume: false,
      ref: { milestoneId: t.ms.id }, proposal: { milestoneId: t.ms.id, name: t.ms.name, items: t.items },
    };
    this.o.store.saveMessage(m);
  }

  private pendingProposal(runId: string) {
    return (this.o.store.listMessages(runId) as MessageV2[]).find((m) => m.kind === 'milestone' && m.state === 'pending');
  }

  private cancelProposal(runId: string) {
    const p = this.pendingProposal(runId);
    if (p) this.o.store.saveMessage({ ...p, state: 'cancelled', answer: { from: 'system', answers: null, decision: null, reason: null } });
  }

  private system(runId: string, text: string) {
    const m: MessageV2 = { id: crypto.randomUUID(), runId, kind: 'system', source: 'system', text, createdAt: now(), state: null, questions: null, tool: null, answer: null, answeredAt: null, sentOnResume: false, ref: null, proposal: null };
    this.o.store.saveMessage(m);
  }
}
