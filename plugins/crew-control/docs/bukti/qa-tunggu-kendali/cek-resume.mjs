// Cek manual F7-2: sesi yang dimulai dari Crew Control (server asli, CLI claude asli) lalu dilanjutkan dengan claude --resume.
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';

const PLUGIN = 'D:/01_Workspace/ryama-kit/plugins/crew-control';
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'crew-resume-'));
const plugin = path.join(root, 'plugin'), kerja = path.join(root, 'kerja'), folder = path.join(kerja, 'cek-resume');
fs.mkdirSync(path.join(folder, '.claude'), { recursive: true });
fs.mkdirSync(plugin);
// Plugin crew-control dimatikan hanya di folder uji supaya hook-nya tidak menulis ke dashboard asli (4780).
fs.writeFileSync(path.join(folder, '.claude', 'settings.local.json'), JSON.stringify({ enabledPlugins: { 'crew-control@ryama-kit': false } }));
for (const f of ['src', 'package.json', 'tsconfig.json']) fs.cpSync(path.join(PLUGIN, f), path.join(plugin, f), { recursive: true });
const nm = path.join(plugin, 'node_modules');
fs.symlinkSync(path.join(PLUGIN, 'node_modules'), nm, 'junction');
const env = {};
for (const [k, v] of Object.entries(process.env)) if (!/^(CREW_|CLAUDECODE$|CLAUDE_CODE_|CLAUDE_AGENT)/.test(k)) env[k] = v;
const bin = execFileSync('where.exe', ['claude'], { encoding: 'utf8' }).split(/\r?\n/).find((l) => l.endsWith('.exe'));
const port = await new Promise((ok) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); }); });
const server = spawn(process.execPath, ['--import', 'tsx', 'src/main.ts'], { cwd: plugin, stdio: 'ignore', env: { ...env, CREW_PORT: String(port), CREW_WORK_ROOT: kerja, CREW_DB: path.join(root, 'crew.db'), CREW_DATA_HOME: root, CREW_CLAUDE_BIN: bin, CREW_DEFAULT_MODEL: 'haiku' } });
const api = async (u, body) => { const r = await fetch(`http://127.0.0.1:${port}${u}`, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : undefined); return { status: r.status, json: await r.json().catch(() => null) }; };
const sampai = async (f, ms = 90_000) => { const t = Date.now(); for (;;) { const v = await f().catch(() => null); if (v) return v; if (Date.now() - t > ms) throw new Error('batas waktu'); await new Promise((r) => setTimeout(r, 500)); } };
try {
  await sampai(async () => (await api('/api/health')).status === 200);
  // Gedung dibuat lewat hook publik (sesi terminal tiruan yang langsung selesai), lalu run dimulai dari Crew Control.
  for (const ev of ['SessionStart', 'SessionEnd']) {
    await fetch(`http://127.0.0.1:${port}/hook/desktop`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-crew-hook': '1' }, body: JSON.stringify({ session_id: crypto.randomUUID(), hook_event_name: ev, cwd: folder }) });
  }
  const gedung = (await api('/api/city')).json.buildings.find((b) => b.name === 'cek-resume');
  const mulai = await api(`/api/buildings/${gedung.id}/runs`, { prompt: 'Ingat kata kunci uji ini: JERUK-42. Jangan pakai alat apa pun. Balas hanya: oke', model: 'haiku' });
  const run = mulai.json.run;
  console.log(`POST /api/buildings/:id/runs -> ${mulai.status}; resumeCommand: ${run.resumeCommand}`);
  const akhir = await sampai(async () => { const r = (await api(`/api/runs/${run.id}`)).json; return ['done', 'failed', 'stopped'].includes(r.run.status) ? r : null; });
  console.log(`status run Crew Control: ${akhir.run.status} ${akhir.run.reason ?? ''} ${akhir.run.lastLog ?? ''}`);
  console.log(`balasan agent: ${akhir.messages.filter((m) => m.kind === 'agent').map((m) => m.text).join(' | ')}`);
  const proj = path.join(os.homedir(), '.claude', 'projects');
  const berkas = fs.readdirSync(proj).map((d) => path.join(proj, d, `${run.sessionId}.jsonl`)).filter((f) => fs.existsSync(f));
  console.log(`transkrip: ${berkas.join(', ') || 'TIDAK ADA'}`);
  if (berkas[0]) console.log(`entrypoint di transkrip: ${[...new Set(fs.readFileSync(berkas[0], 'utf8').match(/"entrypoint":"[^"]+"/g) ?? [])].join(' ')}`);
  const argv = ['--resume', run.sessionId, '-p', 'Apa kata kunci uji tadi? Balas hanya kata kuncinya.', '--model', 'haiku'];
  console.log(`$ (cwd ${folder}) claude ${argv.join(' ')}`);
  const r = spawnSync(bin, argv, { cwd: folder, env, encoding: 'utf8', timeout: 90_000, input: '' });
  console.log(`exit ${r.status}\nstdout: ${r.stdout.trim()}\nstderr: ${r.stderr.trim().slice(0, 500)}`);
  console.log(`folder uji: ${folder}`);
} finally {
  spawnSync('taskkill', ['/pid', String(server.pid), '/T', '/F']);
  fs.rmdirSync(nm); // hanya tautan; folder uji dibiarkan supaya pemilik bisa membuka `claude --resume` di sana
}
