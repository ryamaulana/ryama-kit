// Seam: createApp (inject HTTP, lapisan keamanan lengkap) + createRateLimiter (jam disuntik) + exposureError (cek bind saat start).
// Menangkap: baris ARCHITECTURE 9 "orang lain di tailnet" (bind, *.ts.net tanpa daftar login, Host nama tepat) dan
// "situs jahat CSRF/DNS rebinding" (Host allowlist, Origin = Host, Sec-Fetch-Site, application/json, tanpa cookie), limiter tak menumpuk kunci.
// Terlewat: header asli dari tailscale serve dan perilaku browser sungguhan (Origin/Sec-Fetch-Site diisi tangan di sini).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Harness } from '../src/harness/index.js';
import { createApp, type AppOptions } from '../src/server.js';
import { createRateLimiter, exposureError, isAllowedHost } from '../src/security.js';
import { Store } from '../src/store/index.js';
import { FAKE, tmpProject } from './helpers.js';

function setup(extra: Partial<AppOptions> = {}) {
  const { root } = tmpProject('akses');
  const store = new Store(':memory:');
  const harness = new Harness({ store, hookBaseUrl: 'http://127.0.0.1:1', bin: process.execPath, binArgs: [FAKE], maxRuns: 1 });
  const app = createApp({ store, harness, workRoot: root, maxRuns: 1, ...extra });
  return { app, close: async () => { harness.shutdown(); await app.close(); } };
}

const TS = 'laptop.tail1234.ts.net';
const OWNER = 'pemilik@example.com';
type H = Record<string, string>;

test('tailnet: *.ts.net dan Host non-loopback lain ditolak bila CREW_TAILSCALE_USERS kosong', async (t) => {
  const s = setup(); t.after(s.close);
  const get = (headers: H, remoteAddress = '127.0.0.1') => s.app.inject({ method: 'GET', url: '/api/health', headers, remoteAddress });
  for (const [headers, peer] of <[H, string][]>[
    [{ host: TS }, '127.0.0.1'], // lewat tailscale serve, tanpa daftar login
    [{ host: TS, 'tailscale-user-login': OWNER }, '127.0.0.1'],
    [{ host: TS }, '100.101.102.103'], // peer tailnet langsung
    [{ host: '100.101.102.103:4780' }, '100.101.102.103'], // Host IP Tailscale bukan nama di allowlist
  ]) {
    const r = await get(headers, peer);
    assert.equal(r.statusCode, 403, JSON.stringify(headers));
    assert.equal(r.json().error.code, 'forbidden_host', JSON.stringify(headers));
  }
  // laptop sendiri tetap jalan
  for (const host of ['localhost:4780', '127.0.0.1:4780', '[::1]:4780']) assert.equal((await get({ host })).statusCode, 200, host);
  // aksi juga ditolak sebelum sampai ke rute
  const post = await s.app.inject({ method: 'POST', url: '/api/runs/x/stop', payload: '{}', headers: { host: TS, 'content-type': 'application/json' }, remoteAddress: '127.0.0.1' });
  assert.equal(post.statusCode, 403);
});

test('tailnet: dengan CREW_TAILSCALE_USERS dan saklar terbuka hanya login terdaftar lewat tailscale serve yang diterima', async (t) => {
  const s = setup({ tailscaleUsers: [OWNER], tailscaleOpen: true }); t.after(s.close);
  const get = (headers: H, remoteAddress = '127.0.0.1') => s.app.inject({ method: 'GET', url: '/api/health', headers, remoteAddress });
  assert.equal((await get({ host: TS, 'tailscale-user-login': OWNER })).statusCode, 200);
  assert.equal((await get({ host: TS, 'tailscale-user-login': 'tamu@example.com' })).statusCode, 403);
  assert.equal((await get({ host: TS, 'tailscale-user-login': OWNER }, '100.101.102.103')).statusCode, 403); // header palsu dari peer langsung
});

