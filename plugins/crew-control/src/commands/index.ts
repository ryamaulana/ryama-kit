import { catalog as readCatalog, type CommandEntry } from './catalog.js';
import { terminalOnlyName } from './terminal-only.js';

export type { CommandEntry };
export type CommandCheck = { ok: true } | { ok: false; code: 'terminal_only_command'; message: string };

export const catalog = readCatalog;

export function check(prompt: string): CommandCheck {
  const name = terminalOnlyName(prompt);
  return name ? { ok: false, code: 'terminal_only_command', message: `/${name} hanya bisa dipakai di terminal.` } : { ok: true };
}

/** "Lanjut backlog": template perintah backlog tim + ukuran batch + milestone pertama yang masih punya item belum done. Kosong bila tidak ada. */
export function nextFor(p: { template?: string; batchSize: number; milestones: { id: string }[]; items: { status: string; milestone: string }[] }): string {
  if (!p.template) return '';
  const open = p.milestones.find((m) => p.items.some((i) => i.milestone === m.id && i.status !== 'done'));
  return open ? p.template.replaceAll('{batchSize}', String(p.batchSize)).replaceAll('{milestone}', open.id).replaceAll('{note}', '').trim() : '';
}
