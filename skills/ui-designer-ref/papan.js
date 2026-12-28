#!/usr/bin/env node
// Ekspor papan identitas sekali jalan (satu panggilan, bukan satu screenshot per layar).
//   node papan.js ekspor <docs/mockups/arah-x> <docs/desain/ekspor/arah-x>
//     papan.html, momen.html, kerja.html -> PNG untuk pemilik + versi "polos" (elemen [data-merek] disembunyikan) di <arah-x>/uji/
//   node papan.js banding <docs/mockups> <keluaran.png>
//     kerja.html arah-a|b|c berdampingan, tanpa warna dan tanpa merek: kalau terlihat sama, bedanya cuma warna.
// Lebar halaman dari <meta name="papan-ukuran" content="1440x900">; bawaan 1440x900.
'use strict';
const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url'), { createRequire } = require('module');
function playwright() {
  for (const d of [path.join(__dirname, '..', 'ui-craft', 'x.js'), path.join(process.cwd(), 'x.js')]) { try { return createRequire(d)('playwright'); } catch { /* coba berikutnya */ } }
  console.error(`PLAYWRIGHT TIDAK DITEMUKAN. Pemilik perlu menjalankan sekali:\n  cd "${path.join(__dirname, '..', 'ui-craft')}" && npm install && npx playwright install chromium`); process.exit(1);
}
const POLOS = '[data-merek]{visibility:hidden!important}', ABU = 'html{filter:grayscale(1)!important}';
// Ukuran kasar untuk "polos atau matang" (lihat matang.md). Lulus di sini bukan bukti bagus; gagal di sini hampir pasti terlihat belum jadi.
function matang(jenis) {
  const m = [], L = [...document.querySelectorAll('body *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; });
  const teks = L.filter((e) => !e.closest('svg') && [...e.childNodes].some((x) => x.nodeType === 3 && x.data.trim())), S = teks.map((e) => getComputedStyle(e));
  const uk = [...new Set(S.map((c) => parseFloat(c.fontSize)))].sort((x, y) => x - y);
  if (uk[0] < 12) m.push(`teks ${uk[0]}px, minimal 12px`);
  if (uk.length > 7) m.push(`${uk.length} ukuran huruf (${uk.join(', ')}), maksimal 7`);
  const isi = document.body.innerText, ph = isi.match(/\[(LOGO|IKON|ICON|FOTO|GAMBAR|isi:|NEED)[^\]]*\]/i);
  if (ph) m.push(`masih ada placeholder "${ph[0]}"`);
  // Aset jadi, bukan buatan AI: gambar besar tanpa sumber dianggap digambar sendiri.
  const liar = L.filter((e) => /^(svg|canvas|img)$/i.test(e.tagName) && Math.max(e.getBoundingClientRect().width, e.getBoundingClientRect().height) > 96 && !e.closest('[data-sumber],[data-merek],[data-grafik]')).length;
  if (liar) m.push(`${liar} gambar besar tanpa data-sumber; pakai aset jadi (GALERI.md), jangan digambar sendiri. Grafik data: beri data-grafik`);
  if (jenis === 'kerja') {
    const nav = [...document.querySelectorAll('nav a, nav button')]; if (nav.length && nav.some((e) => !e.querySelector('svg,img'))) m.push('menu navigasi tanpa ikon');
    const kartu = L.filter((e) => { const c = getComputedStyle(e), r = e.getBoundingClientRect(); return r.width > 200 && r.height > 48 && parseFloat(c.borderTopLeftRadius) >= 6 && (parseFloat(c.borderTopWidth) > 0 || c.boxShadow !== 'none'); });
    const x = [...new Set(kartu.map((e) => Math.round(e.getBoundingClientRect().left)))].sort((p, q) => p - q);
    for (let i = 1; i < x.length; i++) if (x[i] - x[i - 1] <= 5) { m.push(`tepi kiri kartu meleset ${x[i] - x[i - 1]}px (${x[i - 1]} dan ${x[i]})`); break; }
  }
  return m;
}
async function buka(b, file) {
  const m = /papan-ukuran"\s+content="(\d+)x(\d+)"/.exec(fs.readFileSync(file, 'utf8'));
  const p = await b.newPage({ viewport: { width: m ? +m[1] : 1440, height: m ? +m[2] : 900 } });
  const gagal = []; p.on('requestfailed', (r) => gagal.push(r.url())); p.on('pageerror', (e) => gagal.push(e.message));
  await p.goto(pathToFileURL(path.resolve(file)).href); await p.evaluate(() => document.fonts.ready);
  // Font yang diminta CSS tetapi tidak termuat = desain dinilai dengan huruf yang salah.
  const f = await p.evaluate(() => [...document.fonts].filter((x) => x.status === 'error').map((x) => x.family));
  const sistem = await p.evaluate(() => { const ada = new Set([...document.fonts].map((x) => x.family.replace(/["']/g, ''))), s = new Set();
    for (const e of document.querySelectorAll('body *')) if ([...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim())) { const k = getComputedStyle(e).fontFamily.split(',')[0].replace(/["']/g, '').trim(); if (!ada.has(k)) s.add(k); } return [...s]; });
  const lebar = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  if (gagal.length) console.log(`TEMUAN ${path.basename(file)}: gagal dimuat ${gagal.join(', ')}`);
  if (f.length || sistem.length) console.log(`TEMUAN ${path.basename(file)}: font bukan dari kit/gagal: ${[...f, ...sistem].join(', ')}`);
  if (lebar > 1) console.log(`TEMUAN ${path.basename(file)}: isi melebar ${lebar}px keluar layar`);
  return p;
}
(async () => {
  const [cmd, dari, ke] = process.argv.slice(2);
  if (!['ekspor', 'banding'].includes(cmd) || !dari || !ke) { console.error('Pemakaian: node papan.js ekspor <folder arah> <folder ekspor> | banding <docs/mockups> <keluaran.png>'); process.exit(1); }
  const b = await playwright().chromium.launch();
  try {
    if (cmd === 'ekspor') {
      const uji = path.join(dari, 'uji'); fs.mkdirSync(ke, { recursive: true }); fs.mkdirSync(uji, { recursive: true });
      for (const n of ['papan', 'momen', 'kerja', ...(fs.existsSync(path.join(dari, 'depan.html')) ? ['depan'] : [])]) {
        const f = path.join(dari, n + '.html');
        if (!fs.existsSync(f)) { console.log(`TEMUAN: ${n}.html belum ada`); process.exitCode = 2; continue; }
        const p = await buka(b, f);
        await p.screenshot({ path: path.join(ke, n + '.png'), fullPage: true }); console.log('ekspor ' + path.join(ke, n + '.png'));
        if (n !== 'papan') { await p.addStyleTag({ content: POLOS }); await p.screenshot({ path: path.join(uji, n + '-polos.png') }); }
        if (n !== 'papan' && n !== 'depan') for (const m of await p.evaluate(matang, n)) console.log(`TEMUAN ${n}.html: ${m}`);
        // Kanvas 1440x900 bukan layar yang umum: cek di area yang benar-benar terlihat (lihat ukuran.md).
        if (n === 'kerja') for (const [w, h] of [[1366, 650], [1920, 950]]) {
          await p.setViewportSize({ width: w, height: h });
          const c = await p.evaluate(() => { scrollTo(0, 0); const a = document.querySelector('[data-aksi-utama]'), r = a && a.getBoundingClientRect(); return { luber: document.documentElement.scrollWidth - innerWidth, ada: !!a, terlihat: !!r && r.width > 0 && r.top >= 0 && r.bottom <= innerHeight && r.right <= innerWidth }; });
          if (c.luber > 1) console.log(`TEMUAN kerja.html di ${w}x${h}: melebar ${c.luber}px`);
          if (w === 1366 && !c.ada) console.log('TEMUAN kerja.html: tombol utama belum diberi data-aksi-utama');
          else if (w === 1366 && !c.terlihat) console.log('TEMUAN kerja.html di 1366x650: aksi utama tidak terlihat tanpa menggulir');
          await p.screenshot({ path: path.join(uji, `kerja-${w}.png`) });
        }
        await p.close();
        // Versi HP ikut diekspor setiap kali, supaya folder ekspor tidak menyimpan gambar HP yang sudah lama.
        if (n !== 'papan') {
          const h = await buka(b, f); await h.setViewportSize({ width: 375, height: 812 }); await h.waitForTimeout(200);
          const lebih = await h.evaluate(() => document.documentElement.scrollWidth - innerWidth);
          if (lebih > 1) console.log(`TEMUAN ${n}.html di 375: melebar ${lebih}px`);
          const tinggi = await h.evaluate(() => document.documentElement.scrollHeight); if (tinggi > 812) { await h.setViewportSize({ width: 375, height: tinggi }); await h.waitForTimeout(200); } // menu bawah menempel di akhir, bukan di tengah gambar
          await h.screenshot({ path: path.join(ke, n + '-375.png'), fullPage: true }); console.log('ekspor ' + path.join(ke, n + '-375.png')); await h.close();
        }
      }
    } else {
      const ada = ['a', 'b', 'c'].map((x) => path.join(dari, 'arah-' + x, 'kerja.html')).filter((f) => fs.existsSync(f)), img = [];
      if (ada.length < 2) throw new Error('butuh minimal dua arah dengan kerja.html');
      for (const f of ada) { const p = await buka(b, f); await p.addStyleTag({ content: POLOS + ABU }); img.push((await p.screenshot()).toString('base64')); await p.close(); }
      const p = await b.newPage({ viewport: { width: 640 * img.length, height: 460 } });
      await p.setContent(`<body style="margin:0;display:flex;gap:12px;background:#fff">${img.map((x) => `<img style="flex:1;min-width:0;align-self:flex-start;border:1px solid #999" src="data:image/png;base64,${x}">`).join('')}</body>`);
      fs.mkdirSync(path.dirname(path.resolve(ke)), { recursive: true }); await p.screenshot({ path: ke, fullPage: true }); console.log('ekspor ' + ke);
    }
  } finally { await b.close(); }
})().catch((e) => { console.error('GAGAL: ' + e.message); process.exit(1); });
