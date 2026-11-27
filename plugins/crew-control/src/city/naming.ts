// Nama tampil gedung: nama folder; bila kembar di antara gedung yang tampil, ditambah nama folder induknya (F1 edge case).
import path from 'node:path';

export function displayNames(ps: { id: string; name: string; path: string }[]): Map<string, string> {
  const count = new Map<string, number>();
  for (const p of ps) count.set(p.name, (count.get(p.name) ?? 0) + 1);
  return new Map(ps.map((p) => {
    const parent = path.basename(path.dirname(p.path));
    return [p.id, (count.get(p.name) ?? 0) > 1 && parent ? `${p.name} (${parent})` : p.name];
  }));
}
