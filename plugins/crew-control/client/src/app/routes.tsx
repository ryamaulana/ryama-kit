import { useState } from 'react';
import { MutationCache, QueryCache, QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { Navigate, Outlet, Route, Routes } from 'react-router';
import { ApiFailure, getSettings, qk } from './api.js';
import { useLive } from './hooks/useLive.js';
import { KotaContainer } from './containers/KotaContainer.js';
import { GedungContainer } from './containers/GedungContainer.js';
import { DetailGedungContainer } from './containers/DetailGedungContainer.js';
import { LaporanEnergiContainer } from './containers/LaporanEnergiContainer.js';
import { ButuhKamuContainer } from './containers/ButuhKamuContainer.js';
import { PengaturanContainer } from './containers/PengaturanContainer.js';
import { AksesDitolakContainer } from './containers/AksesDitolakContainer.js';

const ditolak = (e: unknown) => e instanceof ApiFailure && e.status === 403;

function Rangka({ onDitolak }: { onDitolak: boolean }) {
  const { terputus } = useLive();
  // Cek akses di awal: server menjawab 403 untuk semua rute bila pengguna tidak diizinkan.
  useQuery({ queryKey: qk.settings, queryFn: getSettings, retry: false });
  if (onDitolak) return <AksesDitolakContainer />;
  return (
    <>
      {terputus && <p role="status">Terputus. Mencoba tersambung lagi…</p>}
      <Outlet />
    </>
  );
}

export function AppRoutes() {
  const [tolak, setTolak] = useState(false);
  const [qc] = useState(() => new QueryClient({
    queryCache: new QueryCache({ onError: (e) => { if (ditolak(e)) setTolak(true); } }),
    mutationCache: new MutationCache({ onError: (e) => { if (ditolak(e)) setTolak(true); } }),
    defaultOptions: { queries: { retry: (n, e) => !ditolak(e) && n < 2, refetchOnWindowFocus: false } },
  }));
  return (
    <QueryClientProvider client={qc}>
      <Routes>
        <Route element={<Rangka onDitolak={tolak} />}>
          <Route path="/" element={<KotaContainer />} />
          <Route path="/gedung/:id" element={<GedungContainer />} />
          <Route path="/gedung/:id/detail" element={<DetailGedungContainer />} />
          <Route path="/gedung/:id/energi" element={<LaporanEnergiContainer />} />
          <Route path="/tunggu" element={<ButuhKamuContainer />} />
          <Route path="/pengaturan" element={<PengaturanContainer />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </QueryClientProvider>
  );
}
