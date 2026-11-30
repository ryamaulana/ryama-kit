// Satu sumber lokasi data (F11): main.ts, seed.ts, dan hooks/start-server.cjs memakai aturan yang sama.
import fs from 'node:fs';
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

// Lokasi sebenarnya: tautan/junction pada bagian yang sudah ada diurai, sisanya (belum dibuat) ditempel kembali.
const realLocation = (p: string): string => {
  const abs = path.resolve(p);
  if (fs.existsSync(abs)) return fs.realpathSync.native(abs);
  const up = path.dirname(abs);
  return up === abs ? abs : path.join(realLocation(up), path.basename(abs));
};

// Benar hanya bila dir berada DI DALAM direktori temp (bukan direktori temp itu sendiri).
const insideTmp = (dir: string): boolean => {
  const rel = path.relative(realLocation(os.tmpdir()), realLocation(dir));
  return rel !== '' && rel !== '..' && !rel.startsWith(`..${path.sep}`) && !path.isAbsolute(rel);
};

// Penjaga e2e: tes otomatis tidak boleh menyentuh DB bawaan atau port server asli, dan hanya menghapus folder di temp.
export function e2eGuardError(env: Env, port: number, home = os.homedir()): string | null {
  if (port === 4780) return 'e2e menolak jalan di port 4780 (port server asli).';
  if (env.CREW_DB && samePath(path.resolve(env.CREW_DB), defaultDbPath(env, home))) return 'e2e menolak jalan: CREW_DB menunjuk DB bawaan.';
  if (env.E2E_ROOT !== undefined && (!env.E2E_ROOT || !insideTmp(env.E2E_ROOT))) return `e2e menolak jalan: E2E_ROOT harus folder di dalam ${os.tmpdir()} (folder ini dihapus rekursif).`;
  return null;
}
