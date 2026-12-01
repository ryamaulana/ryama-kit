// Laporan energi: GET /api/buildings/:id/energy?run=&compare= (diambil ulang useLive lewat kunci ['energy', id]).
// Pemetaan murni (keLaporanProps) dipisah dari hook; api.js dimuat malas supaya modul ini bisa dites di Node (alias @contract hanya ada di Vite).
import { useQuery } from '@tanstack/react-query';
import type { EnergyReport } from '../../../../src/contract/index.js'; // relatif: tsconfig root tidak punya alias @contract
import type { AngkaLaporan, FaseLaporan, Lantai, RunLaporan, TokenSesi } from '../../ui/screens/LaporanEnergi/contoh.js';
import { formatDurasi, formatToken, koma } from '../lib/format.js';
import { masihJalan, tingkatMeter } from './useDetail.js';

export type QueryEnergi = { run?: string; compare?: string };

const KOSONG = 'tanpa data';
/** Selalu dalam juta: faseTerboros di layar membandingkan teks ini sebagai angka, jadi satuannya tidak boleh campur. */
const jt = (n: number | null) => (n == null ? KOSONG : `${koma(n / 1e6, 2)} jt`);
const pct = (n: number | null) => (n == null ? KOSONG : `${Math.round(n)}%`);
const opsi = (n: number | null, f: (v: number) => string) => (n == null ? undefined : f(n));

export function keLaporanProps(r: EnergyReport) {
  const { numbers: n } = r;
  const runs: RunLaporan[] = r.runs.map((x) => ({ id: x.id, label: `Run mulai ${x.startedAt.slice(0, 16).replace('T', ' ')}${masihJalan(x.status) ? ' (berjalan)' : ''}` }));
  const angka: AngkaLaporan = {
    cacheItem: jt(n.cacheReadPerItem.value), ambangCache: jt(n.cacheReadPerItem.threshold), sebelumCache: opsi(n.cacheReadPerItem.prev, jt),
    orkestrator: pct(n.orchestratorShare.value), ambangOrkestrator: pct(n.orchestratorShare.threshold), sebelumOrkestrator: opsi(n.orchestratorShare.prev, pct),
    kerjaUlang: pct(n.reworkShare.value), sebelumKerjaUlang: opsi(n.reworkShare.prev, pct),
    totalToken: formatToken(n.totalTokens.value ?? 0), sebelumTotal: opsi(n.totalTokens.prev, formatToken),
  };
  const fase: FaseLaporan[] = r.phases.map((p) => ({
    id: p.phaseId, nama: p.name, status: tingkatMeter(p.status),
    cache: jt(p.cacheReadPerItem), orkestrator: pct(p.orchestratorShare), kerjaUlang: pct(p.reworkShare), token: formatToken(p.tokens),
    item: String(p.items), waktu: formatDurasi(p.durationMs), rata: formatDurasi(p.avgPerItemMs), paralel: p.parallel == null ? KOSONG : koma(p.parallel, 2),
    tambahan: String(p.added), ulang: String(p.retried),
  }));
  const lantai: Record<string, Lantai[]> = Object.fromEntries(
    r.floors.map((f) => [f.phaseId, f.rows.map((x) => ({ agent: x.agent, token: formatToken(x.tokens), porsi: x.share }))]));
  const sesi: TokenSesi[] = r.sessions.map((s) => ({ id: s.id, nama: `Sesi ${s.id.slice(0, 4)}`, token: formatToken(s.tokens) }));
  return {
    keadaan: r.hasBacklog ? ('siap' as const) : ('kosong' as const),
    runBerjalan: !!r.run && masihJalan(r.run.status), runs, runId: r.run?.id ?? '',
    energi: tingkatMeter(r.meter.status), angka, fase, lantai, sesi,
  };
}

export function useEnergy(id: string, p: QueryEnergi) {
  // 422 report_unavailable (backlog CLI gagal) dan galat lain sama-sama jadi keadaan galat di layar; tanpa coba ulang otomatis.
  const q = useQuery({ queryKey: ['energy', id, p], queryFn: async () => (await import('../api.js')).getEnergy(id, p), retry: false });
  return { ...q, props: q.data ? keLaporanProps(q.data) : undefined };
}
