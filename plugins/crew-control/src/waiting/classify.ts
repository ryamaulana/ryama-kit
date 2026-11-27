// Klasifikasi pesan pending: izin / keputusan / desain (ADR 0002: konvensi judul "Gerbang desain" + baris "Ekspor:").
import fs from 'node:fs';
import path from 'node:path';
import type { Message, WaitingItem } from '../contract/index.js';
import { decide } from '../policy.js';

type Body = Pick<WaitingItem, 'kind' | 'permission' | 'questions' | 'design'>;
const MAX_IMAGES = 50;

function designOf(m: Message, projectDir: string): NonNullable<WaitingItem['design']> | null {
  const q = m.questions?.[0];
  if (!q || !/gerbang desain/i.test(`${q.header ?? ''}\n${q.question}`)) return null;
  const line = /^\s*Ekspor:\s*(\S.*?)\s*$/im.exec(`${q.question}\n${q.header ?? ''}\n${m.text}`);
  if (!line) return null;
  const dir = path.resolve(projectDir, line[1]);
  const rel = path.relative(projectDir, dir);
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) return null; // hanya di dalam proyek
  let names: string[] = [];
  try { names = fs.readdirSync(dir).filter((f) => /\.png$/i.test(f)).sort().slice(0, MAX_IMAGES); } catch { /* folder belum ada */ }
  const txt = `${q.header ?? ''} ${q.question}`;
  const gate = /hi-?fi/i.test(txt) ? 'hifi' : /lo-?fi/i.test(txt) ? 'lofi' : null;
  return { gate, question: q.question, images: names.map((name, i) => ({ n: i, name })) };
}

export function classify(m: Message, projectDir: string, origin: 'dashboard' | 'desktop'): Body | null {
  if (m.kind === 'permission' && m.tool) {
    const input = m.tool.name === 'Bash' ? { command: m.tool.summary } : { file_path: m.tool.summary };
    const d = decide(m.tool.name, input, projectDir);
    const canAlways = origin === 'dashboard' && d.action === 'ask' && d.rule !== null;
    return { kind: 'izin', permission: { tool: m.tool.name, summary: m.tool.summary, why: m.tool.why, canAlways } };
  }
  if (m.kind === 'question' && m.questions) {
    const design = designOf(m, projectDir);
    return design ? { kind: 'desain', questions: m.questions, design } : { kind: 'keputusan', questions: m.questions };
  }
  return null;
}
