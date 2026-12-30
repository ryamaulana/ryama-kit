# Identitas: enak dilihat dulu, khas belakangan

**Semua contoh di berkas ini hanya cara berpikir.** Bidang, benda, atau warna dari contoh tidak boleh muncul di hasil kecuali PRD produk ini memang tentang itu. Jangan membawa apa pun dari proyek lain di komputer yang sama.

Dibaca untuk mode `identitas-3` dan `papan arah X`. **Pelajaran 29 Des 2026:** versi lama memaksa tiap arah punya konsep dari benda (sampul, plang, papan). Hasilnya unik, berat, dan ditolak pemilik berkali-kali; susunan lazim yang terang dan rapi langsung disukai. Jadi mulai dari susunan yang sudah terbukti enak, kerjakan dengan sangat rapi, lalu beri sedikit watak. Terlihat lazim BUKAN cacat.

## 1. Inventaris merek (sebelum mengarang apa pun)
Cari di folder proyek dan catatan pemilik: nama, logo, warna, karakter/maskot, ilustrasi, foto, website atau media sosial yang ada, brosur, cara bicara. Tulis tabel `bahan | path | boleh diubah?`.
- **Merek sudah ada:** JANGAN membuat nama, logo, atau warna utama baru. Tiga kandidat = tiga cara berbeda mengolah aset itu. Aset orang (muka, foto) hanya dipotong, tidak digambar ulang.
- **Belum ada:** lanjut langkah 2. Nama yang hanya menjelaskan kategori ("Aplikasi Kasir Online") dihitung belum ada.

## 2. Resep dasar
**Rasa dipilih dulu, baru angka.** Untuk tiap arah, tentukan terang atau gelap, jumlah dan keberanian warna, jenis huruf, kepadatan, dan bentuk sudut dari tiga hal: pengguna dan "Rasa pakai"-nya, merek pemilik, dan referensi dominan arah itu. Tulis alasannya satu kalimat per pilihan di DESIGN.md. Empat butir bertanda (cadangan) di bawah hanya mengisi pilihan yang tidak dijawab ketiganya, dan bukan alasan: "sesuai resep dasar" tidak menjelaskan mengapa cocok untuk produk ini. Uji: ganti nama produknya dengan produk lain dari bidang yang jauh; masih sama cocoknya = belum dipilih. Butir lain berlaku untuk semua.
- **Latar terang** (cadangan): putih atau tint sangat muda dari warna merek (kecerahan sekitar 95% ke atas). Bidang warna pekat dipakai untuk tombol dan aksen, bukan latar layar pembuka.
- **Satu warna merek** (cadangan) yang cukup gelap untuk tombol berteks putih, ditambah 2-3 tint muda untuk membedakan kelompok. Teks utama hampir hitam, teks kedua abu yang masih kontras.
- **Huruf sans yang ramah dan mudah dibaca** (cadangan), bobot judul 600-700. Judul pembuka desktop 48-60 px, judul bagian 36-44, isi 16-19. Huruf sempit, sangat tebal, tulisan tangan, atau judul di atas 72 px = perlu alasan.
- **Gambar utama mengikuti konteks** (`GALERI.md`): orang yang memakai, produknya, isinya, atau hasilnya, mana yang paling cepat menjelaskan. Memakai foto orang: dewasa, berlisensi, ekspresinya cocok, latarnya dirapikan bila mengganggu. Potongan layar produk yang asli boleh menemaninya bila ikut bercerita.
- **Penjelasan terlihat**: hal yang sulit dibayangkan pembeli diperlihatkan (layar produk, foto, contoh hasil, perbandingan, angka), bukan hanya ditulis. Hal yang sudah jelas dari kalimatnya cukup kalimat.
- **Tidak datar (halaman pemasaran)**: mata langsung tahu mana yang utama, mana pendukung, dan di mana satu bagian berakhir. Caranya bebas dan dipilih dari karakter merek: tumpukan lapisan, beda skala yang berani, foto besar, blok warna, huruf yang kuat, gerak, atau ruang kosong yang disengaja. Cara yang dipilih menang atas larangan antislop soal bentuk latar bila alasannya tertulis. Layar kerja mengikuti `matang.md` bagian 3.
- **Ornamen punya tugas, atau tidak dipakai.** Tugasnya salah satu dari: menyambung urutan, mengarahkan mata, membingkai fokus, mengelompokkan, menunjukkan skala atau data, atau membawa suasana merek. Tulis tugasnya satu kalimat di DESIGN.md; uji: tutup ornamennya, ada yang hilang selain ramainya? Halaman yang foto, produk, atau hurufnya sudah kuat boleh tanpa ornamen. Bentuknya berasal dari produk atau merek dan berbeda di tiap arah; kit tidak punya bentuk bawaan.
- **Jarak lapang dan seragam** (cadangan): isi 1120-1240 px, antar bagian 88-120 px, sudut 12-24 px, bayangan lebar dan tipis.
- **Watak datang dari yang kecil**: foto yang tepat, data contoh yang terasa nyata, kalimat yang hangat, satu detail pada logo. Satu detail saja, dan hilang pun halamannya tetap bagus.

