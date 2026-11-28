// Seam: createApp penuh (rute baru terpasang), Store :memory:, respons divalidasi skema @contract.
// Menangkap: rute kontrak bagian 6 yang belum terpasang (404), respons yang menyimpang dari skema, dependensi plugin yang tidak tersambung.
// Terlewat: isi domain mendalam (diuji per modul), web-push nyata, claude sungguhan.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { z } from 'zod';
import { Harness } from '../src/harness/index.js';
import { createApp } from '../src/server.js';
import { Store } from '../src/store/index.js';
import { ApiError, Building, BuildingDetail, City, EnergyReport, LiveEvent, Settings, WaitingList } from '../src/contract/index.js';
import type { Message, Run } from '../src/contract/index.js';
import type { PushPayload } from '../src/notifier/index.js';
import { FAKE, tmpProject } from './helpers.js';

const at = new Date().toISOString();
async function setup(withSub = false) {
  const { root, dir } = tmpProject('menara');
  const store = new Store(':memory:');
  const sent: PushPayload[] = [];
  const harness = new Harness({ store, hookBaseUrl: 'http://127.0.0.1:1', bin: process.execPath, binArgs: [FAKE], maxRuns: 1 });
  const app = createApp({
    store, harness, workRoot: root, maxRuns: 1, teamDirs: [path.resolve(import.meta.dirname, '..', '..')],
    pushPublicKey: 'PUB', pushSender: { async send(_s, p) { sent.push(p); } },
  });
  store.saveProject({ id: 'b1', path: dir, name: 'menara', teamId: null, batchSize: null, lastCommandId: null, lastActivityAt: null });
  store.markFullstack('b1');
  const run: Run = { id: 'r1', project: dir, projectName: 'menara', prompt: 'x', model: null, origin: 'dashboard', status: 'needs_owner', reason: null,
    lastLog: null, sessionId: null, pending: 1, tokens: null, startedAt: at, endedAt: null, durationMs: null };
  store.saveRun(run, { projectId: 'b1', origin: 'dashboard' });
  const m: Message = { id: 'm1', runId: 'r1', kind: 'permission', text: '', createdAt: at, state: 'pending', questions: null,
    tool: { name: 'Edit', summary: 'src/a.ts', why: 'ubah' }, answer: null, answeredAt: null, sentOnResume: false };
  store.saveMessage(m);
  if (withSub) store.savePushSub({ endpoint: 'https://fcm.googleapis.com/a', keys: { p256dh: 'a', auth: 'b' }, label: 'hp', createdAt: at, lastOkAt: null, failures: 0 });
  const call = async (method: 'GET' | 'POST' | 'PUT' | 'DELETE', url: string, payload?: object) => {
    const r = await app.inject({ method, url, ...(method === 'GET' ? {} : { payload: payload ?? {}, headers: { 'content-type': 'application/json' } }) });
    return { code: r.statusCode, body: r.body ? r.json() : null };
  };
  return { app, store, call, sent };
}
const apiErr = (b: unknown, code: string) => assert.equal(ApiError.parse(b).error.code, code);

test('baca: city, building, detail, energy, waiting, settings, commands sesuai skema kontrak', async () => {
  const { app, call } = await setup();
  const c = await call('GET', '/api/city'); assert.equal(c.code, 200); const city = City.parse(c.body);
  assert.deepEqual(city.buildings.map((b) => b.id), ['b1']); assert.equal(city.totals.waiting, 1);
  const b = await call('GET', '/api/buildings/b1'); assert.equal(b.code, 200); Building.parse(b.body);
  const d = await call('GET', '/api/buildings/b1/detail'); assert.equal(d.code, 200); BuildingDetail.parse(d.body);
  const e = await call('GET', '/api/buildings/b1/energy'); assert.equal(e.code, 200); EnergyReport.parse(e.body);
  const w = await call('GET', '/api/waiting'); assert.equal(w.code, 200);
  const wl = WaitingList.parse(w.body); assert.deepEqual(wl.items.map((i) => [i.id, i.kind]), [['m1', 'izin']]);
  assert.equal(WaitingList.parse((await call('GET', '/api/waiting?building=b1')).body).items.length, 1);
  const s = await call('GET', '/api/settings'); assert.equal(s.code, 200); assert.equal(Settings.parse(s.body).pushPublicKey, 'PUB');
  const cm = await call('GET', '/api/commands'); assert.equal(cm.code, 200); z.object({ commands: z.array(z.object({ name: z.string() }).passthrough()) }).parse(cm.body);
  assert.equal((await call('GET', '/api/health')).code, 200);
  apiErr((await call('GET', '/api/buildings/tidak-ada')).body, 'not_found');
  await app.close();
});

