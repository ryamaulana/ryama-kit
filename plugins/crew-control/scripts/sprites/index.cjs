// npm run sprites: menggambar daratan kota diam + atlas gedung dari docs/design-tokens.css
// ke client/public/sprites/. Warna hanya dari token; keluaran deterministik.
'use strict';
const fs = require('fs');
const path = require('path');
const { muat } = require('./palet.cjs');
const kota = require('./kota.cjs');
const ruangan = require('./ruangan.cjs');

const root = path.resolve(__dirname, '..', '..');
const tokens = process.argv[2] || path.join(root, 'docs', 'design-tokens.css');
const outDir = process.argv[3] || path.join(root, 'client', 'public', 'sprites');
fs.mkdirSync(outDir, { recursive: true });

// Palet terpisah: peran warna atlas hanya berisi token yang dipakai atlas.
const dasar = kota(muat(tokens)).buildDasar();
const atlas = kota(muat(tokens)).buildAtlas();

fs.writeFileSync(path.join(outDir, 'kota-dasar-2x.png'), dasar.png);
fs.writeFileSync(path.join(outDir, 'kota-peta.json'), JSON.stringify(dasar.peta, null, 1) + '\n');
fs.writeFileSync(path.join(outDir, 'atlas-2x.png'), atlas.png);
const dalam = ruangan(muat(tokens)).buildAtlas();
fs.writeFileSync(path.join(outDir, 'atlas-5x.png'), dalam.png);
fs.writeFileSync(path.join(outDir, 'atlas-ruangan.json'), JSON.stringify(dalam.json, null, 1) + '\n');
fs.writeFileSync(path.join(outDir, 'atlas.json'), JSON.stringify(atlas.json, null, 1) + '\n');

if (dasar.peta.petak.length !== 64) throw new Error('petak harus 64, dapat ' + dasar.peta.petak.length);
if (dasar.kosong) throw new Error('daratan punya piksel kosong: ' + dasar.kosong);
console.log(`sprites: daratan ${dasar.peta.daratan.w}x${dasar.peta.daratan.h}, petak ${dasar.peta.petak.length}, atlas ${atlas.ukuran.join('x')} (${atlas.jumlahFrame} frame, ${atlas.json.peran.warna.length} peran, kembar ${atlas.json.peran.kembar.length}); ruangan ${dalam.ukuran.join('x')} (${dalam.jumlahFrame} frame, kembar ${dalam.json.peran.kembar.length})`);
