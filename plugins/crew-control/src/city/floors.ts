// Lantai gedung (UX 6.2): satu lantai per agent tim + lobi (orkestrator). Urutan tetap: lobi = order 0, lalu flow.nodes, lalu agent lain (agent baru = lantai baru).
import { TERMINAL_STATUSES, type Floor, type Run, type Team } from '../contract/index.js';
import type { ActivityRow, Store } from '../store/index.js';

export interface FloorInput { store: Store; projectId: string; team: Team | null; runs: Run[]; waitingFloors: string[] }

export const lobbyOf = (team: Team | null) => team?.orchestrator ?? { id: 'orkestrator', label: 'Orkestrator' };

export function floorsOf({ store, projectId, team, runs, waitingFloors }: FloorInput, lobiOnly: boolean): Floor[] {
  const lobi = lobbyOf(team);
  const agents = lobiOnly || !team ? [] : [...new Set([...team.flow.nodes, ...team.agents.map((a) => a.id)])].filter((id) => id !== lobi.id);
  const label = (id: string) => team?.agents.find((a) => a.id === id)?.name ?? id;
  const active = runs.filter((r) => !TERMINAL_STATUSES.includes(r.status));
  const current = active[0] ?? runs[0];
  const acts = new Map(runs.map((r) => [r.id, store.listActivities(r.id)] as const));
  const running = active.flatMap((r) => acts.get(r.id) ?? []).filter((a) => a.status === 'running');
  const lastOf = new Map<string, ActivityRow>(); // aktivitas terakhir per agent pada run saat ini
  for (const a of [...(current ? acts.get(current.id) ?? [] : [])].sort((x, y) => x.startedAt.localeCompare(y.startedAt))) lastOf.set(a.agent, a);
  const ever = new Set([...acts.values()].flat().map((a) => a.agent));
  const residents = store.listResidents(projectId), visits = store.listGuestVisits(projectId);

  const make = (id: string, name: string, order: number, isLobi: boolean): Floor => {
    const mine = running.filter((a) => a.agent === id);
    const last = lastOf.get(id);
    const lobiWorking = isLobi && !running.length && active.some((r) => r.status === 'running');
    const waiting = waitingFloors.includes(id) || (isLobi && waitingFloors.includes('orkestrator'));
    const status: Floor['status'] = last?.status === 'failed' ? 'gagal' : waiting ? 'menunggu' : mine.length || lobiWorking ? 'bekerja'
      : ever.has(id) || (isLobi && runs.length > 0) ? 'diam' : 'belum_bekerja';
    const src = status === 'gagal' || (status === 'menunggu' && !mine.length) ? (last ? [last] : []) : mine;
    return {
      agent: id, label: name, order, status, items: src.map((a) => a.itemKey), since: src.map((a) => a.startedAt).sort()[0] ?? null,
      residents: residents.filter((r) => r.agent === id).map((r) => ({ skill: r.skill, loadCount: r.loadCount, lastLoadedAt: r.lastLoadedAt ?? '' })),
      guests: [...new Set(visits.filter((v) => v.agent === id && !v.endedAt).map((v) => v.skill))].map((skill) => ({
        skill, since: visits.filter((v) => v.agent === id && v.skill === skill && !v.endedAt).map((v) => v.startedAt).sort()[0]!,
        callCount: visits.filter((v) => v.agent === id && v.skill === skill).length,
      })),
    };
  };
  return [make(lobi.id, lobi.label, 0, true), ...agents.map((id, i) => make(id, label(id), i + 1, false))];
}
