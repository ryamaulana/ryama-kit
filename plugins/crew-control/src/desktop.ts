// DesktopSessions (F10, ARCHITECTURE 7.G): sesi Claude Code dari aplikasi desktop -> run origin 'desktop' per session_id,
// lewat hook HTTP plugin crew-control. Antarmuka: handle(hookBody, signal) -> jawaban hook (bisa menunggu), answer, stop, owns.
// Sesi milik Harness (isOwnSession) dijawab {} tanpa dicatat: izinnya diputus tuan rumah stdio, bukan hook ini.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {
  DESKTOP_HOOK_EVENTS, TERMINAL_STATUSES, type AnswerRequest, type DesktopHookBody, type DesktopHookResponse, type Message, type Question, type Run, type ToolEvent,
} from './contract/index.js';
import { HarnessError, observeSkills, withAsker, type AgentFileOf, type Harness } from './harness/index.js';
import type { Skills } from './skills/index.js';
import { QuestionsInput, clip, nowIso, permissionSummary, summarize } from './harness/stream.js';
import { isInside, projectId } from './projects.js';
import type { ActivityRow, Store } from './store/index.js';
import { defaultRoot, itemOf, usage } from './transcripts.js';
import type { StopRegistry } from './conductor/stop.js';

// Agent tim (ARCHITECTURE 5): memanggil salah satunya menaikkan gedung ke kind fullstack.
const isTeamAgent = (t: string) => t.startsWith('fullstack-dev:') || t === 'ui-designer-kit:ui-designer';

// Agent paralel bekerja di worktree `.wt/<id>/`: id item bisa dibaca dari path file yang disentuh bila prompt tidak memuat "ITEM <id>".
// `.wt/paket/` berisi paket kerja semua item, bukan worktree.
const wtItem = (texts: readonly unknown[]): string | null => {
  for (const t of texts) {
    if (typeof t !== 'string') continue;
    for (const m of t.matchAll(/[\\/]\.wt[\\/]([a-z0-9][a-z0-9-]*)(?=[\\/])/g)) if (m[1] !== 'paket') return m[1]!;
  }
  return null;
};

const STOP_REASON = 'Dihentikan dari Crew Control';
const FILE_TOOLS = new Set(['Write', 'Edit', 'MultiEdit', 'NotebookEdit']);
const ZERO = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 };
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

interface Sess {
  runId: string; sessionId: string; pid: string; stopped: boolean; transcript: string | null; teamAgents: string[] | null;
  holds: Set<string>; acts: Map<string, ActivityRow>; rounds: Map<string, number>; // acts: agent_id Claude -> aktivitas
}
interface Hold { s: Sess; input: Record<string, unknown>; resolve: (r: DesktopHookResponse) => void }

export interface DesktopOptions {
  store: Store; harness: Harness; workRoot: string;
  /** Tim untuk run baru di proyek ini (menentukan agent "dalam tim"); null = tanpa tim. */
  teamIdFor?: (projectId: string) => string | null;
  teamAgentsOf?: (teamId: string) => string[] | null;
  transcriptRoot?: string; // default ~/.claude/projects
  /** PermissionRequest tertahan serentak (semua sesi); di atas batas dijawab {} = aplikasi desktop menanyakan sendiri. Default 32. */
  maxHolds?: number;
  /** Pendaftar penghenti run: Conductor.stop menanyai registry ini dulu sebelum Harness. */
  stops?: StopRegistry;
  /** Ledger skill; tanpa ini skill tidak dicatat. */
  skills?: Skills;
  agentFileOf?: AgentFileOf;
}

export class DesktopSessions {
  // shortcut: peta sesi tidak dibersihkan sampai server restart; cukup untuk satu pemilik, pangkas bila sesi mencapai ribuan.
  private bySession = new Map<string, Sess>();
  private byRun = new Map<string, Sess>();
  private holds = new Map<string, Hold>();
  private own = new Set<string>(); // sesi Harness yang pernah terlihat: hook terlambat setelah prosesnya selesai tetap diabaikan

  constructor(private o: DesktopOptions) { o.stops?.add(this); }

  /** Buang sesi sebuah run (dipakai saat run dihapus): tahanan dilepas {} supaya hook tidak menggantung, peta dibersihkan. */
  forget(runId: string): void {
    const s = this.byRun.get(runId);
    if (!s) return;
    this.releaseAll(s, {}, 'system');
    this.endSkills(s);
    this.byRun.delete(runId);
    if (this.bySession.get(s.sessionId) === s) this.bySession.delete(s.sessionId);
  }

