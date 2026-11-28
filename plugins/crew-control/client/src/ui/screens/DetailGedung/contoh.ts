/** Data contoh Detail gedung (ryama-kit, run 14). Bentuknya kontrak props, bukan data server. */
import type { TingkatEnergi } from '../../parts/MeterEnergi.js';

export type StatusPanggil = 'gagal' | 'bekerja' | 'menunggu' | 'selesai';
export type Panggilan = { id: string; agent: string; item: string; model: string; token: string; alat: string; durasi: string; status: StatusPanggil; kejadianTerakhir?: string };
export type FaseBacklog = { id: string; nama: string; selesai: number; total: number; gagal?: string };
export type Kejadian = { jam: string; teks: string };
export type SesiLain = { id: string; nama: string; ket: string };
export type RunPilihan = { id: string; label: string };
export type AngkaRun = { tokenRun: string; tokenSebelumnya?: string; itemSelesai: number; itemTotal: number; fase?: string; durasi: string; mulai: string; kerjaUlang: number; tokenGedung: string };
export type ButuhKamuDetail = { id: string; jenis: 'izin' | 'keputusan' | 'desain'; sumber: string; waktu: string; judul: string; perintah?: string; opsi?: string[] };

export const KATA_PANGGIL: Record<StatusPanggil, string> = { gagal: 'gagal', bekerja: 'bekerja', menunggu: 'menunggu', selesai: 'selesai' };

/** Yang gagal di atas, sisanya mempertahankan urutan masuk (terbaru dulu). */
export const urutPanggilan = (p: Panggilan[]) => [...p.filter((x) => x.status === 'gagal'), ...p.filter((x) => x.status !== 'gagal')];

export const contohRun: RunPilihan[] = [
  { id: 'r14', label: 'Run 14 · mulai 10.02' },
  { id: 'r13', label: 'Run 13 · kemarin 16.40' },
  { id: 'r12', label: 'Run 12 · kemarin 09.15' },
];
export const contohAngka: AngkaRun = { tokenRun: '18,4 jt', tokenSebelumnya: '16,1 jt', itemSelesai: 7, itemTotal: 12, fase: 'M3 Backend', durasi: '1 j 24 mnt', mulai: '10.02', kerjaUlang: 2, tokenGedung: '212 jt' };
export const contohEnergi: TingkatEnergi = 'boros';
export const contohButuh: ButuhKamuDetail[] = [
  { id: 'b1', jenis: 'izin', sumber: 'ryama-kit · ui-designer', waktu: '3 mnt lalu', judul: 'Meminta izin memakai alat Bash', perintah: 'npm run build --workspace web' },
];
export const contohBacklog: FaseBacklog[] = [
  { id: 'm1', nama: 'M1 Fondasi', selesai: 8, total: 8 },
  { id: 'm2', nama: 'M2 Frontend', selesai: 12, total: 12 },
  { id: 'm3', nama: 'M3 Backend', selesai: 7, total: 12, gagal: '1 gagal (t14)' },
  { id: 'm4', nama: 'M4 Pengujian', selesai: 0, total: 9 },
];
export const contohPanggilan: Panggilan[] = [
  { id: 'p1', agent: 'be', item: 't12', model: 'sonnet', token: '2,4 jt', alat: 'Bash, Edit, Read', durasi: '9:40', status: 'bekerja' },
  { id: 'p2', agent: 'qa', item: 't11', model: 'sonnet', token: '0,8 jt', alat: 'Bash, Read', durasi: '3:05', status: 'bekerja' },
  { id: 'p3', agent: 'ui-designer', item: 't13', model: 'opus', token: '1,9 jt', alat: 'Read, Write', durasi: '11:20', status: 'menunggu' },
  { id: 'p4', agent: 'fe', item: 't14', model: 'sonnet', token: '1,2 jt', alat: 'Bash, Edit', durasi: '6:12', status: 'gagal', kejadianTerakhir: '10.42 tes t14 tidak lulus (3 dari 41 gagal)' },
  { id: 'p5', agent: 'be', item: 't10', model: 'sonnet', token: '2,1 jt', alat: 'Bash, Edit', durasi: '12:31', status: 'selesai' },
  { id: 'p6', agent: 'architect', item: 't09', model: 'opus', token: '0,9 jt', alat: 'Read', durasi: '4:44', status: 'menunggu' },
];
export const contohKejadian: Kejadian[] = [
  { jam: '10.42', teks: 'fe gagal: tes t14 tidak lulus' },
  { jam: '10.40', teks: 'ui-designer meminta izin Bash' },
  { jam: '10.31', teks: 'be mulai item t12' },
  { jam: '10.20', teks: 'architect menunggu keputusan' },
];
export const contohSesi: SesiLain[] = [
  { id: 's1', nama: 'Sesi a1b2', ket: '09.10 · selesai · 4,1 jt token' },
  { id: 's2', nama: 'Sesi c3d4', ket: 'Kemarin · selesai · 7,8 jt token' },
];
