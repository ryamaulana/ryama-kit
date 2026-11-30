import { useState } from 'react';
import { MutationCache, QueryCache, QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { Navigate, Outlet, Route, Routes, useParams } from 'react-router';
import { ApiFailure, getSettings, qk } from './api.js';
import { useLive } from './hooks/useLive.js';
import { PengaturanContainer } from './containers/PengaturanContainer.js';
import { AksesDitolakContainer } from './containers/AksesDitolakContainer.js';

const ditolak = (e: unknown) => e instanceof ApiFailure && e.status === 403;

// Rangka layar: container sungguhan menggantikan isi tiap rute di item fe berikutnya.
const Menyusul = ({ judul }: { judul: string }) => <main><h1>{judul}</h1></main>;
const Gedung = ({ judul }: { judul: string }) => { const { id } = useParams(); return <Menyusul judul={`${judul}: ${id}`} />; };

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
          <Route path="/" element={<Menyusul judul="Kota" />} />
          <Route path="/gedung/:id" element={<Gedung judul="Gedung" />} />
          <Route path="/gedung/:id/detail" element={<Gedung judul="Detail gedung" />} />
          <Route path="/gedung/:id/energi" element={<Gedung judul="Laporan energi" />} />
          <Route path="/tunggu" element={<Menyusul judul="Butuh kamu" />} />
          <Route path="/pengaturan" element={<PengaturanContainer />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </QueryClientProvider>
  );
}
