import type { ReactNode } from 'react';
import { AgentStrip, type AgentStripProps } from './AgentStrip.js';
import { PanelTabs, ReadBanner, type PanelTab, type ProjectBanner, type ProjectVariant } from './ProjectView.js';
import { TopBar, type TopBarProps } from './TopBar.js';
import './ProjectView.css';
import './MobileProjectView.css';

export interface MobileProjectViewProps {
  /** Kepala 2 baris + garis progres; `onBack` menampilkan tombol kembali 44. */
  topBar: TopBarProps;
  /** Baris "Agent: 1 butuh kamu · 2 jalan"; tanpa `onSelect` daftarnya hanya status (tanpa tab Detail di HP). */
  agents: Pick<AgentStripProps, 'agents' | 'teamNote'>;
  /** Isi Chat: `<ChatPanel tabs={false} … />`. Dengan `tabs`, ini menjadi isi tab Chat. */
  chat: ReactNode;
  phase?: TopBarProps['phase'];
  variant?: ProjectVariant;
  banner?: ProjectBanner;
  /** Run lama: tab Batch dan Bukti di samping Chat (Peta akhir tidak tampil di HP, PRD F11). */
  extraTabs?: PanelTab[];
  /** Fakta tambahan di baris meta bar Agent (mis. model). */
  metaExtra?: string;
}

/** Layar proyek HP (< 900, DESIGN.md Rancangan HP 375): kepala, garis 24 ruas, baris Agent, Chat penuh. Tanpa peta dan kolom agent (PRD F11). Varian run lama: satu kolom, banner, tab Chat/Batch/Bukti. */
export function MobileProjectView({ topBar, agents, chat, phase, variant = 'live', banner, extraTabs, metaExtra }: MobileProjectViewProps) {
  const duration = [topBar.duration, metaExtra].filter(Boolean).join(' · ') || undefined;
  return (
    <div className={`project-view project-view--mobile project-view--${phase ?? topBar.phase} project-view--v-${variant}`}>
      <TopBar {...topBar} />
      {banner && <ReadBanner banner={banner} />}
      <AgentStrip agents={agents.agents} tokens={topBar.tokens} duration={duration} teamNote={agents.teamNote} />
      {extraTabs ? (
        <section className="pv-side" aria-label="Isi run">
          <PanelTabs label="Isi run" tabs={[{ id: 'chat', label: 'Chat', content: chat }, ...extraTabs]} />
        </section>
      ) : (
        <section className="pv-side" aria-label="Chat">{chat}</section>
      )}
    </div>
  );
}
