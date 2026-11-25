// Seam: teamProblems (web/src/app/lib/newRun.ts) dari bentuk tim /api/config. Tidak menangkap tampilan.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { teamProblems } from '../web/src/app/lib/newRun.js';

const ok = { id: 'fullstack', name: 'Fullstack', valid: true, commands: [] };
const bad = { id: 'tim-rusak', name: 'Tim Rusak Uji', valid: false, commands: [], error: { file: 'C:/x/tim-rusak/crew/team.json', section: 'commands', message: 'kosong' } };

test('tim rusak: pesan memuat nama tim, berkas, dan bagian yang salah', () => {
  const m = teamProblems([ok, bad]);
  assert.ok(m && m.includes('Tim Rusak Uji') && m.includes('team.json') && m.includes('commands'), String(m));
});

test('semua tim sah: tidak ada pesan', () => assert.equal(teamProblems([ok]), null));

test('tim rusak tanpa detail galat: tetap ada pesan', () => {
  const m = teamProblems([{ ...bad, error: undefined }]);
  assert.ok(m && m.includes('Tim Rusak Uji'));
});

test('beberapa tim rusak: semua disebut', () => {
  const m = teamProblems([bad, { ...bad, id: 'b', name: 'Tim B' }]);
  assert.ok(m && m.includes('Tim Rusak Uji') && m.includes('Tim B'));
});
