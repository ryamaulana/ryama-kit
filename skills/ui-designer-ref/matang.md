# Matang: bedanya sketsa rapi dan produk jadi

Dibaca sebelum menggambar layar apa pun selain lo-fi. Desain bisa lolos semua larangan tetapi tetap terlihat seperti wireframe berwarna. Tidak salah belum berarti jadi.
Lihat `contoh/kalibrasi-hp.png` (kiri polos, kanan matang) dan `contoh/kalibrasi-meja.png` (atas polos, bawah matang): isi dan aksi tiap pasang sama, yang berbeda hanya penyelesaiannya. Kedua produk sengaja berbeda bidang, perangkat, warna, huruf, sudut, dan susunan: **yang sama di antara keduanya itulah standarnya, yang berbeda adalah gaya.** Jangan meniru warna, huruf, susunan, atau ciri keduanya. Bila hasilmu mirip salah satunya, itu bias; ganti warna, huruf, dan gambar dengan milik produkmu.
Contoh dan angka di berkas ini berlaku untuk produk apa saja; butir yang datanya tidak ada di produkmu dilewati, bukan diada-adakan.

## 1. Kaya dari isi yang ada, bukan dari fitur baru
Sebelum menggambar, untuk tiap data di lo-fi tanya: bentuk apa yang membuatnya dikenali tanpa dibaca?
| Data | Bentuk matang | Bentuk polos |
|---|---|---|
| Orang | foto atau avatar inisial berwarna + nama tebal + peran kecil | nama saja |
| Jenis/kategori | ikon kecil + label | teks abu |
| Status | label berwarna lembut; perubahan ditulis dari -> menjadi | kalimat |
| Berkas/foto | foto contoh berlisensi bebas atau ikon jenis berkas + tanda perbesar; surat tiruan hanya berupa teks biasa, tanpa cap, wajah, atau tanda tangan gambar sendiri | kotak "Foto surat" |
| Waktu | dikelompokkan per hari, relatif bila membantu | tanggal diulang tiap baris |
| Jumlah | lencana di menu dan tab | angka dalam kurung |
| Kemajuan/jadwal | bilah, kalender, garis waktu | kalimat |
Tidak menambah fitur, field, atau aksi. Hal baru yang sungguh berguna = "Usulan ubah lo-fi".

## 2. Kerangka lengkap
- Logo sungguhan (dari langkah identitas), bukan `[LOGO]`. Menu dengan ikon dan keadaan aktif yang jelas. Bilah atas: tempat sekarang/jalan kembali di kiri, konteks dan pengguna (avatar, nama, peran) di kanan. Keluar/akun terpisah di bawah menu.
- Judul layar = nama halaman atau tindakan pendek, bukan kabar keadaan. Kalimat di bawahnya hanya bila halaman itu perlu dijelaskan. Lalu saringan. Isi di atas permukaan putih; latar halaman sedikit lebih gelap, sehingga ada lapisan.

## 3. Permukaan dan warna
- Gaya permukaan (datar, bergaris, berbayang, bertekstur, terang, gelap) berasal dari konsep arah di DESIGN.md. Kit tidak punya gaya bawaan. Sekali dipilih, dipakai konsisten di semua layar.
- Yang wajib hanya fungsinya: latar, isi, dan yang melayang bisa dibedakan sekilas; yang bisa ditekan terlihat bisa ditekan.
- **Batas antar bagian terlihat sekilas** dari permukaan, kepala bagian, garis, atau bayangan. Semua putih bergaris tipis dengan bobot sama = datar.
- **Bidang warna penuh** dipakai untuk hal terpenting atau kerangka (mis. menu), dan bukan syarat. Layar tugas sekitar 10% area; dashboard boleh lebih selama masalah tetap paling menarik mata. Penekanan datang dari ukuran, bobot, dan posisi dulu. Warna status hanya untuk status.

## 4. Ikon
- Satu keluarga, dari kit: `node "$HOME/.claude/skills/ui-designer-ref/ikon.js" cari <kata Inggris>` lalu `pasang` (HTML) atau `svg` (FigCraft lewat `file.import`, aplikasi). Pilih bobot sesuai karakter arah: regular tenang, bold tegas, fill ramah, duotone hangat. Yang aktif boleh fill.
- WAJIB di menu. Di tempat lain dipakai bila mempercepat pengenalan (jenis item, bilah atas, keadaan kosong); tombol tidak perlu ikon. Ukuran 16-20 px, sejajar optik dengan teks.
- Tetap dilarang: ikon tanpa arti (kilau, roket), ikon besar dalam lingkaran sebagai pengisi, emoji. Label ikon selalu terlihat, bukan hanya saat hover; pengecualian hanya ikon yang sangat umum (cari, tutup).

## 5. Tombol dan kontrol
Tiga tingkat yang terlihat beda: utama terisi (satu per layar), kedua bergaris berwarna aksen, ketiga bergaris netral. Tinggi 36-44, kata kerja. Di daftar, seluruh baris bisa ditekan; tombol di tiap baris hanya bila keputusan memang bisa diambil tanpa membuka rinciannya, dan yang terisi paling banyak satu, di baris yang paling mendesak.

