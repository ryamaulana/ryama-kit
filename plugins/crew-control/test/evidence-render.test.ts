import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Markdown } from '../web/src/app/lib/Markdown.js';
import { register } from 'node:module';
import type { EvidenceBody } from '../web/src/ui/review/EvidenceCard.js';
import { loadBody, stripActive, MERMAID_CONFIG, type EvidenceRow } from '../web/src/app/lib/evidenceLoad.js';

// EvidenceCard mengimpor .css; node tidak bisa memuatnya, jadi dijawab modul kosong.
register('data:text/javascript,' + encodeURIComponent("export async function load(u,c,n){return u.endsWith('.css')?{format:'module',source:'',shortCircuit:true}:n(u,c)}"));
const { EvidenceMedia } = await import('../web/src/ui/review/EvidenceCard.js');

const XSS = `<script>alert(1)</script><img src=x onerror=alert(1)>`;
const row = (kind: string, extra: Partial<EvidenceRow> = {}): EvidenceRow => ({ id: 'e1', kind, path: 'docs/bukti/x/f', caption: 'ket', size: 10, present: true, ...extra });
const html = (body: EvidenceBody) => renderToStaticMarkup(h(EvidenceMedia, { body }) as never);

test('markdown: HTML mentah, tautan javascript:, dan gambar luar tidak jadi elemen', () => {
  const out = renderToStaticMarkup(h(Markdown, { text: `${XSS}\n\n[klik](javascript:alert(1)) ![a](http://evil.test/p.png)\n\n**tebal**` }) as never);
  assert.doesNotMatch(out, /<script|<img|<a[\s>]|href=|onerror=/i);
  assert.match(out, /<strong>tebal<\/strong>/);
  assert.match(out, /Salin/); // tautan tampil sebagai teks + tombol Salin
});

test('teks bukti (berkas tes, ringkasan) di-escape oleh React', () => {
  const out = html({ kind: 'tests', passed: 1, failed: 0, command: XSS, files: [XSS] });
  assert.doesNotMatch(out, /<script|<img/);
  assert.match(out, /&lt;script&gt;/);
});

test('grafik: label dari chart.json di-escape, SVG dibuat sendiri', async () => {
  const json = JSON.stringify({ type: 'bar', x: [XSS], series: [{ name: XSS, values: [3] }], unit: XSS });
  const body = await loadBody(row('chart'), async () => json);
  assert.equal(body.kind, 'chart');
  const out = html(body);
  assert.match(out, /^<svg/);
  assert.doesNotMatch(out, /<script|<img/);
});

test('grafik tidak valid (deret kosong / panjang beda) jadi pesan, bukan crash', async () => {
  for (const j of [{ type: 'bar', x: ['a'], series: [] }, { type: 'line', x: ['a', 'b'], series: [{ name: 's', values: [1] }] }, 'bukan json'])
    assert.equal((await loadBody(row('chart'), async () => typeof j === 'string' ? j : JSON.stringify(j))).kind, 'summary');
});

test('mermaid: konfigurasi strict dan SVG dibersihkan dari skrip aktif', () => {
  assert.equal(MERMAID_CONFIG.securityLevel, 'strict');
  const dirty = `<svg onload="alert(1)"><script>alert(1)</script><a href="javascript:alert(1)"><text onclick='x()'>ok</text></a></svg>`;
  const clean = stripActive(dirty);
  assert.doesNotMatch(clean, /<script|onload|onclick|javascript:/i);
  assert.match(clean, /ok/);
});

test('mermaid: galat render (diagram rusak) jadi pesan, sumber dikirim apa adanya ke renderer', async () => {
  let got = '';
  const ok = await loadBody(row('mermaid'), async () => `A["${XSS}"]`, async (s) => { got = s; return '<svg/>'; });
  assert.equal(ok.kind, 'mermaid'); assert.match(got, /onerror/);
  assert.equal((await loadBody(row('mermaid'), async () => 'x', async () => { throw new Error('parse'); })).kind, 'summary');
});

test('mockup: sandbox allow-scripts tanpa allow-same-origin; gambar lewat <img>', () => {
  const out = html({ kind: 'mockup', src: '/api/evidence/e1/file', title: 't' });
  assert.match(out, /sandbox="allow-scripts"/);
  assert.doesNotMatch(out, /allow-same-origin/);
  assert.match(html({ kind: 'image', src: '/a.svg', alt: 'a' }), /^<img/);
});

test('bukti hilang, gambar besar, ringkasan markdown', async () => {
  assert.equal((await loadBody(row('image', { present: false }))).kind, 'missing');
  assert.equal((await loadBody(row('image', { size: 6 * 1048576 }))).kind, 'large');
  assert.equal((await loadBody(row('summary'), async () => '# Judul')).kind, 'markdown');
});
