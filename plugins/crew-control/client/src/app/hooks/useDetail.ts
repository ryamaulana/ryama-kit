// Detail gedung: GET /api/buildings/:id/detail?run=&agent=&phase= (diambil ulang useLive lewat kunci ['detail', id]).
// Pemetaan murni (keDetailProps) dipisah dari hook; api.js dimuat malas supaya modul ini bisa dites di Node (alias @contract hanya ada di Vite).
import { useQuery } from '@tanstack/react-query';
import type { BuildingDetail, WaitingItem } from '../../../../src/contract/index.js'; // relatif: tsconfig root tidak punya alias @contract
import type { AngkaRun, ButuhKamuDetail, FaseBacklog, Kejadian, Panggilan, RunPilihan, SesiLain } from '../../ui/screens/DetailGedung/contoh.js';
import type { TingkatEnergi } from '../../ui/parts/MeterEnergi.js';
import { formatToken, formatUmur } from '../lib/format.js';
import { keItemLaci } from '../lib/jawab.js';

export type QueryDetail = { run?: string; agent?: string; phase?: string };

const dua = (n: number) => String(n).padStart(2, '0');
const KOSONG = 'tanpa data';
/** "10.02" (jam lokal); "tanpa data" bila tak terbaca. */
export function jamDari(iso: string | null): string {
  const d = new Date(iso ?? '');
  return Number.isNaN(d.getTime()) ? KOSONG : `${dua(d.getHours())}.${dua(d.getMinutes())}`;
}
const tanggalJam = (iso: string) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? KOSONG : `${dua(d.getDate())}/${dua(d.getMonth() + 1)} ${jamDari(iso)}`; };
const totalToken = (t: { input: number; output: number; cacheWrite: number } | null) => (t ? t.input + t.output + t.cacheWrite : 0); // sama dengan countTokens kontrak

const AKHIR = ['stopped', 'failed', 'done', 'disconnected'];
export const masihJalan = (status: string) => !AKHIR.includes(status);
export const tingkatMeter = (s: 'hemat' | 'normal' | 'boros' | 'tanpa_data'): TingkatEnergi => (s === 'tanpa_data' ? 'none' : s);

export function keDetailProps(d: BuildingDetail, sekarang: number = Date.now()) {
  const runs: RunPilihan[] = d.runs.map((r) => ({ id: r.id, label: `Mulai ${tanggalJam(r.startedAt)}${masihJalan(r.status) ? ' · berjalan' : ''}` }));
  const berjalan = !!d.run && masihJalan(d.run.status);
  const fase = d.phases?.find((p) => p.done < p.total)?.name;
  const angka: AngkaRun = {
    tokenRun: formatToken(d.numbers.runTokens),
    tokenSebelumnya: d.numbers.prevRunTokens == null ? KOSONG : formatToken(d.numbers.prevRunTokens),
    itemSelesai: d.numbers.itemsDone, itemTotal: d.numbers.itemsTotal, fase,
    durasi: d.numbers.durationMs == null ? KOSONG : formatUmur(d.numbers.durationMs),
    mulai: jamDari(d.run?.startedAt ?? null),
    kerjaUlang: d.numbers.reworkItems, tokenGedung: formatToken(d.numbers.buildingTokens),
  };
  const butuh: ButuhKamuDetail[] = d.waiting.filter((w) => w.state === 'menunggu').map((w) => {
    const i = keItemLaci(w as unknown as WaitingItem, undefined, sekarang);
    return { id: i.id, jenis: i.jenis, sumber: i.sumber, waktu: i.waktu, judul: i.judul, perintah: i.perintah, opsi: i.opsi };
  });
  const backlog: FaseBacklog[] = (d.phases ?? []).map((p) => ({ id: p.id, nama: p.name, selesai: p.done, total: p.total }));
  // Urutan dari server (gagal dulu, lalu terbaru) dipertahankan.
  const panggilan: Panggilan[] = d.invocations.map((v) => ({
    id: v.id, agent: v.agent, item: v.item ?? 'tanpa item', model: v.model ?? KOSONG, token: formatToken(totalToken(v.tokens)), alat: String(v.toolCount),
    durasi: formatUmur((v.endedAt ? Date.parse(v.endedAt) : sekarang) - Date.parse(v.startedAt)),
    status: v.status,
  }));
  const kejadian: Kejadian[] = d.events.map((e) => ({ jam: jamDari(e.at), teks: e.agent ? `${e.agent}: ${e.text}` : e.text }));
  const sesi: SesiLain[] = d.otherSessions.map((s) => ({ id: s.id, nama: `Sesi ${s.id.slice(0, 4)}`, ket: `${tanggalJam(s.startedAt)} · ${s.status} · ${s.tokens ? `${formatToken(totalToken(s.tokens))} token` : `token ${KOSONG}`}` }));
  const kosong = d.backlogError === 'tidak_ada' && d.invocations.length === 0 && d.events.length === 0;
  return {
    keadaan: kosong ? ('kosong' as const) : ('siap' as const),
    gedung: d.building.displayName, runBerjalan: berjalan, runs, runId: d.run?.id ?? '',
    energi: tingkatMeter(d.building.meter.status), angka, butuh, backlog, backlogRusak: d.backlogError === 'rusak',
    panggilan, kejadian, sesi,
  };
}

export function useDetail(id: string, p: QueryDetail) {
  const q = useQuery({ queryKey: ['detail', id, p], queryFn: async () => (await import('../api.js')).getDetail(id, p) });
  return { ...q, props: q.data ? keDetailProps(q.data) : undefined };
}
