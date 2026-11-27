// Perintah bawaan Claude Code yang hanya bermakna di terminal interaktif; dasbor menolaknya (F7).
export const TERMINAL_ONLY = ['clear', 'mcp', 'resume', 'compact'] as const;
const SET: ReadonlySet<string> = new Set(TERMINAL_ONLY);

/** Nama perintah (tanpa "/" dan tanpa awalan plugin) bila prompt diawali perintah khusus terminal. */
export function terminalOnlyName(prompt: string): string | null {
  const m = /^\s*\/([^\s]+)/.exec(prompt);
  if (!m) return null;
  const name = m[1]!.slice(m[1]!.lastIndexOf(':') + 1).toLowerCase();
  return SET.has(name) ? name : null;
}
