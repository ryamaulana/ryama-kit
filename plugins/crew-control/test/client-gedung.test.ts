// Logika murni layar Gedung: lantai pertama (UX 6.2), Esc berlapis (F10), pemetaan Building -> layar (F2-F4, F9), galat 410/Hapus.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { pilihLantai } from '../client/src/app/lib/lantai-pertama.js';
import { lapisanEsc } from '../client/src/app/lib/esc-berlapis.js';
import { agenDari, gedungHilang, hapusGedung, keAngkaFase, keLantai, keOrang, keRuang, kepalaRun } from '../client/src/app/hooks/useBuilding.js';
import { ApiFailure } from '../client/src/app/api.js';
import type { AtlasMeta } from '../client/src/render/atlas.js';

const meta = JSON.parse(fs.readFileSync(new URL('../client/public/sprites/atlas-ruangan.json', import.meta.url), 'utf8')) as AtlasMeta;
const frame = (n: string) => meta.frames[n];

const lt = (agent: string, order: number, o: Record<string, unknown> = {}) =>
  ({ agent, label: agent, order, status: 'diam', items: [], since: null, residents: [], guests: [], ...o }) as never;
const lantai = [lt('orkestrator', 0), lt('prd', 1), lt('be', 2), lt('fe', 3)];

test('lantai pertama: ?lantai= menang atas firstFloor; nilai tak dikenal diabaikan; tanpa keduanya lobi', () => {
  assert.equal(pilihLantai(lantai, 'prd', 'be'), 'prd');
  assert.equal(pilihLantai(lantai, 'hantu', 'be'), 'be');
  assert.equal(pilihLantai(lantai, null, 'be'), 'be');
  assert.equal(pilihLantai(lantai, null, null), 'orkestrator');
  assert.equal(pilihLantai([], 'prd', 'be'), null);
});

test('Esc: modal dan menu ditutup dulu; popover dan keluar ke kota diurus layar', () => {
  assert.equal(lapisanEsc({ modal: true, fokusDiModal: true, menu: true }), 'biarkan'); // Modal menutup dirinya
  assert.equal(lapisanEsc({ modal: true, fokusDiModal: false, menu: false }), 'tutup-modal'); // fokus lepas (tombol nonaktif)
  assert.equal(lapisanEsc({ modal: false, fokusDiModal: false, menu: true }), 'tutup-menu');
  assert.equal(lapisanEsc({ modal: false, fokusDiModal: false, menu: false }), 'biarkan');
});

test('Lift: semua lantai atas ke bawah, lobi no 0 paling bawah, status dan item berkata', () => {
  const sekarang = Date.parse('2026-01-01T00:06:00Z');
  const hasil = keLantai([lantai[0], lt('be', 2, { status: 'bekerja', items: ['t12', null], since: '2026-01-01T00:00:00Z' }), lt('prd', 1, { status: 'belum_bekerja' })], sekarang);
  assert.deepEqual(hasil.map((l) => [l.no, l.agent, l.status, l.item, l.durasi]), [
    [2, 'be', 'bekerja', 't12', '6 mnt'],
    [1, 'prd', 'belum', undefined, undefined],
    [0, 'orkestrator', 'diam', undefined, undefined],
  ]);
  assert.equal(agenDari(lantai, 2), 'be');
});

const berisi = lt('be', 2, {
  residents: [{ skill: 'tdd', loadCount: 3, lastLoadedAt: '' }],
  guests: [{ skill: 'ui-craft', since: '', callCount: 1 }],
});

test('F3: penghuni membawa nama skill + jumlah termuat, tamu jumlah dipanggil', () => {
  const { penghuni, tamu } = keOrang(berisi);
  assert.deepEqual(penghuni.map((o) => [o.skill, o.jenis, o.n]), [['tdd', 'penghuni', 3]]);
  assert.deepEqual(tamu.map((o) => [o.skill, o.jenis, o.n, o.letak]), [['ui-craft', 'tamu', 1, 'di pintu lift']]);
});

test('ruangan: kotak ketuk meja + tiap orang beridentitas sama dengan popover, di dalam kanvas, dan label fasad dua lantai bawah', () => {
  const r = keRuang([...lantai.slice(0, 2), berisi, lantai[3]], 'fe', frame);
  assert.deepEqual(keRuang([lantai[0], berisi], 'be', frame).hit.map((h) => h.id), ['meja', 't-ui-craft', 'o-tdd']); // belakang ke depan
  for (const h of r.hit) assert.ok(h.x >= 0 && h.y >= 0 && h.x + h.w <= r.ruang.lebar && h.y + h.h <= r.ruang.tinggi);
  assert.equal(r.fasad.length, 2);
  assert.ok(r.fasad[0].y < r.fasad[1].y && r.fasad[1].y < r.ruang.tinggi);
  assert.equal(keRuang([lantai[0]], 'orkestrator', frame).fasad.length, 0); // gedung lobi
});

