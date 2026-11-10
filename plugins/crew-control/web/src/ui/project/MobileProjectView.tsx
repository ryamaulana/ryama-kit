import type { ReactNode } from 'react';
import { AgentStrip, type AgentStripProps } from './AgentStrip.js';
import { TopBar, type TopBarProps } from './TopBar.js';
import './ProjectView.css';
import './MobileProjectView.css';

export interface MobileProjectViewProps {
  /** Kepala 2 baris + garis progres; `onBack` menampilkan tombol kembali 44. */
  topBar: TopBarProps;
  /** Baris "Agent: 1 butuh kamu · 2 jalan"; tanpa `onSelect` daftarnya hanya status (tanpa tab Detail di HP). */
  agents: Pick<AgentStripProps, 'agents' | 'teamNote'>;
  /** Isi Chat: `<ChatPanel tabs={false} … />`. */
  chat: ReactNode;
  phase?: TopBarProps['phase'];
}

/** Layar proyek HP (< 900, DESIGN.md Rancangan HP 375): kepala, garis 24 ruas, baris Agent, Chat penuh. Tanpa peta dan kolom agent (PRD F11). */
export function MobileProjectView({ topBar, agents, chat, phase }: MobileProjectViewProps) {
  return (
    <div className={`project-view project-view--mobile project-view--${phase ?? topBar.phase}`}>
      <TopBar {...topBar} />
      <AgentStrip agents={agents.agents} tokens={topBar.tokens} duration={topBar.duration} teamNote={agents.teamNote} />
      <section className="pv-side" aria-label="Chat">{chat}</section>
    </div>
  );
}
