import { closeSync, createReadStream, openSync, readSync, realpathSync, statSync, type ReadStream } from 'node:fs';
import path from 'node:path';
import { scan } from './scan.js';

export class EvidenceFileError extends Error {
  constructor(readonly code: 'not_found' | 'file_not_allowed', message: string, readonly status: number, readonly details?: Record<string, unknown>) { super(message); }
}
export interface OpenedFile { stream: ReadStream; contentType: string; size: number; headers: Record<string, string> }

const TYPE: Record<string, string> = {
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif',
  '.html': 'text/html; charset=utf-8', '.mmd': 'text/plain; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.md': 'text/plain; charset=utf-8', '.mp4': 'video/mp4', '.webm': 'video/webm',
};
const ASSET_TYPE: Record<string, string> = {
  '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp',
  '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.otf': 'font/otf',
};
// Tanda tangan berkas (magic bytes) untuk gambar; isi harus cocok dengan ekstensi.
const jpg = (b: Buffer) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
const SIG: Record<string, (b: Buffer) => boolean> = {
  '.png': (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  '.jpg': jpg, '.jpeg': jpg,
  '.gif': (b) => ['GIF87a', 'GIF89a'].includes(b.subarray(0, 6).toString('latin1')),
  '.webp': (b) => b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP',
};

const inside = (root: string, p: string) => p === root || p.startsWith(root + path.sep);
const deny = (msg = 'Berkas ini tidak boleh dibuka.') => new EvidenceFileError('file_not_allowed', msg, 403);

function head(real: string): Buffer {
  const fd = openSync(real, 'r');
  try { const b = Buffer.alloc(16); readSync(fd, b, 0, 16, 0); return b; } finally { closeSync(fd); }
}

/** Buka berkas bukti (atau aset mockup bila `asset` diberi). Hanya path yang tercantum di bukti.json item itu. */
export function open(projectDir: string, itemKey: string, relPath: string, asset?: string): OpenedFile {
  let root: string;
  try { root = realpathSync(projectDir); } catch { throw new EvidenceFileError('not_found', 'Folder proyek tidak ditemukan.', 404); }
  const entry = scan(root, [itemKey]).find((e) => e.path === relPath);
  if (!entry) throw deny('Berkas ini tidak tercantum di bukti.json.');
  const mainAbs = path.resolve(root, entry.path);
  let target = mainAbs, types = TYPE;
  if (asset !== undefined) {
    if (entry.kind !== 'mockup') throw deny('Aset hanya untuk mockup.');
    if (!asset || asset.length > 500 || asset.includes('\0') || asset.includes('\\') || asset.startsWith('/') || /^[a-zA-Z]:/.test(asset) || asset.split('/').includes('..'))
      throw deny('Path aset tidak sah.');
    target = path.resolve(path.dirname(mainAbs), asset);
    types = ASSET_TYPE;
  }
  const ext = path.extname(target).toLowerCase();
  const contentType = types[ext];
  if (!contentType) throw deny('Jenis berkas tidak diizinkan.');
  const missing = () => new EvidenceFileError('not_found', 'Berkas tidak ada.', 404, { path: asset ?? entry.path });
  let real: string;
  try { real = realpathSync(target); } catch { throw missing(); }
  let folder = root; // aset: symlink keluar folder mockup dianggap tidak sah
  if (asset !== undefined) { try { folder = realpathSync(path.dirname(mainAbs)); } catch { throw missing(); } }
  if (!inside(folder, real)) throw deny();
  const st = statSync(real);
  if (!st.isFile()) throw missing();
  if (asset === undefined && entry.kind === 'image' && !SIG[ext]?.(head(real))) throw deny('Isi berkas tidak cocok dengan jenis gambar.');
  const html = ext === '.html';
  return {
    stream: createReadStream(real), contentType, size: st.size,
    headers: {
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': html ? 'sandbox allow-scripts' : "default-src 'none'; sandbox",
      'Cache-Control': 'no-store',
    },
  };
}
