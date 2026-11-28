// Seam: layoutRoom/hitAt (room.ts) dan aturan animasi (anim.ts) dengan atlas-ruangan.json asli.
// Menangkap: penghuni per Floor.residents, tamu di pintu lift, bendera hanya saat menunggu, fasad menurut status,
// hit-test desk/penghuni/tamu/fasad, sibuk hanya saat bekerja, goyang 3 dtk, pose diam saat tanpa animasi.
// Terlewat: penggambaran kanvas (urusan screenshot qa).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import type { Floor } from '../src/contract/index.js';
import { layoutRoom, hitAt, type FloorView } from '../client/src/render/room.js';
import { poseSuffix, flagAngle, hasNewItem, SWAY_MS } from '../client/src/render/anim.js';
import type { AtlasMeta } from '../client/src/render/atlas.js';

const meta = JSON.parse(fs.readFileSync(new URL('../client/public/sprites/atlas-ruangan.json', import.meta.url), 'utf8')) as AtlasMeta;
const frame = (n: string) => { const f = meta.frames[n]; assert.ok(f, `frame ${n}`); return f; };
const floor = (o: Partial<Floor> = {}): Floor => ({ agent: 'fe', label: 'fe', order: 8, status: 'diam', items: [], since: null, residents: [], guests: [], ...o });
const res = (skill: string) => ({ skill, loadCount: 1, lastLoadedAt: '' });
const kinds = (v: FloorView) => layoutRoom(v, frame).map((i) => i.kind);

test('penghuni digambar satu per Floor.residents, tamu di pintu lift', () => {
  const v = { floor: floor({ status: 'bekerja', residents: [res('a'), res('b')], guests: [{ skill: 'g', since: '', callCount: 2 }] }), below: [] };
  const k = kinds(v);
  assert.equal(k.filter((x) => x === 'resident').length, 2);
  assert.equal(k.filter((x) => x === 'guest').length, 1);
});

test('lantai belum bekerja: ruangan tanpa orang', () => {
  const k = kinds({ floor: floor({ status: 'belum_bekerja', residents: [res('a')] }), below: [] });
  assert.ok(!k.includes('resident') && !k.includes('guest'));
});

test('bendera hanya saat menunggu; lampu meja saat bekerja', () => {
  const ids = (s: Floor['status']) => layoutRoom({ floor: floor({ status: s }), below: [] }, frame).map((i) => i.id);
  assert.ok(ids('menunggu').includes('bendera'));
  assert.ok(!ids('bekerja').includes('bendera'));
  assert.ok(ids('bekerja').includes('lampu') && !ids('diam').includes('lampu'));
});

test('fasad lantai lain mengikuti status, maksimal 3 lantai (sisi kiri dan kanan)', () => {
  const below = [floor({ agent: 'a', status: 'gagal' }), floor({ agent: 'b', status: 'bekerja' }), floor({ agent: 'c' }), floor({ agent: 'd' })];
  const f = layoutRoom({ floor: floor(), below }, frame).filter((i) => i.kind === 'fasad');
  assert.equal(f.length, 6);
  assert.deepEqual(f.slice(0, 2).map((i) => i.frame), ['fasad-kiri-merah', 'fasad-kanan-merah']);
  assert.equal(f[2].frame, 'fasad-kiri-kuning');
  assert.equal(f[4].fade, 0.35);
});

test('hit-test: penghuni, tamu, meja lantai, fasad; dekor dan kosong = null', () => {
  const items = layoutRoom({ floor: floor({ status: 'bekerja', residents: [res('skill-x')], guests: [{ skill: 'tamu-y', since: '', callCount: 1 }] }), below: [floor({ agent: 'be' })] }, frame);
  const mid = (kind: string) => { const i = items.find((x) => x.kind === kind)!; return [(i.box.x0 + i.box.x1) / 2, (i.box.y0 + i.box.y1) / 2]; };
  assert.deepEqual(hitAt(items, mid('resident')[0], mid('resident')[1]), { kind: 'resident', id: 'skill-x' });
  assert.deepEqual(hitAt(items, mid('guest')[0], mid('guest')[1]), { kind: 'guest', id: 'tamu-y' });
  const d = items.find((x) => x.kind === 'desk')!;
  assert.equal(hitAt(items, d.x, d.y - 5)?.kind === 'desk' || hitAt(items, d.x, d.y - 5)?.kind === 'resident', true);
  const fas = items.find((x) => x.kind === 'fasad')!;
  assert.deepEqual(hitAt(items, fas.box.x0 + 2, fas.box.y1 - 2), { kind: 'fasad', id: 'be', floor: 'be' });
  assert.equal(hitAt(items, -50, -50), null);
});

test('sibuk 2 frame hanya saat bekerja dan ada animasi', () => {
  assert.deepEqual([0, 200, 400].map((t) => poseSuffix(t, true, true)), ['sibuk-1', 'sibuk-2', 'sibuk-1']);
  assert.equal(poseSuffix(200, false, true), 'diam');
  assert.equal(poseSuffix(200, true, false), 'diam'); // tab tersembunyi / reduced-motion
});

test('bendera goyang tepat 3 detik sejak item baru, diam tanpa animasi', () => {
  assert.notEqual(flagAngle(1000, 1000, true), 0);
  assert.notEqual(flagAngle(1000 + 200, 1000, true), 0);
  assert.equal(flagAngle(1000 + SWAY_MS, 1000, true), 0);
  assert.equal(flagAngle(1500, 1000, false), 0);
  assert.equal(flagAngle(1500, null, true), 0);
});

test('item baru dikenali; pertama kali melihat lantai atau item lama tidak menggoyang', () => {
  assert.equal(hasNewItem(['t1'], ['t1', 't2']), true);
  assert.equal(hasNewItem(['t1'], ['t1']), false);
  assert.equal(hasNewItem(null, ['t1']), false);
  assert.equal(hasNewItem(['t1'], [null]), false);
});
