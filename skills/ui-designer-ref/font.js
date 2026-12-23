#!/usr/bin/env node
// Font kit: dipilih agent dari fonts/fonts.json, tidak pernah meminta pemilik memasang font.
//   node font.js daftar
//   node font.js salin <folder> "<Family>" ["<Family>" ...]   menyalin TTF + lisensi + menulis fonts.css (untuk papan HTML dan aplikasi)
//   node font.js pasang                                       menyalin semua font ke folder font pengguna, tempat FigCraft membacanya
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const SRC = path.join(__dirname, 'fonts');
const daftar = () => JSON.parse(fs.readFileSync(path.join(SRC, 'fonts.json'), 'utf8'));

function folderPengguna() {
  if (process.platform === 'win32') return path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local'), 'Microsoft', 'Windows', 'Fonts');
  if (process.platform === 'darwin') return path.join(os.homedir(), 'Library', 'Fonts');
  return path.join(process.env.XDG_DATA_HOME || path.join(os.homedir(), '.local', 'share'), 'fonts');
}

// Hanya menambah berkas yang belum ada; berkas pengguna tidak pernah ditimpa atau dihapus.
function pasang() {
  const ke = folderPengguna(), baru = [];
  fs.mkdirSync(ke, { recursive: true });
  for (const f of daftar()) {
    const t = path.join(ke, f.file);
    if (fs.existsSync(t)) continue;
    fs.copyFileSync(path.join(SRC, f.file), t, fs.constants.COPYFILE_EXCL); baru.push(f.family);
  }
  return { folder: ke, baru };
}

function salin(folder, families) {
  const semua = daftar(), pilih = families.map((n) => semua.find((f) => f.family.toLowerCase() === n.toLowerCase()) || n);
  const salah = pilih.filter((f) => typeof f === 'string');
  if (salah.length) throw new Error(`font tidak ada di kit: ${salah.join(', ')}. Lihat: node font.js daftar`);
  fs.mkdirSync(folder, { recursive: true });
  const css = pilih.map((f) => {
    fs.copyFileSync(path.join(SRC, f.file), path.join(folder, f.file));
    const lis = f.file.replace(/(-Regular)?\.ttf$/, ''), asal = fs.readdirSync(path.join(SRC, 'lisensi')).find((x) => x.startsWith(lis + '-'));
    if (asal) fs.copyFileSync(path.join(SRC, 'lisensi', asal), path.join(folder, asal));
    return `@font-face { font-family: "${f.family}"; src: url("./${f.file}") format("truetype"); font-weight: ${f.weight};${f.stretch ? ` font-stretch: ${f.stretch};` : ''} font-display: block; }`;
  }).join('\n') + '\n';
  fs.writeFileSync(path.join(folder, 'fonts.css'), css);
  return path.join(folder, 'fonts.css');
}

module.exports = { daftar, pasang, salin, folderPengguna };
if (require.main === module) {
  const [cmd, ...a] = process.argv.slice(2);
  try {
    if (cmd === 'daftar') for (const f of daftar()) console.log(`${f.family} | ${f.peran} | ${f.karakter} | ${f.sumbu}`);
    else if (cmd === 'salin' && a.length >= 2) console.log('ditulis: ' + salin(a[0], a.slice(1)));
    else if (cmd === 'pasang') { const r = pasang(); console.log(`${r.folder}: ${r.baru.length ? 'ditambah ' + r.baru.join(', ') : 'semua sudah ada'}`); }
    else { console.error('Pemakaian: node font.js daftar | salin <folder> "<Family>" ... | pasang'); process.exit(1); }
  } catch (e) { console.error('GAGAL: ' + e.message); process.exit(1); }
}
