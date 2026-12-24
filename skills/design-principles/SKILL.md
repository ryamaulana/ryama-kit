---
name: design-principles
description: Prinsip desain visual dan UX bersumber (riset, NN/g, WCAG, Apple, GOV.UK, Baymard) beserta cara mengujinya pada screenshot. Dipakai ui-designer saat membuat dan ui-critic saat menilai.
---

# Prinsip desain

Tiap prinsip punya **uji** pada screenshot. Designer memakainya sebelum membuat, critic menyebut prinsip yang dilanggar beserta buktinya. Sumber tiap butir ada di `PRINSIP.md` di folder referensi kit; tidak perlu dibuka saat bekerja. Bila skill lain berbeda (mis. `ux-designer`, `ux-writing`, `antislop`), berkas ini menang.

## 0. Yang utama: sederhana dan akrab
Orang menilai indah atau tidak dalam sekejap, dan yang dinilai paling indah adalah yang **sederhana sekaligus mirip bentuk yang lazim untuk jenisnya**. Bentuk asing dinilai lebih jelek walau sederhana. Jadi layar kerja memakai bentuk lazim; kekhasan ditaruh di logo, momen, halaman depan, huruf, warna aksen, dan nada bicara. "Biasa" bukan temuan; berantakan, asing, atau tidak jelas urutannya adalah temuan.

## A. Visual
| Prinsip | Uji pada screenshot | Kegagalan umum |
|---|---|---|
| **Hierarki** | Sipitkan mata: yang terbaca ke-1, 2, 3 sesuai tujuan layar? Dalam satu bagian cukup tiga tingkat: besar, sedang, kecil | semua setara, atau tujuh tingkat bersaing |
| **Satu fokus** | Sebut satu elemen terkuat. Fokus boleh menang lewat ukuran, warna, atau posisi; pada daftar atau form, fokusnya daftar atau form itu | tiga ajakan sama kuat |
| **Kontras** | Teks 4.5:1. Teks sekunder diredupkan secukupnya, tidak sampai sulit dibaca | abu muda di atas putih |
| **Kedekatan** | Jarak dalam grup lebih kecil dari antar grup; label menempel pada isiannya. Satu pemisah per tingkat (kotak, garis, ATAU jarak) | kotak di dalam kotak di dalam kotak |
| **Kesamaan** | Yang sejenis tampil sama; beda tampilan = beda arti | kartu dibesarkan supaya "berirama" |
| **Perataan dan keseimbangan** | Tarik garis tepi; tidak ada sisi berat atau kosong tanpa alasan | meleset beberapa piksel |
| **Konsistensi** | Satu keluarga di semua layar: huruf, warna, jarak, komponen | tiga gaya tombol |

## B. Cara pakai
- **Keadaan terlihat.** Aksi punya tanda langsung; > 1 detik tanda memuat; > 10 detik kemajuan dalam persen. "Belum ada data" tidak boleh muncul selama masih memuat.
- **Bahasa dan kebiasaan pengguna (Jakob).** Letak navigasi, kontrol, dan arti warna mengikuti kebiasaan. Uji: tunjuk aksi utama, jalan kembali, dan arti status tanpa petunjuk; tidak bisa = temuan tinggi.
- **Mengenali, bukan mengingat.** Pilihan dan bahan keputusan terlihat di tempatnya. Yang membatasi adalah isi yang harus diingat (sekitar 4 kelompok), BUKAN jumlah menu atau item yang terlihat; jangan memotong menu karena "7±2".
- **Pilihan (Hick).** Kurangi pilihan setara saat memutuskan; tandai yang disarankan. Daftar yang dicari namanya boleh panjang asal terurut dan bisa dicari.
- **Sasaran (Fitts).** Sentuh 44-48 px, tetikus minimal 24 px; yang berbahaya dijauhkan dari yang sering ditekan.
- **Cegah salah, lalu urungkan.** Aksi rutin: langsung jalan + Urungkan. Konfirmasi hanya untuk yang berat dan tidak bisa dibalik, menyebut objek dan akibatnya, tombolnya kata kerja ("Hapus 12 siswa"), bukan "Ya".
- **Navigasi terlihat.** Desktop: menu utama tidak disembunyikan di balik ikon. HP: tujuan utama di bilah bawah atau terlihat sebagian; ikon menu untuk sisanya.
- **Ikon berlabel.** Label selalu terlihat, bukan hanya saat hover.
- **Dipindai, bukan dibaca.** Kata pembeda di dua kata pertama judul, tautan, dan baris daftar. Baris yang semuanya diawali kata sama = temuan.

## C. Form dan tabel
- Form satu kolom (yang memang sepasang, mis. kota dan kode pos, boleh sebaris). Tandai yang wajib DAN yang opsional.
- Jangan menegur selagi mengetik. Periksa saat dikirim; isian yang sulit (sandi, format khusus) boleh diperiksa saat ditinggalkan. Pesan hilang begitu isinya benar.
- Gagal kirim: pesan di sebelah isiannya, ditambah ringkasan bertautan di atas bila form panjang. Isi tidak hilang.
- Tombol kirim tetap aktif; menekannya menjelaskan apa yang kurang. Tombol mati tanpa alasan = temuan.
- **Tabel** bila orang membandingkan atau mencari baris; **kartu** bila menjelajah isi beragam atau bergambar. Tabel mendukung: mencari, membandingkan, membuka satu baris, menindak banyak baris. Kolom pertama nama yang dikenal manusia, bukan kode.

## D. Aksesibilitas (WCAG 2.2 AA, tidak bisa ditawar)
Selain kontras, keyboard, dan ukuran sasaran: elemen berfokus tidak tertutup header lengket atau bilah bawah; semua yang bisa diseret punya cara tanpa menyeret; yang sudah diisi tidak ditanya lagi dalam alur yang sama; kata sandi boleh ditempel dan diisi pengelola sandi; bantuan di letak yang sama tiap layar; arti tidak hanya lewat warna.

## E. Cara memakainya
**Designer:** tulis di `docs/DESIGN.md` titik fokus, urutan baca, dan bentuk lazim yang dipakai (dari referensi mana) untuk tiap layar. Tidak bisa menjawab = belum siap menggambar.
**Critic:** skor 1-5 untuk hierarki, kontras, penekanan, kesatuan, proporsi, dan konsistensi, dengan bukti. Uji satu fokus berlaku di semua layar. **Uji tutup logo hanya untuk papan, momen, dan halaman depan.**
**Angka** di kit yang bukan WCAG adalah patokan awal. Menyimpang boleh bila hasilnya lebih baik di sebelah referensinya; yang tidak bisa ditawar hanya bagian D.
