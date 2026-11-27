// Registry penghenti run: pemilik sesi tanpa proses Harness (mis. desktop.ts) mendaftar di sini; Conductor.stop menanyai
// pemilik dulu, bila tak ada yang memiliki run itu, Harness yang mematikan prosesnya.
import type { Run } from '../contract/index.js';

export interface Stoppable { owns(runId: string): boolean; stop(runId: string): Run }

export class StopRegistry {
  private list: Stoppable[] = [];
  add(s: Stoppable): void { if (!this.list.includes(s)) this.list.push(s); }
  /** Hasil stop dari pemilik run, atau null bila tak ada pemilik terdaftar. */
  stop(runId: string): Run | null {
    const s = this.list.find((x) => x.owns(runId));
    return s ? s.stop(runId) : null;
  }
}
