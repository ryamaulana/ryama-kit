import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { dataHome, dbPath, defaultDbPath, e2eGuardError } from '../src/paths.js';
import { migrateLegacyDb } from '../src/migrasi-data-lama.js';

const H = path.resolve('/h');
test('bawaan di ~/.claude/crew-control', () => {
  assert.equal(dataHome({}, H), path.join(H, '.claude', 'crew-control'));
  assert.equal(dbPath({}, H), path.join(H, '.claude', 'crew-control', 'crew.db'));
});
test('CREW_DATA_HOME dan CREW_DB menimpa', () => {
  assert.equal(dbPath({ CREW_DATA_HOME: path.resolve('/d') }, H), path.join(path.resolve('/d'), 'crew.db'));
  assert.equal(dbPath({ CREW_DB: '/x/y.db', CREW_DATA_HOME: '/d' }, H), path.resolve('/x/y.db'));
  assert.equal(dbPath({ CREW_DB: '' }, H), defaultDbPath({}, H));
});
test('e2e menolak port 4780 dan DB bawaan, menerima yang aman', () => {
  assert.ok(e2eGuardError({}, 4780, H));
  assert.ok(e2eGuardError({ CREW_DB: defaultDbPath({}, H) }, 4791, H));
  assert.equal(e2eGuardError({ CREW_DB: '/tmp/e2e.db' }, 4791, H), null);
  assert.equal(e2eGuardError({}, 4791, H), null);
});
test('migrasi menyalin sekali dan tidak menimpa DB berisi', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'cc-mig-'));
  const old = path.join(d, 'data', 'crew.db'); const neu = path.join(d, 'home', 'crew.db');
  assert.equal(migrateLegacyDb(old, neu), false); // tak ada lama
  fs.mkdirSync(path.dirname(old)); fs.writeFileSync(old, 'LAMA');
  assert.equal(migrateLegacyDb(old, neu), true);
  assert.equal(fs.readFileSync(neu, 'utf8'), 'LAMA');
  fs.writeFileSync(neu, 'BARU');
  assert.equal(migrateLegacyDb(old, neu), false);
  assert.equal(fs.readFileSync(neu, 'utf8'), 'BARU');
  fs.writeFileSync(neu, ''); // kosong -> disalin
  assert.equal(migrateLegacyDb(old, neu), true);
});
