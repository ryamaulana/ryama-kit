import { createBrowserRouter } from 'react-router';
import { PageHead } from '../ui/screens/AppShell.js';
import { Shell } from './containers/Shell.js';
import { NewRunContainer } from './containers/NewRunContainer.js';
import { ProjectListContainer } from './containers/ProjectListContainer.js';
import { KitHealthContainer } from './containers/KitHealthContainer.js';
import { ProjectContainer } from './containers/ProjectContainer.js';
import { ReviewContainer } from './containers/ReviewContainer.js';
import { HistoryContainer } from './containers/HistoryContainer.js';
import { ArchiveRunContainer } from './containers/ArchiveRunContainer.js';
import { CompareContainer } from './containers/CompareContainer.js';

const Stub = ({ title, sub }: { title: string; sub?: string }) => <PageHead title={title} sub={sub} />;
const Soon = ({ title }: { title: string }) => <Stub title={title} sub="Segera hadir (fase 2)" />;

/** Peta rute UX.md bagian 4. Isi layar menyusul per item; sementara halaman kosong bertanda. */
export const routes = [
  {
    element: <Shell />,
    children: [
      { path: '/', element: <ProjectListContainer /> },
      { path: '/baru', element: <NewRunContainer /> },
      { path: '/proyek/:id', element: <ProjectContainer /> },
      { path: '/proyek/:id/review', element: <ReviewContainer /> },
      { path: '/riwayat', element: <HistoryContainer /> },
      { path: '/riwayat/banding', element: <CompareContainer /> },
      { path: '/riwayat/:runId', element: <ArchiveRunContainer /> },
      { path: '/kesehatan', element: <KitHealthContainer /> },
      { path: '*', element: <Stub title="Halaman tidak ditemukan" /> },
    ],
  },
];

export const makeRouter = () => createBrowserRouter(routes, { basename: import.meta.env.BASE_URL.replace(/\/$/, '') });
