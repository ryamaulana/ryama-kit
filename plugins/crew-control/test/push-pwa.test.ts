import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { pushSupport, sameKey, toSubscribeBody, urlBase64ToBytes } from '../web/src/app/lib/push.js';
import { PushSubscribeRequest } from '../src/contract/push.js';

const pub = (f: string) => new URL(`../web/public/${f}`, import.meta.url);

test('kunci VAPID base64url menjadi byte', () => {
  assert.deepEqual([...urlBase64ToBytes('AQID')], [1, 2, 3]);
  assert.deepEqual([...urlBase64ToBytes('-_8')], [251, 255]); // tanpa padding, alfabet url
});

test('langganan browser menjadi badan POST yang lolos kontrak; tak lengkap = null', () => {
  const b = toSubscribeBody({ endpoint: 'https://push.example/x', keys: { p256dh: 'p', auth: 'a' } }, 'Win32');
  assert.ok(b);
  assert.doesNotThrow(() => PushSubscribeRequest.parse(b));
  assert.equal(toSubscribeBody({ endpoint: 'https://push.example/x', keys: { p256dh: 'p' } }), null);
  assert.equal(toSubscribeBody({}), null);
});

test('dukungan push: butuh SW, PushManager, dan kunci', () => {
  assert.equal(pushSupport({ serviceWorker: true, pushManager: true }, 'k'), 'ok');
  assert.equal(pushSupport({ serviceWorker: true, pushManager: true }, null), 'no-key');
  assert.equal(pushSupport({ serviceWorker: true, pushManager: false }, 'k'), 'unsupported');
});

test('manifest valid dan ikonnya ada', () => {
  const m = JSON.parse(fs.readFileSync(pub('manifest.webmanifest'), 'utf8'));
  assert.equal(m.display, 'standalone');
  assert.ok(m.name && m.start_url && m.background_color && m.theme_color);
  const sizes = m.icons.map((i: { sizes: string }) => i.sizes);
  assert.ok(sizes.includes('192x192') && sizes.includes('512x512'));
  for (const i of m.icons) assert.ok(fs.existsSync(pub(i.src.slice(1))), i.src);
});

test('sw.js: tanpa cache API, klik membuka url, offline berpesan Tailscale', () => {
  const sw = fs.readFileSync(pub('sw.js'), 'utf8');
  assert.match(sw, /addEventListener\('push'/);
  assert.match(sw, /notificationclick/);
  assert.match(sw, /openWindow/);
  assert.match(sw, /getNotifications/);
  assert.doesNotMatch(sw.replace(/^\s*\/\/.*$/gm, ''), /\.put\(|\/api/); // kode saja; satu-satunya cache: offline.html
  assert.match(fs.readFileSync(pub('offline.html'), 'utf8'), /Tailscale/);
});

test('langganan lama dipakai ulang hanya bila kunci VAPID sama', () => {
  const cur = Uint8Array.from([1, 2, 3]);
  assert.equal(sameKey(Uint8Array.from([1, 2, 3]).buffer, cur), true);
  assert.equal(sameKey(Uint8Array.from([1, 2, 4]).buffer, cur), false);
  assert.equal(sameKey(Uint8Array.from([1, 2]).buffer, cur), false);
  assert.equal(sameKey(null, cur), false);
});

test('sw.js: klik notifikasi hanya ke / atau /proyek/*, selain itu ke /; cache offline v2', () => {
  const src = fs.readFileSync(pub('sw.js'), 'utf8');
  assert.match(src, /CACHE = 'crew-offline-v2'/);
  const opened: string[] = [];
  const handlers: Record<string, (e: unknown) => void> = {};
  const self = {
    location: { origin: 'http://h.test' },
    addEventListener: (n: string, f: (e: unknown) => void) => { handlers[n] = f; },
    clients: { matchAll: async () => [], openWindow: async (u: string) => { opened.push(u); } },
  };
  vm.runInNewContext(src, { self, URL });
  const click = async (url: string) => {
    let p: Promise<unknown> = Promise.resolve();
    handlers.notificationclick({ notification: { close() {}, data: { url } }, waitUntil: (x: Promise<unknown>) => { p = x; } });
    await p;
  };
  return (async () => {
    await click('/proyek/abc?x=1'); await click('/'); await click('/api/runs'); await click('http://evil.test/proyek/a');
    assert.deepEqual(opened, ['http://h.test/proyek/abc?x=1', 'http://h.test/', 'http://h.test/']);
  })();
});
