// Seam: client/public/sw.js (dijalankan di vm dengan event tiruan) dan manifest.webmanifest.
// Tidak menangkap: pendaftaran SW, tautan manifest, dan push sungguhan di browser.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const pub = (f: string) => fs.readFileSync(new URL(`../client/public/${f}`, import.meta.url), 'utf8');

function muatSw() {
  const log = { shown: [] as { title: string; tag?: string }[], opened: [] as string[], closed: [] as string[] };
  const handlers: Record<string, (e: unknown) => void> = {};
  const self = {
    addEventListener: (n: string, f: (e: unknown) => void) => { handlers[n] = f; },
    registration: {
      showNotification: async (title: string, o: { tag?: string }) => { log.shown.push({ title, tag: o.tag }); },
      getNotifications: async ({ tag }: { tag: string }) => [{ close: () => log.closed.push(tag) }],
    },
    clients: { matchAll: async () => [], openWindow: async (u: string) => { log.opened.push(u); } },
  };
  vm.runInNewContext(pub('sw.js'), { self });
  const kirim = async (nama: string, ev: object) => {
    let p: Promise<unknown> = Promise.resolve();
    handlers[nama]!({ ...ev, waitUntil: (x: Promise<unknown>) => { p = x; } });
    await p;
  };
  return {
    log,
    push: (data: object) => kirim('push', { data: { json: () => data } }),
    klik: (data: object) => kirim('notificationclick', { notification: { close() {}, data } }),
  };
}

test('sw.js: push menampilkan notifikasi', async () => {
  const sw = muatSw();
  await sw.push({ title: 'Butuh kamu', body: 'x', tag: 't1' });
  assert.deepEqual(sw.log.shown, [{ title: 'Butuh kamu', tag: 't1' }]);
});

test('sw.js: push resolve menutup notifikasi tanpa menampilkan yang baru', async () => {
  const sw = muatSw();
  await sw.push({ resolve: true, tag: 't1' });
  assert.deepEqual(sw.log.closed, ['t1']);
  assert.deepEqual(sw.log.shown, []);
});

test('sw.js: klik hanya membuka /tunggu..., url lain termasuk situs luar jatuh ke /tunggu', async () => {
  const sw = muatSw();
  for (const url of ['/tunggu#abc', '/api/runs', '/', 'http://evil.test/tunggu', '//evil.test/tunggu']) await sw.klik({ url });
  assert.deepEqual(sw.log.opened, ['/tunggu#abc', '/tunggu', '/tunggu', '/tunggu', '/tunggu']);
});

test('sw.js: tanpa cache dan tanpa /api', () => {
  const kode = pub('sw.js').replace(/^\s*\/\/.*$/gm, ''); // komentar tidak dihitung
  assert.doesNotMatch(kode, /caches|\/api|addEventListener\('fetch'/);
});

test('manifest: standalone dengan nama, start_url, dan warna', () => {
  const m = JSON.parse(pub('manifest.webmanifest'));
  assert.equal(m.display, 'standalone');
  assert.ok(m.name && m.start_url && m.background_color && m.theme_color);
});
