import { createHash } from 'node:crypto';
import { readFileSync, realpathSync, statSync } from 'node:fs';
import path from 'node:path';
import { EvidenceManifest, type Evidence } from '../contract/index.js';

export const LARGE_BYTES = 5 * 1024 * 1024; // di atas ini tampilan memakai kartu pratinjau

// Allowlist ekstensi per jenis (bagian 4.3).
const EXT: Record<Evidence['kind'], string[]> = {
  image: ['.png', '.jpg', '.jpeg', '.webp', '.gif'], mockup: ['.html'], mermaid: ['.mmd'],
  chart: ['.json'], tests: ['.json'], summary: ['.md'], video: ['.mp4', '.webm'],
};

export const evidenceId = (projectDir: string, item: string, rel: string) =>
  createHash('sha1').update(`${path.resolve(projectDir)}\0${item}\0${rel}`).digest('hex');

const inside = (root: string, p: string) => p === root || p.startsWith(root + path.sep);

/** Bukti per item dari docs/bukti/<id>/bukti.json. Item tanpa bukti.json/entri sah tidak muncul di hasil
 *  (pemanggil: tanpa baris = "tanpa bukti"). Entri di luar proyek atau jenis/ekstensi tak diizinkan dibuang. */
export function scan(projectDir: string, itemIds: string[]): Evidence[] {
  const out: Evidence[] = [];
  let root: string;
  try { root = realpathSync(projectDir); } catch { return out; }
  for (const item of itemIds) {
    if (!/^[\w.-]+$/.test(item) || item === '..' || item === '.') continue;
    let manifest;
    try {
      const parsed = EvidenceManifest.safeParse(JSON.parse(readFileSync(path.join(root, 'docs', 'bukti', item, 'bukti.json'), 'utf8')));
      if (!parsed.success || parsed.data.item !== item) continue;
      manifest = parsed.data;
    } catch { continue; }
    for (const e of manifest.entries) {
      if (!EXT[e.kind].includes(path.extname(e.path).toLowerCase())) continue;
      const abs = path.resolve(root, e.path);
      if (!inside(root, abs)) continue;
      let size = 0, present = false;
      try {
        const real = realpathSync(abs); // symlink keluar proyek dianggap tidak ada
        const st = statSync(real);
        if (inside(root, real) && st.isFile()) { present = true; size = st.size; }
      } catch { /* hilang */ }
      out.push({ id: evidenceId(root, item, e.path), itemKey: item, kind: e.kind, path: e.path, caption: e.caption, size, present });
    }
  }
  return out;
}
