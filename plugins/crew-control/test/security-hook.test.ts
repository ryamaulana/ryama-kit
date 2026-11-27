// Seam: POST /hook/desktop dan /hook/:token lewat app.inject. Menangkap: tiap syarat dilanggar (peer, Host, header Tailscale/proksi,
//   X-Crew-Hook) -> 403, batas laju per session_id -> 429 (sesi lain tetap 200), hook sah 200. Terlewat: perilaku nyata tailscale serve.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Harness } from '../src/harness/index.js';
import { createApp } from '../src/server.js';
import { Store } from '../src/store/index.js';
import { tmpProject } from './helpers.js';

function setup() {
  const { root, dir } = tmpProject('app');
  const store = new Store(':memory:');
  const harness = new Harness({ store, hookBaseUrl: 'http://127.0.0.1:1' });
  const app = createApp({ store, harness, workRoot: root, maxRuns: 1, desktopHookLimits: { perSession: 2 } });
  const send = (url: string, payload: unknown, headers: Record<string, string> = {}, remoteAddress = '127.0.0.1') =>
    app.inject({ method: 'POST', url, remoteAddress, headers: { host: '127.0.0.1:4780', 'content-type': 'application/json', 'x-crew-hook': '1', ...headers }, payload: JSON.stringify(payload) });
  const ev = (sid: string) => ({ cwd: dir, session_id: sid, hook_event_name: 'SessionStart' });
  return { send, ev, close: async () => { harness.shutdown(); await app.close(); } };
}

test('/hook/desktop: tiap syarat dilanggar -> 403, hook sah -> 200', async (t) => {
  const s = setup(); t.after(s.close);
  const bad: [string, Record<string, string>, string][] = [
    ['peer bukan loopback', {}, '100.101.102.103'],
    ['Host ts.net', { host: 'laptop.tail1.ts.net' }, '127.0.0.1'],
    ['Tailscale-User-Login', { 'tailscale-user-login': 'a@b.c' }, '127.0.0.1'],
    ['tanpa X-Crew-Hook', { 'x-crew-hook': '0' }, '127.0.0.1'],
  ];
  for (const [name, h, addr] of bad) assert.equal((await s.send('/hook/desktop', s.ev('a1'), h, addr)).statusCode, 403, name);
  assert.equal((await s.send('/hook/desktop', s.ev('a1'))).statusCode, 200);
});

test('/hook/desktop: batas laju per session_id -> 429, sesi lain tidak terdampak', async (t) => {
  const s = setup(); t.after(s.close);
  for (let i = 0; i < 2; i++) assert.equal((await s.send('/hook/desktop', s.ev('b1'))).statusCode, 200);
  const r = await s.send('/hook/desktop', s.ev('b1'));
  assert.equal(r.statusCode, 429);
  assert.equal(r.json().error.code, 'rate_limited');
  assert.equal((await s.send('/hook/desktop', s.ev('b2'))).statusCode, 200);
});

test('/hook/:token: peer, Host, header Tailscale dilanggar -> 403; lokal sah tidak ditolak keamanan', async (t) => {
  const s = setup(); t.after(s.close);
  const noKey = { 'x-crew-hook': '' };
  assert.equal((await s.send('/hook/tok', {}, noKey, '100.101.102.103')).statusCode, 403);
  assert.equal((await s.send('/hook/tok', {}, { ...noKey, host: 'x.ts.net' })).statusCode, 403);
  assert.equal((await s.send('/hook/tok', {}, { ...noKey, 'tailscale-user-login': 'a@b.c' })).statusCode, 403);
  assert.notEqual((await s.send('/hook/tok', {}, noKey)).statusCode, 403);
});
