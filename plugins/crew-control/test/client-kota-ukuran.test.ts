// Regresi ukuran kanvas Kota (F1, F10): CSS asli di-layout oleh Chrome/Edge headless, struktur DOM = KotaScreen + KanvasKota.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const peramban = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome', '/usr/bin/chromium',
].find((p): p is string => !!p && existsSync(p));

const css = ['tokens', 'base', 'parts', 'parts-khusus', 'pixel']
  .map((n) => `client/src/ui/styles/${n}.css`)
  .concat('client/src/ui/screens/Kota/kota.css')
  .map((f) => readFileSync(f, 'utf8').replace(/@import[^;]+;/g, ''))
  .join('\n');

// Ukur meniru KanvasKota: buffer kanvas = ukuran CSS-nya, diulang (ResizeObserver) agar umpan balik ukuran ikut terlihat.
const layar = `<!doctype html><style>${css}</style><div class="kota">
<main class="kota__kanvas"><div class="kota__slot"><div><canvas></canvas></div></div></main>
<div class="kota__hp"><section class="pita"><div><canvas></canvas></div></section></div></div>`;
const induk = (w: number, wadah: string) => `<!doctype html><body style="margin:0"><iframe style="width:${w}px;height:1024px;border:0"></iframe><pre></pre><script>
const f = document.querySelector('iframe');
f.onload = () => {
  const d = f.contentDocument, c = d.querySelector('${wadah} canvas'), s = d.querySelector('${wadah}');
  if (!c) return;
  for (let i = 0; i < 3; i++) { const r = c.getBoundingClientRect(); c.width = Math.round(r.width); c.height = Math.round(r.height); }
  const r = c.getBoundingClientRect();
  document.querySelector('pre').textContent = 'HASIL' + JSON.stringify({ kanvas: [r.width, r.height], wadah: [s.clientWidth, s.clientHeight] }) + 'HASIL';
};
f.srcdoc = ${JSON.stringify(layar).replace(/</g, '\\u003c')};
</script>`;

function ukur(w: number, wadah: string): { kanvas: number[]; wadah: number[] } {
  const dir = mkdtempSync(join(tmpdir(), 'kota-ukuran-'));
  try {
    const berkas = join(dir, 'u.html');
    writeFileSync(berkas, induk(w, wadah));
    const dom = execFileSync(peramban!, ['--headless=new', '--disable-gpu', '--no-first-run', `--user-data-dir=${join(dir, 'profil')}`,
      '--window-size=1600,1100', '--virtual-time-budget=3000', '--dump-dom', pathToFileURL(berkas).href], { encoding: 'utf8', timeout: 60_000, stdio: ['ignore', 'pipe', 'ignore'] });
    const m = /HASIL(\{.*?\})HASIL/.exec(dom);
    assert.ok(m, 'hasil ukur tidak ada di DOM');
    return JSON.parse(m[1]!);
  } finally {
    try { rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* profil masih dikunci peramban */ }
  }
}

const lewati = peramban ? false : 'Chrome/Edge tidak ditemukan (set CHROME_PATH)';

test('1440: kanvas laptop mengisi slot kanvas', { skip: lewati }, () => {
  const u = ukur(1440, '.kota__slot');
  assert.equal(u.wadah[0], 1440);
  assert.ok(u.wadah[1]! > 150);
  assert.deepEqual(u.kanvas, u.wadah);
});

test('375: kanvas pita HP mengisi pita', { skip: lewati }, () => {
  const u = ukur(375, '.pita');
  assert.equal(u.wadah[0], 375);
  assert.ok(u.wadah[1]! > 0);
  assert.deepEqual(u.kanvas, u.wadah);
});