test('Host allowlist nama tepat: bukan akhiran, bukan IP sembarang', () => {
  assert.equal(isAllowedHost('box.example.com', ['box.example.com']), true);
  assert.equal(isAllowedHost('BOX.example.com:443', ['box.example.com']), true);
  for (const h of ['evil.box.example.com', 'box.example.com.evil.net', 'xbox.example.com', 'localhost.evil.net', '100.101.102.103', '100.64.0.1:4780', '192.168.1.5', 'laptop.ts.net.']) {
    assert.equal(isAllowedHost(h, ['box.example.com']), false, h);
  }
  assert.equal(isAllowedHost(undefined), false);
  assert.equal(isAllowedHost(''), false);
});

test('CSRF: Origin harus sama dengan Host, cross-site ditolak, aksi wajib application/json, tanpa cookie', async (t) => {
  const s = setup(); t.after(s.close);
  const host = '127.0.0.1:4780';
  const post = (headers: H, payload = '{}') => s.app.inject({ method: 'POST', url: '/api/runs/tidak-ada/stop', payload, headers: { host, ...headers } });
  const code = async (headers: H, payload?: string) => (await post(headers, payload)).json().error.code;
  // Origin beda dari Host (situs jahat, port lain, skema null) ditolak
  for (const origin of ['https://evil.example.com', 'http://127.0.0.1:5173', 'http://localhost:4780', 'null']) {
    assert.equal(await code({ origin, 'content-type': 'application/json' }), 'forbidden_origin', origin);
  }
  // Sec-Fetch-Site cross-site ditolak walau Origin dihilangkan, termasuk GET (DNS rebinding membaca data)
  assert.equal(await code({ 'sec-fetch-site': 'cross-site', 'content-type': 'application/json' }), 'forbidden_origin');
  const g = await s.app.inject({ method: 'GET', url: '/api/health', headers: { host, 'sec-fetch-site': 'cross-site' } });
  assert.equal(g.statusCode, 403);
  // form lintas situs (bukan JSON) ditolak 415
  for (const ct of ['application/x-www-form-urlencoded', 'text/plain', 'multipart/form-data; boundary=x']) {
    const r = await post({ origin: `http://${host}`, 'content-type': ct }, 'a=1');
    assert.equal(r.statusCode, 415, ct);
    assert.equal(r.json().error.code, 'unsupported_media_type');
  }
  assert.equal((await s.app.inject({ method: 'DELETE', url: '/api/runs/x', headers: { host } })).statusCode, 415); // tanpa Content-Type
  // Origin sama Host + JSON melewati lapisan (rute sendiri yang menjawab, 404 run tak ada)
  const ok = await post({ origin: `http://${host}`, 'content-type': 'application/json', 'sec-fetch-site': 'same-origin' });
  assert.notEqual(ok.json().error?.code, 'forbidden_origin');
  assert.notEqual(ok.statusCode, 415);
  assert.equal(ok.headers['set-cookie'], undefined); // tanpa cookie = tidak ada kredensial yang terbawa
  // DNS rebinding: Host nama penyerang
  assert.equal((await s.app.inject({ method: 'GET', url: '/api/health', headers: { host: 'evil.example.com:4780' } })).json().error.code, 'forbidden_host');
});

test('createRateLimiter membersihkan kunci tak aktif', () => {
  let t = 0;
  const allow = createRateLimiter(2, 1000, () => t);
  for (let i = 0; i < 500; i++) allow(`100.64.0.${i}`);
  assert.equal(allow.size(), 500);
  t = 1000; // jendela lewat: semua kunci lama kedaluwarsa, dibuang saat panggilan berikutnya
  assert.equal(allow('baru'), true);
  assert.equal(allow.size(), 1);
  // kunci yang masih aktif tetap dihitung
  t = 1500; allow('baru');
  assert.equal(allow('baru'), false);
});