  private endSkills(s: Sess) { this.o.skills?.observe({ type: 'session-end', buildingId: s.pid, session: s.sessionId, at: nowIso() }); }

  owns(runId: string): boolean { return this.byRun.has(runId); }

  async handle(b: DesktopHookBody, signal?: AbortSignal): Promise<DesktopHookResponse> {
    const sid = b.session_id, ev = b.hook_event_name;
    if (this.own.has(sid) || this.o.harness.isOwnSession(sid)) { this.own.add(sid); return {}; }
    if (!(DESKTOP_HOOK_EVENTS as readonly string[]).includes(ev)) return {};
    const fresh = ev === 'SessionStart' || ev === 'UserPromptSubmit';
    let s: Sess | null | undefined = this.bySession.get(sid);
    if (s && !this.o.store.getRun(s.runId)) { this.forget(s.runId); s = null; } // run dihapus pemilik (DELETE): sesi dibuang, kejadian berikutnya membuat run baru
    if (s?.stopped) { // pemilik menekan Stop: semua kejadian berikutnya dihentikan, kecuali pemilik mengetik lagi (run baru)
      if (!fresh) return { continue: false, stopReason: STOP_REASON };
      s = null;
    }
    if (!s) {
      if (ev === 'SessionEnd') return {};
      s = this.create(b);
      if (!s) return {};
    }
    if (b.transcript_path) s.transcript = b.transcript_path;
    if (ev === 'SessionStart') this.showBuilding(s);

    observeSkills(this.o.skills, { buildingId: s.pid, projectDir: this.run(s).project, transcript: s.transcript, agentFileOf: this.o.agentFileOf, activityIdOf: (id) => s.acts.get(id)?.id ?? null }, b);
    switch (ev) {
      case 'SessionStart': this.live(s); break;
      case 'UserPromptSubmit': {
        this.live(s);
        const run = this.run(s);
        if (!run.prompt && b.prompt) {
          const prompt = clip(b.prompt, 20000);
          this.o.store.saveRun({ ...run, prompt }, { title: b.prompt.slice(0, 80) });
        }
        break;
      }
      case 'PreToolUse': case 'PostToolUse': this.tool(s, b); break;
      case 'PermissionRequest': return this.permission(s, b, signal);
      case 'SubagentStart': this.subagentStart(s, b); break;
      case 'SubagentStop': {
        const a = b.agent_id ? s.acts.get(b.agent_id) : undefined;
        if (a && a.status === 'running') { a.status = 'done'; a.endedAt = nowIso(); this.o.store.saveActivity(a); }
        this.usage(s);
        break;
      }
      case 'Stop': {
        this.usage(s);
        const text = b.last_assistant_message?.trim();
        if (text) this.o.store.saveMessage(this.msg(s.runId, 'agent', clip(text, 20000)));
        this.finish(s, 'done', null);
        break;
      }
      case 'SessionEnd':
        this.usage(s);
        this.releaseAll(s, {}, 'system');
        this.failRunning(s);
        this.finish(s, 'done', null);
        break;
    }
    return {};
  }

  /** Jawaban dashboard untuk izin/pertanyaan yang ditahan. Aturan sama dengan Harness.answer; "always" tidak berlaku untuk sesi desktop. */
  answer(runId: string, messageId: string, body: AnswerRequest): Message {
    const msg = this.o.store.getMessage(messageId);
    if (!msg || msg.runId !== runId) throw new HarnessError('not_found', 'Pesan tidak ditemukan.', 404);
    if (msg.kind !== body.kind) throw new HarnessError('wrong_kind', `Pesan ini bertipe ${msg.kind}, bukan ${body.kind}.`, 400);
    if (msg.state !== 'pending') {
      throw new HarnessError('already_answered', msg.state === 'cancelled' ? 'Permintaan ini sudah dibatalkan.' : 'Sudah dijawab.', 409, {
        state: msg.state, answeredFrom: msg.answer?.from ?? null,
      });
    }
    const h = this.holds.get(messageId);
    if (!h) throw new HarnessError('not_active', 'Run ini tidak lagi menunggu jawaban.', 409);

    let answered: Message, response: DesktopHookResponse;
    if (body.kind === 'question') {
      const wanted = (msg.questions ?? []).map((q) => q.question);
      const given = Object.keys(body.answers);
      const unknown = given.filter((k) => !wanted.includes(k));
      const missing = wanted.filter((k) => !given.includes(k));
      if (unknown.length || missing.length) throw new HarnessError('invalid_answer', 'Jawaban harus mencakup tepat semua pertanyaan.', 400, { unknown, missing });
      const answers = Object.fromEntries(given.map((k) => { const v = body.answers[k]; return [k, Array.isArray(v) ? v.join(', ') : v]; }));
      response = decision({ behavior: 'allow', updatedInput: { ...h.input, answers } });
      answered = { ...msg, state: 'answered', answer: { from: 'dashboard', answers, decision: null, reason: null }, answeredAt: nowIso() };
    } else {
      if (body.decision === 'always') throw new HarnessError('rule_not_allowed', 'Selalu setujui tidak tersedia untuk sesi desktop. Pilih Izinkan atau Tolak.', 400);
      response = body.decision === 'allow'
        ? decision({ behavior: 'allow' })
        : decision({ behavior: 'deny', message: body.reason ? `Ditolak pemilik: ${body.reason}` : 'Ditolak pemilik.' });
      answered = { ...msg, state: 'answered', answeredAt: nowIso(), answer: { from: 'dashboard', answers: null, decision: body.decision, reason: body.reason ?? null } };
    }
    this.release(messageId);
    this.o.store.saveMessage(answered);
    h.resolve(response);
    this.live(h.s);
    return answered;
  }

