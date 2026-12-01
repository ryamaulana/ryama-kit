// Peluncur server uji e2e: sama dengan src/main.ts, tetapi `claude` = claude tiruan (test/fake-claude.mjs), DB dan folder kerja sementara.
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FreeFlow } from '../../src/conductor/free-flow.js';
import { Harness } from '../../src/harness/index.js';
import { createApp } from '../../src/server.js';
import { projectId } from '../../src/projects.js';
import { Store } from '../../src/store/index.js';
import { e2eGuardError } from '../../src/paths.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..');
const port = Number(process.env.E2E_PORT ?? 4791);
const unsafe = e2eGuardError(process.env, port);
if (unsafe) { console.error(unsafe); process.exit(1); }
const work = process.env.E2E_ROOT ?? path.join(os.tmpdir(), 'crew-e2e-root');
const db = path.join(os.tmpdir(), 'crew-e2e.db');
for (const f of [db, `${db}-wal`, `${db}-shm`]) fs.rmSync(f, { force: true });
fs.rmSync(work, { recursive: true, force: true });
fs.mkdirSync(work, { recursive: true });

// Tim 12 agent untuk AC F4 "12 agent tampil tanpa saling menimpa".
const teams = path.join(os.tmpdir(), 'crew-e2e-teams');
fs.rmSync(teams, { recursive: true, force: true });
{
  const dir = path.join(teams, 'dua-belas');
  fs.mkdirSync(path.join(dir, 'crew'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'agents'), { recursive: true });
  const names = Array.from({ length: 12 }, (_, i) => `agen-${String(i + 1).padStart(2, '0')}`);
  for (const n of names) fs.writeFileSync(path.join(dir, 'agents', `${n}.md`), `---\nname: ${n}\ndescription: "Agent uji."\ntools: Read\nmodel: haiku\n---\nIsi.\n`);
  fs.writeFileSync(path.join(dir, 'crew', 'team.json'), JSON.stringify({
    schema: 1, id: 'dua-belas', name: 'Dua Belas', agentDirs: ['agents'], orchestrator: { id: 'orkestrator', label: 'Orkestrator' },
    flow: { nodes: names, edges: names.slice(1).map((n, i) => [names[i], n]) },
    commands: [{ id: 'bebas', label: 'Prompt bebas', kind: 'session', template: '{prompt}', needsText: true, placeholder: 'Apa?' }],
    backlog: { file: 'docs/backlog.json', cli: ['node', '{home}/x.js'] }, milestoneKinds: ['Akhir'], evidence: { contract: 'SKILL.md', dir: 'docs/bukti' },
  }));
}

const store = new Store(db);
// Proyek terdaftar tanpa run (F4-08): id tetap 'f408-kosong'.
const emptyDir = path.join(work, 'f408'); fs.mkdirSync(emptyDir, { recursive: true });
store.saveProject({ id: projectId(emptyDir), path: emptyDir, name: 'f408', teamId: null, batchSize: null, lastCommandId: null, lastActivityAt: null });
const harness = new Harness({ store, hookBaseUrl: `http://127.0.0.1:${port}`, bin: process.execPath, binArgs: [path.join(root, 'test', 'fake-claude.mjs')], maxRuns: 3 });
new FreeFlow({ harness });
const app = createApp({
  store, harness, workRoot: work, maxRuns: 3, defaultModel: 'sonnet', distDir: path.join(root, 'client', 'dist'),
  // Transkrip tiruan ditaruh di folder kerja uji; spec yang mengganti HOME memakai bawaan ~/.claude/projects.
  transcriptRoot: process.env.E2E_TRANSKRIP_HOME ? undefined : work,
  teamDirs: [path.resolve(root, '..'), teams], allowedHosts: [], allowedOrigins: [], tailscaleUsers: [],
});
// Pemantau pemakaian jatah laju (hanya e2e): hitung permintaan pengubah per 60 dtk di port+1, dibaca helpers.headroom().
const hits: number[] = [];
app.server.on('request', (req) => { if (req.method !== 'GET' && req.method !== 'HEAD' && !req.url?.startsWith('/hook/')) hits.push(Date.now()); });
http.createServer((_q, res) => { const t = Date.now(); while (hits.length && t - hits[0] >= 60_000) hits.shift(); res.end(JSON.stringify({ used: hits.length, oldest: hits[0] ?? t })); }).listen(port + 1, '127.0.0.1');
await app.listen({ port, host: '127.0.0.1' });
console.log(`e2e server http://127.0.0.1:${port} root=${work}`);
