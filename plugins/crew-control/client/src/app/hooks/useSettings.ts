// Pengaturan: ambang energi (GET/PUT /api/settings), batas run hanya baca, dan kirim tes push.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { EnergySettingsRequest, Settings } from '@contract';
import { ApiFailure, getSettings, qk } from '../api.js';
import type { NilaiAmbang } from '../../ui/screens/Pengaturan/PengaturanScreen.js';

const JUTA = 1e6;
/** Layar memakai juta (jt) untuk cache read; kontrak memakai bilangan bulat. */
export const keLayar = (e: { cacheReadPerItem: number; orchestratorShare: number }): NilaiAmbang => ({ cacheReadJt: e.cacheReadPerItem / JUTA, porsi: e.orchestratorShare });
export const keKontrak = (n: NilaiAmbang) => EnergySettingsRequest.parse({ cacheReadPerItem: Math.round(n.cacheReadJt * JUTA), orchestratorShare: n.porsi });

async function kirim<T>(method: string, url: string, body: unknown, schema: { parse: (x: unknown) => T } | null): Promise<T | undefined> {
  let r: Response;
  try { r = await fetch(url, { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }); }
  catch { throw new ApiFailure(0, 'network', 'Server tidak terjangkau.'); }
  const json: unknown = await r.json().catch(() => null);
  if (!r.ok) throw new ApiFailure(r.status, (json as { error?: { code?: string } } | null)?.error?.code ?? 'unknown', 'Permintaan ditolak.');
  return schema ? schema.parse(json) : undefined;
}

export function useSettings() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: qk.settings, queryFn: getSettings, retry: false });
  const simpan = useMutation({
    mutationFn: (n: NilaiAmbang) => kirim('PUT', '/api/settings/energy', keKontrak(n), Settings),
    onSuccess: (s) => { qc.setQueryData(qk.settings, s); void qc.invalidateQueries({ queryKey: qk.city }); },
  });
  const tes = useMutation({ mutationFn: () => kirim('POST', '/api/push/test', {}, null) });
  const s = q.data;
  return {
    memuat: q.isPending, galatMuat: q.isError ? q.error : null, muatUlang: () => void q.refetch(),
    nilai: s && keLayar(s.energy), bawaan: s && keLayar(s.defaults), batasRun: s?.maxRuns.value,
    simpan: (n: NilaiAmbang) => simpan.mutateAsync(n).then(() => undefined), galatSimpan: simpan.isError,
    kirimTes: () => tes.mutate(),
  };
}