  /** Stop: tolak yang tertahan, run berhenti; kejadian hook berikutnya dari sesi ini dijawab continue:false (berlaku di langkah alat berikutnya, T6). */
  stop(runId: string): Run {
    const s = this.byRun.get(runId);
    const run = this.o.store.getRun(runId);
    if (!run) throw new HarnessError('not_found', 'Run tidak ditemukan.', 404);
    if (!s || s.stopped || TERMINAL_STATUSES.includes(run.status)) return run; // idempoten
    s.stopped = true;
    this.releaseAll(s, decision({ behavior: 'deny', message: 'Dihentikan dari Crew Control.', interrupt: true }), 'system');
    this.failRunning(s);
    const next = this.finish(s, 'stopped', 'Dihentikan oleh pemilik.');
    this.o.store.saveMessage(this.msg(runId, 'system', 'Run dihentikan.'));
    return next;
  }

  // ---------- run per sesi ----------
  private create(b: DesktopHookBody): Sess | null {
    const cwd = b.cwd;
    if (!cwd || cwd.includes('\0') || !path.isAbsolute(cwd)) return null; // tanpa folder tidak ada proyek untuk ditampilkan
    const { store } = this.o;
    let dir = path.resolve(cwd), root = this.o.workRoot;
    try { dir = fs.realpathSync(cwd); } catch { /* folder sudah hilang: tampil dengan path asli */ }
    try { root = fs.realpathSync(this.o.workRoot); } catch { /* akar tidak ada: dianggap di luar */ }
    const name = path.basename(dir) || dir;
    const pid = projectId(dir);
    const teamId = this.o.teamIdFor?.(pid) ?? null;
    const run: Run = {
      id: crypto.randomUUID(), project: dir, projectName: name, prompt: '', model: b.model ?? null, origin: 'desktop', status: 'running',
      reason: null, lastLog: null, sessionId: b.session_id, pending: 0, tokens: null, startedAt: nowIso(), endedAt: null, durationMs: null,
    };
    store.saveRun(run, { projectId: pid, teamId, title: 'Sesi desktop', origin: 'desktop' });
    if (isInside(root, dir, true)) { // di luar folder kerja: tampil dengan path asli lewat run saja, tanpa entri proyek
      const old = store.getProject(pid);
      // Proyek yang lahir dari sesi desktop ikut tim run-nya (tim default), supaya layar proyek bisa memuat agent tim.
      store.saveProject({ id: pid, path: dir, name, teamId: old?.teamId ?? teamId, batchSize: old?.batchSize ?? null, lastCommandId: old?.lastCommandId ?? null, lastActivityAt: run.startedAt });
      store.assignPlot(pid);
    }
    if (!store.getSession(b.session_id)) {
      store.saveSession({ id: b.session_id, runId: run.id, batchId: null, kind: 'desktop', startedAt: run.startedAt, endedAt: null, end: null, modelUsed: null, tokens: { ...ZERO } });
    }
    const s: Sess = {
      runId: run.id, sessionId: b.session_id, pid, stopped: false, transcript: null, holds: new Set(), acts: new Map(), rounds: new Map(),
      teamAgents: teamId ? this.o.teamAgentsOf?.(teamId) ?? null : null,
    };
    this.bySession.set(b.session_id, s);
    this.byRun.set(run.id, s);
    return s;
  }

