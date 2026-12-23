# Matang: bedanya sketsa rapi dan produk jadi

Dibaca sebelum menggambar layar apa pun selain lo-fi. Desain bisa lolos semua larangan tetapi tetap terlihat seperti wireframe berwarna. Tidak salah belum berarti jadi.
Lihat `contoh/kalibrasi-hp.png` (kiri polos, kanan matang) dan `contoh/kalibrasi-meja.png` (atas polos, bawah matang): isi dan aksi tiap pasang sama, yang berbeda hanya penyelesaiannya. Kedua produk sengaja berbeda bidang, perangkat, warna, huruf, sudut, dan susunan: **yang sama di antara keduanya itulah standarnya, yang berbeda adalah gaya.** Jangan meniru warna, huruf, susunan, atau ciri keduanya. Bila hasilmu mirip salah satunya, itu bias; ulangi dari ciri milik produkmu.
Contoh dan angka di berkas ini berlaku untuk produk apa saja; butir yang datanya tidak ada di produkmu dilewati, bukan diada-adakan.

## 1. Kaya dari isi yang ada, bukan dari fitur baru
Sebelum menggambar, untuk tiap data di lo-fi tanya: bentuk apa yang membuatnya dikenali tanpa dibaca?
| Data | Bentuk matang | Bentuk polos |
|---|---|---|
| Orang | foto atau avatar inisial berwarna + nama tebal + peran kecil | nama saja |
| Jenis/kategori | ikon kecil + label | teks abu |
| Status | label berwarna lembut; perubahan ditulis dari -> menjadi | kalimat |
| Berkas/foto | gambar mini yang mirip isinya (kop, baris, tanda tangan) + tanda perbesar | kotak "Foto surat" |
| Waktu | dikelompokkan per hari, relatif bila membantu | tanggal diulang tiap baris |
| Jumlah | lencana di menu dan tab | angka dalam kurung |
| Kemajuan/jadwal | bilah, kalender, garis waktu | kalimat |
Tidak menambah fitur, field, atau aksi. Hal baru yang sungguh berguna = "Usulan ubah lo-fi".

## 2. Kerangka lengkap
- Logo sungguhan (dari langkah identitas), bukan `[LOGO]`. Menu dengan ikon dan keadaan aktif yang jelas. Bilah atas: tempat sekarang/jalan kembali di kiri, konteks dan pengguna (avatar, nama, peran) di kanan. Keluar/akun terpisah di bawah menu.
- Judul layar + satu kalimat keadaan + saringan. Isi di atas permukaan putih; latar halaman sedikit lebih gelap, sehingga ada lapisan.

## 3. Permukaan dan warna
- Sekitar 85-90% netral. Aksen hanya untuk aksi utama, menu aktif, dan lencana. Warna status hanya di label dan pita tipis.
- **Bidang warna penuh maksimal 10% area layar kerja.** Kartu raksasa berwarna = sebab utama kesan mainan. Penekanan datang dari ukuran, bobot, dan posisi dulu.
- Kedalaman tipis: garis 1 px + bayangan 1-2 px pada permukaan; bayangan jelas hanya untuk yang melayang. Radius: kontrol 6-8, permukaan 10-14.
- Netral sedikit diwarnai aksen, bukan abu murni.

## 4. Ikon
- Satu keluarga, dari kit: `node "$HOME/.claude/skills/ui-designer-ref/ikon.js" cari <kata Inggris>` lalu `pasang` (HTML) atau `svg` (FigCraft lewat `file.import`, aplikasi). Pilih bobot sesuai karakter arah: regular tenang, bold tegas, fill ramah, duotone hangat. Yang aktif boleh fill.
- WAJIB di: menu, tab berjenis, jenis item, tombol utama, bilah atas, keadaan kosong. Ukuran 16-20 px, sejajar optik dengan teks.
- Tetap dilarang: ikon tanpa arti (kilau, roket), ikon besar dalam lingkaran sebagai pengisi, emoji. Ikon yang artinya tidak langsung jelas selalu didampingi label.

## 5. Tombol dan kontrol
Tiga tingkat yang terlihat beda: utama terisi (satu per layar), kedua bergaris berwarna aksen, ketiga bergaris netral. Tinggi 36-44, ikon + kata kerja. Aksi berulang di tiap baris tidak semuanya terisi.

## 6. Teks
Bobot 600-700 untuk judul, nama, dan angka; 500 untuk menu dan label; 400 untuk isi. Teks sekunder lebih kecil DAN lebih redup. Tanggal, jam, dan kata pendek tidak boleh patah baris. Lebar kolom ditentukan isinya.

## 7. Presisi
Semua baris berbagi kolom yang sama, termasuk baris yang jenisnya berbeda. Tepi kiri kartu sejajar tepat. Jarak antar kartu sama. Angka, tanggal, dan jumlah saling cocok (tab 5 = 5 baris; hari sesuai tanggalnya).

## 8. Jangan tertipu desain yang terlihat profesional
Referensi ramai sering punya cacat: huruf judul tercampur, tepi kartu meleset 3-5 px, tanggal patah tiga baris, menu yang sama muncul dua kali, angka tidak cocok, semua kartu sama penting sehingga tidak ada fokus. Ambil kelengkapan dan lapisannya; buang cacatnya dan jangan menambah widget supaya penuh.

## 9. Uji matang (skor 0-10; di bawah 8 = POLOS, belum boleh diserahkan)
Butir yang tidak berlaku (mis. produk tanpa data orang atau berkas) dikeluarkan, lalu skor = lulus / butir berlaku x 10; sebut butir yang dikeluarkan dan alasannya. Halaman pemasaran, editorial, atau permainan: aturan 10% bidang warna, ikon di menu, dan tiga tingkat tombol tidak dipakai; penggantinya gambar atau produk asli, ritme antar bagian, dan satu ajakan yang jelas.
logo sungguhan · ikon di menu, jenis, dan aksi · orang punya wajah atau avatar · berkas tampil sebagai gambar mini · status berupa label · tiga tingkat tombol terlihat · lapisan latar-permukaan-garis · bidang warna <= 10% · bobot huruf berjenjang · kolom dan tepi lurus.
`papan.js` memeriksa sebagian (ikon, placeholder, bobot, ukuran huruf, tepi meleset). Lolos skrip bukan bukti bagus.
