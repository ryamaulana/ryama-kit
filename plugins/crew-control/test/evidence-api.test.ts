// Seam: HTTP GET /api/evidence/:id/file dan /asset?path= lewat server sungguhan.
// Menangkap: hanya path di bukti.json, tanda tangan gambar, nosniff, CSP html, aset terkurung di folder mockup,
// not_found membawa path, file_not_allowed 403, traversal (.., absolut, backslash, symlink). Tidak menangkap: tampilan di UI.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { Harness } from '../src/harness/index.js';
import { createApp } from '../src/server.js';
import { Store } from '../src/store/index.js';
import { projectId } from '../src/projects.js';
import { FAKE, tmpProject } from './helpers.js';

const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(20)]);

async function setup() {
  const { root, dir } = tmpProject('app');
  const b = path.join(dir, 'docs/bukti/it1');
  fs.mkdirSync(path.join(b, 'm/sub'), { recursive: true });
  fs.writeFileSync(path.join(b, 'ok.png'), PNG);
  fs.writeFileSync(path.join(b, 'palsu.png'), '<html><script>alert(1)</script></html>');
  fs.writeFileSync(path.join(b, 'm/index.html'), '<link rel=stylesheet href=a.css>');
  fs.writeFileSync(path.join(b, 'm/a.css'), 'body{}');
  fs.writeFileSync(path.join(b, 'm/sub/b.js'), '1');
  fs.writeFileSync(path.join(b, 'm/x.exe'), 'MZ');
  fs.writeFileSync(path.join(b, 'rahasia.txt'), 'rahasia');
  fs.writeFileSync(path.join(dir, 'luar.png'), PNG);
  fs.writeFileSync(path.join(root, 'di-luar-proyek.css'), 'x');
  const entries = [
    { kind: 'image', path: 'docs/bukti/it1/ok.png', caption: 'Ok.' },
    { kind: 'image', path: 'docs/bukti/it1/palsu.png', caption: 'Palsu.' },
    { kind: 'image', path: 'docs/bukti/it1/hilang.png', caption: 'Hilang.' },
    { kind: 'image', path: 'luar.png', caption: 'Di luar folder bukti tapi di proyek.' },
    { kind: 'mockup', path: 'docs/bukti/it1/m/index.html', caption: 'Mockup.' },
    { kind: 'summary', path: 'docs/bukti/it1/ok.md', caption: 'Md.' },
  ];
  fs.writeFileSync(path.join(b, 'bukti.json'), JSON.stringify({ item: 'it1', entries }));
  // symlink: dicoba, dilewati bila OS melarang
  let link = false;
  try { fs.symlinkSync(path.join(root, 'di-luar-proyek.css'), path.join(b, 'm/tautan.css'), 'file'); link = true; } catch { /* tanpa hak symlink */ }
  const store = new Store(':memory:');
  const pid = projectId(dir);
  store.saveProject({ id: pid, path: dir, name: 'app', teamId: null, batchSize: null, lastCommandId: null, lastActivityAt: null });
  entries.forEach((e, i) => store.saveEvidence({ id: `ev${i}`, projectId: pid, itemKey: 'it1', kind: e.kind, path: e.path, caption: e.caption, size: 1, present: true, checkedAt: '2026-01-01T00:00:00.000Z' }));
  store.saveEvidence({ id: 'evx', projectId: pid, itemKey: 'it1', kind: 'image', path: 'docs/bukti/it1/rahasia.txt', caption: 'Tak terdaftar.', size: 1, present: true, checkedAt: '2026-01-01T00:00:00.000Z' });
  const harness = new Harness({ store, hookBaseUrl: 'http://127.0.0.1:1', bin: process.execPath, binArgs: [FAKE], maxRuns: 1 });
  const app = createApp({ store, harness, workRoot: root, maxRuns: 1 });
  const srv = http.createServer();
  await new Promise<void>((r) => srv.listen(0, '127.0.0.1', r));
  const port = (srv.address() as { port: number }).port;
  await new Promise((r) => srv.close(r));
  await app.listen({ port, host: '127.0.0.1' });
  const get = async (url: string) => { const r = await fetch(`http://127.0.0.1:${port}${url}`); const t = Buffer.from(await r.arrayBuffer()); return { status: r.status, h: r.headers, t }; };
  return { get, link, close: async () => { harness.shutdown(); await app.close(); } };
}
const code = (r: { t: Buffer }) => JSON.parse(r.t.toString()).error;

