// Logika murni Butuh kamu: pilihan layar -> badan jawaban strict, dan item API -> item laci.
import type { AnswerWaiting, WaitingItem } from '../../../../src/contract/index.js'; // relatif: tsconfig root tidak punya alias @contract
import { umurDari } from './format.js';

export type Aksi = 'izinkan' | 'tolak' | 'kirim' | 'setuju' | 'ubah' | 'tutup';

/** null = tidak ada yang dikirim (aksi tak cocok dengan jenis, atau isi kosong). 'tutup' ditangani pemanggil (dismiss). */
export function bentukJawaban(w: Pick<WaitingItem, 'kind' | 'questions'>, aksi: Aksi, isi?: string): AnswerWaiting | null {
  const teks = isi?.trim();
  if (w.kind === 'izin' && (aksi === 'izinkan' || aksi === 'tolak')) return { kind: 'izin', decision: aksi === 'izinkan' ? 'allow' : 'deny' };
  if (w.kind === 'keputusan' && aksi === 'kirim') {
    const soal = w.questions?.map((q) => q.question) ?? [];
    const answers = soal.length && teks ? bacaJawaban(soal, teks) : null;
    return answers ? { kind: 'keputusan', answers } : null;
  }
  if (w.kind === 'desain' && aksi === 'setuju') return { kind: 'desain', verdict: 'setuju' };
  if (w.kind === 'desain' && aksi === 'ubah') return teks ? { kind: 'desain', verdict: 'ubah', note: teks } : null;
  return null;
}

/** Satu pertanyaan di kartu keputusan. */
export type Soal = { pertanyaan: string; multi: boolean; opsi: string[] };
export type Jawaban = Record<string, string | string[]>;

/** pilih[n] = label terpilih untuk soal ke-n. null selama masih ada pertanyaan kosong (Kirim nonaktif). */
export function jawabanLengkap(soal: Soal[], pilih: (string[] | undefined)[]): Jawaban | null {
  if (!soal.length || soal.some((_, n) => !pilih[n]?.length)) return null;
  return Object.fromEntries(soal.map((s, n) => [s.pertanyaan, s.multi ? pilih[n]! : pilih[n]![0]]));
}

// Kartu mengirim JSON jawabanLengkap lewat `isi`; teks biasa hanya berlaku untuk satu pertanyaan.
function bacaJawaban(soal: string[], isi: string): Jawaban | null {
  let j: unknown;
  try { j = JSON.parse(isi); } catch { /* teks biasa */ }
  if (typeof j !== 'object' || j === null || Array.isArray(j)) return soal.length === 1 ? { [soal[0]]: isi } : null;
  const o = j as Jawaban;
  return soal.every((s) => Object.hasOwn(o, s) && o[s].length > 0) ? Object.fromEntries(soal.map((s) => [s, o[s]])) : null;
}

/** Id item dari tautan notifikasi /tunggu#<id>; kosong atau tak terbaca = null. */
export function idDariHash(hash: string): string | null {
  try { return decodeURIComponent(hash.replace(/^#/, '')) || null; } catch { return null; }
}

export const urlGambar = (id: string, n: number) => `/api/waiting/${encodeURIComponent(id)}/images/${n}`;

export type StatusKirim = 'memuat' | 'galat';

export function keItemLaci(w: WaitingItem, kirim?: StatusKirim, sekarang: number = Date.now()) {
  // Gerbang desain juga membawa questions (Setuju/Ubah); pilihannya sudah berupa tombol, jadi hanya keputusan yang diberi opsi.
  const soal: Soal[] | undefined = w.kind === 'keputusan' ? w.questions?.map((q) => ({ pertanyaan: q.question, multi: q.multiSelect, opsi: q.options.map((o) => o.label) })) : undefined;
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
    soal,
    opsi: soal?.[0]?.opsi,
    gambar: w.design?.images.map((g) => ({ src: urlGambar(w.id, g.n), nama: g.name, alt: `Ekspor desain ${g.name}` })),
    status: w.state === 'kedaluwarsa' ? ('kedaluwarsa' as const) : kirim,
  };
}
