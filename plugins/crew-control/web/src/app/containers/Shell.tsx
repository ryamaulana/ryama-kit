import { useEffect, useState } from 'react';
import { SettingsPanel } from '../../ui/screens/SettingsPanel.js';
import { useQuery } from '@tanstack/react-query';
import { api } from '../api.js';
import { Outlet, useLocation, useNavigate } from 'react-router';
import { AppShell } from '../../ui/screens/AppShell.js';
import { destForPath } from '../lib/nav.js';
import { useProjects } from '../hooks/useProjects.js';
import { useNotify } from '../hooks/useNotify.js';
import { usePushSubscription } from '../hooks/usePushSubscription.js';
import { useSettings } from '../hooks/useSettings.js';

/** Kerangka bersama semua rute: rel navigasi + isi. */
export function Shell() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const board = useProjects().data;
  const needsYou = board?.totals.needsOwner ?? 0;
  const { soundOn, setSoundOn, notify, enableNotify } = useNotify(board?.projects); // judul tab + bunyi
  const { theme, setTheme } = useSettings(); // menerapkan tema sejak render pertama
  const [settingsOpen, setSettingsOpen] = useState(false);
  const cfg = useQuery({ queryKey: ['config'], queryFn: () => api<{ workRoot: string; defaultBatchSize: number; pushPublicKey?: string | null }>('GET', '/api/config') }).data;
  const { subscribe } = usePushSubscription(cfg?.pushPublicKey);
  const onEnableNotify = () => { void enableNotify().then((p) => p === 'granted' && subscribe()); };
  const [batch, setBatch] = useState<number>();
  useEffect(() => { if (cfg) setBatch((b) => b ?? cfg.defaultBatchSize); }, [cfg]);
  const saveBatch = (n: number) => { // optimistis; gagal: kembali ke nilai sebelumnya
    const before = batch; setBatch(n);
    api('PUT', '/api/settings', { batchSize: n }).catch(() => setBatch(before));
  };
  return (
    <AppShell
      panel={
        <SettingsPanel
          open={settingsOpen}
          sound={soundOn}
          onSoundChange={setSoundOn}
          theme={theme}
          onThemeChange={setTheme}
          notify={notify}
          onEnableNotify={onEnableNotify}
          workRoot={cfg?.workRoot}
          batchSize={batch}
          onBatchSizeChange={saveBatch}
          onClose={() => setSettingsOpen(false)}
        />
      }
      nav={{
        current: destForPath(pathname),
        soon: [], // Riwayat dan Kesehatan kit sudah punya layar; bawaan TabBar masih menandainya "segera"
        needsYou,
        settingsOpen,
        onOpenSettings: () => setSettingsOpen((o) => !o),
        onNavigate: (dest, e) => {
          e.preventDefault();
          navigate(({ baru: '/baru', proyek: '/', riwayat: '/riwayat', kesehatan: '/kesehatan' })[dest]);
        },
      }}
    >
      <Outlet />
    </AppShell>
  );
}
