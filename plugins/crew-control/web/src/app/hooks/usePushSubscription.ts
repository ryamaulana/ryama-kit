import { useCallback } from 'react';
import { api } from '../api.js';
import { pushSupport, sameKey, toSubscribeBody, urlBase64ToBytes } from '../lib/push.js';

/** Daftarkan service worker (tanpa meminta izin apa pun). Dipanggil sekali dari main.tsx. */
export function registerServiceWorker(): void {
  if ('serviceWorker' in navigator) void navigator.serviceWorker.register('/sw.js').catch(() => { /* push saja yang mati */ });
}

/** Izin dan langganan push diminta HANYA saat subscribe() dipanggil (tombol Aktifkan). Gagal = diam; pemberitahuan desktop tetap jalan. */
export function usePushSubscription(publicKey: string | null | undefined) {
  const subscribe = useCallback(async (): Promise<boolean> => {
    const state = pushSupport({ serviceWorker: 'serviceWorker' in navigator, pushManager: 'PushManager' in window }, publicKey);
    if (state !== 'ok') return false;
    try {
      const reg = await navigator.serviceWorker.ready;
      const key = urlBase64ToBytes(publicKey!);
      let sub = await reg.pushManager.getSubscription();
      if (sub && !sameKey(sub.options.applicationServerKey, key)) { await sub.unsubscribe(); sub = null; } // kunci VAPID server berganti
      sub ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key as BufferSource });
      const body = toSubscribeBody(sub.toJSON(), navigator.platform);
      if (!body) return false;
      await api('POST', '/api/push/subscriptions', body);
      return true;
    } catch { return false; }
  }, [publicKey]);
  /** Berhenti berlangganan: cabut di browser lalu beri tahu server (DELETE). Gagal = false. */
  const unsubscribe = useCallback(async (): Promise<boolean> => {
    if (!('serviceWorker' in navigator)) return false;
    try {
      const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
      if (!sub) return true;
      const endpoint = sub.endpoint;
      await sub.unsubscribe();
      await api('DELETE', '/api/push/subscriptions', { endpoint });
      return true;
    } catch { return false; }
  }, []);
  return { subscribe, unsubscribe };
}