## 6. Teks
Bobot mengikuti karakter arah; yang wajib hanya konsisten dan tidak semuanya tebal. Hierarki boleh datang dari ukuran, warna teks, atau jarak saja. **Porsi teks mengikuti gunanya.** Golongkan tiap teks dan angka sebelum menggambar: **tindakan** (yang membuat orang bergerak: masalah, alasannya, tenggat, data yang belum lengkap) = gelap dan jelas, dekat dengan angka atau tombolnya; **keadaan** (jawaban atas pertanyaan layar) = angka besar atau bentuk; **keterangan** (jam diperbarui, sumber, pembanding, nama pelengkap) = kecil dan redup. Hanya keterangan yang boleh kecil dan redup. Dua teks yang golongannya beda tidak boleh segaya. Tanggal, jam, dan kata pendek tidak boleh patah baris. Lebar kolom ditentukan isinya.

## 7. Susunan, lalu detailing
### Susunan (H1-H6): diputuskan sebelum menggambar layar apa pun
Detailing tidak bisa menyelamatkan susunan yang salah. Satu H gagal = susun ulang dulu, jangan memoles.

| # | Aturan | Gagal bila |
|---|---|---|
| H1 | Urutan mengikuti akibat bila terlambat diketahui: (1) harus ditindak sekarang, (2) keadaan sekarang, (3) rujukan. Tulis ketiganya di "Urutan baca" sebelum menggambar | urutannya menyalin PRD, UX, atau lo-fi |
| H2 | Dashboard: jawaban atas pertanyaan layar yang paling menonjol, dalam bentuk yang paling cocok (angka, daftar, kalender, peta, atau grafik). Ada masalah: terlihat tanpa menggulir dan paling menarik mata. Jawabannya belum pasti (data kurang) = keraguannya menempel di sebelahnya. Dari angka kemajuan, tampilkan sisi yang dipakai bertindak: sisanya bila harus dikejar, capaiannya bila itu yang ditanyakan | semua unsur sama besar; masalah harus digulir; angka yang tampil tidak mengubah apa pun yang dilakukan pengguna |
| H3 | Satu masalah tampil di satu tempat: objek, sebab, akibat, dan aksinya dalam satu baris. Ringkasan boleh menghitungnya, tidak mengulang rinciannya | objek yang sama muncul di dua daftar atau lebih |
| H4 | Aksi memperbaiki sebabnya, bukan membuka gejalanya | angka rendah karena data belum masuk, tetapi tombolnya "Lihat laporan" |
| H5 | Bobot visual (luas x kontras) mengikuti H1. Bentuk hiasan tidak dipakai di isi layar kerja | label nama lebih berat daripada masalahnya; daftar, kartu, atau grafik dipotong mengikuti bentuk ciri |
| H6 | Ringkasan periode (minggu, bulan) yang diminta UX.md adalah keadaan: punya bagian sendiri dengan angka dan bentuk yang mudah dibandingkan, ditambah tautan ke layar rincinya. Yang boleh satu baris di akhir hanya pemberitahuan tanpa tenggat, dan intinya tetap tebal | ringkasan penting menjadi kalimat berisi deretan angka; ukurannya sama dengan tanggal |

**Dasar:** sebelum H1, baca tabel Susunan di `docs/referensi/KAMUS.md`; belum ada = buat dulu (`referensi.md` bagian 0). Menyimpang dari urutan yang lazim boleh, dengan alasan tertulis.
**Lo-fi mengunci aksi, isian form, dan alur, bukan urutan, bobot, atau letak informasi.** Urutan informasi di UX.md juga bukan kunci. Menggabung, menyembunyikan saat normal, atau memindah informasi yang hanya dibaca langsung dikerjakan (syaratnya di `figcraft-desain`), bukan dijadikan usulan; tulis di laporan sebagai "Susunan yang diubah dari lo-fi: dari | menjadi | aturan H". "Sudah begitu di lo-fi" bukan alasan melanggar H atau D.
**Bukti:** kecilkan layar ke lebar 300 px dan buramkan. Bentuk terberat harus jawaban layar dan masalah yang perlu ditindak (layar tugas: urutan (1) di H1). Tulis ketiganya.

### Detailing (D1-D12)
Dikerjakan sekali setelah pemilik memilih arah, di layar kerja utama, lalu hasilnya dibawa ke layar lain. Detailing memperdalam yang sudah ada: konsep, gaya, fitur, dan field tidak berubah. Menambah cahaya, bayangan, gradasi, tekstur, atau animasi supaya terlihat ramai BUKAN detailing.
Angka jarak, huruf, kontras, target sentuh, dan state komponen sudah diatur dan diukur `ui-craft`; di sini hanya yang tidak bisa diukur skrip.