  /** SessionStart: gedung yang disembunyikan muncul lagi; petak diberikan bila belum (tetap sekali diberikan). */
  private showBuilding(s: Sess) {
    const { store } = this.o;
    if (!store.getProject(s.pid)) return; // di luar folder kerja: tidak ada gedung
    store.assignPlot(s.pid);
    if (store.projectCity(s.pid)?.hiddenAt) store.unhideProject(s.pid);
  }

  private run(s: Sess): Run { return this.o.store.getRun(s.runId)!; }

  /** Status sesuai kondisi: ada yang tertahan = needs_owner, selain itu running. Run done hidup lagi bila ada kejadian baru. */
  private live(s: Sess) {
    const run = this.run(s);
    if (s.stopped || (TERMINAL_STATUSES.includes(run.status) && run.status !== 'done')) return;
    const pending = s.holds.size, status = pending ? 'needs_owner' : 'running';
    if (run.status !== status || run.pending !== pending) {
      this.o.store.saveRun({ ...run, status, pending, reason: null, endedAt: null, durationMs: null });
    }
  }

  private finish(s: Sess, status: 'done' | 'stopped', reason: string | null): Run {
    this.endSkills(s); // tamu yang masih terbuka pergi bersama giliran/sesinya
    const run = this.run(s);
    if (TERMINAL_STATUSES.includes(run.status) && run.status !== 'done') return run;
    const endedAt = nowIso();
    const next = { ...run, status, reason, pending: 0, endedAt, durationMs: Date.parse(endedAt) - Date.parse(run.startedAt) };
    this.o.store.saveRun(next);
    const row = this.o.store.getSession(s.sessionId);
    if (row && row.runId === s.runId) this.o.store.saveSession({ ...row, endedAt, end: status === 'stopped' ? 'stopped' : 'normal' });
    return next;
  }

  // ---------- langkah alat dan agent ----------
  private tool(s: Sess, b: DesktopHookBody) {
    this.live(s);
    const { store } = this.o;
    const act = b.agent_id ? s.acts.get(b.agent_id) : undefined;
    const name = b.tool_name ?? 'unknown';
    const post = b.hook_event_name === 'PostToolUse';
    const ev: ToolEvent = {
      name, summary: summarize(b.tool_input), subagent: !!act, at: nowIso(), agent: act?.agent ?? 'orkestrator',
      ...(b.tool_use_id ? { toolUseId: b.tool_use_id } : {}), input: b.tool_input ?? {}, status: post ? 'done' : 'running',
      ...(post ? { result: typeof b.tool_response === 'string' ? clip(b.tool_response, 20000) : clip(JSON.stringify(b.tool_response ?? ''), 20000) } : {}),
    };
    store.addTool(s.runId, ev);
    if (act && !post) {
      act.toolCount++;
      const input: Record<string, unknown> = isObj(b.tool_input) ? b.tool_input : {};
      const f = input.file_path ?? input.notebook_path;
      act.itemKey ??= wtItem([f, input.path, input.command]);
      if (FILE_TOOLS.has(name) && typeof f === 'string' && !act.files.includes(f)) act.files.push(f);
      store.saveActivity(act);
    }
  }

  private subagentStart(s: Sess, b: DesktopHookBody) {
    const id = b.agent_id;
    if (!id || s.acts.has(id)) return;
    this.live(s);
    const type = String(b.agent_type || 'general-purpose');
    const agent = type.split(':').pop()!; // "fullstack-dev:be" -> "be"
    if (isTeamAgent(type) && this.o.store.getProject(s.pid)) this.o.store.markFullstack(s.pid);
    const round = (s.rounds.get(agent) ?? 0) + 1;
    s.rounds.set(agent, round);
    const a: ActivityRow = {
      id: `agent-${id}`, runId: s.runId, sessionId: s.sessionId, agent, inTeam: s.teamAgents?.includes(agent) ?? false, itemKey: itemOf(b.prompt), round,
      status: 'running', startedAt: nowIso(), endedAt: null, modelUsed: null, toolCount: 0, files: [], tokens: { ...ZERO }, transcriptPath: b.transcript_path ?? s.transcript ?? null, agentType: b.agent_type ?? null,
    };
    s.acts.set(id, a);
    this.o.store.saveActivity(a);
  }

  private failRunning(s: Sess) {
    for (const a of s.acts.values()) {
      if (a.status !== 'running') continue;
      a.status = 'failed'; a.endedAt = nowIso();
      this.o.store.saveActivity(a);
    }
  }

