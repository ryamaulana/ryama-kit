import { useState } from 'react';
import { SettingsPanel } from '../../ui/screens/SettingsPanel.js';
import { Outlet, useLocation, useNavigate } from 'react-router';
import { AppShell } from '../../ui/screens/AppShell.js';
import { destForPath, SOON_DESTS } from '../lib/nav.js';
import { useProjects } from '../hooks/useProjects.js';
import { useNotify } from '../hooks/useNotify.js';
import { useSettings } from '../hooks/useSettings.js';

/** Kerangka bersama semua rute: rel navigasi + isi. */
export function Shell() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const board = useProjects().data;
  const needsYou = board?.totals.needsOwner ?? 0;
  const { soundOn, setSoundOn } = useNotify(board?.projects); // judul tab + bunyi
  const { theme, setTheme } = useSettings(); // menerapkan tema sejak render pertama
  const [settingsOpen, setSettingsOpen] = useState(false);
  return (
    <AppShell
      panel={
        <SettingsPanel
          open={settingsOpen}
          sound={soundOn}
          onSoundChange={setSoundOn}
          theme={theme}
          onThemeChange={setTheme}
          onClose={() => setSettingsOpen(false)}
        />
      }
      nav={{
        current: destForPath(pathname),
        soon: SOON_DESTS,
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
