// Seam: (1) GET /api/commands vs skema CommandSuggestion klien; (2) folder tim bawaan pada tata letak repo dan cache terpasang
// (perintah, tim, agent, lewat createApp); (3) GET /api/buildings/:id commandDraft dengan template asli team.json.
// Menangkap: bentuk respons, perintah terminal, versi terpasang, sisa {isian}. Terlewat: claude asli, plugin dari marketplace lain, tampilan.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { CommandSuggestion } from '../src/contract/index.js';
import { createApp } from '../src/server.js';
import { Store } from '../src/store/index.js';
import { defaultTeamDir } from '../src/teams/catalog.js';

const REPO = path.resolve(import.meta.dirname, '..');
const write = (file: string, text: string) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, text); };

/** Tiruan cache/<marketplace>/<plugin>/<versi>; mengembalikan akar crew-control yang terpasang. */
function installed(): string {
  const market = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'cc-cache-')), 'cache', 'ryama-kit');
  const self = path.join(market, 'crew-control', '0.1.0');
  write(path.join(self, '.claude-plugin', 'plugin.json'), '{"name":"crew-control"}');
  for (const [v, desc] of [['1.9.0', 'lama'], ['1.10.0', 'baru']] as const) {
    const p = path.join(market, 'fullstack-dev', v);
    write(path.join(p, 'commands', 'run.md'), `---\ndescription: ${desc}\nargument-hint: "[n]"\n---\n`);
    write(path.join(p, 'commands', 'clear.md'), '---\ndescription: x\n---\n');
    write(path.join(p, 'agents', 'be.md'), '---\nname: be\ndescription: Backend\n---\n');
  }
  // team.json terpasang memakai rujukan plugin saudara seperti aslinya (../ui-designer-kit/agents).
  write(path.join(market, 'fullstack-dev', '1.10.0', 'crew', 'team.json'), fs.readFileSync(path.join(REPO, '..', 'fullstack-dev', 'crew', 'team.json'), 'utf8'));
  const real = path.join(REPO, '..');
  fs.cpSync(path.join(real, 'fullstack-dev', 'agents'), path.join(market, 'fullstack-dev', '1.10.0', 'agents'), { recursive: true });
  fs.cpSync(path.join(real, 'ui-designer-kit', 'agents'), path.join(market, 'ui-designer-kit', '1.10.0', 'agents'), { recursive: true });
  return self;
}

function mk(teamDirs: string[]) {
  const store = new Store(':memory:');
  const harness = {} as { agentFileOf?: (t: string, dir: string) => string | null };
  const app = createApp({ store, harness: harness as never, workRoot: os.tmpdir(), maxRuns: 1, teamDirs, defaultBatchSize: 7 });
  const get = async (url: string) => (await app.inject({ method: 'GET', url, headers: { host: 'localhost' }, remoteAddress: '127.0.0.1' })).json();
  return { store, harness, get, close: async () => { await app.close(); store.close(); } };
}

test('folder tim bawaan: repo = induk plugin; terpasang = folder marketplace', () => {
  assert.equal(defaultTeamDir(REPO), path.dirname(REPO));
  const self = installed();
  assert.equal(defaultTeamDir(self), path.resolve(self, '..', '..'));
});

test('tata letak terpasang: /api/commands lolos CommandSuggestion, versi terbaru, tanpa perintah terminal; tim dan agent terbaca', async (t) => {
  const self = installed();
  const { get, harness, close } = mk([defaultTeamDir(self)]); t.after(close);
  const { commands } = await get('/api/commands');
  for (const c of commands) CommandSuggestion.parse(c);
  assert.deepEqual(commands, [{ name: '/fullstack-dev:run', description: 'baru', argumentHint: '[n]', terminalOnly: false }]);
  assert.ok((await get('/api/config')).teams.some((x: { id: string; valid: boolean }) => x.id === 'fullstack' && x.valid));
  const agent = path.resolve(self, '..', '..', 'fullstack-dev', '1.10.0', 'agents', 'be.md');
  assert.equal(harness.agentFileOf!('fullstack-dev:be', os.tmpdir()), agent);
  assert.equal(harness.agentFileOf!('fullstack-dev:../be', os.tmpdir()), null); // nama agent tak aman ditolak
  assert.equal(harness.agentFileOf!('..:be', os.tmpdir()), null);
});

test('Lanjut backlog: template asli team.json terisi penuh dengan ukuran batch efektif gedung', async (t) => {
  const { store, get, close } = mk([defaultTeamDir(REPO)]); t.after(close);
  store.saveProject({ id: 'a', path: '/w/a', name: 'a', teamId: 'fullstack', batchSize: null, lastCommandId: null, lastActivityAt: null });
  store.markFullstack('a');
  store.saveMilestone({ id: 'm1', projectId: 'a', backlogKey: 'fase-1', name: 'Fase 1', kind: 'backend', status: 'running', reviewRound: 0, runId: null, initialItemCount: 0, proposedAt: null, approvedAt: null, runningAt: null, readyReviewAt: null, acceptedAt: null });
  store.saveItem({ projectId: 'a', itemKey: 'i1', milestoneId: 'm1', title: 'i1', agent: 'be', type: null, status: 'todo', attempts: 0, origin: 'asli', fixOf: null, firstSeenAt: new Date().toISOString(), doneAt: null, doneBatchId: null, tokens: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 } });
  const draft = async () => (await get('/api/buildings/a')).commandDraft;
  const expect = (n: number) => `/fullstack-dev:run ${n} --crew --milestone fase-1`;
  assert.equal(await draft(), expect(7)); // bawaan server
  store.setSetting('batchSize', '3');
  assert.equal(await draft(), expect(3)); // pengaturan global
  store.saveProject({ ...store.getProject('a')!, batchSize: 2 });
  assert.equal(await draft(), expect(2)); // nilai proyek menang
});
