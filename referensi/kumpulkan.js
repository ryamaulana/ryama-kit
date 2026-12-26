#!/usr/bin/env node
// Ambil tangkapan layar semua baris di daftar.tsv ke gambar/kumpulan/. Aman diulang: yang sudah ada dilewati.
//   node kumpulkan.js            semua
//   node kumpulkan.js <id> ...   hanya id tertentu
// cara "web" = layar 1440x900. cara "toko" = 2 gambar layar pertama di halaman Google Play.
// cara "juara" = situs pemenang penghargaan: layar pertama dan satu layar setelah digulir.
// Situs yang meminta pemeriksaan "bukan robot" dicatat GAGAL dan dilewati, tidak diakali.
'use strict';
const fs = require('fs'), path = require('path'), { createRequire } = require('module');
const asal = path.dirname(fs.realpathSync(__filename)), keluar = path.join(asal, 'gambar', 'kumpulan'), PARALEL = 4;
let pw; for (const d of [path.join(asal, '..', 'skills', 'ui-craft', 'x.js'), path.join(process.cwd(), 'x.js')]) { try { pw = createRequire(d)('playwright'); break; } catch { /* coba berikutnya */ } }
const pasang = `Jalankan sekali:\n  cd "${path.join(asal, '..', 'skills', 'ui-craft')}"\n  npm install\n  npx playwright install chromium`;
if (!pw) { console.error('Playwright belum terpasang. ' + pasang); process.exit(1); }
const pilih = process.argv.slice(2);
const daftar = fs.readFileSync(process.env.DAFTAR || path.join(asal, 'daftar.tsv'), 'utf8').split(/\r?\n/).filter((l) => l && !l.startsWith('#')).map((l) => { const [id, produk, jenis, wilayah, cara, url] = l.split('\t'); return { id, produk, jenis, wilayah, cara, url }; }).filter((x) => !pilih.length || pilih.includes(x.id));
const TOLAK = /^(reject( all| additional)?( cookies)?|decline( all)?|only necessary|necessary only|essential only|use essential cookies|only essential cookies|tolak( semua)?|deny( all)?|refuse( all)?)$/i;
const ROBOT = /just a moment|verify(ing)? you are (a )?human|security verification|are you a robot|access denied|attention required|unusual traffic|pardon our interruption/i;
const berkas = (x) => (x.cara === 'toko' || x.cara === 'juara' ? [1, 2].map((n) => `${x.id}-${n}.jpg`) : [`${x.id}.jpg`]).map((f) => path.join(keluar, f));
async function web(p, x) {
  await p.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});
  for (const b of await p.locator('button, [role=button], a').filter({ hasText: /reject|decline|deny|necessary|essential|tolak|refuse/i }).all().catch(() => [])) {
    if (TOLAK.test(((await b.innerText({ timeout: 500 }).catch(() => '')) || '').trim())) { await b.click({ timeout: 1500 }).catch(() => {}); break; }
  }
  await p.waitForTimeout(1500);
  const isi = await p.evaluate(() => ({ teks: (document.body.innerText || '').trim().slice(0, 1500), gambar: document.querySelectorAll('canvas,img,svg').length }));
  if (ROBOT.test(await p.title()) || (isi.teks.length < 700 && ROBOT.test(isi.teks))) throw new Error('situs meminta pemeriksaan bukan robot');
  if (isi.teks.length < 40 && isi.gambar < 3) throw new Error('halaman kosong');
  // cara "juara": situs penghargaan punya animasi pembuka, jadi tunggu lebih lama lalu ambil juga satu gambar setelah digulir.
  if (x.cara === 'juara') await p.waitForTimeout(7000);
  await p.screenshot({ path: berkas(x)[0], type: 'jpeg', quality: 82 });
  if (x.cara === 'juara') { await p.mouse.move(720, 450); for (let i = 0; i < 5; i++) { await p.mouse.wheel(0, 320); await p.waitForTimeout(250); } await p.waitForTimeout(1800); await p.screenshot({ path: berkas(x)[1], type: 'jpeg', quality: 82 }); }
}
async function toko(p, x) {
  await p.waitForSelector('img[src*="googleusercontent"]', { timeout: 10000 });
  const src = await p.$$eval('img', (L) => [...new Set(L.filter((e) => /screenshot|gambar/i.test(e.alt || '') && !/ikon|icon/i.test(e.alt || '')).map((e) => e.currentSrc || e.src).filter((s) => /^https?:/.test(s)))].slice(0, 2));
  if (src.length < 2) throw new Error('gambar layar tidak ditemukan');
  for (const [i, s] of src.entries()) {
    // Alamat gambar Play memuat ukuran di belakang tanda "="; minta tinggi 1400 dan format JPEG.
    const r = await p.request.get(s.replace(/=[^/=]*$/, '') + '=h1400-rj', { timeout: 20000 });
    if (!r.ok()) throw new Error('gambar HTTP ' + r.status());
    fs.writeFileSync(berkas(x)[i], await r.body());
  }
}
(async () => {
  fs.mkdirSync(keluar, { recursive: true });
  let b; try { b = await pw.chromium.launch(); } catch (e) { console.error('Browser Playwright belum siap. ' + pasang + '\n' + e.message.split('\n')[0]); process.exit(1); }
  const antre = [...daftar], hasil = []; let n = 0;
  await Promise.all(Array.from({ length: PARALEL }, async () => {
    for (let x; (x = antre.shift());) {
      let s = 'OK';
      if (berkas(x).every((f) => fs.existsSync(f) || fs.existsSync(path.join(keluar, '_tidak-dipakai', path.basename(f))))) s = 'SUDAH ADA';
      else {
        const k = await b.newContext({ viewport: { width: 1440, height: 900 }, locale: x.wilayah === 'id' ? 'id-ID' : 'en-US', timezoneId: 'Asia/Jakarta' });
        try {
          const p = await k.newPage(), r = await p.goto(x.url, { waitUntil: 'domcontentloaded', timeout: 35000 });
          if (r && r.status() >= 400) throw new Error('HTTP ' + r.status());
          await (x.cara === 'toko' ? toko : web)(p, x);
        } catch (e) { s = 'GAGAL: ' + e.message.split('\n')[0].slice(0, 110); }
        await k.close().catch(() => {});
      }
      hasil.push([x.id, s].join('\t')); console.log(`[${++n}/${daftar.length}] ${x.id}: ${s}`);
    }
  }));
  await b.close();
  if (!pilih.length) fs.writeFileSync(path.join(keluar, 'hasil.tsv'), hasil.sort().join('\n') + '\n');
  const gagal = hasil.filter((h) => h.includes('\tGAGAL')).length;
  console.log(`\nSelesai: ${hasil.length - gagal} berhasil, ${gagal} gagal. Gambar: ${fs.readdirSync(keluar).filter((f) => f.endsWith('.jpg')).length}. Folder: ${keluar}`);
})();
