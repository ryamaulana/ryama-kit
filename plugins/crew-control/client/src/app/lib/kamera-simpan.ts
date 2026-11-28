// Simpanan kamera kota (ARCHITECTURE 8, F10): sessionStorage = per kunjungan (dengan gedung yang baru dimasuki), localStorage = terakhir di perangkat.
export type Kamera = { x: number; y: number; zoom: number };
export type Simpanan = { kamera: Kamera; fokus: string | null };
type Tempat = Pick<Storage, 'getItem' | 'setItem'>;
export type Gudang = { sesi: Tempat; lokal: Tempat };

const KUNCI = 'cc.kamera';

const kameraSah = (k: unknown): k is Kamera => {
  const o = k as Kamera | null;
  return !!o && [o.x, o.y, o.zoom].every((n) => typeof n === 'number' && Number.isFinite(n));
};

function baca(t: Tempat): Simpanan | null {
  try {
    const v = JSON.parse(t.getItem(KUNCI) ?? 'null') as { kamera?: unknown; fokus?: unknown } | null;
    if (!v || !kameraSah(v.kamera)) return null;
    return { kamera: v.kamera, fokus: typeof v.fokus === 'string' ? v.fokus : null };
  } catch { return null; }
}

const tulis = (t: Tempat, s: Simpanan) => { try { t.setItem(KUNCI, JSON.stringify(s)); } catch { /* penyimpanan penuh atau diblokir: kamera tidak diingat, bukan galat */ } };

/** Gudang peramban; null bila penyimpanan diblokir. */
export function gudangPeramban(): Gudang | null {
  try { return { sesi: window.sessionStorage, lokal: window.localStorage }; } catch { return null; }
}

/** `fokus` = id gedung yang baru dimasuki, supaya tombolnya difokus lagi saat kembali. */
export function simpanKamera(g: Gudang | null, kamera: Kamera, fokus: string | null = null): void {
  if (!g) return;
  tulis(g.sesi, { kamera, fokus });
  tulis(g.lokal, { kamera, fokus: null });
}

/** Kunjungan ini dulu (dengan fokus), lalu terakhir di perangkat; null = kamera awal. */
export const pulihKamera = (g: Gudang | null): Simpanan | null => (g && (baca(g.sesi) ?? baca(g.lokal))) || null;
