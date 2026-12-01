// Format angka tampilan (bahasa Indonesia): token "2,04 jt", umur "12 mnt". Manual agar tidak bergantung ICU.
export const koma = (n: number, desimal: number) => n.toFixed(desimal).replace(/\.?0+$/, '').replace('.', ',');

/** 2.040.000 -> "2,04 jt"; di bawah sejuta dipisah titik ribuan ("123.456"). */
export function formatToken(n: number): string {
  if (Math.abs(n) >= 1e6) return `${koma(n / 1e6, 2)} jt`;
  return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/** Durasi laporan: dibulatkan ke menit terdekat seperti `backlog.js laporan`; "0 mnt", "12 mnt", "2 j 5 mnt". */
export const formatDurasi = (ms: number) => {
  const menit = Math.round(Math.max(0, ms) / 60000);
  return menit ? formatUmur(menit * 60000) : '0 mnt';
};

/** Durasi ms -> "baru saja" (<1 mnt), "12 mnt", "2 j 5 mnt". */
export function formatUmur(ms: number): string {
  const menit = Math.floor(Math.max(0, ms) / 60000);
  if (menit < 1) return 'baru saja';
  if (menit < 60) return `${menit} mnt`;
  const sisa = menit % 60;
  return sisa ? `${Math.floor(menit / 60)} j ${sisa} mnt` : `${Math.floor(menit / 60)} j`;
}

/** Umur sejak waktu ISO; null bila tidak ada waktu atau tak terbaca. */
export function umurDari(iso: string | null, sekarang: number = Date.now()): string | null {
  const t = iso ? Date.parse(iso) : NaN;
  return Number.isNaN(t) ? null : formatUmur(sekarang - t);
}
