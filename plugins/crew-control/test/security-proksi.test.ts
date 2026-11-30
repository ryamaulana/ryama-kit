// Seam: createApp (inject HTTP, lapisan keamanan lengkap); kasus dari kriteria item dan reproduksi docs/bukti/sec-keamanan/ringkasan.md.
// Menangkap: permintaan berheader proksi dengan Host localhost/ts.net tanpa login terdaftar (baca, aksi, jawab izin), daftar kosong,
// peer non-loopback berheader proksi, akses langsung laptop sendiri dan hook claude lokal tetap jalan.
// Terlewat: header asli dari tailscale serve pada tailnet nyata (header diisi tangan di sini).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Harness } from '../src/harness/index.js';
import { createApp, type AppOptions } from '../src/server.js';
import { Store } from '../src/store/index.js';
import { FAKE, tmpProject } from './helpers.js';

function setup(extra: Partial<AppOptions> = {}) {
  const { root, dir } = tmpProject('proksi');
  const store = new Store(':memory:');
  const harness = new Harness({ store, hookBaseUrl: 'http://127.0.0.1:1', bin: process.execPath, binArgs: [FAKE], maxRuns: 1 });
  const app = createApp({ store, harness, workRoot: root, maxRuns: 1, ...extra });
  const send = (method: 'GET' | 'POST', url: string, headers: H, remoteAddress = '127.0.0.1', body: object = {}) =>
    app.inject({ method, url, remoteAddress, headers: { ...(method === 'POST' ? { 'content-type': 'application/json' } : {}), ...headers },
      ...(method === 'POST' ? { payload: JSON.stringify(body) } : {}) });
  return { dir, send, close: async () => { harness.shutdown(); await app.close(); } };
}

type H = Record<string, string>;
const OWNER = 'pemilik@example.com';
const TS = 'laptop.tail1234.ts.net';
const HOSTS = ['localhost', 'localhost:4780', '127.0.0.1:4780', '[::1]:4780', TS];
const PROXY: H[] = [
  { 'x-forwarded-for': '100.101.102.103' },
  { 'x-forwarded-host': TS },
  { forwarded: 'for=100.101.102.103' },
  { 'tailscale-user-login': 'asing@x.com' },
  { 'tailscale-user-name': 'Asing' },
  { 'tailscale-user-profile-pic': 'https://x.com/a.png' },
  { 'x-forwarded-for': '' }, // ada tetapi kosong tetap dianggap proksi
  { 'x-forwarded-for': '100.101.102.103', 'tailscale-user-login': 'asing@x.com' },
];
const ROUTES = [['GET', '/api/waiting'], ['GET', '/api/config'], ['POST', '/api/waiting/tidak-ada/answer']] as const;

for (const [name, users] of <[string, string[]][]>[['terisi', [OWNER]], ['kosong', []]]) {
  test(`header proksi tanpa login terdaftar: 403 apa pun Host-nya (daftar login ${name})`, async (t) => {
    const s = setup({ tailscaleUsers: users }); t.after(s.close);
    for (const host of HOSTS) for (const proxy of PROXY) for (const [method, url] of ROUTES) {
      const r = await s.send(method, url, { host, ...proxy });
      const label = `${method} ${url} ${host} ${JSON.stringify(proxy)}`;
      assert.equal(r.statusCode, 403, label);
      assert.match(r.json().error.code, /^forbidden_(user|host)$/, label);
    }
  });
}

test('daftar login kosong: header proksi ditolak walau membawa login', async (t) => {
  const s = setup(); t.after(s.close);
  const r = await s.send('GET', '/api/config', { host: 'localhost', 'x-forwarded-for': '100.101.102.103', 'tailscale-user-login': OWNER });
  assert.equal(r.statusCode, 403);
});

test('header proksi + login terdaftar dari loopback diterima (saklar terbuka); peer non-loopback tetap ditolak', async (t) => {
  const s = setup({ tailscaleUsers: [OWNER], tailscaleOpen: true }); t.after(s.close);
  for (const host of HOSTS) {
    const h = { host, 'x-forwarded-for': '100.101.102.103', 'tailscale-user-login': 'Pemilik@Example.com' };
    assert.equal((await s.send('GET', '/api/config', h)).statusCode, 200, host);
    assert.equal((await s.send('GET', '/api/config', h, '100.101.102.103')).statusCode, 403, host);
  }
});

test('akses langsung laptop sendiri dan hook claude lokal tetap jalan; hook lewat proksi ditolak', async (t) => {
  for (const users of [[], [OWNER]]) {
    const s = setup({ tailscaleUsers: users }); t.after(s.close);
    for (const host of ['localhost:4780', '127.0.0.1:4780', '[::1]:4780']) assert.equal((await s.send('GET', '/api/config', { host }, host.startsWith('[') ? '::1' : '127.0.0.1')).statusCode, 200, host);
    const body = { session_id: 'p1', hook_event_name: 'SessionStart', cwd: s.dir };
    const host = '127.0.0.1:4780';
    assert.equal((await s.send('POST', '/hook/desktop', { host, 'x-crew-hook': '1' }, '127.0.0.1', body)).statusCode, 200);
    assert.equal((await s.send('POST', '/hook/token-asing', { host })).statusCode, 200); // hook headless tanpa X-Crew-Hook
    for (const proxy of PROXY) {
      for (const url of ['/hook/desktop', '/hook/token-asing']) {
        const r = await s.send('POST', url, { host, 'x-crew-hook': '1', ...proxy }, '127.0.0.1', body);
        // tailscale-user-profile-pic sendirian: dijaga lapisan jaringan atau rute, yang penting tidak sampai 200.
        assert.equal(r.statusCode, 403, `${url} ${JSON.stringify(proxy)}`);
      }
    }
  }
});
