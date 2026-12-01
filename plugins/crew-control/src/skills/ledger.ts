// Ledger per gedung, ditulis lewat Store: penghuni (termuat, dihitung) dan tamu (skill dari alat Skill selama pemanggilan berjalan).
import type { Store } from '../store/index.js';

export interface Resident { skill: string; loadCount: number; lastLoadedAt: string }
export interface Guest { skill: string; since: string; callCount: number }
/** callId = agent_id hook (null = orkestrator); session = sesi claude pemilik kunjungan. */
export interface Visit { skill: string; agent: string; activityId: string | null; callId: string | null; session: string | null; useId: string; since: string }

export class Ledger {
  // Hanya di memori: kunjungan yang tertinggal setelah restart ditutup server saat mulai.
  private open = new Map<string, { b: string; callId: string | null; session: string | null }>();
  private done = new Set<string>();
  constructor(private store: Store) {}

  load(b: string, agent: string, skill: string, at: string): void { this.store.addResidentLoad(b, agent, skill, at); }
  /** true bila callId ini baru; false bila sudah dibukukan (stop ganda tidak dihitung dua kali). */
  firstStop(b: string, callId: string): boolean {
    const k = `${b}|${callId}`;
    if (this.done.has(k)) return false;
    this.done.add(k);
    return true;
  }
  visit(b: string, v: Visit): void {
    if (this.open.has(v.useId)) return; // hook ganda
    this.store.startGuestVisit({ id: v.useId, projectId: b, activityId: v.activityId, agent: v.agent, skill: v.skill, startedAt: v.since });
    this.open.set(v.useId, { b, callId: v.callId, session: v.session });
  }
  leave(b: string, pred: (v: { callId: string | null; session: string | null }) => boolean, at: string): void {
    for (const [id, v] of this.open) {
      if (v.b !== b || !pred(v)) continue;
      this.store.endGuestVisit(id, at);
      this.open.delete(id);
    }
  }
  /** Digabung lintas agent per skill. */
  residents(b: string): Resident[] {
    const by = new Map<string, Resident>();
    for (const r of this.store.listResidents(b)) {
      const old = by.get(r.skill), at = r.lastLoadedAt ?? '';
      by.set(r.skill, { skill: r.skill, loadCount: (old?.loadCount ?? 0) + r.loadCount, lastLoadedAt: old && old.lastLoadedAt > at ? old.lastLoadedAt : at });
    }
    return [...by.values()].sort((a, z) => a.skill.localeCompare(z.skill));
  }
  guests(b: string): (Guest & { callId: string | null })[] {
    const all = this.store.listGuestVisits(b);
    return all.filter((v) => !v.endedAt).map((v) => ({
      skill: v.skill, since: v.startedAt, callCount: all.filter((x) => x.skill === v.skill).length, callId: this.open.get(v.id)?.callId ?? null,
    }));
  }
}
