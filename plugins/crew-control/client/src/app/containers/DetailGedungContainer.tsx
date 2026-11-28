import { useNavigate, useParams, useSearchParams } from 'react-router';
import { DetailGedungScreen, type BagianDetail } from '../../ui/screens/DetailGedung/DetailGedungScreen.js';
import { useDetail } from '../hooks/useDetail.js';
import { useWaiting } from '../hooks/useWaiting.js';
import type { Aksi } from '../lib/jawab.js';

const SEMUA: BagianDetail[] = ['angka', 'butuh', 'backlog', 'panggilan', 'kejadian', 'sesi'];
const GALAT_SEMUA = Object.fromEntries(SEMUA.map((b) => [b, true])) as Record<BagianDetail, boolean>;
const RUTE = { kota: '/', butuh: '/tunggu', pengaturan: '/pengaturan' } as const;

/** Data detail gedung dari server; run/agent/fase ada di query URL (agent+phase datang dari Laporan energi). */
export function DetailGedungContainer() {
  const { id = '' } = useParams();
  const [sp, setSp] = useSearchParams();
  const nav = useNavigate();
  const run = sp.get('run') ?? undefined;
  const d = useDetail(id, { run, agent: sp.get('agent') ?? undefined, phase: sp.get('phase') ?? undefined });
  const w = useWaiting();

  const dasar = {
    gedung: id, runs: [], runId: '', energi: 'none' as const, angka: { tokenRun: '—', itemSelesai: 0, itemTotal: 0, durasi: '—', mulai: '—', kerjaUlang: 0, tokenGedung: '—' },
    butuh: [], backlog: [], panggilan: [], kejadian: [], sesi: [],
  };
  const p = d.props;
  const galat = d.isError ? GALAT_SEMUA : undefined;
  return (
    <DetailGedungScreen
      {...(p ?? dasar)}
      keadaan={d.isPending ? 'memuat' : p?.keadaan}
      galat={galat}
      onPilihRun={(r) => setSp(r ? { run: r } : {})}
      onKembali={() => nav(`/gedung/${encodeURIComponent(id)}`)}
      onNav={(ke) => nav(ke === 'laporan' ? `/gedung/${encodeURIComponent(id)}/energi${run ? `?run=${encodeURIComponent(run)}` : ''}` : RUTE[ke])}
      onJawab={(wid, aksi, isi) => w.jawab(wid, aksi as Aksi, isi)}
      onCobaLagi={() => void d.refetch()}
    />
  );
}
