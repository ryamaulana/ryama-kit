// Logika murni Kota: pemetaan City -> layar, simpanan kamera (F10), peta kecil, posisi papan, perbesaran.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { keAngka, keGedungKota } from '../client/src/app/hooks/useCity.js';
import { dataPeta, kameraAwal, kameraDariPeta, perbesaran, posisiLapisan } from '../client/src/app/hooks/useCamera.js';
import { gudangPeramban, pulihKamera, simpanKamera, type Gudang } from '../client/src/app/lib/kamera-simpan.js';
import type { CityMap, Placed } from '../client/src/render/layout.js';

const memori = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }; };
const gudang = (): Gudang => ({ sesi: memori(), lokal: memori() });
const cam = { x: 10, y: 20, zoom: 4 };

const b = (o: Record<string, unknown> = {}) => ({
  id: 'a', displayName: 'Toko', kind: 'fullstack', light: 'diam', waiting: 0, oldestWaitingAt: null, failed: false, gap: false,
  workingFloors: 0, meter: { status: 'normal' }, ...o,
}) as never;

test('gedung: status, lobi, lampu mati, menunggu dengan umur, meter tanpa data', () => {
  const sekarang = Date.parse('2026-01-01T00:12:00Z');
  assert.equal(keGedungKota(b({ light: 'aktif', workingFloors: 3 })).status, 'aktif · 3 bekerja');
  assert.equal(keGedungKota(b({ kind: 'lobi' })).status, 'diam · lobi saja');
  const mati = keGedungKota(b({ light: 'mati' }));
  assert.deepEqual([mati.status, mati.lampuMati], ['lampu mati', true]);
  const w = keGedungKota(b({ waiting: 2, oldestWaitingAt: '2026-01-01T00:00:00Z', failed: true, gap: true, meter: { status: 'tanpa_data' } }), sekarang);
  assert.deepEqual([w.menunggu, w.umur, w.gagal, w.bolong, w.energi], [2, '12 mnt', true, true, 'none']);
});

test('angka: total dari daftar, terlama, nama gedung boros hanya bila satu', () => {
  const kota = (boros: number, meterB = 'normal') => ({
    totals: { waiting: 3, oldestWaitingAt: '2026-01-01T00:00:00Z', working: 1, wasteful: boros, queued: 2, expired: 0 },
    buildings: [b({ displayName: 'A', meter: { status: 'boros' } }), b({ id: 'b', displayName: 'B', meter: { status: meterB } })],
  }) as never;
  const a = keAngka(kota(1), Date.parse('2026-01-01T00:12:00Z'));
  assert.deepEqual([a.menunggu, a.terlama, a.bekerja, a.total, a.borosNama, a.antre], [3, '12 mnt', 1, 2, 'A', 2]);
  assert.equal(keAngka(kota(2, 'boros')).borosNama, undefined);
});

test('kamera: kunjungan ini (dengan fokus) menang atas terakhir di perangkat', () => {
  const g = gudang();
  assert.equal(pulihKamera(g), null);
  g.lokal.setItem('cc.kamera', JSON.stringify({ kamera: { x: 1, y: 2, zoom: 2 }, fokus: null }));
  assert.deepEqual(pulihKamera(g), { kamera: { x: 1, y: 2, zoom: 2 }, fokus: null });
  simpanKamera(g, cam, 'gedung-1');
  assert.deepEqual(pulihKamera(g), { kamera: cam, fokus: 'gedung-1' });
  assert.deepEqual(pulihKamera({ sesi: memori(), lokal: g.lokal }), { kamera: cam, fokus: null }); // kunjungan baru: hanya posisi terakhir
});

test('kamera: simpanan rusak diabaikan; penyimpanan yang melempar tidak menjatuhkan', () => {
  const g = gudang();
  g.sesi.setItem('cc.kamera', '{bukan json');
  g.lokal.setItem('cc.kamera', JSON.stringify({ kamera: { x: 'a', y: 1, zoom: 2 } }));
  assert.equal(pulihKamera(g), null);
  const rusak = { getItem: () => { throw new Error('diblokir'); }, setItem: () => { throw new Error('penuh'); } };
  assert.doesNotThrow(() => simpanKamera({ sesi: rusak, lokal: rusak }, cam));
  assert.equal(pulihKamera({ sesi: rusak, lokal: rusak }), null);
  assert.equal(pulihKamera(null), null);
  assert.equal(gudangPeramban(), null); // tanpa window
});

const peta = {
  skala: 2, daratan: { w: 4000, h: 2640 }, ubin: { w: 64, h: 32 }, asal: { x: 1940, y: 904 },
  petakKecil: { sumber: { x: 800, y: 340, w: 3144, h: 1920 }, bagi: 12 }, petak: [],
  layarAwal: { x: 1280, y: 760, w: 1440, h: 960 },
} as CityMap;
const view = { w: 1440, h: 960 };

test('perbesaran: zoom atlas 2..4 tampil 1x..2x', () => {
  assert.deepEqual(perbesaran({ x: 0, y: 0, zoom: 2 }), { nilai: 1, min: 1, maks: 2 });
  assert.equal(perbesaran({ x: 0, y: 0, zoom: 4 }).nilai, 2);
});

test('peta kecil: kotak layar dalam pecahan, penanda butuh kamu termasuk di luar layar, klik memindahkan kamera', () => {
  const awal = kameraAwal(peta);
  assert.equal(awal.zoom, 2);
  const placed = [{ id: 'jauh', waiting: true, petak: { gedung: { x: 3800, y: 2400 } } }, { id: 'diam', waiting: false, petak: { gedung: { x: 0, y: 0 } } }] as unknown as Placed[];
  const d = dataPeta(peta, awal, view, placed, (id) => `N-${id}`);
  assert.ok(d.lihat.w > 0 && d.lihat.w < 1 && d.lihat.h > 0 && d.lihat.h < 1);
  assert.deepEqual(d.tanda.map((t) => [t.id, t.nama]), [['jauh', 'N-jauh']]);
  assert.ok(d.tanda[0].x > 0 && d.tanda[0].x <= 1.5);
  const pindah = kameraDariPeta(peta, 0.5, 0.5, awal, view);
  assert.equal(pindah.zoom, awal.zoom);
});

test('posisi lapisan: papan di bawah sudut depan petak, bendera di atas kain; di luar layar = tanpa posisi', () => {
  const p = { id: 'a', petak: { gedung: { x: 1940, y: 904 }, depan: { x: 1940, y: 1000 } }, flag: { kain: { x: 1940, y: 700, w: 20, h: 20 }, count: 2 } } as unknown as Placed;
  const c = { x: 0, y: 0, zoom: 2 }; // pusat dunia = asal peta; sudut depan petak 96 px di bawah tengah layar
  const l = posisiLapisan(p, peta, c, view);
  assert.deepEqual(l.papan, { x: 720 - 76, y: 480 + 96 + 16 });
  assert.ok(l.bendera && l.bendera.y < l.papan!.y);
  const jauh = posisiLapisan(p, peta, { x: 9999, y: 9999, zoom: 2 }, view);
  assert.deepEqual(jauh, { papan: undefined, bendera: undefined });
  assert.equal(posisiLapisan({ ...p, flag: null } as Placed, peta, c, view).bendera, undefined);
});
