// Conductor: arti sebuah run di atas Harness (satu proses claude). Bagian ini: penerimaan run (satu run aktif per proyek,
// kapasitas CREW_MAX_RUNS) dan transisi status tanpa sesi. Alur batch/milestone/limit menyusul (FreeFlow/BacklogFlow).
import { TERMINAL_STATUSES, type Message, type Run, type RunStatus } from '../contract/index.js';
import { HarnessError, type Harness } from '../harness/index.js';
import { projectKey, resolveProject } from '../projects.js';
import type { Store } from '../store/index.js';
import { canTransition, usesCapacity } from './status.js';
import { StopRegistry } from './stop.js';

export { HarnessError as ConductorError } from '../harness/index.js'; // satu kelas galat: server memetakannya ke format galat API
export { StopRegistry } from './stop.js';
export { canTransition, liveStatus, usesCapacity } from './status.js';

export class Conductor {
  /** Id antre yang sudah dimulai (Store belum punya baca-per-id; setelah restart id lama dibaca sebagai tidak ada). */
  private started = new Set<string>();
  readonly stops: StopRegistry;

  /** workRoot: bila ada, folder antre divalidasi ulang saat dimulai (folder bisa hilang/pindah selama antre). */
  constructor(private o: { store: Store; harness: Harness; maxRuns: number; workRoot?: string; stops?: StopRegistry }) {
    if (!Number.isInteger(o.maxRuns) || o.maxRuns < 1 || o.maxRuns > 3) throw new RangeError('CREW_MAX_RUNS harus 1..3.');
    this.stops = o.stops ?? new StopRegistry();
    // Proses sesi keluar = slot mungkin kosong. Tunda satu tick: Harness menyimpan status akhir run setelah event 'end'.
    const prev = o.harness.onTurn;
    o.harness.onTurn = (runId, ev) => { prev?.(runId, ev); if (ev === 'end') setImmediate(() => this.drain()); };
  }

  /** Mulai run dari gedung projectId; kapasitas penuh -> antre FIFO. project_busy bila gedung sudah punya run aktif atau antrean. */
  submit(spec: { projectDir: string; projectId: string; prompt: string; model?: string }): { run: Run } | { queued: { id: string; position: number; running: number; max: number } } {
    this.drain();
    const mine = this.o.store.listQueuedRuns(spec.projectId)[0];
    if (mine) throw new HarnessError('project_busy', 'Gedung ini sudah punya run yang mengantre.', 409, { queueId: mine.id });
    try {
      this.admit(spec.projectDir, null);
    } catch (e) {
      if ((e as HarnessError).code !== 'capacity') throw e;
      const id = crypto.randomUUID();
      const position = this.o.store.listQueuedRuns().length + 1;
      this.o.store.enqueueRun({ id, projectId: spec.projectId, prompt: spec.prompt, model: spec.model ?? null, createdAt: new Date().toISOString() });
      return { queued: { id, position, running: this.dashboardActive().filter(usesCapacity).length, max: this.o.maxRuns } };
    }
    return { run: this.o.harness.startRun({ projectDir: spec.projectDir, prompt: spec.prompt, model: spec.model, meta: { projectId: spec.projectId, origin: 'dashboard', title: spec.prompt.slice(0, 80) } }) };
  }

  /** Batalkan antre. not_found bila id tak dikenal; already_started bila sudah jadi run. */
  cancelQueued(id: string): void {
    if (this.o.store.cancelQueuedRun(id)) return;
    if (this.started.has(id)) throw new HarnessError('already_started', 'Run ini sudah dimulai.', 409);
    throw new HarnessError('not_found', 'Antrean tidak ditemukan.', 404);
  }

  /** Mulai antrean paling depan yang muat. Dipanggil otomatis saat sesi berakhir; aman dipanggil kapan saja. */
  drain(): void {
    for (const q of this.o.store.listQueuedRuns()) {
      const p = this.o.store.getProject(q.projectId);
      let dir: string;
      try {
        if (!p) throw new Error('gedung hilang');
        dir = this.o.workRoot ? resolveProject(this.o.workRoot, p.path) : p.path;
        this.admit(dir, null);
      } catch (e) {
        const code = (e as HarnessError).code;
        if (code === 'capacity') return; // FIFO: yang di belakang ikut menunggu
        if (code !== 'project_busy') this.o.store.cancelQueuedRun(q.id); // folder/gedung hilang: jangan menahan antrean
        continue;
      }
      try {
        const run = this.o.harness.startRun({ projectDir: dir, prompt: q.prompt, model: q.model ?? undefined, meta: { projectId: q.projectId, origin: 'dashboard', title: q.prompt.slice(0, 80) } });
        this.o.store.markQueuedStarted(q.id, run.id);
        this.started.add(q.id);
      } catch (e) {
        console.error(e);
        this.o.store.cancelQueuedRun(q.id);
      }
    }
  }

