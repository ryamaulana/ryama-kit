// Seam: GET /api/buildings/:id/detail lewat HTTP inject; Store :memory:.
// Menangkap: item, model, token, jumlah alat, dan status tiap pemanggilan sama dengan arsip; null = tanpa item; gagal di atas; transcriptPath/agentType/files tidak keluar.
// Terlewat: tampilan klien, pengisian arsip oleh Harness/desktop.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import Fastify from 'fastify';
import { detailRoutes } from '../src/routes/detail.js';
import { createCatalog } from '../src/teams/catalog.js';
import { Store } from '../src/store/index.js';
import { BuildingDetail } from '../src/contract/index.js';

const NOW = new Date('2026-11-28T12:00:00Z');
const T1 = '2026-11-28T11:50:00.000Z', T2 = '2026-11-28T11:55:00.000Z', T3 = '2026-11-28T11:58:00.000Z';
const ZERO = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 };

test('pemanggilan memuat item, model, token, jumlah alat, dan status dari arsip; kolom internal tidak keluar', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'detail-panggil-'));
  const store = new Store(':memory:');
  const app = Fastify();
  await app.register(detailRoutes, { store, catalog: createCatalog([path.resolve(import.meta.dirname, '..', '..')]), maxRuns: 2, backlogFile: 'docs/backlog.json', now: () => NOW });
  store.saveProject({ id: 'a', path: dir, name: 'a', teamId: null, batchSize: null, lastCommandId: null, lastActivityAt: null });
  store.markFullstack('a');
  store.saveRun({ id: 'r1', project: dir, projectName: 'a', prompt: 'x', model: null, origin: 'dashboard', status: 'running', reason: null, lastLog: null, sessionId: null, pending: 0, tokens: null, startedAt: T1, endedAt: null, durationMs: null }, { projectId: 'a', origin: 'dashboard' });
  const base = { runId: 'r1', sessionId: 's', inTeam: true, round: 0, files: ['rahasia.ts'], transcriptPath: '/rahasia/transkrip.jsonl', agentType: 'fullstack-dev:be' };
  store.saveActivity({ ...base, id: 'gagal', agent: 'be', itemKey: 'be-a', status: 'failed', startedAt: T1, endedAt: T2, modelUsed: 'claude-opus-4', toolCount: 7, tokens: { input: 100, output: 20, cacheRead: 3000, cacheWrite: 5 } });
  store.saveActivity({ ...base, id: 'selesai', agent: 'fe', itemKey: null, status: 'done', startedAt: T2, endedAt: T3, modelUsed: 'claude-sonnet-4', toolCount: 3, tokens: { input: 11, output: 12, cacheRead: 13, cacheWrite: 14 } });
  store.saveActivity({ ...base, id: 'jalan', agent: 'qa', itemKey: 'qa-a', status: 'running', startedAt: T3, endedAt: null, modelUsed: null, toolCount: 0, tokens: ZERO });

  const res = await app.inject({ method: 'GET', url: '/api/buildings/a/detail' });
  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.json().invocations, [
    { id: 'gagal', agent: 'be', skill: null, startedAt: T1, endedAt: T2, item: 'be-a', model: 'claude-opus-4', tokens: { input: 100, output: 20, cacheRead: 3000, cacheWrite: 5 }, toolCount: 7, status: 'gagal' },
    { id: 'jalan', agent: 'qa', skill: null, startedAt: T3, endedAt: null, item: 'qa-a', model: null, tokens: ZERO, toolCount: 0, status: 'bekerja' },
    { id: 'selesai', agent: 'fe', skill: null, startedAt: T2, endedAt: T3, item: null, model: 'claude-sonnet-4', tokens: { input: 11, output: 12, cacheRead: 13, cacheWrite: 14 }, toolCount: 3, status: 'selesai' },
  ]);
  BuildingDetail.parse(res.json());
  assert.ok(!res.body.includes('transkrip.jsonl') && !res.body.includes('transcriptPath'));
});
