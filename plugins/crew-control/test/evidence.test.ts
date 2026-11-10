// Seam: scan(projectDir, itemIds) atas fixture test/fixtures/bukti dan proyek sementara.
// Menangkap: bukti ada, hilang (present=false + path), besar (> 5 MB), item tanpa bukti, manifest rusak, path keluar proyek, ekstensi di luar allowlist, id stabil.
// Terlewat: penyajian berkas lewat HTTP (item berikutnya).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, truncateSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { scan, LARGE_BYTES } from '../src/evidence/index.js';

const FIX = path.join(import.meta.dirname, 'fixtures', 'bukti');

test('bukti ada: dua entri hadir dengan ukuran', () => {
  const r = scan(FIX, ['ok']);
  assert.deepEqual(r.map((e) => [e.kind, e.path, e.present]), [['mermaid', 'docs/bukti/ok/alur.mmd', true], ['tests', 'docs/bukti/ok/tes.json', true]]);
  assert.ok(r[0]!.size > 0);
  assert.deepEqual(r.map((e) => e.id), scan(FIX, ['ok']).map((e) => e.id));
});

test('berkas hilang: present=false dan path tetap ada', () => {
  const [e] = scan(FIX, ['hilang']);
  assert.equal(e!.present, false);
  assert.equal(e!.path, 'docs/bukti/hilang/x.png');
});

test('tanpa bukti, manifest rusak, id tak dikenal, id berbahaya: tidak ada hasil', () => {
  assert.deepEqual(scan(FIX, ['tanpa', 'rusak', 'tidak-ada', '..', '../x']), []);
});

test('path keluar proyek dan ekstensi di luar allowlist dibuang', () => {
  assert.deepEqual(scan(FIX, ['keluar', 'ekstensi']), []);
});

test('berkas > 5 MB terbaca ukurannya (pemanggil memutuskan kartu pratinjau)', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'bukti-'));
  mkdirSync(path.join(dir, 'docs/bukti/b'), { recursive: true });
  writeFileSync(path.join(dir, 'docs/bukti/b/v.mp4'), '');
  truncateSync(path.join(dir, 'docs/bukti/b/v.mp4'), LARGE_BYTES + 1);
  writeFileSync(path.join(dir, 'docs/bukti/b/bukti.json'), JSON.stringify({ item: 'b', entries: [{ kind: 'video', path: 'docs/bukti/b/v.mp4', caption: 'Besar.' }] }));
  const [e] = scan(dir, ['b']);
  assert.equal(e!.present, true);
  assert.ok(e!.size > LARGE_BYTES);
});
