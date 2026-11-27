// Tracer: dibuang saat container Pengaturan sungguhan dibuat (fe-pengaturan-akses). Tanpa gaya.
import { useEffect, useState } from 'react';
import type { Settings } from '@contract';
import { getSettings } from '../api.js';

export function PengaturanTracer() {
  const [s, setS] = useState<Settings | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const load = () => { setErr(null); getSettings().then(setS, (e: Error) => setErr(e.message)); };
  useEffect(load, []);

  return (
    <main>
      <h1>Pengaturan</h1>
      {err && <p role="alert">{err} <button onClick={load}>Coba lagi</button></p>}
      {!s && !err && <p role="status">Memuat…</p>}
      {s && (
        <dl>
          <dt>Ambang cache read per item</dt><dd>{s.energy.cacheReadPerItem.toLocaleString('id-ID')}</dd>
          <dt>Ambang porsi orkestrator</dt><dd>{s.energy.orchestratorShare}%</dd>
          <dt>Batas run bersamaan</dt><dd>{s.maxRuns.value} (diatur lewat {s.maxRuns.source})</dd>
        </dl>
      )}
    </main>
  );
}
