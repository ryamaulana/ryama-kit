#!/usr/bin/env node
// Ikon kit (Phosphor 2.1.1, MIT): satu keluarga, empat bobot, jalan tanpa internet.
//   node ikon.js cari <kata Inggris> [kata ...]                     nama ikon yang cocok
//   node ikon.js pasang <berkas.js> <bobot> <nama> [nama ...]        sprite untuk papan HTML: <script src="ikon.js"></script> lalu <svg class="ikon"><use href="#nama"/></svg>
//   node ikon.js svg <folder> <bobot> <nama> [nama ...]              berkas SVG terpisah (FigCraft, aplikasi)
// bobot: regular | bold | fill | duotone. Dua bobot boleh dipasang ke berkas berbeda; bobot selain regular memakai id "nama-bobot".
'use strict';
const fs = require('fs'), path = require('path');
const D = path.join(__dirname, 'ikon'), J = (f) => JSON.parse(fs.readFileSync(path.join(D, f + '.json'), 'utf8'));
const [cmd, a, bobot, ...nama] = process.argv.slice(2);
const keluar = (m) => { console.error(m); process.exit(1); };
if (cmd === 'cari' && a) {
  const t = J('tag');
  for (const q of [a, bobot, ...nama].filter(Boolean)) {
    const s = q.toLowerCase(), skor = (n) => n === s ? 3 : n.split('-').includes(s) ? 2 : t[n].split(' ').includes(s) ? 1 : 0;
    console.log(`${q}: ` + (Object.keys(t).map((n) => [skor(n), n]).filter((x) => x[0]).sort((x, y) => y[0] - x[0] || x[1].length - y[1].length).slice(0, 10).map((x) => x[1]).join(', ') || '(tidak ada)'));
  }
} else if ((cmd === 'pasang' || cmd === 'svg') && nama.length) {
  if (!['regular', 'bold', 'fill', 'duotone'].includes(bobot)) keluar('bobot harus regular | bold | fill | duotone');
  const o = J(bobot), salah = nama.filter((n) => !o[n]);
  if (salah.length) keluar(`GAGAL: ikon tidak ada: ${salah.join(', ')}. Cari dengan: node ikon.js cari <kata>`);
  const id = (n) => bobot === 'regular' ? n : `${n}-${bobot}`;
  if (cmd === 'svg') { fs.mkdirSync(a, { recursive: true }); for (const n of nama) fs.writeFileSync(path.join(a, id(n) + '.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" fill="currentColor">${o[n]}</svg>\n`); }
  else {
    const isi = nama.map((n) => `<symbol id="${id(n)}" viewBox="0 0 256 256">${o[n]}</symbol>`).join('');
    fs.mkdirSync(path.dirname(path.resolve(a)), { recursive: true });
    fs.writeFileSync(a, `document.addEventListener('DOMContentLoaded',()=>{const d=document.createElement('div');d.hidden=true;d.innerHTML=${JSON.stringify(`<svg xmlns="http://www.w3.org/2000/svg">${isi}</svg>`)};document.body.prepend(d)});\n`);
  }
  console.log(`ditulis: ${a} (${nama.map(id).join(', ')})`);
} else keluar('Pemakaian: node ikon.js cari <kata> | pasang <berkas.js> <bobot> <nama...> | svg <folder> <bobot> <nama...>');
