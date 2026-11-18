export type MapView = 'graph' | 'timeline';
export const MAP_VIEW_KEY = 'crew.mapView';

/** Pilihan tampilan peta diingat per perangkat; nilai asing atau kosong = grafik (UX 6.2). */
export function parseMapView(raw: string | null | undefined): MapView {
  return raw === 'timeline' ? 'timeline' : 'graph';
}

export interface TimelineInput { id: string; agent: string; round: number; status: 'running' | 'done' | 'failed'; startedAt: string; endedAt?: string | null }
export interface TimelineBar { id: string; agent: string; round: number; status: TimelineInput['status']; lane: number; left: number; width: number }

/** Batang timeline dari agent_activity: posisi dan lebar dalam persen rentang run; yang tumpang tindih diberi lajur berbeda. Yang masih jalan berakhir di `now`. */
export function buildTimeline(acts: TimelineInput[], now: number): { bars: TimelineBar[]; lanes: number; start: number; end: number } {
  const rows = acts.map((a) => ({ a, s: Date.parse(a.startedAt), e: a.endedAt ? Date.parse(a.endedAt) : now })).filter((r) => Number.isFinite(r.s)).sort((x, y) => x.s - y.s);
  if (!rows.length) return { bars: [], lanes: 0, start: 0, end: 0 };
  // Rentang = dari aktivitas pertama sampai akhir aktivitas terakhir (yang masih jalan memakai `now` lewat r.e).
  // Jangan memakai `now` untuk run yang sudah selesai: sesi desktop yang dibiarkan terbuka membuat rentang jam-jaman dan batang agent jadi sebesar titik.
  const start = rows[0].s, end = Math.max(...rows.map((r) => r.e)), span = Math.max(1, end - start);
  const laneEnd: number[] = [];
  const bars = rows.map(({ a, s, e }) => {
    let lane = laneEnd.findIndex((x) => x <= s);
    if (lane < 0) lane = laneEnd.length;
    laneEnd[lane] = Math.max(e, s + 1);
    return { id: a.id, agent: a.agent, round: a.round, status: a.status, lane, left: ((s - start) / span) * 100, width: Math.max(0.5, ((Math.max(e, s) - s) / span) * 100) };
  });
  return { bars, lanes: laneEnd.length, start, end };
}
