import { createElement as h } from 'react';
import { ChartFile, TestsFile } from '../../../../src/contract/evidence.js';
import type { EvidenceBody } from '../../ui/review/EvidenceCard.js';
import { Markdown } from './Markdown.js';

export interface EvidenceRow { id: string; kind: string; path: string; caption: string; size: number; present: boolean }

export const BIG = 5 * 1024 * 1024;
export const MERMAID_CONFIG = { startOnLoad: false, securityLevel: 'strict' } as const;
export const fileUrl = (id: string) => `/api/evidence/${encodeURIComponent(id)}/file`;

/** Lapis kedua di atas mode strict Mermaid: buang <script>, atribut on*, dan javascript: dari SVG. */
export const stripActive = (svg: string) => svg
  .replace(/<script[\s\S]*?(<\/script\s*>|$)/gi, '')
  .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
  .replace(/(href\s*=\s*["']?)\s*javascript:[^"'>\s]*/gi, '$1#');

export async function renderMermaid(src: string, id: string): Promise<string> {
  const { default: mermaid } = await import('mermaid'); // dimuat malas: berat, hanya saat ada diagram
  mermaid.initialize(MERMAID_CONFIG);
  return stripActive((await mermaid.render(`mm-${id.replace(/\W/g, '')}`, src)).svg);
}

const unreadable = (e: EvidenceRow): EvidenceBody => ({ kind: 'summary', rows: [['Isi berkas tidak bisa dibaca', e.path]], mono: false });

/** Satu baris bukti -> isi kartu. Teks dari berkas hanya lewat zod / react-markdown / SVG buatan sendiri / Mermaid strict. */
export async function loadBody(
  e: EvidenceRow,
  getText: (url: string) => Promise<string> = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(String(r.status)); return r.text(); },
  mermaidSvg: (src: string, id: string) => Promise<string> = renderMermaid,
): Promise<EvidenceBody> {
  if (!e.present) return { kind: 'missing', path: e.path };
  const src = fileUrl(e.id);
  switch (e.kind) {
    case 'image':
      return e.size > BIG
        ? { kind: 'large', fileKind: 'image', label: e.path.split('/').pop() ?? e.path, detail: `${(e.size / 1048576).toFixed(1)} MB` }
        : { kind: 'image', src, alt: e.caption };
    case 'video': return { kind: 'video', src, label: e.caption };
    case 'mockup': return { kind: 'mockup', src, title: e.caption };
  }
  try {
    const text = await getText(src);
    if (e.kind === 'mermaid') return { kind: 'mermaid', svg: await mermaidSvg(text, e.id), alt: e.caption };
    if (e.kind === 'summary') return { kind: 'markdown', node: h(Markdown, { text }) };
    const json: unknown = JSON.parse(text);
    if (e.kind === 'chart') {
      const c = ChartFile.parse(json);
      if (!c.series.length || c.series.some((s) => s.values.length !== c.x.length)) return unreadable(e);
      return { kind: 'chart', type: c.type, x: c.x, series: c.series, unit: c.unit, alt: e.caption };
    }
    if (e.kind === 'tests') return { kind: 'tests', ...TestsFile.parse(json) };
  } catch { /* berkas rusak / bukan JSON / diagram tidak valid */ }
  return unreadable(e);
}
