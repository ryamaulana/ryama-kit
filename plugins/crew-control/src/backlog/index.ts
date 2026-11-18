// BacklogPort (ARCHITECTURE #2, #10): baca docs/backlog.json, ubah lewat CLI tim (argv, shell:false, cwd proyek).
// Tulis saat sesi proyek berjalan diantrekan, agar tidak berebut berkas dengan agent; flush() menjalankannya.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

export const ITEM_ID = /^[a-z0-9][a-z0-9-]{0,63}$/;
const Id = z.string().regex(ITEM_ID);
const Txt = z.string().min(1).max(500).refine((s) => !s.startsWith('--'), 'teks tidak boleh diawali "--"');
const Txt2 = z.string().min(1).max(2000).refine((s) => !s.startsWith('--'), 'teks tidak boleh diawali "--"');
const Ids = z.array(Id).max(50).optional();

export const BacklogOp = z.discriminatedUnion('op', [
  z.object({
    op: z.literal('add'), id: Id, title: Txt, type: Txt.optional(), agent: Txt.optional(), needs: Ids, criteria: z.array(Txt).max(50).optional(),
    context: z.array(Txt).max(50).optional(), value: z.enum(['urgent', 'high', 'mid', 'low']).optional(), size: z.enum(['s', 'm', 'l']).optional(),
    done: Txt.optional(), model: z.enum(['opus', 'sonnet', 'haiku']).optional(), milestone: Id.optional(), notes: Txt2.optional(),
    origin: z.enum(['asli', 'perbaikan', 'ditambah']).optional(), fixOf: Id.optional(), park: z.boolean().optional(),
  }).strict(),
  z.object({ op: z.literal('reject'), id: Id, reason: Txt }).strict(),
  z.object({ op: z.literal('retry'), id: Id }).strict(),
  // jawaban item checkpoint (AnswerRequestV2 decision: 1..2000); diawali "--" ditolak agar tidak dibaca sebagai flag
  z.object({ op: z.literal('decide'), id: Id, answer: z.string().trim().min(1).max(2000).refine((s) => !s.startsWith('--'), 'teks tidak boleh diawali "--"') }).strict(),
  z.object({ op: z.literal('unpark'), id: Id }).strict(),
  z.object({ op: z.literal('set'), ids: z.array(Id).min(1).max(50), model: z.enum(['opus', 'sonnet', 'haiku', 'bawaan']).optional(), size: z.enum(['s', 'm', 'l']).optional() }).strict(),
]);
export type BacklogOp = z.infer<typeof BacklogOp>;

export interface BacklogConfig { file: string; cli: string[] }
export interface BacklogItem { id: string; title: string; status: string; milestone: string; [k: string]: unknown }
export interface BacklogSnapshot { project: string; milestones: { id: string; name: string; kind: string }[]; items: BacklogItem[] }
export interface BacklogDiff { added: string[]; removed: string[]; changed: { id: string; from: string; to: string }[] }
export type ApplyResult = { applied: number; queued: number };

export class BacklogError extends Error {}

export interface BacklogPortOptions {
  /** true bila ada sesi berjalan di proyek ini: tulis diantrekan. */
  sessionActive?: (projectDir: string) => boolean;
  home?: string;
  /** Skrip CLI harus berada di bawah salah satu akar ini (default: folder plugin ~/.claude/skills dan ~/.claude/plugins). */
  allowedRoots?: string[];
  /** Pengganti execFileSync (tes). */
  exec?: (cmd: string, args: string[], cwd: string) => void;
}

