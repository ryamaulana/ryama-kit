// Angka `backlog.js laporan --json` per proyek, di-cache per mtime backlog.json (ARCHITECTURE 6). CLI dijalankan lewat argv, tanpa shell.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

export interface LaporanFase { fase: string; jenis: string; item: number; total: number; rata: number; rentang: number; par: number; maks: number; tambahan: number; ulang: number; parkir: number }
export interface Laporan {
  fase: LaporanFase[];
  /** id fase -> nama (dari backlog.json); id item -> id fase. */
  names: Record<string, string>; itemPhase: Record<string, string>;
}
export type LaporanResult = { hasBacklog: false } | { hasBacklog: true; laporan: Laporan };
export interface BacklogCli { file: string; cli: string[] }
export class LaporanError extends Error {}

export type Exec = (cmd: string, args: string[], cwd: string) => string;
const defaultExec: Exec = (cmd, args, cwd) => execFileSync(cmd, args, { cwd, shell: false, encoding: 'utf8', windowsHide: true, timeout: 30_000, stdio: ['ignore', 'pipe', 'pipe'] });

const cache = new Map<string, { mtimeMs: number; value: Laporan }>();

export function readLaporan(projectDir: string, cfg: BacklogCli, opts: { home?: string; exec?: Exec } = {}): LaporanResult {
  const file = path.resolve(projectDir, cfg.file);
  const rel = path.relative(path.resolve(projectDir), file);
  if (rel.startsWith('..') || path.isAbsolute(rel)) throw new LaporanError('Berkas backlog di luar folder proyek.');
  let mtimeMs: number;
  try { mtimeMs = fs.statSync(file).mtimeMs; } catch { return { hasBacklog: false }; }
  const hit = cache.get(file);
  if (hit && hit.mtimeMs === mtimeMs) return { hasBacklog: true, laporan: hit.value };
  const [bin, ...rest] = cfg.cli.map((s) => s.replaceAll('{home}', opts.home ?? os.homedir()));
  if (bin !== 'node' || !rest[0]) throw new LaporanError('cli[0] harus "node".');
  try {
    const out = (opts.exec ?? defaultExec)(bin, [...rest, 'laporan', '--json', '--file', file], projectDir);
    const j = JSON.parse(out) as { fase?: LaporanFase[] };
    if (!Array.isArray(j.fase)) throw new Error('keluaran tanpa fase');
    const db = JSON.parse(fs.readFileSync(file, 'utf8')) as { milestones?: { id: string; name?: string }[]; items?: { id: string; milestone?: string }[] };
    const names: Record<string, string> = {}, itemPhase: Record<string, string> = {};
    for (const m of db.milestones ?? []) names[m.id] = m.name ?? m.id;
    for (const i of db.items ?? []) if (i.milestone) itemPhase[i.id] = i.milestone;
    const value: Laporan = { fase: j.fase, names, itemPhase };
    cache.set(file, { mtimeMs, value });
    return { hasBacklog: true, laporan: value };
  } catch (e) {
    throw new LaporanError(`laporan backlog gagal: ${String((e as { stderr?: string }).stderr || (e as Error).message).trim().slice(0, 200)}`);
  }
}
