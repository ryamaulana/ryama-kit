// F11: server uji hanya boleh menghapus folder di dalam direktori temp komputer.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { e2eGuardError } from '../src/paths.js';

const APP = path.resolve(import.meta.dirname, '..');
const T = os.tmpdir();
const guard = (E2E_ROOT: string) => e2eGuardError({ E2E_ROOT }, 4791);

test('guard menolak E2E_ROOT yang sama dengan atau di luar direktori temp', () => {
  const ditolak = [
    T, T + path.sep, path.join(T, 'x', '..'), path.dirname(T), path.parse(T).root,
    `${T}-lain`, path.join(T, 'x', '..', '..', 'lolos'), APP, os.homedir(), '', '.',
  ];
  for (const d of ditolak) assert.ok(guard(d), `seharusnya ditolak: "${d}"`);
});

test('guard menerima nilai bawaan dan folder di dalam direktori temp', () => {
  assert.equal(e2eGuardError({}, 4791), null);
  assert.equal(guard(path.join(T, 'crew-e2e-root')), null);
  assert.equal(guard(path.join(T, 'belum-ada', 'work')), null);
  assert.equal(guard(path.join(T, '..nama-aneh')), null);
});

test('guard menolak jalan lewat tautan di dalam temp yang menunjuk ke luar', (t) => {
  const d = fs.mkdtempSync(path.join(T, 'cc-aman-link-'));
  t.after(() => { fs.unlinkSync(path.join(d, 'keluar')); fs.rmSync(d, { recursive: true, force: true }); });
  fs.symlinkSync(APP, path.join(d, 'keluar'), 'junction'); // tidak pernah dihapus rekursif lewat tautan ini
  assert.ok(guard(path.join(d, 'keluar', 'test')));
  assert.ok(guard(path.join(d, 'keluar', 'belum-ada')));
});

test('server uji berhenti sebelum menghapus apa pun bila E2E_ROOT di luar temp', (t) => {
  const box = fs.mkdtempSync(path.join(T, 'cc-aman-'));
  t.after(() => fs.rmSync(box, { recursive: true, force: true }));
  // Direktori temp proses anak = box/tmp, jadi box/korban berada di luarnya (dan tetap aman bila penjaga gagal).
  const tmp = path.join(box, 'tmp'); const korban = path.join(box, 'korban');
  for (const d of [tmp, korban]) fs.mkdirSync(d);
  const penting = path.join(korban, 'penting.txt'); const db = path.join(tmp, 'crew-e2e.db');
  for (const f of [penting, db]) fs.writeFileSync(f, 'jangan hapus');
  const r = spawnSync(process.execPath, ['--import', 'tsx', 'tests/e2e/server.ts'], {
    cwd: APP, encoding: 'utf8', timeout: 20_000,
    env: { ...process.env, E2E_PORT: '4871', E2E_ROOT: korban, TEMP: tmp, TMP: tmp, TMPDIR: tmp, HOME: box, USERPROFILE: box, CREW_DB: '' },
  });
  assert.equal(fs.existsSync(penting), true, 'isi folder di luar temp terhapus');
  assert.equal(fs.existsSync(db), true, 'penjaga harus jalan sebelum penghapusan pertama');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /E2E_ROOT/);
});