test('F6: angka bendera = hal menunggu gedung ini yang floor-nya = agent lantai; lobi = orkestrator; kedaluwarsa tidak dihitung', () => {
  const w = (floor: string, state = 'menunggu') => ({ floor, state }) as never;
  const antrean = [w('be'), w('be'), w('be', 'kedaluwarsa'), w('fe'), w('orkestrator')];
  const angka = (floors: never[], agent: string) => keRuang(floors, agent, frame, antrean).view.menunggu;
  assert.equal(angka(lantai, 'be'), 2);
  assert.equal(angka(lantai, 'fe'), 1);
  assert.equal(angka(lantai, 'prd'), 0);
  assert.equal(angka(lantai, 'orkestrator'), 1);
  assert.equal(angka([lt('lobi', 0)], 'lobi'), 1);
});

const run = (status: string) => ({ status, startedAt: '2026-01-01T00:00:00Z' });

test('kepala run: berjalan, antre, menghentikan, berakhir; gagal berhenti memunculkan lagi tombol Hentikan', () => {
  const s = (o: object, henti = false, galat = false) => kepalaRun({ run: null, queued: null, phase: null, ...o } as never, henti, galat).run;
  assert.equal(s({}), 'diam');
  assert.equal(s({ run: run('done') }), 'diam');
  assert.equal(s({ run: run('running') }), 'berjalan');
  assert.equal(s({ run: run('running') }, true), 'menghentikan');
  assert.equal(s({ run: run('stopping') }), 'menghentikan');
  assert.equal(s({ run: run('stopping') }, false, true), 'berjalan');
  assert.equal(s({ queued: { id: 'q' } }), 'antre');
  const k = kepalaRun({ run: run('running'), queued: null, phase: { name: 'M3', wave: 2 } } as never, false, false, Date.parse('2026-01-01T00:14:00Z'));
  assert.equal(k.ketRun, 'fase M3 · gelombang 2 · 14 mnt');
});

test('F4/F5: angka fase dan meter; tanpa backlog hanya total token tanpa status', () => {
  const dasar = { workingFloors: 3, phase: { name: 'M3', done: 7, total: 12, wave: 2 }, meter: { status: 'boros', cacheReadPerItem: 2_900_000, totalTokens: 9 } };
  assert.deepEqual(keAngkaFase(dasar as never, 2, 2_040_000), {
    labelProgres: 'Progres M3', progres: '7 / 12', gelombang: '2', bekerja: 3, menunggu: 2, energi: 'boros', rinciEnergi: '2,9 jt per item · ambang 2,04 jt',
  });
  const tanpa = keAngkaFase({ workingFloors: 0, phase: null, meter: { status: 'tanpa_data', cacheReadPerItem: null, totalTokens: 1_500_000 } } as never, 0, 2_040_000);
  assert.deepEqual([tanpa.progres, tanpa.gelombang, tanpa.energi, tanpa.rinciEnergi], ['—', '—', 'none', 'total 1,5 jt token']);
});

test('410 building_hidden berarti keluar ke kota; galat lain tidak', () => {
  assert.equal(gedungHilang(new ApiFailure(410, 'building_hidden', '')), true);
  assert.equal(gedungHilang(new ApiFailure(404, 'not_found', '')), false);
  assert.equal(gedungHilang(new Error('x')), false);
});

test('Hapus dari kota: DELETE; 204 selesai, 410 sudah hilang, 409 run_active dilempar', async (t) => {
  const panggilan: [string, RequestInit][] = [];
  let balas = new Response(null, { status: 204 });
  t.mock.method(globalThis, 'fetch', async (u: string, i: RequestInit) => { panggilan.push([u, i]); return balas; });
  await hapusGedung('a b');
  assert.deepEqual([panggilan[0][0], panggilan[0][1].method, panggilan[0][1].body], ['/api/buildings/a%20b', 'DELETE', '{}']);
  balas = Response.json({ error: { code: 'building_hidden', message: 'x' } }, { status: 410 });
  await hapusGedung('a');
  balas = Response.json({ error: { code: 'run_active', message: 'masih jalan' } }, { status: 409 });
  await assert.rejects(hapusGedung('a'), (e: ApiFailure) => e.code === 'run_active');
});