  /** Token dan model dari transkrip (path divalidasi di dalam ~/.claude/projects oleh usage()); tanpa transkrip tidak mengubah apa pun. */
  private usage(s: Sess) {
    const u = usage(s.sessionId, s.transcript ?? undefined, this.o.transcriptRoot ?? defaultRoot());
    if (!u) return;
    const { store } = this.o;
    const run = this.run(s);
    store.saveRun({ ...run, tokens: u.tokens, model: run.model ?? u.modelUsed });
    const row = store.getSession(s.sessionId);
    if (row && row.runId === s.runId) store.saveSession({ ...row, tokens: u.tokens, modelUsed: u.modelUsed });
    for (const ua of u.agents) {
      const a = [...s.acts.values()].find((x) => x.id === `agent-${ua.agentId}`);
      if (a) {
        Object.assign(a, { tokens: ua.tokens, modelUsed: ua.modelUsed, toolCount: Math.max(a.toolCount, ua.toolCount), itemKey: ua.itemKey ?? a.itemKey ?? wtItem(a.files) });
        store.saveActivity(a);
      }
    }
  }

  // ---------- izin dan pertanyaan yang ditahan ----------
  private permission(s: Sess, b: DesktopHookBody, signal?: AbortSignal): Promise<DesktopHookResponse> | DesktopHookResponse {
    // Batas tahanan: cek dan holds.set terjadi sinkron di giliran yang sama, jadi permintaan serentak tidak bisa melewatinya.
    if (this.holds.size >= (this.o.maxHolds ?? 32)) return {};
    const tool = b.tool_name ?? 'unknown';
    const input = isObj(b.tool_input) ? b.tool_input : {};
    let m: Message;
    if (tool === 'AskUserQuestion') {
      const parsed = QuestionsInput.safeParse(input);
      if (!parsed.success) return {}; // format tak terbaca: biar aplikasi desktop menanyakan sendiri
      const questions: Question[] = parsed.data.questions.map((q) => ({
        question: clip(q.question, 2000), header: q.header ? clip(q.header, 200) : null, multiSelect: q.multiSelect ?? false,
        options: (q.options ?? []).map((o) => ({ label: clip(o.label, 500), description: o.description ? clip(o.description, 1000) : null })),
      }));
      m = { ...this.msg(s.runId, 'question', questions.map((q) => q.question).join('\n')), state: 'pending', questions };
    } else {
      m = { ...this.msg(s.runId, 'permission', `Izin untuk ${tool}`), state: 'pending', tool: { name: tool, summary: permissionSummary(input), why: 'Aplikasi desktop meminta izin ini.' } };
    }
    m = withAsker(m, this.run(s).project, b.agent_id ? s.acts.get(b.agent_id)?.agent ?? null : null);
    return new Promise((resolve) => {
      this.holds.set(m.id, { s, input, resolve });
      s.holds.add(m.id);
      this.o.store.saveMessage(m);
      this.live(s);
      // Koneksi ditutup Claude Code lebih dulu = pemilik menjawab di aplikasi desktop.
      if (signal?.aborted) this.closed(m.id);
      else signal?.addEventListener('abort', () => this.closed(m.id), { once: true });
    });
  }

  private closed(messageId: string) {
    const h = this.holds.get(messageId);
    const m = this.o.store.getMessage(messageId);
    if (!h || !m) return;
    this.release(messageId);
    this.o.store.saveMessage({ ...m, state: 'answered', answeredAt: nowIso(), answer: { from: 'desktop', answers: null, decision: null, reason: null } });
    h.resolve({});
    this.live(h.s);
  }

  private release(messageId: string) {
    const h = this.holds.get(messageId);
    this.holds.delete(messageId);
    h?.s.holds.delete(messageId);
  }

  /** Lepas semua yang tertahan dengan jawaban yang sama; pesannya dibatalkan. */
  private releaseAll(s: Sess, response: DesktopHookResponse, from: 'system' | 'agent' = 'agent') {
    for (const mid of [...s.holds]) {
      const h = this.holds.get(mid), m = this.o.store.getMessage(mid);
      this.release(mid);
      if (m && m.state === 'pending') this.o.store.saveMessage({ ...m, state: 'cancelled', answeredAt: nowIso(), answer: { from, answers: null, decision: null, reason: null } });
      h?.resolve(response);
    }
  }

  private msg(runId: string, kind: Message['kind'], text: string): Message {
    return { id: crypto.randomUUID(), runId, kind, text, createdAt: nowIso(), state: null, questions: null, tool: null, answer: null, answeredAt: null, sentOnResume: false };
  }
}

const decision = (d: { behavior: 'allow'; updatedInput?: Record<string, unknown> } | { behavior: 'deny'; message: string; interrupt?: boolean }): DesktopHookResponse =>
  ({ hookSpecificOutput: { hookEventName: 'PermissionRequest', decision: d } });
