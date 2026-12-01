import assert from 'node:assert/strict';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createSkills } from '../src/skills/index.js';
import { Store } from '../src/store/index.js';

const F = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures', 'skills');
const mk = () => createSkills({ plugins: [path.join(F, 'plugin')], home: path.join(F, 'home') }, new Store(':memory:'));
const stop = (callId: string, at = '2026-01-01T00:00:00Z') =>
  ({ type: 'agent-stop' as const, buildingId: 'b1', callId, agentFile: path.join(F, 'agents', 'worker.md'), transcriptPath: path.join(F, 'transcripts', 'worker.jsonl'), at });

test('penghuni: hanya skill terdaftar yang teks pembukanya ada di transkrip (plugin dan ~/.claude/skills)', () => {
  const s = mk();
  s.observe(stop('c1'));
  // beta terdaftar tapi tidak termuat, ghost tidak punya SKILL.md
  assert.deepEqual(s.residentsOf('b1').map((r) => r.skill), ['alpha', 'gamma']);
  assert.deepEqual(s.residentsOf('lain'), []);
});

test('jumlah termuat per gedung naik per pemanggilan, stop ganda tidak dihitung dua kali', () => {
  const s = mk();
  s.observe(stop('c1')); s.observe(stop('c1')); s.observe(stop('c2', '2026-01-02T00:00:00Z'));
  const a = s.residentsOf('b1').find((r) => r.skill === 'alpha')!;
  assert.equal(a.loadCount, 2);
  assert.equal(a.lastLoadedAt, '2026-01-02T00:00:00Z');
});

test('tamu: di lantai pemanggil, di lobi bila orkestrator, pergi saat selesai; jumlah dipanggil kumulatif', () => {
  const s = mk();
  s.observe({ type: 'skill-call', buildingId: 'b1', skill: 'plug:alpha', callId: 'c1', useId: 'u1', at: 't1' });
  s.observe({ type: 'skill-call', buildingId: 'b1', skill: 'beta', callId: null, useId: 'u2', at: 't2', session: 's2' });
  assert.deepEqual(s.guestsNow('b1').map((g) => [g.skill, g.callId]), [['alpha', 'c1'], ['beta', null]]);
  s.observe({ type: 'session-end', buildingId: 'b1', session: 'lain', at: 't' }); // sesi lain: tidak ada yang pergi
  assert.equal(s.guestsNow('b1').length, 2);
  s.observe({ type: 'session-end', buildingId: 'b1', session: 's2', at: 't' }); // giliran orkestrator selesai
  assert.deepEqual(s.guestsNow('b1').map((g) => g.skill), ['alpha']);
  s.observe(stop('c1')); // pemanggilan agent berakhir: tamunya pergi
  assert.deepEqual(s.guestsNow('b1'), []);
  s.observe({ type: 'skill-call', buildingId: 'b1', skill: 'alpha', callId: 'c3', useId: 'u3', at: 't3' });
  assert.equal(s.guestsNow('b1')[0]!.callCount, 2);
});

test('masukan buruk: nama skill path traversal dan transkrip hilang tidak melempar', () => {
  const s = mk();
  s.observe({ type: 'skill-call', buildingId: 'b1', skill: '../../etc', callId: null, useId: 'u', at: 't' });
  assert.deepEqual(s.guestsNow('b1'), []);
  s.observe({ ...stop('c9'), transcriptPath: path.join(F, 'nope.jsonl') });
  assert.deepEqual(s.residentsOf('b1'), []);
});
