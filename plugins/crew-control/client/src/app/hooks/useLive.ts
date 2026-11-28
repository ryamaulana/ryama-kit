// Kabar langsung: buka GET /api/live (SSE), batalkan query yang relevan, tandai "Terputus" saat aliran putus.
import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { LiveEvent } from '@contract';
import { qk } from '../api.js';

const baca = (m: Event) => {
  try { return LiveEvent.safeParse(JSON.parse((m as MessageEvent<string>).data)); } catch { return { success: false as const }; }
};

export function useLive(): { terputus: boolean } {
  const qc = useQueryClient();
  const [terputus, setTerputus] = useState(false);

  useEffect(() => {
    const semua = () => void qc.invalidateQueries();
    let mulai: string | null = null;
    let pernahBuka = false;
    const es = new EventSource('/api/live');

    es.onopen = () => {
      setTerputus(false);
      if (pernahBuka) semua(); // kejadian selama putus tidak terkirim ulang
      pernahBuka = true;
    };
    es.onerror = () => setTerputus(true); // EventSource menyambung ulang sendiri
    es.addEventListener('changed', (m) => {
      const e = baca(m);
      if (!e.success || e.data.type !== 'changed') return;
      if (e.data.city) void qc.invalidateQueries({ queryKey: qk.city });
      if (e.data.waiting) void qc.invalidateQueries({ queryKey: qk.waiting });
      for (const id of e.data.buildingIds) {
        for (const k of [qk.building(id), qk.detail(id), qk.energy(id)]) void qc.invalidateQueries({ queryKey: k });
      }
    });
    es.addEventListener('hello', (m) => {
      const e = baca(m);
      if (!e.success || e.data.type !== 'hello') return;
      if (mulai && mulai !== e.data.serverStartedAt) semua(); // server dimulai ulang
      mulai = e.data.serverStartedAt;
    });
    return () => es.close();
  }, [qc]);

  return { terputus };
}
