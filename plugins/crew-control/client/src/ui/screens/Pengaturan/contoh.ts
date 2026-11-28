import type { PengaturanScreenProps } from './PengaturanScreen.js';

/** Data contoh hi-fi: nilai bawaan (2,04 jt dan 20%), 3 menunggu, notifikasi nyala. */
export const contohPengaturan: PengaturanScreenProps = {
  keadaan: 'siap',
  nilai: { cacheReadJt: 2.04, porsi: 20 },
  bawaan: { cacheReadJt: 2.04, porsi: 20 },
  batasRun: 2,
  notifikasi: 'nyala',
  jumlahButuh: 3,
};

/** Keadaan galat: simpan gagal, nilai ketikan tetap. */
export const contohPengaturanGalat: PengaturanScreenProps = { ...contohPengaturan, galatSimpan: true };
