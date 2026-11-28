import { useNavigate, useParams, useSearchParams } from 'react-router';
import { LaporanEnergiScreen } from '../../ui/screens/LaporanEnergi/LaporanEnergiScreen.js';
import { useEnergy } from '../hooks/useEnergy.js';
import { useWaiting } from '../hooks/useWaiting.js';

const RUTE = { kota: '/', butuh: '/tunggu', pengaturan: '/pengaturan' } as const;

/** Laporan energi dari server; run dan pembanding ada di query URL. Fase terboros jadi bawaan di layar (floors server = fase terboros). */
export function LaporanEnergiContainer() {
  const { id = '' } = useParams();
  const [sp, setSp] = useSearchParams();
  const nav = useNavigate();
  const run = sp.get('run') ?? undefined;
  const compare = sp.get('compare') ?? undefined;
  const e = useEnergy(id, { run, compare });
  const w = useWaiting();
  const gid = encodeURIComponent(id);
  const butuhJumlah = w.item.filter((i) => i.status !== 'kedaluwarsa').length;

  const keadaan = e.isPending ? 'memuat' as const : e.isError ? 'galat' as const : e.props?.keadaan;
  const p = e.props ?? { runs: [], runId: '', energi: 'none' as const, angka: { cacheItem: '—', ambangCache: '—', orkestrator: '—', ambangOrkestrator: '—', kerjaUlang: '—', totalToken: '—' }, fase: [], lantai: {}, sesi: [] };
  return (
    <LaporanEnergiScreen
      {...p}
      keadaan={keadaan}
      gedung={id}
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