test('tulis: PUT settings/energy, POST jawab, dismiss, runs/stop/queue, push subscribe, hook (bukan 404)', async () => {
  const { app, call, store } = await setup();
  const ps = await call('PUT', '/api/settings/energy', { cacheReadPerItem: 3000000, orchestratorShare: 30 });
  assert.equal(ps.code, 200); assert.equal(Settings.parse(ps.body).energy.cacheReadPerItem, 3000000);
  apiErr((await call('PUT', '/api/settings/energy', { cacheReadPerItem: 0, orchestratorShare: 30 })).body, 'invalid_request');

  apiErr((await call('POST', '/api/waiting/nope/answer', { kind: 'izin', decision: 'allow' })).body, 'not_found');
  apiErr((await call('POST', '/api/waiting/m1/answer', { kind: 'izin', decision: 'maybe' })).body, 'invalid_request');
  const j = await call('POST', '/api/waiting/m1/answer', { kind: 'izin', decision: 'deny', reason: 'nanti' });
  assert.notEqual(j.code, 404); assert.ok(j.code === 200 || ApiError.safeParse(j.body).success);
  apiErr((await call('POST', '/api/waiting/m1/dismiss', {})).body, 'not_expired');
  apiErr((await call('GET', '/api/waiting/m1/images/1')).body, 'not_found');

  const st = await call('POST', '/api/buildings/b1/stop', {}); // run r1 tiruan aktif di Store
  assert.ok(st.code === 202 || ApiError.parse(st.body).error.code === 'no_active_run');
  apiErr((await call('POST', '/api/buildings/nope/runs', { prompt: 'halo' })).body, 'not_found');
  apiErr((await call('POST', '/api/buildings/b1/runs', { prompt: '/clear' })).body, 'terminal_only_command');
  apiErr((await call('DELETE', '/api/queue/nope', {})).body, 'not_found');

  const sub = await call('POST', '/api/push/subscriptions', { endpoint: 'https://fcm.googleapis.com/a', keys: { p256dh: 'a', auth: 'b' } });
  assert.equal(sub.code, 201);
  assert.equal((await call('DELETE', '/api/push/subscriptions', { endpoint: 'https://fcm.googleapis.com/a' })).code, 204);
  assert.equal(store.listPushSubs().length, 1);

  // terpasang = bukan jawaban 404 bawaan "Rute tidak ditemukan." (isi jawaban hook ditentukan Harness/Desktop, diuji di tes masing-masing)
  for (const url of ['/hook/token-salah', '/hook/desktop']) {
    const h = await call('POST', url, { hook_event_name: 'Stop' });
    assert.notEqual((h.body as { error?: { message?: string } } | null)?.error?.message, 'Rute tidak ditemukan.', url);
  }
  await app.close();
});

test('push/test: 409 tanpa langganan, 202 dengan langganan dan pengirim terpasang dari createApp', async () => {
  const a = await setup(false);
  const r0 = await a.call('POST', '/api/push/test', {}); assert.equal(r0.code, 409); apiErr(r0.body, 'no_subscription');
  await a.app.close();
  const b = await setup(true);
  const r1 = await b.call('POST', '/api/push/test', {});
  assert.equal(r1.code, 202); assert.equal(b.sent.length, 1);
  await b.app.close();
});

test('delete gedung: 204 lalu city tidak memuatnya dan GET gedung 410; live SSE mengirim hello', async () => {
  const { app, call, store } = await setup();
  store.saveRun({ ...store.getRun('r1')!, status: 'done', endedAt: at }, { projectId: 'b1', origin: 'dashboard' });
  assert.equal((await call('DELETE', '/api/buildings/b1', {})).code, 204);
  assert.equal(City.parse((await call('GET', '/api/city')).body).buildings.length, 0);
  apiErr((await call('GET', '/api/buildings/b1')).body, 'building_hidden');

  await app.listen({ port: 0, host: '127.0.0.1' });
  const port = (app.server.address() as { port: number }).port;
  const ac = new AbortController();
  const res = await fetch(`http://127.0.0.1:${port}/api/live`, { signal: ac.signal });
  assert.equal(res.status, 200);
  const chunk = new TextDecoder().decode((await res.body!.getReader().read()).value);
  const data = chunk.split('\n').find((l) => l.startsWith('data: '))!;
  assert.equal(LiveEvent.parse(JSON.parse(data.slice(6))).type, 'hello');
  ac.abort();
  await app.close();
});
