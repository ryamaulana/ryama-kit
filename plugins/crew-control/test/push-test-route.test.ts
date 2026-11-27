// Seam: POST /api/push/test (plugin pushRoutes) + PushSubscribeRequest. Store :memory:, PushSender tiruan.
// Menangkap: 202 + isi push minim, 409 tanpa langganan, tolak endpoint bukan https. Terlewat: web-push nyata, pendaftaran plugin di server.ts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import Fastify from 'fastify';
import { Store } from '../src/store/index.js';
import { pushRoutes } from '../src/routes/push.js';
import { PushSubscribeRequest } from '../src/contract/push.js';
import type { PushPayload, PushSender } from '../src/notifier/index.js';

const sub = { endpoint: 'https://fcm.googleapis.com/a', keys: { p256dh: 'a', auth: 'b' }, label: 'hp', createdAt: 't', lastOkAt: null, failures: 0 };
async function app(withSub: boolean) {
  const store = new Store(':memory:');
  if (withSub) store.savePushSub(sub);
  const sent: PushPayload[] = [];
  const sender: PushSender = { async send(_s, p) { sent.push(p); } };
  const f = Fastify();
  await f.register(pushRoutes, { store, sender });
  return { f, sent };
}

test('ada langganan: 202 dan satu push berisi judul + nama + jenis saja', async () => {
  const { f, sent } = await app(true);
  const r = await f.inject({ method: 'POST', url: '/api/push/test', payload: {} });
  assert.equal(r.statusCode, 202);
  assert.equal(sent.length, 1);
  assert.deepEqual(Object.keys(sent[0]).sort(), ['body', 'resolve', 'tag', 'title', 'url']);
  assert.equal(sent[0].tag, 'test');
  assert.ok(sent[0].body.length < 120);
});

test('tanpa langganan: 409 no_subscription', async () => {
  const { f, sent } = await app(false);
  const r = await f.inject({ method: 'POST', url: '/api/push/test', payload: {} });
  assert.equal(r.statusCode, 409);
  assert.equal(r.json().error.code, 'no_subscription');
  assert.equal(sent.length, 0);
});

test('badan berisi field ekstra: 400', async () => {
  const { f } = await app(true);
  assert.equal((await f.inject({ method: 'POST', url: '/api/push/test', payload: { x: 1 } })).statusCode, 400);
});

test('endpoint langganan bukan https ditolak kontrak', () => {
  const keys = { p256dh: 'a', auth: 'b' };
  for (const endpoint of ['http://fcm.googleapis.com/a', 'ftp://x/y', 'bukan url']) assert.equal(PushSubscribeRequest.safeParse({ endpoint, keys }).success, false, endpoint);
  assert.equal(PushSubscribeRequest.safeParse({ endpoint: 'https://fcm.googleapis.com/a', keys }).success, true);
});
