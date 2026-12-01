// Daftar "Butuh kamu": GET /api/waiting (diambil ulang oleh useLive lewat qk.waiting) + mutasi jawab/tutup.
import { useMutation, useMutationState, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiFailure, answerWaiting, dismissWaiting, getWaiting, qk } from '../api.js';
import { bentukJawaban, keItemLaci, type Aksi, type StatusKirim } from '../lib/jawab.js';

const sudahSelesai = (e: unknown) => e instanceof ApiFailure && (e.status === 409 || e.status === 410);

export function useWaiting() {
  const qc = useQueryClient();
  const daftar = useQuery({ queryKey: qk.waiting, queryFn: () => getWaiting() });
  // Status kirim dibaca dari cache mutasi, jadi sama di semua pemakai hook ini (wadah dan daftar di Detail).
  const riwayat = useMutationState({
    filters: { mutationKey: ['jawab'] },
    select: (m) => ({ id: (m.state.variables as { id: string }).id, status: m.state.status, galat: m.state.error }),
  });
  const kirim: Record<string, StatusKirim | undefined> = {};
  // Urutan cache = urutan kirim: percobaan terakhir menang. 409/410 bukan galat.
  for (const r of riwayat) kirim[r.id] = r.status === 'pending' ? 'memuat' : r.status === 'error' && !sudahSelesai(r.galat) ? 'galat' : undefined;

  const jawab = useMutation({
    mutationKey: ['jawab'],
    mutationFn: async ({ id, aksi, isi }: { id: string; aksi: Aksi; isi?: string }) => {
      const w = [...(daftar.data?.items ?? []), ...(daftar.data?.expired ?? [])].find((x) => x.id === id);
      if (!w) return;
      if (aksi === 'tutup') return dismissWaiting(id);
      const badan = bentukJawaban(w, aksi, isi);
      if (badan) await answerWaiting(id, badan);
    },
    onSuccess: () => { void qc.invalidateQueries({ queryKey: qk.waiting }); },
    // 409 sudah dijawab di terminal, 410 kedaluwarsa: ambil ulang daftar (item hilang / pindah ke Kedaluwarsa).
    onError: (e) => { if (sudahSelesai(e)) void qc.invalidateQueries({ queryKey: qk.waiting }); },
  });

  const semua = [...(daftar.data?.items ?? []), ...(daftar.data?.expired ?? [])];
  return {
    keadaan: daftar.isPending ? 'memuat' as const : daftar.isError ? 'galat' as const : semua.length === 0 ? 'kosong' as const : 'siap' as const,
    item: semua.map((w) => keItemLaci(w, kirim[w.id])),
    jawab: (id: string, aksi: Aksi, isi?: string) => jawab.mutate({ id, aksi, isi }),
    muatUlang: () => void daftar.refetch(),
  };
}
