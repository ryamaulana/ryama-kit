// Urutan daftar gedung di HP (UX 6.1): menunggu (terlama dulu) > gagal > boros > bekerja > diam > mati.
import type { BuildingSummary } from '../../../../src/contract/index.js'; // relatif: tsconfig root tidak punya alias @contract

type Baris = Pick<BuildingSummary, 'waiting' | 'oldestWaitingAt' | 'failed' | 'workingFloors' | 'light'> & { meter: { status: string } };

const peringkat = (b: Baris): number =>
  b.waiting > 0 ? 0 : b.failed ? 1 : b.meter.status === 'boros' ? 2 : b.workingFloors > 0 ? 3 : b.light === 'mati' ? 5 : 4;

const waktu = (iso: string | null) => (iso ? Date.parse(iso) : Infinity);

/** Salinan terurut; urutan asli dipertahankan di antara gedung yang setara (sort stabil). */
export function urutHp<T extends Baris>(gedung: readonly T[]): T[] {
  return [...gedung].sort((a, b) => {
    const d = peringkat(a) - peringkat(b);
    return d !== 0 ? d : peringkat(a) === 0 ? waktu(a.oldestWaitingAt) - waktu(b.oldestWaitingAt) : 0;
  });
}
