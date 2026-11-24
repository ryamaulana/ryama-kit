import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { TeamManifest } from '../src/contract/index.js';

const kit = join(import.meta.dirname, '..', '..', 'fullstack-dev');
const manifest = JSON.parse(readFileSync(join(kit, 'crew', 'team.json'), 'utf8'));

test('team.json kit Fullstack valid menurut TeamManifest', () => {
  const r = TeamManifest.safeParse(manifest);
  assert.ok(r.success, r.success ? '' : JSON.stringify(r.error.issues));
});

test('semua id flow ada sebagai agents/*.md di agentDirs', () => {
  for (const id of manifest.flow.nodes) {
    const ada = manifest.agentDirs.some((d: string) => existsSync(join(kit, d, `${id}.md`)));
    assert.ok(ada, `agent tidak ditemukan: ${id}`);
  }
});

test('tiga perintah, milestoneKinds, dan rujukan kontrak bukti', () => {
  assert.deepEqual(manifest.commands.map((c: { id: string }) => c.id), ['ide', 'backlog', 'bebas']);
  assert.deepEqual(manifest.milestoneKinds, ['Fondasi', 'Backend', 'UI', 'Frontend', 'Pengujian', 'Perbaikan']);
  assert.ok(existsSync(join(kit, manifest.evidence.contract)));
  assert.equal(manifest.evidence.dir, 'docs/bukti');
});

test('agent backlog memuat aturan milestone, origin ditambah, dan diff', () => {
  const t = readFileSync(join(kit, 'agents', 'backlog.md'), 'utf8');
  for (const k of ['milestoneKinds', '--milestone', '--origin ditambah', 'diff']) assert.ok(t.includes(k), k);
});
