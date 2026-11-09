import { useMemo, useState } from 'react';
import type { AgentRow } from '../../ui/project/AgentColumn.js';
import { perRowFor, RailMap, type RailStage } from '../../ui/project/RailMap.js';
import { flowStages } from '../lib/railLayout.js';
import './FlowMap.css';

export interface FlowMapProps {
  flow: { nodes: string[]; edges: [string, string][] };
  rows: AgentRow[];
  selectedId?: string | null;
  onSelect: (id: string) => void;
}

const ZOOM_MIN = 0.6, ZOOM_MAX = 2, ZOOM_STEP = 0.2;
const ic = (d: string) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);

/** Peta jalur dari alur tim: rel dan stasiun dari ui/RailMap (rel paralel untuk agent yang jalan bersamaan), zoom lewat tombol ikon di pojok kanan bawah, geser dengan menggulir. */
export function FlowMap({ flow, rows, selectedId, onSelect }: FlowMapProps) {
  const [zoom, setZoom] = useState(1);
  const { stages, edges, perRow } = useMemo(() => {
    const byId = new Map(rows.map((r) => [r.id, r]));
    const { stages: cols, lanes } = flowStages(flow);
    const st: RailStage[] = cols.map((ids) => ids.flatMap((id) => {
      const r = byId.get(id);
      return r ? [{ id, name: r.name, status: r.status, statusText: r.statusText, lane: lanes.get(id) }] : [];
    })).filter((s) => s.length > 0);
    return { stages: st, edges: flow.edges.map(([from, to]) => ({ from, to })), perRow: perRowFor(st.length) };
  }, [flow, rows]);
  const set = (z: number) => setZoom(Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Math.round(z * 10) / 10)));
  return (
    <div className="flowmap" style={{ ['--zoom' as string]: zoom }}>
      <div className="flowmap__scroll" tabIndex={0} role="region" aria-label="Peta alur tim. Gulir untuk menggeser.">
        <RailMap stages={stages} edges={edges} perRow={perRow} onSelect={onSelect} selectedId={selectedId} />
      </div>
      <div className="flowmap__zoom" role="group" aria-label="Zoom peta">
        <button type="button" aria-label="Perbesar peta" title="Perbesar" disabled={zoom >= ZOOM_MAX} onClick={() => set(zoom + ZOOM_STEP)}>{ic('M8 3.5v9M3.5 8h9')}</button>
        <button type="button" aria-label="Perkecil peta" title="Perkecil" disabled={zoom <= ZOOM_MIN} onClick={() => set(zoom - ZOOM_STEP)}>{ic('M3.5 8h9')}</button>
        <button type="button" aria-label="Pas layar" title="Pas layar" disabled={zoom === 1} onClick={() => setZoom(1)}>{ic('M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10')}</button>
      </div>
    </div>
  );
}
