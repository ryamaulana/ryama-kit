# Analisis 104 layar terhadap aturan kit

25 Des 2026. Data per layar ada di `ANALISIS.tsv`. Tujuannya mencari aturan kit yang bertentangan dengan produk bagus, bukan membuat gaya baru.

## Bahan
| | Jumlah |
|---|---|
| Gambar terkumpul | 104 (87 dari skrip, 17 dibuka manual) |
| Tidak dipakai | 24: tertutup jendela atau pesan cookie, sedang pemeliharaan, belum termuat, hanya logo, atau hanya promosi |
| Tidak dihitung | 3 layar Mercury, supaya satu produk tidak lebih dari 3 |
| **Dipakai** | **77: 62 layar isi dan 15 halaman depan** |

## Temuan dari 62 layar isi
| Yang dicatat | Hasil |
|---|---|
| Judul | 53 nama halaman, bagian, atau tindakan pendek; 2 kabar keadaan (dua-duanya halaman status); 1 sapaan; 6 tanpa judul |
| Bentuk khas merek di dalam isi | 1 dari 62 (Excalidraw, tulisan tangan) |
| Bidang warna penuh yang besar | 10 dari 62 |

48 layar di antaranya berisi daftar atau kumpulan item:

| Yang dicatat | Hasil |
|---|---|
| Tombol bertulisan di tiap item | 0 dari 48 |
| Pemisah item | kotak 20, garis 15, jarak saja 13 |
| Isi item | nama dan rincian 36, kalimat utuh 12 |
| Nama item ditebalkan | ya 25, tidak 23 |

## Aturan kit yang diadu
| Aturan | Bukti | Keputusan |
|---|---|---|
| Ciri khas harus bekerja di layar kerja | bertentangan, 61 dari 62 tidak | **diganti**: ciri khas di logo, momen, halaman depan |
| Susunan layar kerja harus hanya masuk akal untuk produk ini; layar biasa dinilai GENERIK | bertentangan | **dihapus** |
| Tiga arah wajib berbeda susunan layar kerjanya | yang bertentangan hanya susunan yang tidak lazim | **diganti**: berbeda, tetapi semuanya bentuk lazim (sempat dihapus; hasilnya tiga arah bertata letak sama) |
| Maksimal 5 kata per baris | bertentangan, 12 dari 48 berupa kalimat utuh | **dihapus** |
| Judul layar + satu kalimat keadaan | bertentangan, 53 dari 62 hanya nama | **diganti** |
| Tombol di tiap baris | bertentangan, 0 dari 48 | **diganti**: seluruh baris bisa ditekan, tombol hanya bila bisa diputuskan tanpa membuka |
| Bobot 600-700 untuk judul, nama, dan angka | terbelah, 25 lawan 23 | **dilonggarkan** |
| Tombol utama wajib berikon | tidak didukung | **dihapus** |
| Bidang warna penuh maksimal 10% layar kerja | didukung, 52 dari 62 | dipertahankan |
| Daftar dipisah garis, bukan kotak (catatan 25 Des di PRODUK.md) | bertentangan, kotak justru terbanyak | **catatan diperbaiki** |
| antislop: uji ganti logo, "Sterile Default", larangan ikon garis tipis | bertentangan untuk layar kerja | **dikecualikan** di layar kerja, tetap berlaku di halaman depan |
| Masalah mendahului angka sehat, satu masalah satu tempat (H1-H6) | tidak bisa dilihat dari gambar | dipertahankan, sudah terbukti di satu layar |
| Umpan balik, urungkan, pesan gagal, data kosong (D1, D6-D10) | tidak bisa dilihat dari gambar | dipertahankan, prinsip kegunaan umum |

## Batasnya
- Pencatatan dilakukan satu penilai dari tangkapan layar, jadi angkanya kasar.
- Kebanyakan halaman publik. Layar persetujuan di balik login hanya sedikit (Mercury), jadi tombol di layar persetujuan belum terbukti kuat.
- Aplikasi HP Indonesia gagal terwakili: gambarnya hanya logo dan promosi.
- Gambar tidak membuktikan produknya mudah dipakai, hanya apa yang lazim di produk yang bagus.
