import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import Fastify from 'fastify';
import { catalog, check, nextFor } from '../src/commands/index.js';
import { commandsRoutes } from '../src/routes/commands.js';

const mk = () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'cc-cmd-'));
  const c = path.join(d, 'plug', 'commands'); fs.mkdirSync(c, { recursive: true });
  fs.writeFileSync(path.join(c, 'run.md'), '---\ndescription: "Jalankan: backlog"\nargument-hint: "[n]"\n---\nisi');
  fs.writeFileSync(path.join(c, 'tanpa.md'), 'tanpa frontmatter');
  fs.writeFileSync(path.join(c, 'clear.md'), '---\ndescription: x\n---');
  fs.mkdirSync(path.join(d, 'kosong'));
  return d;
};

test('catalog: baca frontmatter, lewati perintah terminal dan plugin tanpa commands', () => {
  const r = catalog([mk(), '/tidak/ada']);
  assert.deepEqual(r.map((x) => x.name), ['/plug:run', '/plug:tanpa']);
  assert.deepEqual(r[0], { name: '/plug:run', plugin: 'plug', description: 'Jalankan: backlog', argumentHint: '[n]', example: '/plug:run [n]' });
  assert.equal(r[1]!.argumentHint, null);
});

test('check: tolak perintah khusus terminal, biarkan lainnya', () => {
  for (const n of ['clear', 'mcp', 'resume', 'compact']) {
    assert.deepEqual(check(`/${n}`), { ok: false, code: 'terminal_only_command', message: `/${n} hanya bisa dipakai di terminal.` });
  }
  assert.equal(check('  /clear sekarang').ok, false);
  assert.equal(check('/plug:run 2').ok, true);
  assert.equal(check('tolong /clear itu').ok, true);
  assert.equal(check('/clearance').ok, true);
});

test('nextFor: milestone pertama yang belum selesai', () => {
  const ms = [{ id: 'm1' }, { id: 'm2' }, { id: 'm3' }];
  const items = [{ status: 'done', milestone: 'm1' }, { status: 'todo', milestone: 'm2' }, { status: 'todo', milestone: 'm3' }];
  assert.equal(nextFor({ batchSize: 4, template: '/p:run {batchSize} --milestone {milestone}{note}', milestones: ms, items }), '/p:run 4 --milestone m2');
  assert.equal(nextFor({ batchSize: 4, template: '/p:run {milestone}', milestones: ms, items: items.map((i) => ({ ...i, status: 'done' })) }), '');
  assert.equal(nextFor({ batchSize: 4, milestones: ms, items }), '');
});

test('GET /api/commands', async () => {
  const app = Fastify(); await app.register(commandsRoutes, { teamDirs: [mk()] });
  const res = await app.inject('/api/commands');
  assert.equal(res.statusCode, 200);
  assert.equal(res.json().commands[0].name, '/plug:run');
});