test('bind 0.0.0.0 / :: / kosong ditolak walau daftar login diisi', () => {
  for (const h of ['0.0.0.0', '::', '[::]', '0:0:0:0:0:0:0:0', '']) assert.match(exposureError(h, [OWNER]) ?? '', /0\.0\.0\.0|semua antarmuka/, JSON.stringify(h));
  assert.equal(exposureError('127.0.0.1', []), null);
  assert.equal(exposureError('100.64.0.5', [OWNER], true), null);
  assert.match(exposureError('100.64.0.5', [], true) ?? '', /CREW_TAILSCALE_USERS/);
});

// Celah 1 (cp-celah-izin-lanjutan): akses Tailscale ditutup bawaan walau daftar login terisi; dibuka hanya lewat saklar eksplisit.
test('tailnet ditutup bawaan walau CREW_TAILSCALE_USERS terisi, termasuk penerus tanpa tanda; laptop sendiri tetap jalan', async (t) => {
  const s = setup({ tailscaleUsers: [OWNER] }); t.after(s.close);
  const get = (headers: H, remoteAddress = '127.0.0.1') => s.app.inject({ method: 'GET', url: '/api/health', headers, remoteAddress });
  for (const [headers, peer] of <[H, string][]>[
    [{ host: TS, 'tailscale-user-login': OWNER }, '127.0.0.1'], // tailscale serve dengan login terdaftar
    [{ host: TS, 'tailscale-user-login': OWNER, 'x-forwarded-for': '100.101.102.103' }, '127.0.0.1'],
    [{ host: 'localhost:4780', 'tailscale-user-login': OWNER }, '127.0.0.1'], // penerus yang menulis ulang Host
    [{ host: TS }, '127.0.0.1'], // penerus tanpa header apa pun, Host ts.net
    [{ host: '127.0.0.1:4780' }, '100.101.102.103'], // peer tailnet langsung dengan Host palsu
    [{ host: '100.101.102.103:4780', 'tailscale-user-login': OWNER }, '100.101.102.103'],
  ]) {
    const r = await get(headers, peer);
    assert.equal(r.statusCode, 403, `${peer} ${JSON.stringify(headers)}`);
    assert.match(r.json().error.code, /^forbidden_/, JSON.stringify(headers));
  }
  for (const host of ['localhost:4780', '127.0.0.1:4780', '[::1]:4780']) assert.equal((await get({ host }, host.startsWith('[') ? '::1' : '127.0.0.1')).statusCode, 200, host);
});

test('saklar tailscaleOpen membuka jalur tailscale serve hanya untuk login terdaftar', async (t) => {
  const s = setup({ tailscaleUsers: [OWNER], tailscaleOpen: true }); t.after(s.close);
  const get = (headers: H, remoteAddress = '127.0.0.1') => s.app.inject({ method: 'GET', url: '/api/health', headers, remoteAddress });
  assert.equal((await get({ host: TS, 'tailscale-user-login': OWNER })).statusCode, 200);
  assert.equal((await get({ host: TS, 'tailscale-user-login': 'tamu@example.com' })).statusCode, 403);
  assert.equal((await get({ host: TS })).statusCode, 403);
  const closedNoList = setup({ tailscaleOpen: true }); t.after(closedNoList.close); // saklar tanpa daftar tidak membuka apa pun
  assert.equal((await closedNoList.app.inject({ method: 'GET', url: '/api/health', headers: { host: TS, 'tailscale-user-login': OWNER }, remoteAddress: '127.0.0.1' })).statusCode, 403);
});

test('exposureError: bind non-loopback ditolak bawaan walau daftar terisi; hanya saklar + daftar yang lolos', () => {
  assert.match(exposureError('100.64.0.5', [OWNER]) ?? '', /CREW_TAILSCALE_OPEN/);
  assert.match(exposureError('100.64.0.5', [], true) ?? '', /CREW_TAILSCALE_USERS/);
  assert.equal(exposureError('100.64.0.5', [OWNER], true), null);
  assert.equal(exposureError('127.0.0.1', []), null);
});
