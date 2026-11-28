// Logika murni Kendali run: saran "/", pesan antre, balasan Mulai 201/202, batas Hentikan.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bacaBalasMulai, belumBerhenti, keSaran, pesanAntre, sesiIdDari } from '../client/src/app/lib/saran-perintah.js';

const run = (resumeCommand: string | null) => ({ id: 'r1', status: 'running', origin: 'dashboard', sessionId: 's1', startedAt: '2026-01-01T00:00:00Z', endedAt: null, tokens: null, resumeCommand });

test('saran: perintah khusus terminal tidak ikut, nama diberi "/", ket memuat petunjuk argumen', () => {
  const s = keSaran([
    { name: 'build', description: 'Bangun', argumentHint: '<lingkup>', terminalOnly: false },
    { name: '/clear', description: 'Bersihkan', argumentHint: null, terminalOnly: true },
    { name: '/start', description: 'Mulai', argumentHint: null, terminalOnly: false },
  ]);
  assert.deepEqual(s, [{ perintah: '/build', ket: 'Bangun · <lingkup>' }, { perintah: '/start', ket: 'Mulai' }]);
});

test('antre: pesan sama dengan UX T4', () => {
  assert.equal(pesanAntre({ running: 2, max: 2 }), 'Antre: 2 dari 2 run berjalan. Mulai otomatis saat ada slot.');
});

test('201 -> jalan dengan id sesi dari "claude --resume <id>"', () => {
  assert.deepEqual(bacaBalasMulai(201, { run: run('claude --resume abc-123') }), { jenis: 'jalan', sesiId: 'abc-123' });
  assert.equal(sesiIdDari(null), undefined);
});

test('202 -> antre dengan id, running, max; badan tak dikenal -> null', () => {
  assert.deepEqual(bacaBalasMulai(202, { queued: { id: 'q1', position: 1, running: 2, max: 2 } }), { jenis: 'antre', id: 'q1', running: 2, max: 2 });
  assert.equal(bacaBalasMulai(201, {}), null);
  assert.equal(bacaBalasMulai(202, null), null);
});

test('Hentikan: belum berhenti selama run belum berstatus akhir', () => {
  assert.equal(belumBerhenti('stopping'), true);
  assert.equal(belumBerhenti('running'), true);
  assert.equal(belumBerhenti('stopped'), false);
  assert.equal(belumBerhenti(undefined), false);
});
