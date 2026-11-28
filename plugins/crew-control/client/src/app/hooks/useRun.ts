// Kendali run satu gedung: kotak perintah (commandDraft), saran "/", Mulai (201/202), batal antre, Hentikan (batas 5 dtk).
import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, CommandSuggestion } from '@contract';
import { z } from 'zod';
import { ApiFailure, getBuilding, qk } from '../api.js';
import { BATAS_HENTI_MS, bacaBalasMulai, belumBerhenti, keSaran, pesanAntre, sesiIdDari } from '../lib/saran-perintah.js';

const Daftar = z.object({ commands: z.array(CommandSuggestion) });

async function panggil(method: 'GET' | 'POST' | 'DELETE', url: string, body?: unknown): Promise<{ status: number; json: unknown }> {
  let r: Response;
  try { r = await fetch(url, method === 'GET' ? undefined : { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body ?? {}) }); }
  catch { throw new ApiFailure(0, 'network', 'Server tidak terjangkau.'); }
  const json: unknown = await r.json().catch(() => null);
  if (!r.ok) {
    const e = ApiError.safeParse(json);
    throw new ApiFailure(r.status, e.success ? e.data.error.code : 'unknown', e.success ? e.data.error.message : 'Galat tak dikenal.');
  }
  return { status: r.status, json };
}

export function useRun(id: string) {
  const qc = useQueryClient();
  const gedung = useQuery({ queryKey: qk.building(id), queryFn: () => getBuilding(id) });
  const saran = useQuery({
    queryKey: ['commands'], staleTime: 60_000,
    queryFn: async () => keSaran(Daftar.parse((await panggil('GET', '/api/commands')).json).commands),
  });
  const draft = gedung.data?.commandDraft;
  const [diketik, setDiketik] = useState<string | null>(null); // null = belum diubah pemilik: ikuti commandDraft
  const [galatMulai, setGalatMulai] = useState<string>();
  const [sesiLokal, setSesiLokal] = useState<string>();
  const [galatHenti, setGalatHenti] = useState(false);
  const [menghentikan, setMenghentikan] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const berubah = () => void qc.invalidateQueries({ queryKey: qk.building(id) });
  const mulai = useMutation({
    mutationFn: async (prompt: string) => {
      const b = await panggil('POST', `/api/buildings/${encodeURIComponent(id)}/runs`, { prompt: prompt.trim() });
      const hasil = bacaBalasMulai(b.status, b.json);
      if (!hasil) throw new ApiFailure(b.status, 'unknown', 'Balasan server tidak dikenali.');
      return hasil;
    },
    onMutate: () => setGalatMulai(undefined),
    onSuccess: (h) => { if (h.jenis === 'jalan') setSesiLokal(h.sesiId); berubah(); },
    onError: (e) => {
      setGalatMulai(e instanceof Error ? e.message : 'Galat tak dikenal.'); // 400 terminal_only_command membawa pesan server apa adanya
      if (e instanceof ApiFailure && (e.status === 409 || e.status === 410)) berubah();
    },
  });
  const batal = useMutation({
    mutationFn: (antreId: string) => panggil('DELETE', `/api/queue/${encodeURIComponent(antreId)}`),
    onSettled: berubah, // 409 already_started: ambil ulang, run sudah jalan
  });
  const henti = useMutation({
    mutationFn: () => panggil('POST', `/api/buildings/${encodeURIComponent(id)}/stop`),
    onMutate: () => {
      setGalatHenti(false); setMenghentikan(true);
      clearTimeout(timer.current);
      // Setelah 5 dtk run masih belum berakhir -> "Belum berhenti. Coba lagi."
      timer.current = setTimeout(() => {
        void qc.fetchQuery({ queryKey: qk.building(id), queryFn: () => getBuilding(id), staleTime: 0 }).then((b) => {
          setMenghentikan(false);
          setGalatHenti(belumBerhenti(b.run?.status));
        }, () => { setMenghentikan(false); setGalatHenti(true); });
      }, BATAS_HENTI_MS);
    },
    onError: () => { clearTimeout(timer.current); setMenghentikan(false); setGalatHenti(true); berubah(); },
    onSuccess: berubah,
  });

  const run = gedung.data?.run ?? null;
  // Run sudah berakhir: selesai menghentikan (batas 5 dtk tak perlu lagi).
  useEffect(() => { if (menghentikan && !belumBerhenti(run?.status)) { clearTimeout(timer.current); setMenghentikan(false); } }, [menghentikan, run?.status]);
  const antreServer = gedung.data?.queued ?? null;
  const sesiId = sesiIdDari(run?.resumeCommand) ?? (run ? sesiLokal : undefined);
  const alasanMulai = gedung.data && !gedung.data.canStart.ok ? gedung.data.canStart.reason ?? undefined : undefined;
  const perintah = diketik ?? draft ?? '';
  return {
    keadaan: gedung.isPending ? 'memuat' as const : gedung.isError ? 'galat' as const : 'siap' as const,
    kendali: {
      perintah, onUbahPerintah: setDiketik, saran: saran.data ?? [],
      antre: antreServer ? pesanAntre(antreServer) : undefined,
      memulai: mulai.isPending, galatMulai: galatMulai ?? (run ? undefined : alasanMulai), sesiId,
    },
    /** Alasan Mulai/Hapus nonaktif dari server (canStart/canDelete); undefined = boleh. */
    alasanMulai,
    alasanHapus: gedung.data && !gedung.data.canDelete.ok ? gedung.data.canDelete.reason ?? undefined : undefined,
    menghentikan,
    galatHenti,
    onMulai: () => { if (perintah.trim() && !alasanMulai) mulai.mutate(perintah); },
    onBatalAntre: antreServer ? () => batal.mutate(antreServer.id) : undefined,
    onHentikan: () => henti.mutate(),
  };
}
