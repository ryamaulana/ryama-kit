// Sekali jalan: salin data/crew.db lama ke lokasi baru bila DB baru belum ada atau kosong. Berkas lama tidak dihapus.
import fs from 'node:fs';
import path from 'node:path';

export function migrateLegacyDb(legacy: string, target: string): boolean {
  if (!fs.existsSync(legacy) || fs.statSync(legacy).size === 0) return false;
  if (fs.existsSync(target) && fs.statSync(target).size > 0) return false;
  fs.mkdirSync(path.dirname(target), { recursive: true });
  for (const ext of ['', '-wal', '-shm']) if (fs.existsSync(legacy + ext)) fs.copyFileSync(legacy + ext, target + ext);
  return true;
}
