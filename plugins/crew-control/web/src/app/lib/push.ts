// Langganan Web Push (PRD F6/F11): fungsi murni; efek samping ada di hooks/usePushSubscription.ts.
import type { PushSubscribeRequest } from '../../../../src/contract/push.js';

/** Kunci publik VAPID (base64url) -> byte untuk pushManager.subscribe. */
export function urlBase64ToBytes(b64url: string): Uint8Array {
  const b64 = (b64url + '='.repeat((4 - (b64url.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64);
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

type SubJson = { endpoint?: string; keys?: { p256dh?: string; auth?: string } };
/** PushSubscription.toJSON() -> badan POST /api/push/subscriptions; null bila tak lengkap. */
export function toSubscribeBody(sub: SubJson, label?: string): PushSubscribeRequest | null {
  const { endpoint, keys } = sub;
  if (!endpoint || !keys?.p256dh || !keys.auth) return null;
  return { endpoint, keys: { p256dh: keys.p256dh, auth: keys.auth }, ...(label ? { label: label.slice(0, 80) } : {}) };
}

export type PushSupport = 'ok' | 'unsupported' | 'no-key';
/** Web Push butuh service worker + PushManager + kunci publik dari server. */
export function pushSupport(env: { serviceWorker: boolean; pushManager: boolean }, publicKey: string | null | undefined): PushSupport {
  if (!env.serviceWorker || !env.pushManager) return 'unsupported';
  return publicKey ? 'ok' : 'no-key';
}

/** Langganan lama hanya dipakai ulang bila kunci VAPID-nya sama dengan kunci server sekarang. */
export function sameKey(existing: ArrayBuffer | null | undefined, current: Uint8Array): boolean {
  if (!existing) return false;
  const a = new Uint8Array(existing);
  return a.length === current.length && a.every((v, i) => v === current[i]);
}
