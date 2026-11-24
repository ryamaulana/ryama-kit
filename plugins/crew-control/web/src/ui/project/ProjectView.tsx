import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { withSeps } from '../parts/Sep.js';
import { AgentColumn, type AgentColumnProps } from './AgentColumn.js';
import { AgentStrip } from './AgentStrip.js';
import { TopBar, type TopBarProps } from './TopBar.js';
import '../chat/chat.css';
import './ProjectView.css';

/** live = run di server · history = run lama dari Riwayat (baca saja, F12) · desktop = sesi dari aplikasi desktop (F10). */
export type ProjectVariant = 'live' | 'history' | 'desktop';

/** Baris pita di bawah bar atas (run lama): keterangan + satu tombol. */
export interface ProjectBanner {
  text: string;
  action?: { label: string; onClick?: () => void };
}

export interface PanelTab {
  id: string;
  label: string;
  content: ReactNode;
}

export interface ProjectViewProps {
  topBar: TopBarProps;
  agents: AgentColumnProps;
  /** Isi kanvas peta (svg alur tim); layar peta mengisi slot ini. */
  map?: ReactNode;
  mapTitle?: string;
  /** Keterangan di kanan judul peta, mis. "Batch 2 · fe dan be jalan bersamaan". */
  mapNote?: string;
  mapCaption?: string;
  /** Kolom Chat/Detail (permukaan putih, 376). */
  chat: ReactNode;
  /** Keadaan run untuk peta (ruas jeda/berhenti). */
  phase?: TopBarProps['phase'];
  variant?: ProjectVariant;
  banner?: ProjectBanner;
  /** Run lama: tab di kolom tengah (menggantikan judul peta). */
  tabs?: PanelTab[];
  defaultTab?: string;
}

export function ReadBanner({ banner }: { banner: ProjectBanner }) {
  return (
    <div className="pv-banner" role="note">
      <p>{banner.text}</p>
      {banner.action && <button type="button" className="btn" onClick={banner.action.onClick}>{banner.action.label}</button>}
    </div>
  );
}

/** Tab dengan panel; semua panel tetap di DOM (hidden) supaya status gulir dan isinya tidak hilang. */
export function PanelTabs({ tabs, defaultTab, label }: { tabs: PanelTab[]; defaultTab?: string; label: string }) {
  const uid = useId();
  const [cur, setCur] = useState(defaultTab ?? tabs[0]?.id);
  const key = (e: KeyboardEvent) => {
    const i = tabs.findIndex((t) => t.id === cur);
    const to = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : null;
    if (to === null) return;
    e.preventDefault();
    const next = tabs[(to + tabs.length) % tabs.length];
    setCur(next.id);
    document.getElementById(`${uid}-t-${next.id}`)?.focus();
  };
  return (
    <div className="pv-tabs">
      <div className="tabs pv-tabs__bar" role="tablist" aria-label={label} onKeyDown={key}>
        {tabs.map((t) => (
          <button key={t.id} type="button" role="tab" id={`${uid}-t-${t.id}`} className="tab" aria-selected={cur === t.id}
            aria-controls={`${uid}-p-${t.id}`} tabIndex={cur === t.id ? 0 : -1} onClick={() => setCur(t.id)}>{t.label}</button>
        ))}
      </div>
      {tabs.map((t) => (
        <div key={t.id} role="tabpanel" id={`${uid}-p-${t.id}`} aria-labelledby={`${uid}-t-${t.id}`} className="pv-tabs__panel" hidden={cur !== t.id}>{t.content}</div>
      ))}
    </div>
  );
}

export interface BatchRow { batch: number; items: string; commit: string; tokens: string; duration: string }

/** Tabel Riwayat batch run lama: angka rata kanan, baris 40. */
export function BatchHistory({ rows, note }: { rows: BatchRow[]; note?: string }) {
  return (
    <div className="pv-batch">
      <table>
        <caption className="vh">Riwayat batch</caption>
        <thead><tr><th scope="col">Batch</th><th scope="col">Item</th><th scope="col">Commit</th><th scope="col" className="num">Token</th><th scope="col" className="num">Durasi</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.batch}>
              <th scope="row">{r.batch}</th><td>{r.items}</td><td><code translate="no">{r.commit}</code></td><td className="num">{r.tokens}</td><td className="num">{r.duration}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {note && <p className="pv-foot">{note}</p>}
    </div>
  );
}

export interface EvidenceRow { title: string; kind: string; agent: string; note: string }

/** Bukti run lama (baca saja): satu baris per bukti, tanpa kotak pengisi. */
export function EvidenceList({ rows }: { rows: EvidenceRow[] }) {
  return (
    <ul className="pv-evidence">
      {rows.map((r) => (
        <li key={r.title}>
          <b>{r.title}</b>
          <span>{withSeps(`${r.kind} · ${r.agent}`)}</span>
          <span className="pv-evidence__note">{r.note}</span>
        </li>
      ))}
    </ul>
  );
}

/** Run lama tidak ada di riwayat (sudah dihapus atau id salah). */
export function RunNotFound({ onBack }: { onBack?: () => void }) {
  return (
    <div className="pv-notfound">
      <h1>Run lama</h1>
      <div className="pv-notfound__body">
        <h2>Run tidak ditemukan.</h2>
        <p>Mungkin sudah dihapus dari riwayat.</p>
        <button type="button" className="btn btn--primary" onClick={onBack}>Ke Riwayat</button>
      </div>
    </div>
  );
}

/** Rangka layar proyek ≥ 900: bar atas 56 melintang, lalu kolom agent | peta | Chat. Isi peta dan Chat lewat slot. Varian: run lama (baca saja) dan sesi desktop. */
export function ProjectView({ topBar, agents, map, mapTitle = 'Alur tim', mapNote, mapCaption, chat, phase, variant = 'live', banner, tabs, defaultTab }: ProjectViewProps) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // Run lama: semua agent selesai; daftarnya langsung terbuka.
    if (variant === 'history') root.current?.querySelector('.agents__fold')?.setAttribute('open', '');
  }, [variant]);
  return (
    <div ref={root} className={`project-view project-view--${phase ?? topBar.phase} project-view--v-${variant}${banner ? ' project-view--banner' : ''}`}>
      <TopBar {...topBar} />
      {banner && <ReadBanner banner={banner} />}
      <AgentStrip agents={agents.agents} selectedId={agents.selectedId} onSelect={agents.onSelect} tokens={topBar.tokens} duration={topBar.duration} teamNote={agents.teamNote} />
      <AgentColumn {...agents} />
      <section className="pv-map" aria-labelledby={tabs ? undefined : 'map-h'} aria-label={tabs ? 'Peta akhir, riwayat batch, dan bukti' : undefined}>
        {tabs ? (
          <PanelTabs tabs={tabs} defaultTab={defaultTab} label="Isi run" />
        ) : (
          <>
            <div className="pv-map__head">
              <h2 id="map-h">{mapTitle}</h2>
              {mapNote && <span>{withSeps(mapNote)}</span>}
            </div>
            <div className="pv-map__canvas">{map}</div>
            {mapCaption && <p className="pv-map__caption">{mapCaption}</p>}
          </>
        )}
      </section>
      <section className="pv-side" aria-label="Chat dan detail agent">{chat}</section>
    </div>
  );
}
