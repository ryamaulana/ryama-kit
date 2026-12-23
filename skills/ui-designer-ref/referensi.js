#!/usr/bin/env node
// Ambil layar asli dari halaman bantuan/toko aplikasi sekali jalan: gambar terbesar di halaman + satu tangkapan halaman.
//   node referensi.js <folder> <url> [url ...]   (maks 6 URL, maks 4 gambar per halaman)
// Hanya bahan belajar untuk desainer; jangan dipakai di produk.
'use strict';
const fs = require('fs'), path = require('path'), { createRequire } = require('module');
const [folder, ...urls] = process.argv.slice(2);
if (!folder || !urls.length || urls.length > 6 || urls.some((u) => !/^https?:\/\//.test(u))) { console.error('Pemakaian: node referensi.js <folder> <https://...> (maks 6 URL)'); process.exit(1); }
let pw; for (const d of [path.join(__dirname, '..', 'ui-craft', 'x.js'), path.join(process.cwd(), 'x.js')]) { try { pw = createRequire(d)('playwright'); break; } catch { /* coba berikutnya */ } }
if (!pw) { console.error(`PLAYWRIGHT TIDAK DITEMUKAN. Pemilik perlu menjalankan sekali:\n  cd "${path.join(__dirname, '..', 'ui-craft')}" && npm install && npx playwright install chromium`); process.exit(1); }
(async () => {
  fs.mkdirSync(folder, { recursive: true });
  const b = await pw.chromium.launch(), sumber = [];
  for (const u of urls) {
    const nama = u.replace(/^https?:\/\/(www\.)?/, '').replace(/[^\w.-]+/g, '-').slice(0, 60).replace(/-+$/, '');
    const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
    try {
      const r = await p.goto(u, { waitUntil: 'load', timeout: 30000 });
      if (r && r.status() >= 400) throw new Error('HTTP ' + r.status());
      // Gulir pelan supaya gambar lazy termuat.
      await p.evaluate(async () => { for (let y = 0; y < Math.min(document.body.scrollHeight, 12000); y += 700) { scrollTo(0, y); await new Promise((s) => setTimeout(s, 120)); } scrollTo(0, 0); });
      const g = await p.$$eval('img', (L) => L.map((e, i) => ({ i, w: e.naturalWidth, h: e.naturalHeight, r: e.getBoundingClientRect().width })).filter((x) => x.w >= 300 && x.h >= 300 && x.r >= 120).sort((x, y) => y.w * y.h - x.w * x.h).slice(0, 4).map((x) => x.i));
      const el = await p.$$('img'); let n = 0;
      for (const i of g) { try { const f = path.join(folder, `${nama}-${++n}.png`); await el[i].screenshot({ path: f, timeout: 5000 }); console.log('gambar ' + f); } catch { n--; } }
      if (!n) { const f = path.join(folder, nama + '-halaman.png'); await p.screenshot({ path: f }); console.log('halaman ' + f + ' (tidak ada gambar layar; kemungkinan bukan referensi yang sah)'); }
      sumber.push(`- ${nama}: ${u}`);
    } catch (e) { console.log(`GAGAL ${u}: ${e.message.split('\n')[0]}`); }
    await p.close();
  }
  await b.close();
  if (sumber.length) fs.appendFileSync(path.join(folder, 'SUMBER.md'), sumber.join('\n') + '\n'); else process.exitCode = 2;
})().catch((e) => { console.error('GAGAL: ' + e.message); process.exit(1); });
