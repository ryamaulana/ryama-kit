// Membaca commands/*.md tiap plugin di CREW_TEAM_DIRS (frontmatter description, argument-hint). Dipindai tiap panggilan.
import fs from 'node:fs';
import path from 'node:path';
import { TERMINAL_ONLY } from './terminal-only.js';

export interface CommandEntry { name: string; plugin: string; description: string; argumentHint: string | null; example: string }

const unquote = (s: string) => s.trim().replace(/^(["'])(.*)\1$/, '$2');

function frontmatter(text: string): Record<string, string> {
  const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
  const out: Record<string, string> = {};
  for (const line of (m?.[1] ?? '').split(/\r?\n/)) {
    const kv = /^([A-Za-z][\w-]*):\s*(.*)$/.exec(line);
    if (kv) out[kv[1]!] = unquote(kv[2]!);
  }
  return out;
}

export function catalog(dirs: string[]): CommandEntry[] {
  const out: CommandEntry[] = [];
  const seen = new Set<string>();
  for (const root of dirs) {
    if (!fs.existsSync(root)) continue;
    for (const e of fs.readdirSync(root, { withFileTypes: true })) {
      const cdir = path.join(root, e.name, 'commands');
      if (!e.isDirectory() || !fs.existsSync(cdir)) continue;
      for (const f of fs.readdirSync(cdir).filter((x) => x.endsWith('.md')).sort()) {
        const stem = f.slice(0, -3);
        if ((TERMINAL_ONLY as readonly string[]).includes(stem.toLowerCase())) continue;
        const name = `/${e.name}:${stem}`;
        if (seen.has(name)) continue;
        seen.add(name);
        const fm = frontmatter(fs.readFileSync(path.join(cdir, f), 'utf8'));
        const argumentHint = fm['argument-hint'] || null;
        out.push({ name, plugin: e.name, description: fm.description ?? '', argumentHint, example: argumentHint ? `${name} ${argumentHint}` : name });
      }
    }
  }
  return out;
}
