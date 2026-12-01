import type { ButuhKamuScreenProps } from './ButuhKamuScreen.js';

/** Data contoh hi-fi (5 menunggu + 1 kedaluwarsa). Gambar desain = lo-fi layar Kota. */
export const contohButuhKamu: Omit<ButuhKamuScreenProps, 'onJawab'> = {
  keadaan: 'siap',
  item: [
    { id: 'i1', gedung: 'kebun-data', jenis: 'izin', sumber: 'kebun-data · be', waktu: '8 mnt lalu', judul: 'Meminta izin memakai alat Write', perintah: 'src/impor/cuaca.ts' },
    { id: 'i2', gedung: 'ryama-kit', jenis: 'izin', sumber: 'ryama-kit · ui-designer', waktu: '3 mnt lalu', judul: 'Meminta izin memakai alat Bash', perintah: 'npm run build --workspace web' },
    { id: 'i3', gedung: 'ryama-kit', jenis: 'keputusan', sumber: 'ryama-kit · architect', waktu: '12 mnt lalu', judul: 'Penyimpanan data untuk fase M4: pilih satu.', opsi: ['SQLite', 'File JSON seperti sekarang', 'Lainnya'] },
    { id: 'i4', gedung: 'kebun-data', jenis: 'keputusan', sumber: 'kebun-data · architect', waktu: '6 mnt lalu', judul: 'Format ekspor laporan panen: pilih satu.', opsi: ['CSV', 'Excel', 'Lainnya'] },
    { id: 'i5', gedung: 'crew-control', jenis: 'desain', sumber: 'crew-control · ui-designer', waktu: '5 mnt lalu', judul: 'Persetujuan desain: lo-fi layar Kota', gambar: [{ src: '/desain/kota-1440.png', nama: 'kota-1440.png', alt: 'Lo-fi layar Kota di 1440' }] },
    { id: 'i6', gedung: 'crew-control', jenis: 'izin', sumber: 'crew-control · be', waktu: '40 mnt lalu', judul: 'Izin Bash. Sesinya sudah berakhir.', status: 'kedaluwarsa' },
  ],
};
