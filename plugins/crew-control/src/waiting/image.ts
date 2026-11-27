// [SEC] Gambar desain: hanya PNG (magic bytes) <= 10 MB di dalam realpath <gedung>/docs/desain/ekspor/; n = indeks dari server.
import fs from 'node:fs';
import path from 'node:path';
import type { Store } from '../store/index.js';
import { classify } from './classify.js';
import { WaitingError } from './list.js';

export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const notFound = () => new WaitingError('not_found', 'Gambar tidak ditemukan.', 404);

export function image(store: Store, id: string, n: string | number): { path: string; size: number } {
  const m = store.getMessage(id);
  const run = m && store.getRun(m.runId);
  if (!m || !run || m.kind !== 'question') throw notFound();
  const design = classify(m, run.project, store.runMeta(run.id)?.origin ?? run.origin)?.design;
  const idx = typeof n === 'number' ? n : /^\d{1,6}$/.test(n) ? Number(n) : -1;
  const item = design?.images.find((i) => i.n === idx);
  if (!design || !item) throw notFound();

  // classify sudah memastikan folder Ekspor di dalam proyek; di sini dibatasi lagi ke docs/desain/ekspor/ lewat realpath.
  const q = m.questions?.[0];
  const line = /^\s*Ekspor:\s*(\S.*?)\s*$/im.exec(`${q?.question ?? ''}\n${q?.header ?? ''}\n${m.text}`);
  let real: string;
  try {
    const base = fs.realpathSync(path.join(run.project, 'docs', 'desain', 'ekspor'));
    real = fs.realpathSync(path.resolve(run.project, line![1], item.name));
    const rel = path.relative(base, real);
    if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) throw notFound();
  } catch (e) { throw e instanceof WaitingError ? e : notFound(); }

  const st = fs.statSync(real);
  if (!st.isFile()) throw notFound();
  if (st.size > MAX_IMAGE_BYTES) throw new WaitingError('file_too_large', 'Gambar lebih dari 10 MB.', 413);
  const head = Buffer.alloc(PNG.length);
  const fd = fs.openSync(real, 'r');
  try { fs.readSync(fd, head, 0, PNG.length, 0); } finally { fs.closeSync(fd); }
  if (!head.equals(PNG)) throw new WaitingError('not_png', 'Berkas bukan PNG.', 415);
  return { path: real, size: st.size };
}