test('berkas: gambar sah, tanda tangan palsu, tak terdaftar, hilang, jenis salah', async (t) => {
  const s = await setup(); t.after(s.close);
  const ok = await s.get('/api/evidence/ev0/file');
  assert.equal(ok.status, 200);
  assert.equal(ok.h.get('content-type'), 'image/png');
  assert.equal(ok.h.get('x-content-type-options'), 'nosniff');
  assert.deepEqual(ok.t, PNG);
  assert.equal((await s.get('/api/evidence/ev1/file')).status, 403); // isi html berkedok png
  assert.equal(code(await s.get('/api/evidence/ev1/file')).code, 'file_not_allowed');
  assert.equal((await s.get('/api/evidence/evx/file')).status, 403); // ada di DB, tidak di bukti.json
  const miss = await s.get('/api/evidence/ev2/file');
  assert.equal(miss.status, 404);
  assert.deepEqual(code(miss), { code: 'not_found', message: 'Berkas tidak ada.', details: { path: 'docs/bukti/ev1x'.replace('ev1x', 'it1/hilang.png') } });
  assert.equal((await s.get('/api/evidence/ev5/file')).status, 404); // md tidak ada di disk
  assert.equal((await s.get('/api/evidence/tidak-ada/file')).status, 404);
});

test('mockup html: CSP sandbox allow-scripts; aset hanya di folder mockup', async (t) => {
  const s = await setup(); t.after(s.close);
  const h = await s.get('/api/evidence/ev4/file');
  assert.equal(h.status, 200);
  assert.equal(h.h.get('content-security-policy'), 'sandbox allow-scripts');
  assert.equal(h.h.get('x-content-type-options'), 'nosniff');
  const css = await s.get('/api/evidence/ev4/asset?path=a.css');
  assert.equal(css.status, 200);
  assert.equal(css.h.get('content-type'), 'text/css; charset=utf-8');
  assert.equal((await s.get('/api/evidence/ev4/asset?path=sub/b.js')).status, 200);
  assert.equal(code(await s.get('/api/evidence/ev4/asset?path=nope.css')).details.path, 'nope.css');
});

test('traversal aset: .., absolut, backslash, null, jenis salah, tanpa path, bukan mockup', async (t) => {
  const s = await setup(); t.after(s.close);
  const bad = ['../ok.png', '..%2Frok.png', 'sub/../../ok.png', '%2Fetc%2Fpasswd', 'C%3A%2Fwindows%2Fwin.ini', '..%5Cok.png', 'a.css%00.png', 'x.exe', '', '%2e%2e/%2e%2e/rahasia.txt'];
  for (const p of bad) { const r = await s.get(`/api/evidence/ev4/asset?path=${p}`); assert.equal(r.status, 403, p); assert.equal(code(r).code, 'file_not_allowed', p); }
  assert.equal((await s.get('/api/evidence/ev4/asset')).status, 403);
  assert.equal((await s.get('/api/evidence/ev0/asset?path=ok.png')).status, 403); // bukan mockup
});

test('symlink keluar folder mockup ditolak', async (t) => {
  const s = await setup(); t.after(s.close);
  if (!s.link) return t.skip('OS tidak mengizinkan symlink');
  const r = await s.get('/api/evidence/ev4/asset?path=tautan.css');
  assert.equal(r.status, 403);
});
