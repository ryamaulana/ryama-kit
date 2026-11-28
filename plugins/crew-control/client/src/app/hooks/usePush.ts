// Notifikasi HP (Web Push): nyalakan/matikan langganan. Izin diminta hanya saat nyalakan() dipanggil.
import { useCallback, useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { PushSubscribeRequest } from '@contract';
import { getSettings, qk } from '../api.js';

const kePadaByte = (b64url: string) => {
  const b64 = (b64url + '='.repeat((4 - (b64url.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/');
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
};
const kirimJson = (method: 'POST' | 'DELETE', body: unknown) =>
  fetch('/api/push/subscriptions', { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
    .then((r) => { if (!r.ok) throw new Error(String(r.status)); });

export function usePush() {
  const kunci = useQuery({ queryKey: qk.settings, queryFn: getSettings, retry: false }).data?.pushPublicKey ?? null;
  const didukung = typeof navigator !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && !!kunci;
  const [aktif, setAktif] = useState(false);

  useEffect(() => {
    if (!didukung) return;
    void navigator.serviceWorker.ready.then((r) => r.pushManager.getSubscription()).then((s) => setAktif(!!s), () => {});
  }, [didukung]);

  const nyalakan = useCallback(async (): Promise<boolean> => {
    if (!didukung || !kunci) return false;
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription())
        ?? await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: kePadaByte(kunci) as BufferSource });
      const j = sub.toJSON();
      const badan = PushSubscribeRequest.safeParse({ endpoint: j.endpoint, keys: j.keys, label: navigator.platform.slice(0, 80) });
      if (!badan.success) return false;
      await kirimJson('POST', badan.data);
      setAktif(true);
      return true;
    } catch { return false; } // izin ditolak / server menolak: ajakan tetap tampil
  }, [didukung, kunci]);

  const matikan = useCallback(async (): Promise<boolean> => {
    try {
      const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
      if (sub) { const endpoint = sub.endpoint; await sub.unsubscribe(); await kirimJson('DELETE', { endpoint }); }
      setAktif(false);
      return true;
    } catch { return false; }
  }, []);

  return { didukung, aktif, nyalakan, matikan };
}
