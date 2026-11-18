import { useCallback } from 'react';
import { api } from '../api.js';
import { pushSupport, toSubscribeBody, urlBase64ToBytes } from '../lib/push.js';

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
      const sub = (await reg.pushManager.getSubscription())
        ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToBytes(publicKey!) as BufferSource }));
      const body = toSubscribeBody(sub.toJSON(), navigator.platform);
      if (!body) return false;
      await api('POST', '/api/push/subscriptions', body);
      return true;
    } catch { return false; }
  }, [publicKey]);
  return { subscribe };
}
