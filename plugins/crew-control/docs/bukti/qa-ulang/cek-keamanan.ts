// qa-ulang: ulangi reproduksi temuan kritis sec-keamanan dan celah 1, 2, 4 cp-celah-izin-lanjutan.
// Jalankan: node --import tsx docs/bukti/qa-ulang/cek-keamanan.ts  (DB di memori, tanpa jaringan)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Harness } from '../../../src/harness/index.js';
import { permissionSummary } from '../../../src/harness/stream.js';
import { decide } from '../../../src/policy.js';
import { createApp } from '../../../src/server.js';
import { Store } from '../../../src/store/index.js';

let gagal = 0;
const cek = (ok: boolean, label: string) => { if (!ok) gagal++; console.log(`${ok ? 'LULUS' : 'GAGAL'} ${label}`); };
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'crew-qa-ulang-'));

for (const [nama, users, tailscaleOpen] of [['bawaan, daftar kosong', [], false], ['bawaan, daftar terisi', ['pemilik@example.com'], false], ['saklar buka, daftar terisi', ['pemilik@example.com'], true]] as const) {
  const store = new Store(':memory:');
  const harness = new Harness({ store, hookBaseUrl: 'http://127.0.0.1:1', bin: process.execPath, binArgs: [], maxRuns: 1 });
  const app = createApp({ store, harness, workRoot: root, maxRuns: 1, tailscaleUsers: [...users], tailscaleOpen });
  const kirim = (method: 'GET' | 'POST', url: string, headers: Record<string, string>) => app.inject({
    method, url, remoteAddress: '127.0.0.1', headers: { ...(method === 'POST' ? { 'content-type': 'application/json' } : {}), ...headers }, ...(method === 'POST' ? { payload: '{}' } : {}),
  });
  for (const extra of [{ 'x-forwarded-for': '100.101.102.103' }, { 'x-forwarded-for': '100.101.102.103', 'tailscale-user-login': 'asing@x.com' }] as Record<string, string>[]) {
    for (const [m, u] of [['GET', '/api/waiting'], ['GET', '/api/config'], ['POST', '/api/waiting/x/answer']] as const) {
      const r = await kirim(m, u, { host: 'localhost', ...extra });
      cek(r.statusCode === 403, `kritis [${nama}] ${m} ${u} Host localhost ${JSON.stringify(extra)} -> ${r.statusCode}`);
    }
  }
  if (!tailscaleOpen) {
    const r = await kirim('GET', '/api/waiting', { host: 'laptop.tail1234.ts.net', 'tailscale-user-login': 'pemilik@example.com' });
    cek(r.statusCode === 403, `celah1 [${nama}] Host ts.net login pemilik -> ${r.statusCode} (akses Tailscale tertutup)`);
    const lokal = await kirim('GET', '/api/waiting', { host: 'localhost' });
    cek(lokal.statusCode === 200, `celah1 [${nama}] laptop sendiri tanpa header proksi -> ${lokal.statusCode}`);
  }
  harness.shutdown(); await app.close();
}

for (const c of ['git -C . push', 'git -c a=b reset --hard', 'git reset -q --hard', 'git reset --quiet --hard HEAD~1', 'git reset HEAD~1 --hard', 'git -C . reset -q --hard']) {
  const a = decide('Bash', { command: c }, root).action;
  cek(a === 'ask', `celah2 decide("${c}") -> ${a}`);
}

for (const [nama, input] of [
  ['Write', { file_path: 'a.txt', content: 'x'.repeat(500) + ' EKOR-WRITE' }],
  ['Edit', { file_path: 'a.txt', old_string: 'LAMA-EDIT', new_string: 'y'.repeat(500) + ' EKOR-EDIT' }],
  ['MCP', { url: 'https://contoh.invalid', body: { pesan: 'z'.repeat(500) + ' EKOR-MCP' } }],
  ['Bash panjang', { command: 'echo ' + 'a'.repeat(400) + ' && echo EKOR-BASH' }],
] as const) {
  const s = permissionSummary(input);
  cek(s.includes(`EKOR-${nama.split(' ')[0].toUpperCase()}`) && (nama !== 'Edit' || s.includes('LAMA-EDIT')), `celah4 ringkasan izin ${nama} memuat isi sampai ekor (${s.length} karakter)`);
}
fs.rmSync(root, { recursive: true, force: true });
console.log(gagal ? `GAGAL ${gagal}` : 'SEMUA LULUS');
process.exit(gagal ? 1 : 0);
