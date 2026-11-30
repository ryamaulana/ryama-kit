// Lantai yang terbuka (UX 6.2, F10): ?lantai= menang, lalu firstFloor dari server, lalu lobi. Nilai = id agent.
type L = { agent: string; order: number };

export function pilihLantai(floors: L[], param: string | null, firstFloor: string | null): string | null {
  const ada = (a: string | null) => (floors.some((f) => f.agent === a) ? a : null);
  return ada(param) ?? ada(firstFloor) ?? [...floors].sort((a, b) => a.order - b.order)[0]?.agent ?? null;
}
