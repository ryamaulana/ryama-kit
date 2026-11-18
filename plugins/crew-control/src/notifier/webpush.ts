// PushSender nyata (F6): web-push + kunci VAPID di data/vapid.json (dibuat otomatis; hanya kunci publik keluar dari berkas ini).
import fs from 'node:fs';
import path from 'node:path';
import * as webpush from 'web-push';
import type { PushPayload, PushSender } from './index.js';

const HOSTS = ['fcm.googleapis.com', 'web.push.apple.com'];
const SUFFIXES = ['.push.services.mozilla.com', '.notify.windows.com', '.push.apple.com'];
export const SEND_TIMEOUT_MS = 10_000;
const MAX_BODY = 119; // isi push < 120 karakter

/** SSRF: hanya https, port bawaan, tanpa kredensial, host di allowlist layanan push. */
export function isAllowedPushEndpoint(raw: string): boolean {
  let u: URL;
  try { u = new URL(raw); } catch { return false; }
  if (u.protocol !== 'https:' || u.port || u.username || u.password) return false;
  const h = u.hostname.toLowerCase();
  return HOSTS.includes(h) || SUFFIXES.some((s) => h.endsWith(s) && h.length > s.length);
}

export interface Vapid { publicKey: string; privateKey: string }
export function loadVapid(file: string): Vapid {
  try {
    const v = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (typeof v.publicKey === 'string' && typeof v.privateKey === 'string') return v;
  } catch { /* belum ada atau rusak: buat baru */ }
  const v = webpush.generateVAPIDKeys();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(v), { mode: 0o600 });
  return v;
}

export function createWebPushSender(vapid: Vapid, subject: string): PushSender {
  return {
    async send(sub, p: PushPayload) {
      // Cek ulang saat kirim: baris lama di DB tidak boleh lolos ke host sembarang.
      if (!isAllowedPushEndpoint(sub.endpoint)) throw Object.assign(new Error('endpoint ditolak'), { statusCode: 410 });
      const body = JSON.stringify({ ...p, body: p.body.length > MAX_BODY ? p.body.slice(0, MAX_BODY - 1) + '…' : p.body });
      // web-push memakai https.request tanpa mengikuti redirect (3xx menjadi galat).
      await webpush.sendNotification({ endpoint: sub.endpoint, keys: sub.keys as { p256dh: string; auth: string } }, body,
        { timeout: SEND_TIMEOUT_MS, TTL: 3600, vapidDetails: { subject, ...{ publicKey: vapid.publicKey, privateKey: vapid.privateKey } } });
    },
  };
}
