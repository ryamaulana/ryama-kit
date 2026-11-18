// Commit otomatis per batch (ARCHITECTURE #2, #10): argv saja (execFileSync, tanpa shell); rahasia ditolak sebelum `git add`.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

export type GitErrorKind = 'not_repo' | 'secrets' | 'conflict' | 'empty' | 'failed';
/** Dikembalikan sebagai nilai (bukan dilempar) oleh commitBatch/init; files = berkas penyebab (secrets). */
export class GitError extends Error {
  constructor(public kind: GitErrorKind, message: string, public files: string[] = []) { super(message); }
}

export const MAX_FILE_BYTES = 50 * 1024 * 1024;
const CONFLICTS = new Set(['DD', 'AU', 'UD', 'UA', 'DU', 'AA', 'UU']);

function git(dir: string, args: string[]): string {
  return execFileSync('git', args, { cwd: dir, encoding: 'utf8', stdio: 'pipe', maxBuffer: 64 * 1024 * 1024, windowsHide: true });
}
const errText = (e: unknown) => String((e as { stderr?: string }).stderr || (e as Error).message || e).trim().split('\n')[0].slice(0, 300);

function isSecretName(p: string): boolean {
  const b = path.posix.basename(p).toLowerCase();
  return (b.startsWith('.env') && b !== '.env.example') || /\.(pem|key|pfx|p12|sqlite|db)$/.test(b) || /^id_(rsa|ed25519|ecdsa|dsa)/.test(b)
    || b === '.npmrc' || b === '.pgpass' || /^(credentials|service-account).*\.json$/.test(b) || b.startsWith('secrets.');
}

const SECRET_CONTENT = [/\bAKIA[0-9A-Z]{16}\b/, /\bghp_[A-Za-z0-9]{30,}/, /-----BEGIN [A-Z ]*PRIVATE KEY-----/, /\bsk-[A-Za-z0-9_-]{20,}/];
const SCAN_BYTES = 2 * 1024 * 1024; // shortcut: hanya 2 MB pertama berkas yang dipindai, naikkan bila perlu
function hasSecretContent(abs: string): boolean {
  try {
    if (!fs.statSync(abs).isFile()) return false;
    const fd = fs.openSync(abs, 'r');
    try {
      const buf = Buffer.alloc(SCAN_BYTES);
      const n = fs.readSync(fd, buf, 0, SCAN_BYTES, 0);
      const t = buf.toString('latin1', 0, n);
      return SECRET_CONTENT.some((r) => r.test(t));
    } finally { fs.closeSync(fd); }
  } catch { return false; /* dihapus atau tak terbaca */ }
}

export function init(dir: string): void | GitError {
  try { git(dir, ['init']); } catch (e) { return new GitError('failed', errText(e)); }
}

export function commitBatch(dir: string, message: string): { hash: string } | GitError {
  try {
    const top = git(dir, ['rev-parse', '--show-toplevel']).trim();
    const norm = (p: string) => (process.platform === 'win32' ? fs.realpathSync(p).toLowerCase() : fs.realpathSync(p));
    // Folder di bawah repo lain ditolak: `add -A` akan mengambil berkas di luar proyek.
    if (norm(top) !== norm(dir)) return new GitError('not_repo', 'Folder ini bukan akar repositori git.');
  } catch {
    return new GitError('not_repo', 'Folder ini bukan repositori git.');
  }
  try {
    const parts = git(dir, ['status', '--porcelain', '-z', '-uall']).split('\0');
    const bad: string[] = [];
    let changed = 0;
    for (let i = 0; i < parts.length; i++) {
      const e = parts[i];
      if (e.length < 4) continue;
      const xy = e.slice(0, 2), file = e.slice(3);
      if (xy[0] === 'R' || xy[0] === 'C') i++; // entri berikutnya = path asal
      if (CONFLICTS.has(xy)) return new GitError('conflict', 'Ada konflik yang belum diselesaikan.', [file]);
      changed++;
      let big = false;
      try { big = fs.statSync(path.join(dir, file)).size > MAX_FILE_BYTES; } catch { /* dihapus */ }
      if (isSecretName(file) || big || hasSecretContent(path.join(dir, file))) bad.push(file);
    }
    if (bad.length) return new GitError('secrets', `Commit dibatalkan, berkas ini tidak boleh masuk: ${bad.join(', ')}`, bad);
    if (!changed) return new GitError('empty', 'Tidak ada perubahan untuk di-commit.');
    git(dir, ['add', '-A']);
    git(dir, ['commit', '-m', message]);
    return { hash: git(dir, ['rev-parse', 'HEAD']).trim() };
  } catch (e) {
    return new GitError('failed', errText(e));
  }
}
