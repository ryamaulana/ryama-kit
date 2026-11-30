// Seam: (1) POST hook desktop lewat DesktopSessions.handle, (2) Harness.startRun terhadap claude tiruan mini; keduanya dibaca lewat
//   GET /api/waiting; (3) createActivityTracker.feed untuk ringkasan langkah alat non-izin.
// Menangkap: perintah panjang terpotong di kartu izin, potongan tanpa tanda, risiko dinilai dari teks terpotong.
// Terlewat: cara klien merender/menggulir teks panjang.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import Fastify from 'fastify';
import { DesktopSessions } from '../src/desktop.js';
import { Harness } from '../src/harness/index.js';
import { createActivityTracker } from '../src/harness/stream.js';
import { waitingRoutes } from '../src/routes/waiting.js';
import { Store } from '../src/store/index.js';
import { setupHarness, tmpProject, waitFor } from './helpers.js';

const PANJANG = `echo ${'a'.repeat(5000)} && git push --force origin main`;
const RAKSASA = `echo AWAL ${'b'.repeat(150_000)} && rm -rf EKOR`;

async function kartu(store: Store) {
  const app = Fastify();
  await app.register(waitingRoutes, { store });
  return (await app.inject({ method: 'GET', url: '/api/waiting' })).json().items[0].permission as { summary: string; why: string };
}

async function lewatTerminal(command: string) {
  const { root, dir } = tmpProject();
  const store = new Store(':memory:');
  const harness = new Harness({ store, hookBaseUrl: 'http://127.0.0.1:1' });
  const desk = new DesktopSessions({ store, harness, workRoot: root, transcriptRoot: root });
  const abort = new AbortController();
  const held = desk.handle({ session_id: 's1', hook_event_name: 'PermissionRequest', cwd: dir, tool_name: 'Bash', tool_input: { command } }, abort.signal);
  const permission = await kartu(store);
  abort.abort();
  await held;
  return permission;
}

// claude tiruan mini: satu can_use_tool Bash dengan perintah dari berkas.
async function lewatDashboard(t: { after(f: () => void): void }, command: string) {
  const { root, dir } = tmpProject();
  const fake = path.join(root, 'fake.mjs');
  fs.writeFileSync(path.join(root, 'cmd.txt'), command);
  fs.writeFileSync(fake, `import fs from 'node:fs';
process.stdin.once('data', () => process.stdout.write(JSON.stringify({ type: 'control_request', request_id: 'h1', request: {
  subtype: 'can_use_tool', tool_name: 'Bash', input: { command: fs.readFileSync(${JSON.stringify(path.join(root, 'cmd.txt'))}, 'utf8') } } }) + String.fromCharCode(10)));
process.stdin.on('end', () => process.exit(0));
`);
  const h = await setupHarness({ binArgs: [fake] }); t.after(h.close);
  const r = h.harness.startRun({ projectDir: dir, prompt: 'x' });
  await waitFor(() => h.find(r.id, (m) => m.kind === 'permission'), 8000, 'izin');
  return kartu(h.store);
}

for (const jalur of ['terminal', 'dashboard'] as const) {
  const lewat = (t: { after(f: () => void): void }, c: string) => (jalur === 'terminal' ? lewatTerminal(c) : lewatDashboard(t, c));

  test(`${jalur}: perintah ribuan karakter tampil utuh`, async (t) => {
    assert.equal((await lewat(t, PANJANG)).summary, PANJANG);
  });

  test(`${jalur}: di atas batas diberi tanda di awal teks dan ekornya tetap terlihat`, async (t) => {
    const p = await lewat(t, RAKSASA);
    assert.match(p.summary, /^\[TERPOTONG/);
    assert.ok(p.summary.includes(String(RAKSASA.length)), 'panjang asli disebut');
    assert.ok(p.summary.includes('echo AWAL'));
    assert.ok(p.summary.endsWith('&& rm -rf EKOR'));
    assert.ok(p.summary.length < 101_000);
  });
}

test('dashboard: risiko dinilai dari input utuh (ekor berbahaya di atas batas)', async (t) => {
  assert.equal((await lewatDashboard(t, RAKSASA)).why, 'Perintah berisiko: hapus massal');
});

test('ringkasan langkah alat (bukan izin) tetap pendek', () => {
  const tracker = createActivityTracker({ runId: 'r', sessionId: 's', teamAgents: null });
  const { tools } = tracker.feed({ type: 'assistant', message: { content: [{ type: 'tool_use', id: 't1', name: 'Bash', input: { command: PANJANG } }] } });
  assert.equal(tools[0].summary, PANJANG.slice(0, 300) + '...');
});
