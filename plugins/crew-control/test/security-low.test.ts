// Seam: createApp (inject + listen) untuk L1 (kunci laju per pengguna Tailscale, batas SSE), L3 (host .ts.net tepat), L4 (prompt berisi $&); file .gitignore untuk L5.
// Menangkap: ember laju bersama di balik tailscale serve, SSE tanpa batas, wildcard .ts.net, interpolasi $ pada prompt, log agent ter-commit.
// Terlewat: header asli dari tailscale serve dan pemakaian memori jangka panjang.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { execFileSync } from 'node:child_process';
import { Harness } from '../src/harness/index.js';
import { createApp, type AppOptions } from '../src/server.js';
import { isAllowedHost } from '../src/security.js';
import { Store } from '../src/store/index.js';
import type { Run } from '../src/contract/index.js';
import { FAKE, tmpProject } from './helpers.js';

function setup(extra: Partial<AppOptions> = {}) {
  const { root, dir } = tmpProject('app');
  const store = new Store(':memory:');
  const harness = new Harness({ store, hookBaseUrl: 'http://127.0.0.1:1', bin: process.execPath, binArgs: [FAKE], maxRuns: 1 });
  const app = createApp({ store, harness, workRoot: root, maxRuns: 1, ...extra });
  return { root, dir, store, app, close: async () => { harness.shutdown(); await app.close(); } };
}

test('L1: laju per Tailscale-User-Login saat peer loopback (serve); pengguna lain punya jatah sendiri', async (t) => {
  const s = setup({ tailscaleUsers: ['a@x.com', 'b@x.com'], tailscaleOpen: true }); t.after(s.close);
  const post = (login?: string) => s.app.inject({ method: 'POST', url: '/api/runs/x/stop', payload: '{}', remoteAddress: '127.0.0.1',
    headers: { host: 'laptop.tail1.ts.net', 'content-type': 'application/json', ...(login ? { 'tailscale-user-login': login } : {}) } });
  for (let i = 0; i < 60; i++) assert.equal((await post('a@x.com')).json().error.code, 'not_found');
  assert.equal((await post('A@x.com')).statusCode, 429); // huruf besar kecil = pengguna sama
  assert.equal((await post('b@x.com')).json().error.code, 'not_found'); // pengguna lain tidak ikut terblokir
});

test('L1: maksimal 10 SSE terbuka per klien, ke-11 -> 429 too_many_streams; tertutup = jatah kembali', async (t) => {
  const s = setup({ tailscaleUsers: ['c@x.com'], tailscaleOpen: true }); t.after(s.close); // header Tailscale = lewat proksi, wajib terdaftar
  const run: Run = { id: 'r1', project: s.dir, projectName: 'p', prompt: 'x', model: 'sonnet', origin: 'dashboard', status: 'done', reason: null, lastLog: null,
    sessionId: null, pending: 0, tokens: null, startedAt: new Date(0).toISOString(), endedAt: null, durationMs: null };
  s.store.saveRun(run);
  await s.app.listen({ port: 0, host: '127.0.0.1' });
  const port = (s.app.server.address() as { port: number }).port;
  const open = () => new Promise<http.IncomingMessage>((res, rej) => {
    const r = http.get({ host: '127.0.0.1', port, path: '/api/runs/r1/events', headers: { 'tailscale-user-login': 'c@x.com' } }, res);
    r.on('error', rej);
  });
  const conns: http.IncomingMessage[] = [];
  for (let i = 0; i < 10; i++) { const r = await open(); assert.equal(r.statusCode, 200); conns.push(r); }
  const over = await open();
  assert.equal(over.statusCode, 429);
  over.resume();
  conns.pop()!.destroy();
  await new Promise((r) => setTimeout(r, 100));
  const again = await open();
  assert.equal(again.statusCode, 200);
  again.destroy(); conns.forEach((c) => c.destroy());
});

test('L3: nama .ts.net tepat di CREW_ALLOWED_HOSTS mematikan wildcard', () => {
  assert.equal(isAllowedHost('lain.tailx.ts.net'), true); // tanpa daftar: perilaku lama
  assert.equal(isAllowedHost('laptop.tail1.ts.net:443', ['laptop.tail1.ts.net']), true);
  assert.equal(isAllowedHost('lain.tailx.ts.net', ['laptop.tail1.ts.net']), false);
  assert.equal(isAllowedHost('evil.example.com', ['laptop.tail1.ts.net']), false);
  assert.equal(isAllowedHost('localhost:4780', ['laptop.tail1.ts.net']), true);
  assert.equal(isAllowedHost('x.example.com', ['x.example.com']), true); // daftar non-ts.net tidak mematikan wildcard
  assert.equal(isAllowedHost('lain.tailx.ts.net', ['x.example.com']), true);
});

test('L4: prompt berisi $& dan $\' masuk apa adanya ke run', async (t) => {
  const teamDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cc-teams-'));
  fs.cpSync(path.join(import.meta.dirname, 'fixtures/teams/tiruan'), path.join(teamDir, 'tiruan'), { recursive: true });
  const s = setup({ teamDirs: [teamDir] }); t.after(s.close);
  const prompt = "[ok] harga $& dan $' serta $1 $$";
  const r = await s.app.inject({ method: 'POST', url: '/api/runs', headers: { host: 'localhost:4780', 'content-type': 'application/json' },
    payload: JSON.stringify({ project: s.dir, teamId: 'tiruan', commandId: 'bebas', prompt }) });
  assert.equal(r.statusCode, 201, r.body);
  assert.equal(r.json().prompt, prompt);
});

test('L5: .claude/agent-log.txt di-ignore git dan tidak dilacak', () => {
  const root = path.resolve(import.meta.dirname, '..');
  execFileSync('git', ['check-ignore', '-q', '.claude/agent-log.txt'], { cwd: root });
  assert.equal(execFileSync('git', ['ls-files', '.claude/agent-log.txt'], { cwd: root, encoding: 'utf8' }).trim(), '');
});