## 3. Yang membuat arah ditolak
- Benda dari dunia pengguna dijadikan bentuk antarmuka (label buku, plang, tiket, kertas, papan tulis), tekstur bahan, atau huruf yang menirunya.
- Pemilik harus dijelaskan dulu maksudnya.
- Warna pekat memenuhi layar pembuka tanpa alasan di bagian 2, atau dua warna kuat yang bertabrakan.
- Orang kecil, membelakangi, terpotong, atau berwajah datar; ruang kosong besar yang tidak seimbang; unsur yang sama diulang tiga kali.

## 4. Isi tiap kandidat (`docs/mockups/arah-a|b|c/DESIGN.md`, bagian Identitas)
- **Nama**: pakai nama yang ada. Bila belum ada, satu usulan yang mudah diucapkan + alasan. Cek satu pencarian: dipakai produk sejenis atau domain utamanya aktif = ganti. Tulis "belum dicek merek dagang dan domain".
- **Posisi**: satu kalimat apa yang dibela produk ini.
- **Logo**: nama produk dengan huruf dari `font.js`. Simbol (16 px dan ikon aplikasi): huruf pertama atau satu ikon jadi dari `ikon.js`/CC0 di bidang warna. Jangan menggambar simbol sendiri. Tulis di laporan: ikon umum tidak bisa dijadikan merek dagang; produk yang serius dijual sebaiknya memesan logo ke desainer.
- **Suara**: empat kalimat jadi untuk berhasil, gagal, kosong, dan mengajak. Jelas dulu, hangat kemudian.
- **Warna**: warna merek + tint, dan kenapa cocok untuk pengguna ini. Tidak perlu berasal dari benda.
- **Huruf**: dari `node "$HOME/.claude/skills/ui-designer-ref/font.js" daftar`. Font di luar daftar hanya bila merek pemilik memakainya dan berkasnya ada. JANGAN meminta pemilik memasang font.
- **Keadaan** di layar momen: `berhasil | menunggu | gagal atau terlambat | kosong`, masing-masing warna arti + kalimatnya.
- **Bentuk layar kerja**: bentuk paling lazim untuk tugas itu (sebut 3 referensinya) + kenapa cocok.

**Jakob's Law: wajah boleh baru, cara pakai harus sudah dikenal.** Orang menghabiskan sebagian besar waktunya di aplikasi lain, jadi mereka berharap produk ini bekerja seperti itu. Sebelum menulis "Bentuk layar", isi tabel **Yang sudah dikenal** (ambil dari `docs/UX.md` bila ada; bila tidak, turunkan dari pengguna di PRD dan tandai asumsi): `kebiasaan pengguna | dari aplikasi atau benda apa | dipakai di layar ini sebagai apa`, 3-6 baris.
- **Ikut kebiasaan (tidak boleh diciptakan ulang):** letak navigasi, jalan kembali, pencarian, dan aksi utama; bentuk tombol, isian, tab, centang, dan tautan; arti ikon dan warna status; gerakan sentuh; urutan form, masuk, dan bayar; istilah.
- **Boleh khas:** logo, huruf, warna, ilustrasi, suara, gerak, skala dan ritme, dan susunan layar momen serta halaman depan. Isi utama boleh berupa denah atau bentuk lain dari dunia nyata hanya bila datanya memang begitu (denah meja restoran).
- **Isi utama layar kerja memakai bentuk yang sudah biasa** (daftar, tabel, kartu, form, kalender, percakapan, denah). DILARANG menaruh alat baca baru di layar kerja: skala, grafik buatan sendiri, simbol, atau kode yang artinya harus dipelajari, walau idenya cerdas dan cocok dengan produknya. Tempat ide yang lebih berani adalah layar melihat dan layar momen, itu pun jawabannya tetap tertulis besar.
- **Ide bagus di tempat yang salah: pindahkan, jangan dibuang.** Golongkan dulu tiap layar: **memutuskan** (setujui, isi, bayar, kirim) atau **melihat** (statistik, kalender, riwayat, rekap, rincian). Pola, waktu, perbandingan, dan tren tempatnya di layar melihat, tanpa tombol aksi per baris, dalam bentuk yang sudah dikenal (kalender, garis waktu, grafik batang). Di layar memutuskan cukup kesimpulannya, satu label atau satu angka, dengan tautan ke layar melihat bila lo-fi punya. Satu layar tidak mengerjakan keduanya sekaligus.
- **Tiap elemen harus membantu keputusan.** Untuk tugas utama layar itu tulis: apa yang perlu dibaca orang sebelum menekan tombol (maks 4 hal). Elemen lain di antara nama dan tombol dibuang atau dipindah ke rincian. Informasi yang benar tetapi tidak dipakai memutuskan = beban.
- **Menyimpang dari kebiasaan** hanya bila keuntungannya bisa disebut untuk tugas itu (lebih sedikit langkah atau lebih sedikit salah), maksimal SATU per layar, dan tetap ada petunjuk yang terlihat tanpa pelatihan. "Supaya unik" bukan alasan. Tulis di "Pelanggaran disengaja".