| # | Aturan | Gagal bila |
|---|---|---|
| D1 | Data yang tidak ada ditulis tidak ada, dan dibedakan dari gagal dimuat | tempatnya kosong tanpa keterangan, atau "Belum ada" muncul selagi masih memuat |
| D2 | Bahan untuk memutuskan terlihat di tempat keputusan diambil | pengguna harus membuka layar lain atau mengingat |
| D3 | Beda ukuran, warna, atau posisi antar item sejenis = beda arti, dan artinya tertulis | satu item lebih besar hanya karena urutannya pertama |
| D4 | Satu informasi muncul sekali per item; yang sama untuk semua item naik ke judul kelompok | kata yang sama berulang di tiap baris |
| D5 | Teks secukupnya, dengan kata dari KAMUS.md. Data yang selalu ditampilkan produk sejenis tetap tampil. Uji hapus: tutup tiap teks; keputusan pengguna tetap sama = pindah ke rincian (field tidak hilang dari produk). Baris boleh nama + rincian atau satu kalimat utuh yang wajar (siapa, apa, berapa); jangan potongan kata. Angka = label + nilai + maks satu pembanding; pemberitahuan = satu kalimat. Isi yang ditulis pengguna (alasan, pesan) dan peringatan yang akibatnya penting tidak dihitung | ambang aturan ("di bawah 85%"), rincian angka, atau "Aktif" tertulis di tiap baris |
| D6 | Setiap aksi punya tanda langsung (< 0,1 detik), tanda memuat bila > 1 detik, persentase bila > 10 detik, dan hasil yang menyebut objeknya | layar diam, atau hanya "Berhasil" |
| D7 | Aksi yang mengubah data bisa diurungkan; bila tidak bisa, akibatnya disebut sebelum ditekan | akibat baru diketahui setelahnya, atau aksi rutin selalu ditanya "Yakin?" |
| D8 | Pesan gagal menyebut apa yang terjadi dan langkah berikutnya; isian pengguna tidak hilang | "Terjadi kesalahan" |
| D9 | Layar tetap utuh dengan isi terpendek, terpanjang, nol, satu, dan jumlah terbanyak yang wajar menurut PRD | hanya rapi dengan data contoh |
| D10 | Setelah item selesai, posisi pengguna terjaga dan item berikutnya jelas | daftar melompat, fokus hilang |
| D11 | Sejajar secara optik: ikon dengan teks, angka dengan angka, tombol dengan tombol di semua baris, termasuk baris yang jenisnya berbeda; judul dan tanggal tidak patah canggung | meleset saat diperbesar 200% |
| D12 | Layar kerja terasa sekeluarga dengan mereknya lewat warna aksen, huruf, nada bicara, dan momen (berhasil, kosong), bukan lewat bentuk ciri | bentuk ciri ditempel di layar kerja, atau layar kerja memakai huruf dan warna yang tidak ada di mereknya |

Angka, tanggal, dan jumlah di data contoh saling cocok (tab 5 = 5 baris; hari sesuai tanggalnya).

## 8. Cara mengerjakan
1. Buka layar kerja dengan data biasa, lalu dengan data D9. **H dulu:** daftar setiap objek dan angka yang tampil di lebih dari satu bagian (`objek | bagian mana saja | disatukan di mana`), lalu perbaiki sebelum lanjut ke D; layar dengan daftar pendek "terendah dulu" tidak mengulang baris yang sudah ada di daftar masalah. Setelah itu D1-D12 satu per satu: `nomor | temuan | perbaikan`, hanya yang ada temuannya. Kedua catatan ditulis di `docs/bukti/<slug>/detailing.md`, BUKAN di DESIGN.md: DESIGN.md dibaca ulang tiap sesi, jadi isinya hanya keputusan yang dipakai untuk membangun (maks 8 baris per layar).
2. Urutan perbaikan: yang membuat salah paham (D1, D2, D6-D8), lalu yang membuat lambat (D3-D5, D10), lalu kerapian (D9, D11, D12).
3. Satu putaran. Yang butuh field atau aksi baru = "Usulan ubah lo-fi", bukan ditambahkan sendiri.

## 9. Uji matang (skor 0-10; di bawah 8 = POLOS, belum boleh diserahkan)
Butir yang tidak berlaku dikeluarkan, lalu skor = lulus / butir berlaku x 10; sebut butir yang dikeluarkan dan alasannya.
- **Papan (sebelum arah dipilih)**: logo sungguhan · menu, jenis, dan aksi dikenali tanpa membaca semuanya · berkas dan orang punya wujud, bukan kotak abu · status berupa label · tingkat tombol terlihat · bobot huruf berjenjang · kolom dan tepi lurus · data contoh saling cocok.
- **Setelah detailing**: H1-H6 dan D1-D12. Satu H, atau D1, D6, D7, atau D8 gagal = belum lulus berapa pun skornya.
Halaman pemasaran, editorial, atau permainan: batas bidang warna, ikon di menu, dan tiga tingkat tombol tidak dipakai; penggantinya gambar atau produk asli, ritme antar bagian, dan satu ajakan yang jelas.
`papan.js` memeriksa sebagian (ikon, placeholder, bobot, ukuran huruf, tepi meleset). Lolos skrip bukan bukti bagus.