/** p berada DI DALAM root (bukan root itu sendiri, bukan ../, bukan drive/UNC lain). */
const isInside = (root: string, p: string) => { const r = path.relative(root, p); return !!r && r !== '..' && !r.startsWith('..' + path.sep) && !path.isAbsolute(r); };
/** Repo kit (leluhur terdekat yang berisi skills/ dan plugins/): skill terpasang di ~/.claude/skills adalah junction ke sini. */
function kitRoots(): string[] {
  let d = path.dirname(fileURLToPath(import.meta.url));
  for (let prev = ''; d !== prev; prev = d, d = path.dirname(d)) {
    if (fs.existsSync(path.join(d, 'skills')) && fs.existsSync(path.join(d, 'plugins'))) return [path.join(d, 'skills')];
  }
  return [];
}
export function createBacklogPort(opts: BacklogPortOptions = {}) {
  const home = opts.home ?? os.homedir();
  // Cek leksikal (path.resolve membuang ..), bukan realpath: skill kit dipasang sebagai junction ke repo kit, jadi tautan di folder plugin sah.
  // Path asli (realpath) untuk root dan skrip: junction/symlink sah bila targetnya di dalam root, yang keluar root ditolak.
  // Path yang belum ada dipakai apa adanya (tidak bisa jadi tautan; exec akan gagal sendiri).
  const real = (p: string) => { try { return fs.realpathSync.native(p); } catch { return path.resolve(p); } };
  const roots = (opts.allowedRoots ?? [path.join(home, '.claude', 'skills'), path.join(home, '.claude', 'plugins'), ...kitRoots()]).map((r) => real(path.resolve(r)));
  const exec = opts.exec ?? ((cmd, args, cwd) => { execFileSync(cmd, args, { cwd, shell: false, stdio: 'pipe', encoding: 'utf8', windowsHide: true, timeout: 30_000 }); });
  const queues = new Map<string, BacklogOp[]>();

  const fileOf = (dir: string, cfg: BacklogConfig) => {
    const f = path.resolve(dir, cfg.file);
    if (!isInside(path.resolve(dir), f)) throw new BacklogError('Berkas backlog di luar folder proyek.');
    return f;
  };

  function snapshot(projectDir: string, cfg: BacklogConfig): BacklogSnapshot | null {
    const f = fileOf(projectDir, cfg);
    if (!fs.existsSync(f)) return null;
    let db: { project?: string; milestones?: { id: string; name: string; kind: string }[]; items?: Record<string, unknown>[] };
    try { db = JSON.parse(fs.readFileSync(f, 'utf8')); } catch { throw new BacklogError('backlog.json rusak.'); }
    const items = Array.isArray(db.items) ? db.items : [];
    const legacy = !Array.isArray(db.milestones) || db.milestones.length === 0;
    const milestones = legacy ? [{ id: 'backlog', name: 'Backlog', kind: 'Backlog' }] : db.milestones!;
    return {
      project: db.project ?? '',
      milestones,
      items: items.map((i) => ({ ...i, milestone: legacy || !i.milestone ? milestones[0]!.id : String(i.milestone) }) as BacklogItem),
    };
  }

  function diff(a: BacklogSnapshot | null, b: BacklogSnapshot | null): BacklogDiff {
    const ma = new Map((a?.items ?? []).map((i) => [i.id, i])), mb = new Map((b?.items ?? []).map((i) => [i.id, i]));
    return {
      added: [...mb.keys()].filter((k) => !ma.has(k)),
      removed: [...ma.keys()].filter((k) => !mb.has(k)),
      changed: [...mb.values()].filter((i) => ma.has(i.id) && ma.get(i.id)!.status !== i.status).map((i) => ({ id: i.id, from: ma.get(i.id)!.status, to: i.status })),
    };
  }

  function argvOf(op: BacklogOp): string[] {
    switch (op.op) {
      case 'add': {
        const a = ['add', '--id', op.id, '--title', op.title];
        const kv: [string, string | undefined][] = [['type', op.type], ['agent', op.agent], ['needs', op.needs?.join(',')], ['criteria', op.criteria?.join(',')],
          ['context', op.context?.join(',')], ['value', op.value], ['size', op.size], ['done', op.done], ['model', op.model], ['milestone', op.milestone],
          ['origin', op.origin], ['fix-of', op.fixOf], ['notes', op.notes]];
        for (const [k, v] of kv) if (v) a.push('--' + k, v);
        if (op.park) a.push('--park');
        return a;
      }
      case 'reject': return ['reject', op.id, '--reason', op.reason];
      case 'retry': return ['retry', op.id];
      case 'decide': return ['decide', op.id, '--answer', op.answer];
      case 'unpark': return ['unpark', op.id];
      case 'set': return ['set', op.ids.join(','), ...(op.model ? ['--model', op.model] : []), ...(op.size ? ['--size', op.size] : [])];
    }
  }

  function run(projectDir: string, cfg: BacklogConfig, ops: BacklogOp[]): number {
    const [bin, ...rest] = cfg.cli.map((s) => s.replaceAll('{home}', home));
    if (bin !== 'node') throw new BacklogError('cli[0] harus "node".');
    const script = rest[0] && real(path.resolve(rest[0]));
    if (!script || !roots.some((r) => isInside(r, script))) throw new BacklogError('Skrip backlog di luar folder tepercaya.');
    const file = fileOf(projectDir, cfg);
    let n = 0;
    for (const op of ops) {
      try { exec(bin, [script, ...rest.slice(1), ...argvOf(op), '--file', file], projectDir); n++; } catch (e) {
        const err = e as { stderr?: string; message: string };
        throw new BacklogError(`${op.op}: ${(err.stderr || err.message).toString().trim().slice(0, 300)}`);
      }
    }
    return n;
  }

  return {
    snapshot, diff,
    /** Validasi semua op dulu (semua atau tidak sama sekali), lalu jalankan atau antrekan. */
    apply(projectDir: string, cfg: BacklogConfig, rawOps: unknown[]): ApplyResult {
      const ops = rawOps.map((o) => BacklogOp.parse(o));
      const key = path.resolve(projectDir);
      if (opts.sessionActive?.(key)) {
        queues.set(key, [...(queues.get(key) ?? []), ...ops]);
        return { applied: 0, queued: ops.length };
      }
      return { applied: run(projectDir, cfg, ops), queued: 0 };
    },
    /** Panggil saat sesi proyek berakhir. */
    flush(projectDir: string, cfg: BacklogConfig): ApplyResult {
      const key = path.resolve(projectDir);
      const ops = queues.get(key) ?? [];
      if (!ops.length) return { applied: 0, queued: 0 };
      queues.delete(key);
      try { return { applied: run(projectDir, cfg, ops), queued: 0 }; } catch (e) {
        // jangan buang diam-diam: catat op yang gagal dijalankan (tidak dicoba ulang)
        console.error(`[backlog] antrean gagal dijalankan (${ops.length} op dibuang): ${(e as Error).message}; ops=${JSON.stringify(ops).slice(0, 1000)}`);
        throw e;
      }
    },
    pending: (projectDir: string) => (queues.get(path.resolve(projectDir)) ?? []).length,
  };
}
export type BacklogPort = ReturnType<typeof createBacklogPort>;