**Tiga kandidat berbeda, tetapi ketiganya harus enak dilihat.** Bedanya: (1) gagasan pembukanya (apa yang pertama kali dilihat dan kenapa itu yang meyakinkan), gambar utama, dan susunannya, (2) warna dan huruf, (3) bentuk layar kerja, semuanya bentuk lazim; hanya satu bentuk yang masuk akal = tulis alasannya. Jangan mencari beda lewat konsep yang aneh.

## 5. Uji sebelum menggambar (tulis hasilnya)
1. **Sekali lihat**: orang awam langsung tahu ini apa dan merasa nyaman, tanpa penjelasan.
2. **Setara**: sebut 3 situs atau produk bagus yang susunannya mirip dan memang dipakai orang. Tidak ada = terlalu aneh.
3. **Pakai tanpa diajari (Jakob)**: aksi utama, jalan kembali, dan arti status langsung dikenali.
4. **Buang satu**: hapus unsur yang paling "berkonsep". Lebih enak tanpa itu = memang dibuang.
Bila bertabrakan: **mudah dipakai, lalu enak dilihat, baru khas.**

## 6. Referensi (juga saat pemilik tidak memberi)
Ikuti `referensi.md`. Pilih contoh karena susunan dan kerapiannya, bukan karena keberaniannya. Referensi pemilik menang untuk rasa. Ketiga kandidat tidak boleh memakai referensi dominan yang sama.

## 7. Papan (mode `papan arah X`, HTML)
Di `docs/mockups/arah-x/`: jalankan `font.js salin docs/mockups/arah-x/fonts "<Family>" ...`, muat `fonts/fonts.css` dan `tokens.css`. Tiga berkas, isi dari PRD/LOFI (tanpa fakta karangan; muka orang di layar kerja = avatar inisial; potongan layar produk yang tampil di halaman pemasaran ikut konteks ceritanya (`GALERI.md`), jadi boleh berisi foto):
- `papan.html` (1440, satu halaman): logo besar + 32 px + 16 px + satu warna; empat keadaan layar momen; empat kalimat suara; warna dan huruf dalam pemakaian nyata, bukan deretan kotak swatch saja.
- `momen.html`: SATU momen yang paling mewakili produk, di ukuran perangkat aslinya (`<meta name="papan-ukuran" content="LEBARxTINGGI">`). Satu pesan yang langsung terbaca; watak merek terasa dari warna, huruf, dan gambarnya. **Gambar utamanya, berurutan:** (1) isi itu sendiri yang dibesarkan sampai menjadi gambar (nama, angka, jam, foto pengguna, layar produk); (2) foto atau gambar dari pemilik; (3) foto, ilustrasi, ikon, atau 3D yang sudah jadi dari `GALERI.md` bagian "Aset jadi". Cara (1) dan (3) boleh digabung. Jangan menggambar benda sendiri. Benda yang disederhanakan menjadi beberapa bidang datar terlihat seperti buatan anak SD: dilarang sebagai gambar utama, cukup di logo. Uji: tunjukkan gambarnya tanpa teks; orang harus langsung menyebut bendanya.
- `kerja.html` (digambar di 1440, harus lolos di 1366x650 dan 1920; ukuran mengikuti `ukuran.md`; tombol utama diberi `data-aksi-utama`): layar kerja yang paling sering dipakai. Isi, field, dan aksi SAMA dengan lo-fi yang disetujui; susunannya bentuk lazim dari referensi, bukan salinan kerangka lo-fi. Navigasi, kontrol, dan letak aksi mengikuti tabel "Yang sudah dikenal"; tugas harus tetap cepat dan terbaca.
- `depan.html` (1440; WAJIB bila proyek punya halaman pemasaran): dua bagian saja, pembuka dan satu bagian yang menjelaskan cara kerja atau perbandingan. Aturannya "punya rasa dan menyambung" di `jenis-layar.md` bagian Pemasaran: satu gagasan pembuka yang jelas, gambar yang ikut menjelaskan, dan benang yang menyambungkan kedua bagian. Mulai dari resep dasar (bagian 2). Ketiga arah berbeda gambar utama, susunan pembuka, dan warna.
Semuanya memakai `matang.md`: ikon dari `ikon.js pasang docs/mockups/arah-x/ikon.js <bobot> ...`, logo jadi, avatar inisial, gambar mini berkas. Papan yang masih berisi kotak abu atau `[LOGO]` belum boleh diekspor. Wajah orang tidak digambar sendiri: inisial di layar kerja, foto berlisensi bila ceritanya butuh orang.
Beri atribut `data-merek` pada setiap logo dan nama produk (dipakai uji tutup logo).
Ekspor sekali: `node "$HOME/.claude/skills/ui-designer-ref/papan.js" ekspor docs/mockups/arah-x docs/desain/ekspor/arah-x`. Baris `TEMUAN` (font, luber, aksi utama tidak terlihat) wajib dibereskan. Lihat semua PNG dan `uji/kerja-1366.png` sekali, perbaiki sekali, ekspor lagi, selesai.
