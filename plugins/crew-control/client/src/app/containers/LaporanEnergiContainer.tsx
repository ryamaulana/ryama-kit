import { useQuery } from '@tanstack/react-query';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { getBuilding, qk } from '../api.js';
import { LaporanEnergiScreen } from '../../ui/screens/LaporanEnergi/LaporanEnergiScreen.js';
import { useEnergy } from '../hooks/useEnergy.js';
import { useWaiting } from '../hooks/useWaiting.js';

const RUTE = { kota: '/', butuh: '/tunggu', pengaturan: '/pengaturan' } as const;

/** Laporan energi dari server; run dan pembanding ada di query URL. Fase terboros jadi bawaan di layar; memilih fase lain menampilkan lantainya. */
export function LaporanEnergiContainer() {
  const { id = '' } = useParams();
  const [sp, setSp] = useSearchParams();
  const nav = useNavigate();
  const run = sp.get('run') ?? undefined;
  const compare = sp.get('compare') ?? undefined;
  const e = useEnergy(id, { run, compare });
  const w = useWaiting();
  // Laporan tidak membawa nama gedung; selama belum ada (memuat/galat) pakai kata umum, bukan id.
  const nama = useQuery({ queryKey: qk.building(id), queryFn: () => getBuilding(id) }).data?.name ?? 'Gedung';
  const gid = encodeURIComponent(id);
  const butuhJumlah = w.item.filter((i) => i.status !== 'kedaluwarsa').length;

  const keadaan = e.isPending ? 'memuat' as const : e.isError ? 'galat' as const : e.props?.keadaan;
  const p = e.props ?? { runs: [], runId: '', energi: 'none' as const, angka: { cacheItem: 'tanpa data', ambangCache: 'tanpa data', orkestrator: 'tanpa data', ambangOrkestrator: 'tanpa data', kerjaUlang: 'tanpa data', totalToken: 'tanpa data' }, fase: [], lantai: {}, sesi: [] };
  return (
    <LaporanEnergiScreen
      {...p}
      keadaan={keadaan}
      gedung={nama}
      pembandingId={compare ?? ''}
      butuhJumlah={butuhJumlah}
      onPilihRun={(r) => setSp(r ? { run: r } : {})}
      onPilihPembanding={(c) => setSp({ ...(run ? { run } : {}), ...(c ? { compare: c } : {}) })}
      onKembali={() => nav(`/gedung/${gid}`)}
      onNav={(ke) => nav(RUTE[ke])}
      onPilihLantai={(fase, agent) => nav(`/gedung/${gid}/detail?${new URLSearchParams({ ...(run ? { run } : {}), agent, phase: fase })}`)}
      onCobaLagi={() => void e.refetch()}
    />
  );
}
