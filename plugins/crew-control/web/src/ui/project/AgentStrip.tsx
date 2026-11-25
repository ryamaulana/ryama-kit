import { useRef, type ReactNode } from 'react';
import { STATUS_TEXT, StatusDot } from '../parts/StatusDot.js';
import { withSeps } from '../parts/Sep.js';
import { Icon } from '../parts/icons.js';
import type { AgentRow } from './AgentColumn.js';

export interface AgentStripProps {
  agents: AgentRow[];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  tokens?: string;
  duration?: string;
  teamNote?: ReactNode;
}

const WORD = { ask: 'butuh kamu', bad: 'gagal', run: 'jalan' } as const;

/** HP (< 900): pengganti kolom agent. Tanpa onSelect = daftar status saja (baris bukan tombol). Satu baris 44: deret bulatan status + "2 jalan · 1 butuh kamu"; ketuk membuka daftar singkat + token, durasi, tim. */
export function AgentStrip({ agents, selectedId = null, onSelect, tokens, duration, teamNote }: AgentStripProps) {
  const ref = useRef<HTMLDetailsElement>(null);
  const parts = (['run', 'ask', 'bad'] as const)
    .map((k) => [agents.filter((a) => a.status === k).length, WORD[k]] as const)
    .filter(([n]) => n > 0).map(([n, w]) => `${n} ${w}`);
  const text = parts.length ? parts.join(' · ') : `${agents.filter((a) => a.status === 'done').reduce((n, a) => n + (a.rounds || 1), 0)} selesai`;
  const meta = [tokens && `Token ${tokens.replace(/\s*token$/i, '')}`, duration && `Durasi ${duration}`].filter(Boolean).join(' · ');
  return (
    <details className="agent-strip" ref={ref}>
      <summary>
        <span className="agent-strip__text"><span className="vh">Agent: </span>{withSeps(text)}</span>
        <span className="agent-strip__dots" aria-hidden="true">
          {agents.map((a) => <StatusDot key={a.id} status={a.status} hideLabel />)}
        </span>
        <Icon.chevronDown />
      </summary>
      <ul className="agent-strip__list">
        {agents.map((a) => {
          const t = a.statusText ?? STATUS_TEXT[a.status];
          return (
            <li key={a.id}>
              {onSelect ? (
                <button type="button" className={`agent agent--${a.status}`} aria-pressed={selectedId === a.id} aria-label={`${a.name}, ${t}`}
                  onClick={() => { onSelect(a.id); if (ref.current) ref.current.open = false; }}>
                  <StatusDot status={a.status} hideLabel />
                  <span className="agent__name"><span>{a.name}</span><span className="agent__st">{withSeps(t)}</span></span>
                </button>
              ) : (
                <div className={`agent agent--${a.status} agent--static`}>
                  <StatusDot status={a.status} hideLabel />
                  <span className="agent__name"><span>{a.name}</span><span className="agent__st">{withSeps(t)}</span></span>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {(meta || teamNote) && <p className="agent-strip__meta">{[meta, teamNote].filter(Boolean).map((x, i) => <span key={i}>{x}</span>)}</p>}
    </details>
  );
}
