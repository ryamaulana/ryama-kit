# Referensi

> **PRINSIP PERTAMA KIT INI: kalau mau karya yang bagus, cari dulu referensi karya yang bagus.**
> Tidak ada layar, tulisan, atau alur yang dibuat atau dinilai sebelum dibandingkan dengan karya nyata yang memang bagus. Prinsip ini menang atas aturan gaya lain di kit.

> **PRINSIP KEDUA: aset jadi, bukan buatan AI.** Foto, ilustrasi, ikon, dan simbol logo diambil dari karya yang sudah ada dan lisensinya jelas (`GALERI.md`, "Aset jadi"). Agent mengerjakan tata letak, huruf, dan warna; ia tidak menggambar.

## Isi folder
| Berkas | Untuk |
|---|---|
| `PRODUK.md` | Produk bagus yang sudah dibuka dan dilihat: tautan, gambar, apa yang bisa diambil |
| `PRINSIP.md` | Prinsip desain dengan sumber dan kekuatan buktinya, dan aturan kit yang dihapus karenanya |
| `ANALISIS.md` + `ANALISIS.tsv` | Pola dari 77 layar dan aturan kit mana yang didukung atau dibantah |
| `gambar/lembar/` | Gabungan layar per jenis; cara paling hemat untuk melihat 10 produk |
| `GALERI.md` | Tempat mencari lebih banyak, dikelompokkan menurut kebutuhan |
| `TULISAN.md` | Referensi tulisan di layar (UX writing) dan polanya |
| `daftar.tsv` + `kumpulkan.js` | Daftar layar yang diambil otomatis. `node referensi/kumpulkan.js` menyimpannya ke `gambar/kumpulan/`; yang sudah ada dilewati |
| `gambar/` | Tangkapan layar. Tidak ikut ke GitHub karena milik produk masing-masing |
| `masuk/` | Tempat pemilik menaruh gambar atau tautan yang ia suka. Tidak ikut ke GitHub |

## Cara memakai
1. Tentukan jenis layar yang dikerjakan (daftar tugas, dashboard, form, tabel, statistik, jadwal, katalog, halaman depan).
2. Buka `masuk/` dulu. Pilihan pemilik menang untuk rasa di halaman depan dan merek. **Di layar kerja ia dugaan, bukan bukti:** pemilik bukan penggunanya, jadi yang menang adalah tugas dan kebiasaan pengguna; ambil dari pilihannya hanya yang tidak memperlambat tugas, dan sebut yang tidak diambil beserta alasannya. Lalu lihat minimal **10 produk berbeda**, dihitung per produk, bukan per gambar: minimal 5 dengan jenis layar yang sama, minimal 3 dari luar bidang proyek ini. Halaman depan, papan merek, dan momen: minimal 5 di antaranya pemenang penghargaan dari "Basis rasa" di `GALERI.md` (gambar: `gambar/lembar/juara-*.jpg`). Di `PRODUK.md` kurang dari 10: cari sisanya lewat `GALERI.md` dan tambahkan ke `PRODUK.md`. Cukup sekali per jenis layar per proyek.
3. Lihat gambarnya, jangan hanya membaca catatannya. Tulis keputusan yang bisa ditunjuk beserta ukurannya.
4. Ambil **cara berpikirnya**: susunan, kepadatan, hierarki, cara menulis. Jangan menyalin logo, ilustrasi, warna merek, atau tata letak persis.
5. Sebelum hasil ditunjukkan ke pemilik, sandingkan dengan referensinya. Bila jelas di bawahnya, sebut tiga selisih terbesar dan perbaiki dulu.

## Cara menambah
Satu referensi = satu baris di `PRODUK.md`. Syaratnya: produk nyata yang dipakai orang, layarnya sudah dilihat, dan ada hal spesifik yang bisa diambil. "Keren" atau "rapi" saja belum cukup.
Referensi yang terlalu sering dipakai bisa membuat semua proyek mirip. Karena itu selalu lihat minimal 10 produk, jangan biarkan satu produk mendominasi, dan tambahkan yang baru tiap proyek.
