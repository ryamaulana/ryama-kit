// Seam: GET /api/live lewat HTTP sungguhan (listen port 0) dengan Store :memory:.
// Menangkap: hello, penggabungan 250 ms, isi changed per jenis event, detak, batas 10 aliran (429), penutupan bersih.
// Terlewat: lewat server.ts penuh/security hook, klien browser (EventSource).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import Fastify from 'fastify';
import { liveRoutes } from '../src/routes/live.js';
import { Store } from '../src/store/index.js';
import { LiveEvent } from '../src/contract/live.js';
import type { Run } from '../src/contract/index.js';

const run = (id: string, project: string, status: Run['status'] = 'running'): Run => ({
  id, project, projectName: 'x', prompt: 'x', model: null, origin: 'desktop', status, reason: null, lastLog: null,
  sessionId: null, pending: 0, tokens: null, startedAt: '2026-11-28T12:00:00Z', endedAt: null, durationMs: null,
});
// Path proyek sengaja beda dari id gedung. Id = 12 heks sha1 path, dihitung di luar kode (printf %s <path> | sha1sum).
const A = '/kerja/toko-a', A_ID = 'dd0d1e978b5a', B = '/kerja/toko-b', B_ID = 'd86d0b01cd4c';
const setup = async (o: { heartbeatMs?: number } = {}) => {
  const store = new Store(':memory:');
  const app = Fastify();
  await app.register(liveRoutes, { store, startedAt: '2026-11-28T00:00:00Z', ...o });
  await app.listen({ port: 0, host: '127.0.0.1' });
  const port = (app.server.address() as { port: number }).port;
  const connect = () => new Promise<{ res: http.IncomingMessage; text: () => string; close: () => void }>((resolve, reject) => {
    const req = http.get({ port, host: '127.0.0.1', path: '/api/live' }, (res) => {
      let buf = ''; res.setEncoding('utf8'); res.on('data', (d) => { buf += d; });
      resolve({ res, text: () => buf, close: () => req.destroy() });
    });
    req.on('error', reject);
  });
  const events = (t: string) => [...t.matchAll(/event: (\w+)\ndata: (.*)\n\n/g)].map((m) => LiveEvent.parse(JSON.parse(m[2])));
  return { store, app, connect, events, port };
};
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

test('hello lebih dulu, lalu satu changed untuk banyak event dalam 250 ms', async () => {
  const { store, app, connect, events } = await setup();
  const c = await connect();
  assert.equal(c.res.headers['content-type'], 'text/event-stream; charset=utf-8');
  await wait(50);
  store.saveRun(run('r1', A)); store.saveRun(run('r2', B)); store.saveRun(run('r3', A));
  await wait(100);
  assert.equal(events(c.text()).length, 1, 'belum ada changed sebelum jendela habis');
  await wait(350);
  const evs = events(c.text());
  assert.deepEqual(evs[0], { type: 'hello', serverStartedAt: '2026-11-28T00:00:00Z' });
  assert.equal(evs.length, 2);
  const ch = evs[1] as Extract<LiveEvent, { type: 'changed' }>;
  assert.deepEqual([...ch.buildingIds].sort(), [B_ID, A_ID]);
  assert.equal(ch.city, true);
  assert.equal(ch.waiting, true);
  c.close(); await app.close();
});

test('event tool saja: gedung berubah, kota dan menunggu tidak', async () => {
  const { store, app, connect, events } = await setup();
  store.saveRun(run('r1', A));
  const c = await connect(); await wait(400);
  store.addTool('r1', { agent: 'be', tool: 'Read' } as never);
  await wait(450);
  const ch = events(c.text()).find((e) => e.type === 'changed');
  assert.deepEqual(ch, { type: 'changed', buildingIds: [A_ID], waiting: false, city: false });
  c.close(); await app.close();
});

test('projectId pada meta run menang atas id turunan path', async () => {
  const { store, app, connect, events } = await setup();
  const c = await connect(); await wait(50);
  store.saveRun(run('r1', A), { projectId: 'gedung-meta' });
  await wait(450);
  const ch = events(c.text()).find((e) => e.type === 'changed');
  assert.deepEqual(ch?.type === 'changed' && ch.buildingIds, ['gedung-meta']);
  c.close(); await app.close();
});

test('komentar detak dikirim berkala', async () => {
  const { app, connect } = await setup({ heartbeatMs: 40 });
  const c = await connect(); await wait(150);
  assert.match(c.text(), /: ping/);
  c.close(); await app.close();
});

test('aliran ke-11 dari klien sama ditolak 429; setelah satu putus bisa lagi', async () => {
  const { app, connect, port } = await setup();
  const cs = []; for (let i = 0; i < 10; i++) cs.push(await connect());
  const r11 = await fetch(`http://127.0.0.1:${port}/api/live`);
  assert.equal(r11.status, 429);
  assert.equal(((await r11.json()) as { error: { code: string } }).error.code, 'too_many_streams');
  cs[0].close(); await wait(100);
  const again = await connect(); assert.equal(again.res.statusCode, 200);
  again.close(); cs.slice(1).forEach((c) => c.close()); await app.close();
});

test('klien putus: pelanggan dilepas, server bisa tutup bersih', async () => {
  const { store, app, connect } = await setup();
  const c = await connect(); c.close(); await wait(100);
  store.saveRun(run('r1', A)); await wait(350);
  await app.close();
});