  /** Hentikan run: pemilik terdaftar (sesi terminal/desktop: ditandai berhenti) atau Harness (proses dimatikan langsung). */
  stop(runId: string): Run {
    return this.stops.stop(runId) ?? this.o.harness.stop(runId);
  }

  /** projectDir harus sudah divalidasi (resolveProject). */
  start(spec: { projectDir: string; prompt: string; model?: string }): Run {
    this.admit(spec.projectDir, null);
    return this.o.harness.startRun(spec);
  }

  /** Pesan pemilik. Run done terakhir dilanjutkan (sesi sama) hanya bila proyek bebas dan kapasitas ada. */
  chat(runId: string, text: string): Message {
    const run = this.o.store.getRun(runId);
    if (run?.origin === 'desktop') throw new HarnessError('desktop_no_prompt', 'Sesi desktop hanya bisa dihentikan dari sini.', 409);
    if (run && TERMINAL_STATUSES.includes(run.status) && this.o.harness.activeRunId(run.project) !== runId) this.admit(run.project, runId);
    return this.o.harness.sendMessage(runId, text);
  }

  /** Lanjutkan run failed/disconnected: admission sama dengan chat. */
  continue(runId: string): Run {
    const run = this.o.store.getRun(runId);
    if (run && ['failed', 'disconnected'].includes(run.status) && run.origin !== 'desktop' && this.o.harness.activeRunId(run.project) !== runId) this.admit(run.project, runId);
    return this.o.harness.continueFailed(runId);
  }

  /** Run aktif di proyek ini (proses hidup, atau tertahan di data: needs_owner/limit_paused/ready_review), atau null. */
  activeRunId(projectDir: string): string | null {
    return this.o.harness.activeRunId(projectDir) ?? this.dashboardActive().find((r) => projectKey(r.project) === projectKey(projectDir))?.id ?? null;
  }

  /** Transisi tanpa proses (limit, review, keputusan). Perubahan dicatat Store sebagai event `status`. */
  transition(runId: string, to: RunStatus, reason: string | null): Run {
    const run = this.o.store.getRun(runId);
    if (!run) throw new HarnessError('not_found', 'Run tidak ditemukan.', 404);
    if (!canTransition(run.status, to)) {
      throw new HarnessError('invalid_transition', `Status run tidak bisa berubah dari ${run.status} ke ${to}.`, 409, { from: run.status, to });
    }
    const end = TERMINAL_STATUSES.includes(to);
    const endedAt = end ? new Date().toISOString() : null;
    const next: Run = { ...run, status: to, reason, endedAt, durationMs: endedAt ? Date.parse(endedAt) - Date.parse(run.startedAt) : null };
    this.o.store.saveRun(next);
    return next;
  }

  private dashboardActive(): Run[] {
    return this.o.store.listActiveRuns().filter((a) => a.origin !== 'desktop').map((a) => a.run);
  }

  /** Data (cek DB) + memori Harness; run `except` (yang dilanjutkan) tidak dihitung. Melempar project_busy/capacity. */
  admit(projectDir: string, except: string | null) {
    const active = this.dashboardActive().filter((r) => r.id !== except);
    const busy = this.o.harness.activeRunId(projectDir) ?? active.find((r) => projectKey(r.project) === projectKey(projectDir))?.id;
    if (busy && busy !== except) throw new HarnessError('project_busy', 'Proyek ini sudah punya run aktif.', 409, { activeRunId: busy });
    const used = active.filter(usesCapacity).length;
    if (used >= this.o.maxRuns) {
      throw new HarnessError('capacity', `Sudah ada ${used} run aktif (batas ${this.o.maxRuns}).`, 409, { activeRunIds: active.filter(usesCapacity).map((r) => r.id) });
    }
  }
}
