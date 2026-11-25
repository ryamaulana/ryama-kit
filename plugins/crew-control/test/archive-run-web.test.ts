// Logika run lama baca saja (PRD F12): baris batch, bukti, pita, 404. Seam: fungsi murni web/src/app/lib/archiveRun.ts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { agentNames, archiveBanner, batchRows, evidenceRows, freezeCards, isNotFound, runFacts, settleArchive } from '../web/src/app/lib/archiveRun.js';
import { ApiError } from '../web/src/app/api.js';

const Z = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 };
const b = (o: object) => ({ id: 'b', runId: 'r', milestoneId: null, number: 1, sessionId: null, itemKeys: [], commitHash: null, commitError: null, startedAt: '2026-01-01T00:00:00.000Z', endedAt: null, tokens: Z, ...o }) as never;

test('riwayat batch: urut nomor, token tanpa cache baca, commit 7 huruf, durasi dari waktu mulai-selesai', () => {
  const rows = batchRows([
    b({ number: 2, itemKeys: ['a'], commitError: 'konflik' }),
    b({ number: 1, itemKeys: ['a', 'b', 'c', 'd', 'e'], commitHash: 'a41f9c2deadbeef', endedAt: '2026-01-01T00:21:00.000Z', tokens: { input: 1000, output: 500, cacheRead: 99999, cacheWrite: 500 } }),
  ]);
  assert.deepEqual([rows[0].batch, rows[0].items, rows[0].commit, rows[0].duration], [1, '5 item', 'a41f9c2', '21 mnt']);
  assert.match(rows[0].tokens, /^2[.\s ]?000$|^2 rb$/);
  assert.deepEqual([rows[1].batch, rows[1].commit, rows[1].duration], [2, 'gagal', '—']);
  assert.deepEqual(batchRows([]), []);
});

test('bukti: id sama sekali saja, tipe jadi kata, berkas hilang diberi catatan', () => {
  const e = (id: string, o: object = {}) => ({ id, itemKey: `item-${id}`, kind: 'image', path: 'x.png', caption: 'Layar 1440', size: 1, present: true, ...o }) as never;
  const rows = evidenceRows([{ agent: 'fe', evidence: [e('1'), e('2', { kind: 'tests', present: false })] }, { agent: 'qa', evidence: [e('1')] }]);
  assert.equal(rows.length, 2);
  assert.deepEqual(rows[0], { title: 'item-1', kind: 'Screenshot', agent: 'fe', note: 'Layar 1440' });
  assert.deepEqual([rows[1].kind, rows[1].note], ['Hasil tes', 'Layar 1440 (berkas tidak ditemukan)']);
  assert.deepEqual(evidenceRows([]), []);
});

test('agent unik menurut kemunculan pertama', () => {
  assert.deepEqual(agentNames([{ agent: 'qa', startedAt: '2' }, { agent: 'fe', startedAt: '1' }, { agent: 'qa', startedAt: '3' }]), ['fe', 'qa']);
});

test('pita Baca saja: tautan run terakhir hanya bila bukan run terakhir dan proyek dikenal', () => {
  assert.equal(archiveBanner(false, '/proyek/p1').href, '/proyek/p1');
  assert.equal(archiveBanner(true, '/proyek/p1').href, undefined);
  assert.equal(archiveBanner(false, null).href, undefined);
  assert.match(archiveBanner(false, null).text, /bukan run terakhir/);
});

test('fakta bar atas: tanpa data = strip, model huruf awal besar, milestone opsional', () => {
  const f = runFacts({ tokens: null, durationMs: null, model: 'opus', startedAt: '2026-11-04T09:12:00.000Z' }, [], null);
  assert.deepEqual(f.slice(0, 4).map((x) => x.value), ['0', '—', '—', 'Opus']);
  assert.equal(f.find((x) => x.label === 'Milestone'), undefined);
  assert.equal(runFacts({ tokens: Z, durationMs: 125000, model: null, startedAt: '2026-11-04T09:12:00.000Z' }, [], { name: 'UI' })[0].value, 'UI');
});

test('404 = tidak ditemukan; galat lain bukan', () => {
  assert.equal(isNotFound(new ApiError(404, 'not_found', 'x')), true);
  assert.equal(isNotFound(new ApiError(500, 'internal_error', 'x')), false);
  assert.equal(isNotFound(new Error('jaringan')), false);
});

test('kartu menunggu dibekukan (tanpa tombol jawab); yang sudah dijawab dan pesan biasa tetap', () => {
  const out = freezeCards([
    { kind: 'question', id: 'q', from: 'o', questions: [] },
    { kind: 'permission', id: 'p', from: 'o', tool: 'Bash', command: '', why: '', resolved: { text: 'Disetujui', tone: 'ok' } },
    { kind: 'agent', id: 'a', from: 'fe', body: 'halo' },
  ]) as any[];
  assert.deepEqual(out[0].resolved, { text: 'Tidak dijawab di run ini', tone: 'cancel' });
  assert.equal(out[1].resolved.text, 'Disetujui');
  assert.equal('resolved' in out[2], false);
});

test('run lama tak pernah berstatus hidup: waiting/running jadi Terhenti, agent Jalan jadi status akhir, pertanyaan tak menunggu', () => {
  const act = (o: object) => ({ agent: 'fe', round: 1, status: 'running', startedAt: '1', endedAt: null, ...o });
  const mk = (status: string) => ({ run: { status, pending: 2 }, activities: [act({})], messages: [{ kind: 'question', state: 'pending' }] }) as never;
  for (const s of ['needs_owner', 'running']) {
    const out = settleArchive(mk(s)) as any;
    assert.equal(out.run.status, 'stopped');
    assert.equal(out.run.pending, 0);
    assert.equal(out.activities[0].status, 'done');
    assert.equal(out.messages[0].state, 'cancelled');
  }
  assert.equal((settleArchive(mk('failed')) as any).activities[0].status, 'failed');
  assert.equal((settleArchive(mk('done')) as any).run.status, 'done');
});
