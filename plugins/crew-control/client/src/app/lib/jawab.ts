// Logika murni Butuh kamu: pilihan layar -> badan jawaban strict, dan item API -> item laci.
import type { AnswerWaiting, WaitingItem } from '../../../../src/contract/index.js'; // relatif: tsconfig root tidak punya alias @contract
import { umurDari } from './format.js';

export type Aksi = 'izinkan' | 'tolak' | 'kirim' | 'setuju' | 'ubah' | 'tutup';

/** null = tidak ada yang dikirim (aksi tak cocok dengan jenis, atau isi kosong). 'tutup' ditangani pemanggil (dismiss). */
export function bentukJawaban(w: Pick<WaitingItem, 'kind' | 'questions'>, aksi: Aksi, isi?: string): AnswerWaiting | null {
  const teks = isi?.trim();
  if (w.kind === 'izin' && (aksi === 'izinkan' || aksi === 'tolak')) return { kind: 'izin', decision: aksi === 'izinkan' ? 'allow' : 'deny' };
  if (w.kind === 'keputusan' && aksi === 'kirim') {
    const soal = w.questions?.[0]?.question;
    return soal && teks ? { kind: 'keputusan', answers: { [soal]: teks } } : null;
  }
  if (w.kind === 'desain' && aksi === 'setuju') return { kind: 'desain', verdict: 'setuju' };
  if (w.kind === 'desain' && aksi === 'ubah') return teks ? { kind: 'desain', verdict: 'ubah', note: teks } : null;
  return null;
}

export const urlGambar = (id: string, n: number) => `/api/waiting/${encodeURIComponent(id)}/images/${n}`;

export type StatusKirim = 'memuat' | 'galat';

export function keItemLaci(w: WaitingItem, kirim?: StatusKirim, sekarang: number = Date.now()) {
  const gambar = w.design?.images[0];
  const umur = umurDari(w.createdAt, sekarang);
  return {
    id: w.id,
    gedung: w.buildingName,
    jenis: w.kind,
    sumber: `${w.buildingName} · ${w.floor}`,
    waktu: umur === null ? '' : umur === 'baru saja' ? umur : `${umur} lalu`,
    judul: w.kind === 'izin' ? `Meminta izin memakai alat ${w.permission?.tool ?? ''}`.trim()
      : w.kind === 'keputusan' ? (w.questions?.[0]?.question ?? '')
      : (w.design?.question ?? ''),
    perintah: w.permission?.summary,
    opsi: w.questions?.[0]?.options.map((o) => o.label),
    gambar: gambar ? { src: urlGambar(w.id, gambar.n), nama: gambar.name, alt: `Ekspor desain ${gambar.name}` } : undefined,
    status: w.state === 'kedaluwarsa' ? ('kedaluwarsa' as const) : kirim,
  };
}
