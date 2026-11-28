import type { KotaScreenProps } from './KotaScreen.js';

/** Data contoh kota hi-fi (pagi, 10.42). Posisi papan dan bendera = lapisan kanvas 1440 (docs/desain/aset/arah-b/jangkar.json). */
export const contohKota: Omit<KotaScreenProps, 'onMasuk'> = {
  keadaan: 'siap',
  sambungan: { jam: '10.42' },
  angka: { menunggu: 5, terlama: '12 mnt', bekerja: 4, total: 12, boros: 1, borosNama: 'ryama-kit', antre: 1 },
  perbesaran: { nilai: 1, min: 1, maks: 2 },
  // Urutan = urutan daftar HP (menunggu terlama, gagal, boros, bekerja, diam, lampu mati); disusun fe.
  gedung: [
    { id: 'ryama-kit', nama: 'ryama-kit', status: 'aktif · 3 bekerja', energi: 'boros', menunggu: 2, umur: '12 mnt', gagal: true, papan: { x: 584, y: 632 }, bendera: { x: 678, y: 298 } },
    { id: 'kebun-data', nama: 'kebun-data', status: 'diam', energi: 'normal', menunggu: 2, umur: '8 mnt', papan: { x: 8, y: 640 }, bendera: { x: 38, y: 138 } },
    { id: 'crew-control', nama: 'crew-control', status: 'aktif · 2 bekerja', energi: 'normal', menunggu: 1, umur: '5 mnt', papan: { x: 904, y: 472 }, bendera: { x: 998, y: 138 } },
    { id: 'skripsi-nlp', nama: 'skripsi-nlp', status: 'diam', energi: 'normal', gagal: true, papan: { x: 1064, y: 712 } },
    { id: 'api-gudang', nama: 'api-gudang', status: 'aktif · 4 bekerja', energi: 'hemat', papan: { x: 1224, y: 632 } },
    { id: 'bot-laporan', nama: 'bot-laporan', status: 'aktif · 2 bekerja', energi: 'hemat', papan: { x: 1280, y: 720 } },
    { id: 'toko-kopi-web', nama: 'toko-kopi-web', status: 'diam', energi: 'hemat', papan: { x: 264, y: 472 } },
    { id: 'ujian-online', nama: 'ujian-online', status: 'diam', energi: 'none', bolong: true, papan: { x: 424, y: 552 } },
    { id: 'dotfiles', nama: 'dotfiles', status: 'diam · lobi saja', energi: 'none', papan: { x: 744, y: 552 } },
    { id: 'arsip-foto', nama: 'arsip-foto', status: 'diam', energi: 'hemat' },
    { id: 'catatan-rapat', nama: 'catatan-rapat', status: 'diam', energi: 'none' },
    { id: 'landing-studio', nama: 'landing-studio', status: 'lampu mati', energi: 'none', lampuMati: true, papan: { x: 104, y: 552 } },
  ],
  peta: {
    lihat: { x: 0.153, y: 0.225, w: 0.458, h: 0.5 },
    tanda: [
      { id: 'ryama-kit', nama: 'ryama-kit', x: 0.363, y: 0.4 },
      { id: 'crew-control', nama: 'crew-control', x: 0.465, y: 0.317 },
      { id: 'kebun-data', nama: 'kebun-data', x: 0.172, y: 0.31 },
    ],
  },
};
