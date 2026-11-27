// Mencari SKILL.md (plugin lalu ~/.claude/skills) dan membuktikan skill termuat dari transkrip.
import fs from 'node:fs';
import path from 'node:path';

export interface SkillDirs { plugins: string[]; home: string }

const SAFE = /^[a-z0-9][a-z0-9_-]{0,63}$/i;
/** "plugin:skill" -> "skill"; nama tak aman (path traversal) -> null. */
export const skillName = (s: string): string | null => { const n = s.split(':').pop()!.trim(); return SAFE.test(n) ? n : null; };

export function findSkillFile(name: string, dirs: SkillDirs): string | null {
  const n = skillName(name);
  if (!n) return null;
  const cands = [...dirs.plugins.map((p) => path.join(p, 'skills', n, 'SKILL.md')), path.join(dirs.home, n, 'SKILL.md')];
  return cands.find((f) => fs.existsSync(f)) ?? null;
}

/** Teks pembuka = baris isi pertama setelah frontmatter (maks 80 karakter), kosong bila tidak ada. */
export function openingText(skillFile: string): string {
  const body = fs.readFileSync(skillFile, 'utf8').replace(/^﻿/, '').replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '');
  return (body.split(/\r?\n/).find((l) => l.trim()) ?? '').trim().slice(0, 80);
}

/** Terbukti termuat = teks pembuka ada di transkrip (dibandingkan dalam bentuk JSON-escaped, sesuai isi JSONL). */
export function isLoaded(skillFile: string, transcriptText: string): boolean {
  const open = openingText(skillFile);
  return open !== '' && transcriptText.includes(JSON.stringify(open).slice(1, -1));
}
