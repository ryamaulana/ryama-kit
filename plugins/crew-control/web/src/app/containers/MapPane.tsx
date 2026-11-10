import { useState, type ReactNode } from 'react';
import { buildTimeline, MAP_VIEW_KEY, parseMapView, type MapView, type TimelineInput } from '../lib/mapView.js';
import { formatDuration } from '../lib/format.js';
import './MapPane.css';

const read = (): MapView => { try { return parseMapView(localStorage.getItem(MAP_VIEW_KEY)); } catch { return 'graph'; } };

export interface MapPaneProps { graph: ReactNode; activities: TimelineInput[]; now: number; onSelect: (agent: string) => void; selectedId?: string | null }

/** Alih Grafik/Timeline di kolom tengah. Grafik tetap terpasang (disembunyikan) agar zoom dan posisinya sama saat kembali; pilihan diingat per perangkat. */
export function MapPane({ graph, activities, now, onSelect, selectedId }: MapPaneProps) {
  const [view, setView] = useState<MapView>(read);
  const choose = (v: MapView) => { setView(v); try { localStorage.setItem(MAP_VIEW_KEY, v); } catch { /* penyimpanan dimatikan: pilihan berlaku sesi ini */ } };
  const tl = buildTimeline(activities, now);
  return (
    <div className="mappane">
      <div className="mappane__switch" role="radiogroup" aria-label="Tampilan peta">
        {(['graph', 'timeline'] as const).map((v) => (
          <button key={v} type="button" role="radio" aria-checked={view === v} className={view === v ? 'is-on' : undefined} onClick={() => choose(v)}>{v === 'graph' ? 'Grafik' : 'Timeline'}</button>
        ))}
      </div>
      <div className="mappane__body" hidden={view !== 'graph'}>{graph}</div>
      {view === 'timeline' && (
        <div className="mappane__body">
          {tl.bars.length === 0 ? <p role="status" className="tl-empty">Belum ada agent yang jalan.</p> : (
            <div className="tl" role="region" aria-label="Timeline agent. Gulir untuk menggeser." tabIndex={0}>
              <p className="tl__span">Rentang {formatDuration(tl.end - tl.start)}</p>
              <ul className="tl__lanes" style={{ ['--lanes' as string]: tl.lanes }}>
                {tl.bars.map((b) => (
                  <li key={b.id} className="tl__row" style={{ ['--lane' as string]: b.lane, ['--left' as string]: `${b.left}%`, ['--w' as string]: `${b.width}%` }}>
                    <button type="button" className={`tl__bar tl__bar--${b.status}${selectedId === b.agent ? ' is-sel' : ''}`} onClick={() => onSelect(b.agent)}
                      aria-label={`${b.agent}, putaran ${b.round}, ${b.status === 'running' ? 'jalan' : b.status === 'failed' ? 'gagal' : 'selesai'}`}>
                      <span>{b.agent}{b.round > 1 ? ` x${b.round}` : ''}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
