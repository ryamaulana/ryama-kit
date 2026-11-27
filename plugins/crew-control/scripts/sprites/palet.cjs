// Palet sprite: membaca token dari docs/design-tokens.css (satu-satunya sumber warna) dan
// mencatat peran tiap warna yang dipakai (peran = nama token), supaya atlas bisa menyimpan peran, bukan warna jadi.
'use strict';
const fs = require('fs');

function muat(file) {
  const css = fs.readFileSync(file, 'utf8');
  const T = {}, N = {};
  for (const m of css.matchAll(/--([\w-]+):\s*(#[0-9A-Fa-f]{6})/g)) T[m[1]] = m[2].toUpperCase();
  for (const m of css.matchAll(/--([\w-]+):\s*([\d.]+)\s*;/g)) N[m[1]] = +m[2];
  const dipakai = new Map(); // peran -> hex (hanya yang dipanggil lewat C)
  const rgb = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const hex = (r, g, b) => '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('').toUpperCase();
  const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); return hex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); };
  const C = (n) => { if (!T[n]) throw new Error('token hilang: --' + n); dipakai.set(n, T[n]); return T[n]; };
  const NUM = (n) => { if (N[n] === undefined) throw new Error('token hilang: --' + n); return N[n]; };
  const HAZE = C('scenery-haze'), PM = NUM('scenery-mix');
  const Pc = (c) => mix(c, HAZE, PM);   // pudar: pemandangan (campur ke --scenery-haze)
  const P = (n) => Pc(C(n));
  return { C, NUM, P, Pc, mix, rgb, hex, dipakai };
}

module.exports = { muat };
