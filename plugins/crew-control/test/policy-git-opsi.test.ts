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

// Celah 2 (cp-celah-izin-lanjutan): --hard di posisi mana pun setelah reset, dalam perintah git yang sama.
const RESET_HARD = [
  'git reset -q --hard',
  'git reset --quiet --hard HEAD~1',
  'git reset HEAD~1 --hard',
  'git -C . reset -q --hard',
  'git reset --hard',
  'npm test && git reset -q --hard',
];
for (const command of RESET_HARD) {
  test(`reset --hard di posisi mana pun ditanyakan berisiko: ${command}`, () => {
    for (const tool of ['Bash', 'PowerShell']) {
      assert.deepEqual(decide(tool, { command }, dir, [{ tool, pattern: null }]), {
        action: 'ask', why: 'Perintah berisiko: membuang perubahan git', rule: null,
      });
    }
  });
}

const RESET_AMAN = [
  'git reset -q HEAD~1',
  'git reset --soft HEAD~1',
  'git reset HEAD file.txt',
  'git reset -q && npx tool --hard',
  'git reset HEAD~1; node build.js --hard',
  'git reset | tool --hard',
];
for (const command of RESET_AMAN) {
  test(`reset tanpa --hard miliknya tetap otomatis: ${command}`, () => {
    assert.deepEqual(decide('Bash', { command }, dir), { action: 'allow' });
  });
}
