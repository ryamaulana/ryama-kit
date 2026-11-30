import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { decide } from '../src/policy.js';

const dir = path.join(os.tmpdir(), 'proyek-git-opsi');

const RISKY: [string, string][] = [
  ['git -C . push', 'git push'],
  ['git -c a=b reset --hard', 'membuang perubahan git'],
  ['git --git-dir=x clean', 'membuang perubahan git'],
  ['git --git-dir x clean -fd', 'membuang perubahan git'],
  ['git --work-tree . --no-pager push origin main', 'git push'],
  ['git -c user.name="A B" push', 'git push'],
  ["git -C 'sub dir' -c a=b reset --hard HEAD~1", 'membuang perubahan git'],
  ['git.exe -P push', 'git push'],
  ['npm test && git -C . push', 'git push'],
];

for (const [command, why] of RISKY) {
  test(`ditanyakan sebagai berisiko: ${command}`, () => {
    for (const tool of ['Bash', 'PowerShell']) {
      // rule null = tidak bisa dibuka "Selalu setujui", termasuk aturan alat tanpa pola.
      assert.deepEqual(decide(tool, { command }, dir, [{ tool, pattern: null }]), {
        action: 'ask', why: `Perintah berisiko: ${why}`, rule: null,
      });
    }
  });
}

const SAFE = [
  'git -C . status',
  'git -c a=b log --oneline',
  'git --git-dir=.git diff',
  'git --no-pager show HEAD',
  'git -c push.default=simple status',
  'git -C clean status',
  'git -C . reset --soft HEAD~1',
  'git -C . commit -m "perbaiki push"',
  'git stash push',
];

for (const command of SAFE) {
  test(`tetap otomatis: ${command}`, () => {
    assert.deepEqual(decide('Bash', { command }, dir), { action: 'allow' });
  });
}

test('opsi git berulang yang panjang tidak membuat pencocokan macet', () => {
  const command = `git ${'-c a=b '.repeat(5000)}status`;
  const start = performance.now();
  assert.deepEqual(decide('Bash', { command }, dir), { action: 'allow' });
  assert.ok(performance.now() - start < 1000);
});
