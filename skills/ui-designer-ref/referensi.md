# Referensi: cara mencari supaya hasilnya tidak generik

Bagian 0 dibaca untuk semua layar; bagian 1-5 saat langkah 1 (arah) dan mode `identitas-3`. **Prinsip pertama kit: mau karya yang bagus, cari dulu referensi karya yang bagus.** Mulai dari kumpulan di folder referensi kit (lokasinya: `node "$HOME/.claude/skills/ui-designer-ref/folder-referensi.js"`). Referensi punya dua tugas yang berbeda: **patokan mutu** (seberapa rapi, tenang, dan wajar; produk terbaik di dunia, bidang apa pun) dan **bahan arah** (yang membuat produk ini khas; bagian 1-5). Yang dicari keputusan yang bisa ditunjuk, bukan suasana.

## 0. Kamus layar (wajib untuk SEMUA produk, sebelum menulis teks atau menyusun layar)
Teks yang dikarang dari kepala terdengar aneh walau singkat dan benar. Label dan judul diambil dari yang sudah dibaca pengguna di produk sejenis.
1. Agent `ux` membuat `docs/referensi/KAMUS.md` sekali per produk; tanpa agent itu, `ui-designer` yang membuatnya. Sudah ada: baca, jangan mencari ulang; tambah baris hanya untuk layar yang belum tercakup.
2. Cari 3-5 produk dengan tugas yang sama. Minimal 2 berbahasa UI sama dengan produk ini. Sumber: panduan pengguna, pusat bantuan, halaman toko aplikasi, halaman produk. Maks 8 pencarian.
3. Tulis tiga tabel. **Suara pengguna**: 5-8 baris dari ulasan produk sejenis (toko aplikasi, situs ulasan, forum): dipuji atau dikeluhkan apa | oleh siapa | berapa sumber yang senada | URL; kata-katanya diringkas. Ini pengganti bertanya langsung ke pengguna; yang hanya satu sumber = dugaan. **Istilah**: makna | dipakai di layar | sumber (URL). **Susunan**: jenis layar | bagian berurutan dari atas | kolom atau angka yang selalu ada | sumber (URL). Tulis hanya yang benar-benar terbaca di sumber; yang tidak ditemukan ditandai "tidak ada referensi".
4. Judul bagian = kata benda atau status yang dipakai di sumber, bukan kalimat berita buatan sendiri. Data yang selalu ditampilkan produk sejenis tidak dihapus atas nama "ringkas".
5. Yang ditiru istilah dan urutan; gaya, tata letak, ikon, dan kalimat promosi tidak disalin. Keputusan pemilik tetap menang; istilah yang hanya ada di PRD atau UX.md belum tentu kata pengguna (`ux-writing-id` T1).

## 1. Tiga peran, satu yang dominan (maks 4 referensi)
Lihat dulu minimal 10 produk (patokan mutu), baru pilih maksimal 4 di antaranya sebagai bahan arah.
| Peran | Isi | Menjawab |
|---|---|---|
| **Pola** (2) | layar produk sungguhan dengan TUGAS yang sama, boleh dari bidang lain | apa yang sudah dikenal pengguna (Jakob's Law) |
| **Rasa** (1) | pemenang Awwwards, CSS Design Awards, atau FWA (basis pemilik, `GALERI.md`); lihat minimal 5, pilih 1. Tiap arah memakai yang berbeda | kerapian detail, mutu foto, pasangan warna, dan ritme. **Susunan pembuka** diambil dari halaman depan produk sungguhan (`gambar/lembar/depan-*.jpg`), bukan dari situs pemenang yang sering sengaja keras |
| **Suasana** (1) | tempat dan orang di dunia pengguna | pilihan foto, data contoh, dan kalimat; bukan bentuk antarmuka |
Pilih SATU yang dominan; sifat tajamnya dipertahankan. Yang lain hanya menyumbang satu detail. Merata-ratakan semuanya = generik lagi.

## 2. Kata kunci dari situasi, bukan dari sifat
- Salah: "modern clean dashboard", "best booking app UI".
- Benar: tugas + benda + keadaan, dalam bahasa Inggris untuk perpustakaan layar: pola `<tugas> <benda> <keadaan>`, mis. "table reservation waitlist", "parcel pickup success", "inventory low stock list", "offline sync pending"; ganti dengan tugas dan benda dari PRD. Tiga sudut: tugas yang sama; situasi yang sama di bidang lain; keadaan sulit (kosong, gagal, 40 baris).

## 3. Sumber, berurutan
1. **Referensi pemilik** (catatan, `docs/referensi/`, `docs/references/`, dan `masuk/` di folder referensi kit). Menang untuk rasa di halaman depan dan merek; di layar kerja diperlakukan sebagai dugaan yang kalah oleh tugas pengguna. Lalu `PRODUK.md` dan `GALERI.md` kit.
2. **Refero** bila tool `mcp__refero__*` ada: `refero_search_screens` untuk Pola, `refero_search_styles` untuk Rasa (isinya halaman pemasaran, jadi hanya bahasa visual), `refero_search_flows` untuk alur. Cari sampai 10 produk terpenuhi, maks 10 pencarian.
3. **Tanpa Refero**: `WebFetch` pada pusat bantuan/dokumentasi produk (artikelnya memuat tangkapan layar asli) dan halaman toko aplikasi, lalu ambil gambarnya SEKALI jalan:
   `node "$HOME/.claude/skills/ui-designer-ref/referensi.js" docs/referensi/cari <url> <url> ...` (maks 6 URL sekali jalan, ulangi sampai 10 produk terpenuhi). Skrip menyimpan gambar terbesar di halaman itu, yaitu layar aslinya.
4. Tidak ada yang terbuka: tulis "tidak ada referensi layar" dan andalkan Benda + pola yang sudah dikenal. Jangan mengarang isi situs yang tidak dibuka.
Gambar hasil pencarian hanya bahan belajar: tidak masuk ke produk, tidak disalin tata letak, ikon, atau ilustrasinya.

## 4. Saring (buang yang gagal satu saja)
- Untuk Pola: yang terlihat layar kerja sungguhan, bukan hero, mockup miring, atau karya konsep.
- Bisa disebut satu keputusan spesifik beserta ukurannya. "Rapi" atau "banyak ruang" = buang.
- Untuk Pola: pengguna, alat, atau situasinya mirip produk ini.
- Untuk bahan arah: maksimal SATU dari merek yang selalu dipakai AI (Linear, Stripe, Notion, Vercel, Duolingo, Airbnb), dan bukan yang dominan. Untuk patokan mutu tidak ada batas; justru merekalah ukurannya.

## 5. Kunci referensi (wajib di DESIGN.md bagian Referensi)
| Referensi | Peran | Keputusan yang diambil, dengan ukuran | Dipakai di | Tidak diambil |
|---|---|---|---|---|
Contoh isi yang sah: "nama 40 px, alasan 16 px (2,5 : 1), satu orang per layar". Contoh yang tidak sah: "tipografi modern".
Setiap keputusan besar (susunan, skala huruf, kepadatan, warna utama) harus bisa ditelusuri ke satu baris tabel ini atau pengguna di PRD; butir cadangan resep dasar (`identitas.md` bagian 2) hanya untuk yang tidak terjawab. Tidak bisa = selera bawaan model; ganti.
