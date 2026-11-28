// Data kota: GET /api/city (diambil ulang oleh useLive lewat kunci yang sama; interval 5 dtk sebagai jaring pengaman saat live putus).
// Fungsi ambil dan kunci dioper dari container supaya berkas ini murni dan bisa dites tanpa @contract.
import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { BuildingSummary, City } from '../../../../src/contract/index.js'; // relatif: tsconfig root tidak punya alias @contract
import type { GedungKota, AngkaKota } from '../../ui/screens/Kota/KotaScreen.js';
import { umurDari } from '../lib/format.js';
import { urutHp } from '../lib/urut-hp.js';

export const status = (b: BuildingSummary): string =>
  b.light === 'mati' ? 'lampu mati'
    : b.light === 'aktif' ? `aktif · ${b.workingFloors} bekerja`
      : b.kind === 'lobi' ? 'diam · lobi saja' : 'diam';

export const keGedungKota = (b: BuildingSummary, sekarang = Date.now()): GedungKota => ({
  id: b.id, nama: b.displayName, status: status(b),
  energi: b.meter.status === 'tanpa_data' ? 'none' : b.meter.status,
  menunggu: b.waiting || undefined, umur: umurDari(b.oldestWaitingAt, sekarang) ?? undefined,
  gagal: b.failed || undefined, bolong: b.gap || undefined, lampuMati: b.light === 'mati' || undefined,
});

export function keAngka(c: City, sekarang = Date.now()): AngkaKota {
  const boros = c.buildings.filter((b) => b.meter.status === 'boros');
  return {
    menunggu: c.totals.waiting, terlama: umurDari(c.totals.oldestWaitingAt, sekarang) ?? undefined,
    bekerja: c.totals.working, total: c.buildings.length, boros: c.totals.wasteful,
    borosNama: boros.length === 1 ? boros[0].displayName : undefined, antre: c.totals.queued,
  };
}

export type KeadaanKota = 'memuat' | 'galat' | 'kosong' | 'siap';

export function useCity(ambil: () => Promise<City>, kunci: readonly unknown[]) {
  const q = useQuery({ queryKey: kunci, queryFn: ambil, refetchInterval: 5000 });
  const data = q.data;
  const keadaan: KeadaanKota = data ? (data.buildings.length === 0 ? 'kosong' : 'siap') : q.isError ? 'galat' : 'memuat';
  return {
    keadaan, data,
    /** Urutan HP (menunggu terlama, gagal, boros, bekerja, diam, mati); laptop memakai urutan yang sama. */
    urut: useMemo(() => (data ? urutHp(data.buildings) : []), [data]),
    jam: q.dataUpdatedAt ? new Date(q.dataUpdatedAt).toLocaleTimeString('id-ID') : '-',
    /** Data terakhir tetap tampil saat pengambilan ulang gagal. */
    terputus: q.isError && !!data,
    muatUlang: () => void q.refetch(),
  };
}
