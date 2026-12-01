/** Data contoh Laporan energi (ryama-kit, run 14 vs run 13). Bentuknya kontrak props, bukan data server. */
import type { TingkatEnergi } from '../../parts/MeterEnergi.js';

export type RunLaporan = { id: string; label: string };
/** Angka run; baseline berupa teks siap tampil, kosong = "tanpa data". */
export type AngkaLaporan = {
  cacheItem: string; ambangCache: string; sebelumCache?: string;
  orkestrator: string; ambangOrkestrator: string; sebelumOrkestrator?: string;
  kerjaUlang: string; sebelumKerjaUlang?: string;
  totalToken: string; sebelumTotal?: string;
};
export type FaseLaporan = {
  id: string; nama: string; berjalan?: boolean; status: TingkatEnergi;
  cache: string; orkestrator: string; kerjaUlang: string; token: string;
  item: string; waktu: string; rata: string; paralel: string; tambahan: string; ulang: string;
};
/** porsi = persen dari total fase (angka, untuk lebar batang). */
export type Lantai = { agent: string; token: string; porsi: number };
export type TokenSesi = { id: string; nama: string; token: string };

export const contohRuns: RunLaporan[] = [
  { id: 'r14', label: 'Run 14 (berjalan)' },
  { id: 'r13', label: 'Run 13' },
  { id: 'r12', label: 'Run 12' },
];
export const contohAngka: AngkaLaporan = {
  cacheItem: '2,9 jt', ambangCache: '2,04 jt', sebelumCache: '1,9 jt',
  orkestrator: '24%', ambangOrkestrator: '20%', sebelumOrkestrator: '18%',
  kerjaUlang: '9%', sebelumKerjaUlang: '4%',
  totalToken: '18,4 jt', sebelumTotal: '16,1 jt',
};
export const contohEnergi: TingkatEnergi = 'boros';
const s = 'tanpa data';
export const contohFase: FaseLaporan[] = [
  { id: 'm1', nama: 'M1 Fondasi', status: 'hemat', cache: '1,8 jt', orkestrator: '14%', kerjaUlang: '2%', token: '4,1 jt', item: '8', waktu: '2 j 10', rata: '16 mnt', paralel: '3', tambahan: '1', ulang: '0' },
  { id: 'm2', nama: 'M2 Frontend', status: 'normal', cache: '2,3 jt', orkestrator: '19%', kerjaUlang: '4%', token: '6,9 jt', item: '12', waktu: '3 j 05', rata: '15 mnt', paralel: '4', tambahan: '2', ulang: '1' },
  { id: 'm3', nama: 'M3 Backend', berjalan: true, status: 'boros', cache: '2,9 jt', orkestrator: '31%', kerjaUlang: '9%', token: '7,4 jt', item: '7 / 12', waktu: '1 j 24', rata: '12 mnt', paralel: '2', tambahan: '1', ulang: '2' },
  { id: 'm4', nama: 'M4 Pengujian', status: 'none', cache: s, orkestrator: s, kerjaUlang: s, token: s, item: '0 / 9', waktu: s, rata: s, paralel: s, tambahan: s, ulang: s },
];
export const contohLantai: Record<string, Lantai[]> = {
  m1: [{ agent: 'lobi (orkestrator)', token: '0,6 jt', porsi: 14 }, { agent: 'be', token: '1,8 jt', porsi: 44 }, { agent: 'architect', token: '1,0 jt', porsi: 24 }, { agent: 'lainnya', token: '0,7 jt', porsi: 18 }],
  m2: [{ agent: 'ui-designer', token: '2,9 jt', porsi: 42 }, { agent: 'fe', token: '2,2 jt', porsi: 32 }, { agent: 'lobi (orkestrator)', token: '1,3 jt', porsi: 19 }, { agent: 'lainnya', token: '0,5 jt', porsi: 7 }],
  m3: [
    { agent: 'lobi (orkestrator)', token: '2,3 jt', porsi: 31 }, { agent: 'be', token: '2,1 jt', porsi: 28 }, { agent: 'fe', token: '1,3 jt', porsi: 18 },
    { agent: 'ui-designer', token: '1,0 jt', porsi: 13 }, { agent: 'qa', token: '0,4 jt', porsi: 6 }, { agent: 'lainnya', token: '0,3 jt', porsi: 4 },
  ],
  m4: [],
};
export const contohSesi: TokenSesi[] = [
  { id: 's1', nama: 'Sesi a1b2', token: '4,1 jt' },
  { id: 's2', nama: 'Sesi c3d4', token: '7,8 jt' },
];

/** Fase terboros: status terburuk, lalu cache per item terbesar (teks "2,9 jt" diubah ke angka). */
const bobot = { none: 0, hemat: 1, normal: 2, boros: 3 } as const;
const angka = (t: string) => parseFloat(t.replace(',', '.')) || 0;
export const faseTerboros = (f: FaseLaporan[]) =>
  f.reduce<FaseLaporan | undefined>((a, b) => (!a || bobot[b.status] > bobot[a.status] || (bobot[b.status] === bobot[a.status] && angka(b.cache) > angka(a.cache)) ? b : a), undefined);
