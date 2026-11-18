import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { commitBatch, init, GitError } from '../src/git.js';

function repo() {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'cc-git-'));
  init(d);
  execFileSync('git', ['config', 'user.email', 't@t.t'], { cwd: d });
  execFileSync('git', ['config', 'user.name', 't'], { cwd: d });
  return d;
}
const w = (d: string, f: string, c = 'x') => { fs.mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); fs.writeFileSync(path.join(d, f), c); };
const subject = (d: string) => execFileSync('git', ['log', '-1', '--format=%s'], { cwd: d }).toString().trim();

test('commit biasa mengembalikan hash dan membersihkan status', () => {
  const d = repo(); w(d, 'a.txt'); w(d, '.env.example', 'K=');
  const r = commitBatch(d, 'batch 1');
  assert.ok(!(r instanceof GitError));
  assert.match((r as { hash: string }).hash, /^[0-9a-f]{40}$/);
  assert.equal(execFileSync('git', ['status', '--porcelain'], { cwd: d }).toString(), '');
  assert.equal(subject(d), 'batch 1');
});

test('berkas rahasia ditolak dengan daftar dan tidak ada commit', () => {
  const d = repo(); w(d, 'ok.txt');
  const secrets = ['.env', '.env.local', 'k.pem', 'sub/a.key', 'id_rsa', 'id_rsa.pub', 'c.pfx'];
  for (const f of secrets) w(d, f);
  const r = commitBatch(d, 'm');
  assert.ok(r instanceof GitError);
  assert.equal(r.kind, 'secrets');
  assert.deepEqual([...r.files].sort(), [...secrets].sort());
  assert.throws(() => execFileSync('git', ['rev-parse', 'HEAD'], { cwd: d, stdio: 'ignore' }));
});

test('.gitignore dihormati', () => {
  const d = repo(); w(d, '.gitignore', '.env\n'); w(d, '.env');
  assert.ok(!(commitBatch(d, 'm') instanceof GitError));
});

test('berkas lebih dari 50 MB ditolak', () => {
  const d = repo(); fs.writeFileSync(path.join(d, 'big.bin'), Buffer.alloc(50 * 1024 * 1024 + 1));
  const r = commitBatch(d, 'm');
  assert.ok(r instanceof GitError);
  assert.deepEqual(r.files, ['big.bin']);
});

test('bukan repo, folder bawah repo, dan tanpa perubahan menjadi GitError', () => {
  const plain = fs.mkdtempSync(path.join(os.tmpdir(), 'cc-plain-'));
  let r = commitBatch(plain, 'm');
  assert.ok(r instanceof GitError);
  assert.equal(r.kind, 'not_repo');
  const d = repo(); fs.mkdirSync(path.join(d, 'sub'));
  r = commitBatch(path.join(d, 'sub'), 'm');
  assert.ok(r instanceof GitError);
  assert.equal(r.kind, 'not_repo');
  r = commitBatch(d, 'm');
  assert.ok(r instanceof GitError);
  assert.equal(r.kind, 'empty');
});

test('konflik merge menjadi GitError conflict', () => {
  const d = repo(); const g = (...a: string[]) => execFileSync('git', a, { cwd: d, stdio: 'pipe' });
  w(d, 'f', '1'); g('add', '-A'); g('commit', '-m', 'i'); g('branch', '-M', 'main');
  g('checkout', '-b', 'b'); w(d, 'f', '2'); g('commit', '-am', 'b');
  g('checkout', 'main'); w(d, 'f', '3'); g('commit', '-am', 'm');
  try { g('merge', 'b'); } catch { /* konflik diharapkan */ }
  const r = commitBatch(d, 'm');
  assert.ok(r instanceof GitError);
  assert.equal(r.kind, 'conflict');
});

test('pesan berawalan minus dan metakarakter shell tidak diinterpretasi', () => {
  const d = repo(); w(d, 'a'); const msg = '--amend; echo $(x) & y';
  assert.ok(!(commitBatch(d, msg) instanceof GitError));
  assert.equal(subject(d), msg);
});

test('nama rahasia baru ditolak', () => {
  const d = repo(); w(d, 'ok.txt');
  const secrets = ['.npmrc', 'x/.pgpass', 'id_ed25519', 'a.p12', 'credentials.json', 'credentials-prod.json', 'service-account-x.json', 'secrets.yml', 'secrets.json', 'a.sqlite', 'data/crew.db'];
  for (const f of secrets) w(d, f);
  const r = commitBatch(d, 'x') as GitError;
  assert.equal(r.kind, 'secrets');
  assert.deepEqual([...r.files].sort(), [...secrets].sort());
});

test('isi berpola kunci ditolak, berkas bersih tetap ter-commit', () => {
  const bad: Record<string, string> = {
    'aws.txt': 'key=' + 'AKIA' + 'ABCDEFGHIJKLMNOP',
    'gh.txt': 'ghp_' + 'a'.repeat(36),
    'pk.txt': '-----BEGIN ' + 'PRIVATE KEY-----',
    'rsa.txt': '-----BEGIN RSA ' + 'PRIVATE KEY-----',
    'oa.txt': 'sk-' + 'proj1234567890abcdefghij',
  };
  for (const [f, c] of Object.entries(bad)) {
    const d = repo(); w(d, 'ok.txt', 'halo'); w(d, f, c);
    const r = commitBatch(d, 'x') as GitError;
    assert.equal(r.kind, 'secrets', f);
    assert.deepEqual(r.files, [f]);
  }
  const d = repo(); w(d, 'ok.txt', 'task-assignment-description-long-name risk-free'); w(d, 'b.md', 'AKIA pendek');
  assert.ok(!(commitBatch(d, 'bersih') instanceof GitError));
});
