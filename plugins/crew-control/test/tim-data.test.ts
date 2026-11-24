// Seam: katalog tim (createCatalog) + HTTP /api/config dan /api/runs/:id/agents/:agent + pemindaian kode.
// Menangkap: nama tim Fullstack tertulis di kode, tim kedua/rusak/agent baru, agent di luar tim.
// Tidak menangkap: isi template perintah saat dijalankan harness (diuji backlog-flow/harness tests).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { createCatalog } from '../src/teams/catalog.js';

const ROOT = path.join(import.meta.dirname, '..');
const FIX = path.join(import.meta.dirname, 'fixtures', 'teams');
const copy = () => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'cc-tim-')); fs.cpSync(FIX, d, { recursive: true }); return d; };

// Sumber nama: plugin Fullstack asli (agents/*.md) + id agent di fallback. Data demo/pratinjau dan fallback JSON dikecualikan: itu data, bukan logika.
const EXEMPT = ['/teams/fullstack.fallback.json', '/src/seed.ts', '/web/src/ui/preview/'];
const walk = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => {
  const p = path.join(d, e.name);
  return e.isDirectory() ? walk(p) : /\.(tsx?|json)$/.test(e.name) ? [p] : [];
});

test('pemindaian: tak ada nama agent/perintah tim Fullstack tertulis di src/ dan web/src', () => {
  const plugin = path.join(ROOT, '..', 'fullstack-dev');
  const ids = new Set(fs.readdirSync(path.join(plugin, 'agents')).filter((f) => f.endsWith('.md')).map((f) => f.slice(0, -3)));
  for (const id of ['ui-designer', 'ui-critic', 'orchestrator']) ids.add(id);
  const names = [...ids].filter((n) => n.length > 2 && n !== 'backlog').map((n) => `['"\`]${n}['"\`]`);
  const re = new RegExp(`${names.join('|')}|/fullstack-dev:`);
  const hits: string[] = [];
  for (const f of [...walk(path.join(ROOT, 'src')), ...walk(path.join(ROOT, 'web', 'src'))]) {
    if (EXEMPT.some((x) => f.split(path.sep).join('/').includes(x))) continue;
    fs.readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
      if (/^\s*(\/\/|\*|\/\*)/.test(line)) return; // komentar tidak dihitung
      const code = line.replace(/\s\/\/.*$/, '');
      if (re.test(code)) hits.push(`${path.relative(ROOT, f)}:${i + 1}: ${code.trim().slice(0, 100)}`);
    });
  }
  // Celah diketahui (TEMUAN tm01): template perintah backlog masih tertulis di conductor/backlog-flow.ts, bukan dari team.json.
  // Test gagal bila ada nama baru; hapus pengecualian ini setelah backlog-flow memakai template dari definisi tim.
  const known = hits.filter((h) => /backlog-flow\.ts:\d+: const (EDIT|BATCH)_TEMPLATE = '\/fullstack-dev:/.test(h));
  assert.equal(known.length, 2);
  assert.deepEqual(hits.filter((h) => !known.includes(h)), []);
});

test('tim kedua: agent, perintah diambil dari definisi; agent baru muncul tanpa ubah kode', () => {
  const d = copy();
  const c = createCatalog([d]);
  const t = c.get('tiruan')!;
  assert.deepEqual(t.agents.map((a) => a.id), ['tiruan-agent']);
  assert.equal(c.command(t, 'bebas')!.template, '{prompt}'); // template dari team.json
  assert.equal(c.command(t, 'tidak-ada'), undefined);
  fs.writeFileSync(path.join(d, 'tiruan', 'agents', 'baru.md'), '---\nname: baru\ndescription: Agent baru\n---\n');
  assert.ok(c.get('tiruan')!.agents.some((a) => a.id === 'baru'));
});

test('tim rusak: tak bisa dipilih, pesan menyebut berkas dan bagian; tim lain tetap jalan', () => {
  const d = copy();
  const c = createCatalog([d]);
  const r = c.list().find((x) => x.id === 'rusak')!;
  assert.equal(r.valid, false);
  assert.equal(path.basename(r.error!.file), 'team.json');
  assert.ok(r.error!.file.includes('rusak'));
  assert.ok(r.error!.section.length > 0 && r.error!.message.length > 0);
  assert.deepEqual(r.commands, []);
  assert.equal(c.list().find((x) => x.id === 'tiruan')!.valid, true);
  // JSON tak terbaca juga terisolasi
  fs.mkdirSync(path.join(d, 'patah', 'crew'), { recursive: true });
  fs.writeFileSync(path.join(d, 'patah', 'crew', 'team.json'), '{ bukan json');
  const p = createCatalog([d]).list().find((x) => x.id === 'patah')!;
  assert.equal(p.valid, false);
  assert.equal(p.error!.section, 'json');
  assert.equal(createCatalog([d]).list().find((x) => x.id === 'tiruan')!.valid, true);
});

test('agent dipanggil di luar definisi tim -> inTeam=false di detail agent', async () => {
  const { createApp } = await import('../src/server.js');
  const { Store } = await import('../src/store/index.js');
  const store = new Store(':memory:');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cc-proj-'));
  const Z = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 };
  store.saveRun({ id: 'r1', project: dir, projectName: 'app', prompt: 'p', model: 'sonnet', origin: 'dashboard', status: 'done', reason: null, lastLog: null, sessionId: null, pending: 0, tokens: null, startedAt: '2026-01-01T00:00:00.000Z', endedAt: null, durationMs: null }, { teamId: 'tiruan' });
  store.saveActivity({ id: 'a1', runId: 'r1', sessionId: 's', agent: 'tamu', inTeam: false, itemKey: null, round: 1, status: 'done', startedAt: '2026-01-01T00:00:00.000Z', endedAt: '2026-01-01T00:00:10.000Z', modelUsed: 'haiku', toolCount: 1, files: [], tokens: Z });
  const app = createApp({ store, harness: {} as never, workRoot: os.tmpdir(), maxRuns: 1, teamDirs: [FIX] });
  const get = (url: string) => app.inject({ method: 'GET', url, headers: { host: 'localhost' }, remoteAddress: '127.0.0.1' });
  const cfg = (await get('/api/config')).json();
  assert.deepEqual(cfg.teams.find((t: { id: string }) => t.id === 'tiruan').commands.map((c: { id: string }) => c.id), ['bebas']);
  const tamu = (await get('/api/runs/r1/agents/tamu')).json();
  assert.equal(tamu.inTeam, false);
  assert.equal(tamu.definition, null);
  assert.equal(tamu.rounds.length, 1);
  assert.equal((await get('/api/runs/r1/agents/tiruan-agent')).json().inTeam, true);
  await app.close(); store.close();
});
