// Status menunggu vs kedaluwarsa vs tersembunyi; "tutup" disimpan di settings (tanpa tabel baru).
import { TERMINAL_STATUSES, type Message, type Run } from '../contract/index.js';
import type { Store } from '../store/index.js';

const KEY = 'waiting.dismissed';
const MAX_KEEP = 500;

export type Visible = 'menunggu' | 'kedaluwarsa' | null;

/** null = sembunyikan (sudah dijawab, dijawab di terminal/agent, atau ditutup). */
export function visibility(m: Message, run: Run, dismissed: ReadonlySet<string>): Visible {
  if (dismissed.has(m.id)) return null;
  if (m.state === 'pending') return TERMINAL_STATUSES.includes(run.status) ? 'kedaluwarsa' : 'menunggu';
  if (m.state === 'cancelled' && m.answer?.from === 'system') return 'kedaluwarsa';
  return null;
}

export const dismissedSet = (s: Store): Set<string> => {
  try { const v = JSON.parse(s.getSetting(KEY) ?? '[]'); return new Set(Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []); } catch { return new Set(); }
};
export const addDismissed = (s: Store, id: string): void => s.setSetting(KEY, JSON.stringify([...dismissedSet(s), id].slice(-MAX_KEEP)));
