// Seam: isAllowedPushEndpoint (SSRF), rute /api/push/subscriptions (app.inject), loadVapid, createWebPushSender, startNotifier + sender nyata.
// Menangkap: SSRF, kontrak rute, kunci VAPID tidak bocor, kirim ke host ditolak tanpa jaringan, langganan mati dilewati.
// Terlewat: pengiriman ke layanan push sungguhan (dicoba manual di HP).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Store } from '../src/store/index.js';
import { createApp } from '../src/server.js';
import { isAllowedPushEndpoint, loadVapid, createWebPushSender } from '../src/notifier/webpush.js';
import { startNotifier, DEAD, type PushPayload, type PushSender } from '../src/notifier/index.js';

const keys = { p256dh: 'BPk', auth: 'au' };
const mk = () => {
  const store = new Store(':memory:');
  const app = createApp({ store, harness: {} as never, workRoot: os.tmpdir(), maxRuns: 1, pushPublicKey: 'PUB' });
  return { store, app };
};
const call = (app: ReturnType<typeof mk>['app'], method: 'POST' | 'DELETE', payload: unknown) =>
  app.inject({ method, url: '/api/push/subscriptions', headers: { 'content-type': 'application/json' }, payload: JSON.stringify(payload) });

test('allowlist endpoint: layanan push sah lolos, sisanya ditolak', () => {
  for (const u of ['https://fcm.googleapis.com/fcm/send/abc', 'https://updates.push.services.mozilla.com/wpush/v2/x',
    'https://wns2.notify.windows.com/x', 'https://web.push.apple.com/x', 'https://api.push.apple.com/x']) assert.equal(isAllowedPushEndpoint(u), true, u);
  for (const u of ['http://fcm.googleapis.com/x', 'https://127.0.0.1/x', 'https://localhost/x', 'https://169.254.169.254/latest',
    'https://evil.com/fcm.googleapis.com', 'https://fcm.googleapis.com.evil.com/x', 'https://evilfcm.googleapis.com/x',
    'https://fcm.googleapis.com:8443/x', 'https://user:pw@fcm.googleapis.com/x', 'https://push.services.mozilla.com/x',
    'https://x.push.services.mozilla.com@evil.com/x', 'ftp://fcm.googleapis.com/x', 'bukan url', ''])
    assert.equal(isAllowedPushEndpoint(u), false, u);
});

test('POST/DELETE /api/push/subscriptions: 201, tolak SSRF, 204 menandai mati tanpa menghapus baris', async (t) => {
  const { store, app } = mk(); t.after(() => app.close());
  const ep = 'https://fcm.googleapis.com/fcm/send/abc';
  assert.equal((await call(app, 'POST', { endpoint: ep, keys, label: 'HP' })).statusCode, 201);
  assert.equal(store.listPushSubs()[0].label, 'HP');
  const bad = await call(app, 'POST', { endpoint: 'https://169.254.169.254/x', keys });
  assert.equal(bad.statusCode, 400);
  assert.equal(bad.json().error.code, 'push_endpoint_rejected');
  assert.equal((await call(app, 'POST', { endpoint: ep })).json().error.code, 'invalid_request');
  assert.equal(store.listPushSubs().length, 1);
  assert.equal((await call(app, 'DELETE', { endpoint: ep })).statusCode, 204);
  assert.equal(store.listPushSubs()[0].failures, DEAD);
  assert.equal((await call(app, 'DELETE', { endpoint: 'https://fcm.googleapis.com/tidak-ada' })).statusCode, 204);
  assert.equal((await call(app, 'POST', { endpoint: ep, keys })).statusCode, 201); // berlangganan lagi menghidupkan
  assert.equal(store.listPushSubs()[0].failures, 0);
  const cfg = (await app.inject({ method: 'GET', url: '/api/config' })).json();
  assert.equal(cfg.pushPublicKey, 'PUB');
});

test('loadVapid membuat berkas sekali, lalu memakainya lagi', () => {
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'vapid-')), 'data', 'vapid.json');
  const a = loadVapid(f); const b = loadVapid(f);
  assert.ok(a.publicKey.length > 40 && a.privateKey.length > 20);
  assert.deepEqual(a, b);
});

test('sender menolak endpoint non-allowlist sebelum jaringan (410 = langganan mati); notifier menandai mati dan melewatinya', async () => {
  const sender = createWebPushSender(loadVapid(path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'vapid-')), 'v.json')), 'mailto:a@b.co');
  const store = new Store(':memory:');
  store.savePushSub({ endpoint: 'https://127.0.0.1:9/x', keys, label: '', createdAt: '2026-01-01T00:00:00Z', lastOkAt: null, failures: 0 });
  const sub = store.listPushSubs()[0];
  await assert.rejects(sender.send(sub, { title: 't', body: 'b', url: '/', tag: 'k', resolve: false }), (e: { statusCode?: number }) => e.statusCode === 410);
});

test('notifier + sender tiruan: 410 menandai mati, langganan mati tidak dikirimi lagi', async () => {
  const store = new Store(':memory:');
  store.savePushSub({ endpoint: 'https://fcm.googleapis.com/x', keys, label: '', createdAt: '2026-01-01T00:00:00Z', lastOkAt: null, failures: 0 });
  const sent: PushPayload[] = [];
  let fail = true;
  const sender: PushSender = { async send(_s, p) { sent.push(p); if (fail) throw Object.assign(new Error('gone'), { statusCode: 410 }); } };
  const n = startNotifier(store, sender);
  store.saveRun({ id: 'r1', project: 'C:\p', projectName: 'Toko', prompt: 'x', model: 'sonnet', origin: 'dashboard', status: 'running', reason: null, lastLog: null,
    sessionId: null, pending: 0, tokens: null, startedAt: '2026-01-01T00:00:00.000Z', endedAt: null, durationMs: null } as never, { projectId: 'p1' });
  const msg = (id: string) => ({ id, runId: 'r1', kind: 'question', text: 'x'.repeat(300), createdAt: 't', state: 'pending', questions: null, tool: null, answer: null, answeredAt: null, sentOnResume: false }) as never;
  store.saveMessage(msg('m1'));
  await n.idle();
  assert.equal(store.listPushSubs()[0].failures, DEAD);
  assert.equal(sent.length, 1);
  assert.ok(sent[0].body.length < 120 + 1);
  fail = false; store.saveMessage(msg('m2')); await n.idle();
  assert.equal(sent.length, 1, 'langganan mati dilewati'); n.stop();
});
