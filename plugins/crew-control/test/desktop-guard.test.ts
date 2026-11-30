// Seam: POST /hook/desktop lewat app.inject (antarmuka HTTP, Store :memory:), batas diperkecil lewat AppOptions.desktopHookLimits.
// Menangkap: Host non-loopback / header proksi tailscale serve ditolak walau peer loopback, banjir kejadian dibatasi laju (429),
//   PermissionRequest di atas batas tahanan dilepas {} tanpa pesan tertahan, slot kembali setelah dijawab dashboard.
// Terlewat: perilaku nyata tailscale serve (header yang benar-benar dikirim) dan angka batas bawaan di beban sesungguhnya.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Harness } from '../src/harness/index.js';
import { createApp, type AppOptions } from '../src/server.js';
import { Store } from '../src/store/index.js';
import { tmpProject } from './helpers.js';

function setup(limits?: AppOptions['desktopHookLimits']) {
  const { root, dir } = tmpProject('app');
  const store = new Store(':memory:');
  const harness = new Harness({ store, hookBaseUrl: 'http://127.0.0.1:1' });
  const app = createApp({ store, harness, workRoot: root, maxRuns: 1, desktopHookLimits: limits });
  const hook = (body: Record<string, unknown>, headers: Record<string, string> = {}) =>
    app.inject({
      method: 'POST', url: '/hook/desktop', remoteAddress: '127.0.0.1',
      headers: { host: '127.0.0.1:4780', 'content-type': 'application/json', 'x-crew-hook': '1', ...headers },
      payload: JSON.stringify({ cwd: dir, ...body }),
    });
  const close = async () => { harness.shutdown(); await app.close(); };
  return { store, app, hook, close };
}

// Tunggu keadaan, bukan durasi tetap. Batas 10 dtk hanya agar tidak menggantung: asersi sesudahnya yang memutuskan lulus/gagal.
async function until(ok: () => boolean) {
  const end = Date.now() + 10_000;
  while (!ok() && Date.now() < end) await new Promise((r) => setTimeout(r, 5));
}

test('Host non-loopback atau header proksi (tailscale serve) ditolak walau peer loopback', async (t) => {
  const s = setup(); t.after(s.close);
  const cases: Record<string, string>[] = [
    { host: 'laptop.tail1234.ts.net' },
    { host: '100.101.102.103:4780' },
    { 'tailscale-user-login': 'teman@example.com' },
    { 'x-forwarded-for': '100.101.102.103' },
  ];
  for (const h of cases) {
    const r = await s.hook({ session_id: 'g1', hook_event_name: 'SessionStart' }, h);
    assert.equal(r.statusCode, 403, JSON.stringify(h));
    assert.equal(r.json().error.code, 'forbidden_host', JSON.stringify(h));
  }
  assert.equal(s.store.listRuns().length, 0);
  for (const host of ['localhost:4780', '127.0.0.1:4780', '[::1]:4780']) {
    assert.equal((await s.hook({ session_id: 'g1', hook_event_name: 'SessionStart' }, { host })).statusCode, 200, host);
  }
  assert.equal(s.store.listRuns().length, 1);
});

test('banjir kejadian: di atas batas laju 429 rate_limited dan tidak membuat run baru', async (t) => {
  const s = setup({ perMinute: 5 }); t.after(s.close);
  for (let i = 1; i <= 5; i++) assert.equal((await s.hook({ session_id: `f${i}`, hook_event_name: 'SessionStart' })).statusCode, 200, `ke-${i}`);
  const over = await s.hook({ session_id: 'f6', hook_event_name: 'SessionStart' });
  assert.equal(over.statusCode, 429);
  assert.equal(over.json().error.code, 'rate_limited');
  assert.equal(s.store.listRuns().length, 5);
});

test('tahanan melebihi batas: PermissionRequest berikutnya langsung {} tanpa pesan tertahan; slot kembali setelah dijawab', async (t) => {
  const s = setup({ maxHolds: 2 }); t.after(s.close);
  // Startup sengaja diperlambat: tes tidak boleh bergantung pada secepat apa permintaan pertama sampai di tahanan.
  s.app.addHook('onReady', async () => { await new Promise((r) => setTimeout(r, 200)); });
  const perm = (sid: string) => s.hook({ session_id: sid, hook_event_name: 'PermissionRequest', tool_name: 'Bash', tool_input: { command: 'ls' } });
  const pending = () => s.store.listRuns().flatMap((r) => s.store.listMessages(r.id)).filter((m) => m.state === 'pending');
  const held = [perm('h1'), perm('h2')];
  await until(() => pending().length >= 2);
  assert.equal(pending().length, 2);

  const extra = await perm('h3');
  assert.deepEqual([extra.statusCode, extra.json()], [200, {}]);
  assert.equal(pending().length, 2, 'tidak ada pesan tertahan ketiga');

  const m = pending()[0];
  const ans = await s.app.inject({
    method: 'POST', url: `/api/runs/${m.runId}/messages/${m.id}/answer`, remoteAddress: '127.0.0.1',
    headers: { host: '127.0.0.1:4780', 'content-type': 'application/json' }, payload: JSON.stringify({ kind: 'permission', decision: 'allow' }),
  });
  assert.equal(ans.statusCode, 200);
  const freed = await Promise.race(held.map((p) => p.then((r) => r.json())));
  assert.equal(freed.hookSpecificOutput.decision.behavior, 'allow');

  const again = perm('h4');
  await until(() => pending().length >= 2);
  assert.equal(pending().length, 2, 'slot yang dilepas dipakai lagi');
  // bereskan tahanan agar app.close tidak menggantung
  for (const p of pending()) {
    await s.app.inject({
      method: 'POST', url: `/api/runs/${p.runId}/messages/${p.id}/answer`, remoteAddress: '127.0.0.1',
      headers: { host: '127.0.0.1:4780', 'content-type': 'application/json' }, payload: JSON.stringify({ kind: 'permission', decision: 'deny' }),
    });
  }
  await Promise.all([...held, again]);
});
