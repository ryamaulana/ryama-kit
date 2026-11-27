// Satu sumber lokasi data (F11): main.ts, seed.ts, dan hooks/start-server.cjs memakai aturan yang sama.
import os from 'node:os';
import path from 'node:path';

type Env = Record<string, string | undefined>;

export const dataHome = (env: Env = process.env, home = os.homedir()): string =>
  path.resolve(env.CREW_DATA_HOME || path.join(home, '.claude', 'crew-control'));

export const defaultDbPath = (env: Env = process.env, home = os.homedir()): string => path.join(dataHome(env, home), 'crew.db');

// CREW_DB menimpa bila terisi (string kosong = tidak diisi).
export const dbPath = (env: Env = process.env, home = os.homedir()): string =>
  env.CREW_DB ? path.resolve(env.CREW_DB) : defaultDbPath(env, home);

export const samePath = (a: string, b: string): boolean =>
  process.platform === 'win32' ? a.toLowerCase() === b.toLowerCase() : a === b;

// Penjaga e2e: tes otomatis tidak boleh menyentuh DB bawaan atau port server asli.
export function e2eGuardError(env: Env, port: number, home = os.homedir()): string | null {
  if (port === 4780) return 'e2e menolak jalan di port 4780 (port server asli).';
  if (env.CREW_DB && samePath(path.resolve(env.CREW_DB), defaultDbPath(env, home))) return 'e2e menolak jalan: CREW_DB menunjuk DB bawaan.';
  return null;
}
