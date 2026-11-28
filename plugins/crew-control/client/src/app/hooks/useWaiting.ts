// Daftar "Butuh kamu": GET /api/waiting (diambil ulang oleh useLive lewat qk.waiting) + mutasi jawab/tutup.
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiFailure, answerWaiting, dismissWaiting, getWaiting, qk } from '../api.js';
import { bentukJawaban, keItemLaci, type Aksi, type StatusKirim } from '../lib/jawab.js';

export function useWaiting() {
  const qc = useQueryClient();
  const daftar = useQuery({ queryKey: qk.waiting, queryFn: () => getWaiting() });
  const [kirim, setKirim] = useState<Record<string, StatusKirim>>({});
  const atur = (id: string, s?: StatusKirim) => setKirim((k) => { const { [id]: _, ...sisa } = k; return s ? { ...sisa, [id]: s } : sisa; });

  const jawab = useMutation({
    mutationFn: async ({ id, aksi, isi }: { id: string; aksi: Aksi; isi?: string }) => {
      const w = [...(daftar.data?.items ?? []), ...(daftar.data?.expired ?? [])].find((x) => x.id === id);
      if (!w) return;
      if (aksi === 'tutup') return dismissWaiting(id);
      const badan = bentukJawaban(w, aksi, isi);
      if (badan) await answerWaiting(id, badan);
    },
    onMutate: ({ id }) => atur(id, 'memuat'),
    onSuccess: (_d, { id }) => { atur(id); void qc.invalidateQueries({ queryKey: qk.waiting }); },
    onError: (e, { id }) => {
      // 409 sudah dijawab di terminal, 410 kedaluwarsa: ambil ulang daftar (item hilang / pindah ke Kedaluwarsa), bukan galat.
      if (e instanceof ApiFailure && (e.status === 409 || e.status === 410)) { atur(id); void qc.invalidateQueries({ queryKey: qk.waiting }); } else atur(id, 'galat');
    },
  });

  const semua = [...(daftar.data?.items ?? []), ...(daftar.data?.expired ?? [])];
  return {
    keadaan: daftar.isPending ? 'memuat' as const : daftar.isError ? 'galat' as const : semua.length === 0 ? 'kosong' as const : 'siap' as const,
    item: semua.map((w) => keItemLaci(w, kirim[w.id])),
    jawab: (id: string, aksi: Aksi, isi?: string) => jawab.mutate({ id, aksi, isi }),
    muatUlang: () => void daftar.refetch(),
  };
}
