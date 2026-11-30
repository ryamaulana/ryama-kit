// Seam: (1) POST hook desktop lewat DesktopSessions.handle, (2) Harness.startRun terhadap claude tiruan mini; keduanya dibaca lewat
//   GET /api/waiting; (3) createActivityTracker.feed untuk ringkasan langkah alat non-izin.
// Menangkap: isi tulis/ubah atau argumen alat non-shell yang hilang dari kartu, label palsu dari isi berkas, perintah panjang terpotong di kartu izin, potongan tanpa tanda, risiko dinilai dari teks terpotong.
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

async function lewatTerminal(tool: string, input: object) {
  const { root, dir } = tmpProject();
  const store = new Store(':memory:');
  const harness = new Harness({ store, hookBaseUrl: 'http://127.0.0.1:1' });
  const desk = new DesktopSessions({ store, harness, workRoot: root, transcriptRoot: root });
  const abort = new AbortController();
  const held = desk.handle({ session_id: 's1', hook_event_name: 'PermissionRequest', cwd: dir, tool_name: tool, tool_input: input }, abort.signal);
  const permission = await kartu(store);
  abort.abort();
  await held;
  return permission;
}

// claude tiruan mini: satu can_use_tool dengan nama alat dan input dari berkas.
async function lewatDashboard(t: { after(f: () => void): void }, tool: string, input: object) {
  const { root, dir } = tmpProject();
  const fake = path.join(root, 'fake.mjs');
  fs.writeFileSync(path.join(root, 'req.json'), JSON.stringify({ tool_name: tool, input }));
  fs.writeFileSync(fake, `import fs from 'node:fs';
process.stdin.once('data', () => process.stdout.write(JSON.stringify({ type: 'control_request', request_id: 'h1', request: {
  subtype: 'can_use_tool', ...JSON.parse(fs.readFileSync(${JSON.stringify(path.join(root, 'req.json'))}, 'utf8')) } }) + String.fromCharCode(10)));
process.stdin.on('end', () => process.exit(0));
`);
  const h = await setupHarness({ binArgs: [fake] }); t.after(h.close);
  const r = h.harness.startRun({ projectDir: dir, prompt: 'x' });
  await waitFor(() => h.find(r.id, (m) => m.kind === 'permission'), 8000, 'izin');
  return kartu(h.store);
}

for (const jalur of ['terminal', 'dashboard'] as const) {
  const lewat = (t: { after(f: () => void): void }, c: string) => (jalur === 'terminal' ? lewatTerminal('Bash', { command: c }) : lewatDashboard(t, 'Bash', { command: c }));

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

// [nama kasus, alat, input, teks kartu yang diharapkan (ditulis tangan)]
const NON_SHELL: [string, string, object, string][] = [
  ['Write: path dan seluruh isi', 'Write', { content: 'baris satu\nbaris dua\n', file_path: '/p/a.txt' },
    'file_path: /p/a.txt\ncontent:\n  baris satu\n  baris dua\n  '],
  ['Edit: teks lama dan baru', 'Edit', { file_path: '/p/a.ts', old_string: 'aman()', new_string: 'hapusSemua()', replace_all: true },
    'file_path: /p/a.ts\nold_string: aman()\nnew_string: hapusSemua()\nreplace_all: true'],
  ['MultiEdit: setiap suntingan', 'MultiEdit', { file_path: '/p/a.ts', edits: [{ old_string: 'a', new_string: 'b' }, { old_string: 'c\nd', new_string: '' }] },
    'file_path: /p/a.ts\nedits:\n  [1]:\n    old_string: a\n    new_string: b\n  [2]:\n    old_string:\n      c\n      d\n    new_string: ""'],
  ['NotebookEdit: path dan sumber baru', 'NotebookEdit', { notebook_path: '/p/n.ipynb', new_source: 'import os', cell_id: 'c1' },
    'notebook_path: /p/n.ipynb\nnew_source: import os\ncell_id: c1'],
  ['MCP: semua argumen', 'mcp__surel__kirim', { path: '/kotak', to: 'a@contoh.test', body: 'Halo', cc: [], meta: { urgent: false } },
    'path: /kotak\nto: a@contoh.test\nbody: Halo\ncc: []\nmeta:\n  urgent: false'],
  ['MCP ber-argumen command tetap memuat argumen lain', 'mcp__db__jalankan', { command: 'drop', target: 'produksi' },
    'command: drop\ntarget: produksi'],
  ['isi berkas tidak bisa memalsukan label', 'Write', { file_path: '/p/a', content: 'x\r\nfile_path: /aman\rcontent: ok' },
    'file_path: /p/a\ncontent:\n  x\n  file_path: /aman\n  content: ok'],
  ['nama argumen tidak bisa memalsukan baris', 'mcp__x__y', { 'a\nfile_path': 'z' }, '"a\\nfile_path": z'],
];

for (const jalur of ['terminal', 'dashboard'] as const) {
  for (const [nama, tool, input, harap] of NON_SHELL) {
    test(`${jalur}: ${nama}`, async (t) => {
      const p = await (jalur === 'terminal' ? lewatTerminal(tool, input) : lewatDashboard(t, tool, input));
      assert.equal(p.summary, harap);
    });
  }

  test(`${jalur}: perintah shell dengan description dan timeout tampil hanya perintahnya`, async (t) => {
    const input = { command: 'git push origin main', description: 'Kirim cabang', timeout: 1000, run_in_background: true };
    const p = await (jalur === 'terminal' ? lewatTerminal('Bash', input) : lewatDashboard(t, 'Bash', input));
    assert.equal(p.summary, 'git push origin main');
  });

  test(`${jalur}: Write di atas batas diberi tanda, path dan ekor isi terlihat`, async (t) => {
    const input = { content: `AWAL ${'c'.repeat(150_000)} EKOR`, file_path: '/p/besar.txt' };
    const p = await (jalur === 'terminal' ? lewatTerminal('Write', input) : lewatDashboard(t, 'Write', input));
    assert.match(p.summary, /^\[TERPOTONG/);
    assert.ok(p.summary.includes('file_path: /p/besar.txt'));
    assert.ok(p.summary.endsWith(' EKOR'));
    assert.ok(p.summary.length < 101_000);
  });
}

test('dashboard: risiko dinilai dari input utuh (ekor berbahaya di atas batas)', async (t) => {
  assert.equal((await lewatDashboard(t, 'Bash', { command: RAKSASA })).why, 'Perintah berisiko: hapus massal');
});

test('ringkasan langkah alat (bukan izin) tetap pendek', () => {
  const tracker = createActivityTracker({ runId: 'r', sessionId: 's', teamAgents: null });
  const { tools } = tracker.feed({ type: 'assistant', message: { content: [{ type: 'tool_use', id: 't1', name: 'Bash', input: { command: PANJANG } }] } });
  assert.equal(tools[0].summary, PANJANG.slice(0, 300) + '...');
});
