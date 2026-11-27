// Ledger in-memory per gedung: penghuni (termuat, dihitung) dan tamu (pemanggilan alat Skill yang sedang berjalan).
export interface Resident { skill: string; loadCount: number; lastLoadedAt: string }
export interface Guest { skill: string; since: string; callCount: number }
export interface Visit { skill: string; callId: string | null; useId: string; since: string }

export class Ledger {
  private res = new Map<string, Map<string, Resident>>();
  private calls = new Map<string, Map<string, number>>();
  private visits = new Map<string, Visit[]>();
  private done = new Set<string>();

  load(b: string, skill: string, at: string): void {
    const m = this.res.get(b) ?? new Map<string, Resident>();
    this.res.set(b, m);
    m.set(skill, { skill, loadCount: (m.get(skill)?.loadCount ?? 0) + 1, lastLoadedAt: at });
  }
  /** true bila callId ini baru; false bila sudah dibukukan (stop ganda tidak dihitung dua kali). */
  firstStop(b: string, callId: string): boolean {
    const k = `${b}|${callId}`;
    if (this.done.has(k)) return false;
    this.done.add(k);
    return true;
  }
  visit(b: string, v: Visit): void {
    const c = this.calls.get(b) ?? new Map<string, number>();
    this.calls.set(b, c);
    c.set(v.skill, (c.get(v.skill) ?? 0) + 1);
    this.visits.set(b, [...(this.visits.get(b) ?? []), v]);
  }
  leave(b: string, pred: (v: Visit) => boolean): void { this.visits.set(b, (this.visits.get(b) ?? []).filter((v) => !pred(v))); }
  residents(b: string): Resident[] { return [...(this.res.get(b)?.values() ?? [])].sort((a, z) => a.skill.localeCompare(z.skill)); }
  guests(b: string): (Guest & { callId: string | null })[] {
    return (this.visits.get(b) ?? []).map((v) => ({ skill: v.skill, since: v.since, callCount: this.calls.get(b)?.get(v.skill) ?? 0, callId: v.callId }));
  }
}
