// Seam: createRoom dengan kanvas tiruan yang mencatat urutan gambar, letak (jangkar), dan teks.
// Menangkap: perabot tertimpa (urutan gambar), fasad/jendela di luar dinding, angka bendera meja (F6).
// Terlewat: rupa piksel (urusan screenshot).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import type { Floor } from '../src/contract/index.js';
import { createRoom, type FloorView } from '../client/src/render/room.js';
import type { Atlas, AtlasMeta } from '../client/src/render/atlas.js';

const meta = JSON.parse(fs.readFileSync(new URL('../client/public/sprites/atlas-ruangan.json', import.meta.url), 'utf8')) as AtlasMeta;
const atlas: Atlas<CanvasImageSource> = { meta, image: {} as CanvasImageSource, frame: (n) => { const f = meta.frames[n]; assert.ok(f, `frame ${n}`); return f; } };

type Gambar = { frame: string; x: number; y: number; x0: number; x1: number };
function gambar(v: FloorView) {
  const log: Gambar[] = [], teks: string[] = [];
  let tx = 0, ty = 0;
  const ctx = new Proxy({
    translate: (x: number, y: number) => { tx += x; ty += y; },
    restore: () => { tx = 0; ty = 0; },
    fillText: (s: string) => { teks.push(s); },
    drawImage: (_: unknown, sx: number, sy: number, w: number, _h: number, dx: number, dy: number) => {
      const [frame, f] = Object.entries(meta.frames).find(([, f]) => f.x === sx && f.y === sy)!;
      log.push({ frame, x: tx + dx + (f.ancora?.x ?? 0), y: ty + dy + (f.ancora?.y ?? 0), x0: tx + dx, x1: tx + dx + w });
    },
  } as Record<string, unknown>, { get: (o, k: string) => o[k] ?? (() => {}), set: () => true });
  const canvas = { width: 1020, height: 1000, getContext: () => ctx, addEventListener() {}, removeEventListener() {} } as unknown as HTMLCanvasElement;
  const antre: ((t: number) => void)[] = [];
  const room = createRoom(canvas, atlas, { hidden: () => false, reduced: () => true, raf: (cb) => antre.push(cb), caf: () => {}, watch: () => () => {} }, () => 0);
  room.setFloor(v);
  antre.shift()!(0);
  room.destroy();
  return { log, teks };
}

const floor = (o: Partial<Floor> = {}): Floor => ({ agent: 'fe', label: 'fe', order: 8, status: 'diam', items: [], since: null, residents: [], guests: [], ...o });
const res = (skill: string) => ({ skill, loadCount: 1, lastLoadedAt: '' });
const penuh = floor({ status: 'menunggu', residents: ['a', 'b', 'c', 'd', 'e'].map(res) });

test('monitor, lampu, dan bendera digambar di atas meja lantai (tidak tertutup)', () => {
  const { log } = gambar({ floor: penuh, below: [] });
  const urut = (n: string) => log.findIndex((g) => g.frame === n);
  const meja = urut('meja-lantai'), m = log[meja];
  const diMeja = log.map((g, i) => ({ g, i })).filter(({ g }) => g.frame === 'monitor' && Math.abs(g.x - m.x) < 60 && g.y < m.y && g.y > m.y - 60);
  assert.equal(diMeja.length, 2, 'dua monitor di meja lantai');
  for (const { i } of diMeja) assert.ok(i > meja, 'monitor sesudah meja');
  assert.ok(urut('lampu-meja') > meja && urut('bendera-meja') > meja);
});

test('tiap penghuni duduk di belakang meja bermonitor: urutan penghuni, meja, monitor', () => {
  const { log } = gambar({ floor: penuh, below: [] });
  for (const n of [1, 2, 3]) {
    const i = log.findIndex((g) => g.frame === `penghuni-${n}-diam`), r = log[i];
    const dekat = (frame: string) => log.findIndex((g) => g.frame === frame && Math.abs(g.x - r.x) < 20 && Math.abs(g.y - r.y) <= 60);
    const meja = dekat('meja-kecil'), monitor = dekat('monitor');
    assert.ok(meja > i, `meja penghuni ${n} di depan orangnya`);
    assert.ok(monitor > meja, `monitor penghuni ${n} di atas mejanya`);
  }
});

test('fasad menutup sisi depan ruangan: kiri lalu kanan bersambung di pojok depan, di bawah pelat', () => {
  const { log } = gambar({ floor: floor(), below: [floor({ agent: 'be' })] });
  const satu = (n: string) => { const g = log.find((x) => x.frame === n); assert.ok(g, n); return g!; };
  const ki = satu('fasad-kiri-mati'), ka = satu('fasad-kanan-mati');
  assert.equal(ki.x0, 270);
  assert.equal(ka.x0, ki.x1);
  assert.ok(ka.x1 <= 995, `fasad kanan keluar ruangan: ${ka.x1}`);
  assert.equal(satu('pelat-kiri').y + 25, ki.y);
  assert.equal(satu('pelat-kanan').y + 25, ka.y);
});

test('jendela seluruhnya menempel di dinding kiri', () => {
  const j = gambar({ floor: floor(), below: [] }).log.find((x) => x.frame === 'jendela-laut')!;
  assert.ok(j.x0 >= 270 && j.x1 <= 670, `jendela ${j.x0}..${j.x1}`);
});

test('F6: bendera meja menulis jumlah hal menunggu, bukan jumlah item lantai', () => {
  const lantai = floor({ status: 'menunggu', items: [] });
  assert.deepEqual(gambar({ floor: lantai, below: [], menunggu: 1 }).teks, ['1']);
  assert.deepEqual(gambar({ floor: { ...lantai, items: ['a', 'b', 'c'] }, below: [], menunggu: 2 }).teks, ['2']);
  const kosong = gambar({ floor: lantai, below: [], menunggu: 0 }); // daftar belum termuat: jangan menulis "0"
  assert.deepEqual(kosong.teks, []);
});

test('hal menunggu memunculkan bendera walau status lantai belum menunggu', () => {
  const r = gambar({ floor: floor({ status: 'bekerja' }), below: [], menunggu: 1 });
  assert.ok(r.log.some((g) => g.frame === 'bendera-meja'));
});
