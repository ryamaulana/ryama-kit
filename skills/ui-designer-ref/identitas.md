# Identitas: bahan yang membuat produk punya wajah sendiri

**Semua contoh di berkas referensi ini hanya cara berpikir.** Bidang, benda, warna, atau susunan dari contoh tidak boleh muncul di hasil kecuali PRD produk ini memang tentang itu. Jangan membawa apa pun dari proyek lain di komputer yang sama.

Dibaca untuk mode `identitas-3` dan `papan arah X`. Alasannya: desain bagus di proyek yang sudah punya nama, logo, dan karakter, tetapi generik di proyek yang tidak punya apa-apa. Token yang rapi di atas produk tanpa identitas hanya menghasilkan template dengan warna lain. Tugasmu membuat bahan itu, bukan menunggu pemilik mengarahkannya.
Sebagian kerangka (sistem logo, uji 16 px, posisi dan apa yang ditolak) diadaptasi dari rampstackco/claude-skills `brand-identity` dan `brand-ideation` (MIT, lihat SOURCE.txt).

## 1. Inventaris merek (sebelum mengarang apa pun)
Cari di folder proyek dan catatan pemilik: nama, logo, warna, karakter/maskot, ilustrasi, foto, website atau media sosial yang ada, brosur, cara bicara. Tulis tabel `bahan | path | boleh diubah?`.
- **Merek sudah ada:** JANGAN membuat nama, logo, atau warna utama baru. Tiga kandidat = tiga cara berbeda mengolah aset itu, dan ciri milik (langkah 3) diambil dari aset itu. Aset orang (muka, foto) hanya dipotong, tidak digambar ulang.
- **Belum ada:** lanjut langkah 2. Nama yang hanya menjelaskan kategori ("Aplikasi Kasir Online") dihitung belum ada.

## 2. Bahan dari dunia penggunanya
Dari PRD/UX tulis 12 hal konkret di sekitar pengguna saat memakai produk: benda, tempat, gerakan tubuh, ucapan, bunyi, kebiasaan, tulisan tangan. Harus bisa difoto atau didengar; "kepercayaan" dan "kecepatan" bukan bahan.
Coret yang pasti dipikirkan semua pesaing: centang, perisai, roket, grafik naik, gelembung chat, topi toga, jabat tangan, huruf pertama nama dalam kotak membulat. Coret juga yang tidak bisa bekerja di layar.

## 3. Satu ciri milik, di tempat yang tepat
Tiap kandidat memilih SATU bahan sebagai ciri milik. **Tempatnya: logo, halaman depan, layar momen, keadaan kosong, ikon aplikasi, dan materi promosi.** Isi layar kerja (daftar, tabel, kartu, form, grafik) memakai komponen biasa; mereknya terasa dari warna aksen, huruf, dan nada bicara. Dasarnya 61 dari 62 layar produk bagus yang diperiksa (`referensi/ANALISIS.md`). Di layar momen, ciri berubah mengikuti keadaan; isi tabel ini:
| Keadaan | Ciri menjadi apa |
|---|---|
| berhasil | |
| menunggu keputusan | |
| gagal atau terlambat | |
| kosong | |
Contoh cara berpikir (jangan ditiru): pada produk antrean praktik dokter, kursi ruang tunggu menjadi ciri; kursi terisi = pasien hadir, kursi kosong = belum datang, kursi bergeser = giliran maju. Itu untuk layar momen di ruang tunggu; daftar pasien di meja admin tetap daftar biasa.

## 4. Isi tiap kandidat (`docs/mockups/arah-a|b|c/DESIGN.md`, bagian Identitas)
- **Nama**: pakai nama yang ada. Bila belum ada, satu usulan (mudah diucapkan dan dieja dalam bahasa penggunanya) + alasan. Cek satu pencarian: dipakai produk sejenis, atau domain utamanya (.com/.id sesuai pasar) terlihat sudah dipakai situs aktif = ganti sebelum diajukan. Tulis "belum dicek merek dagang dan domain".
- **Posisi**: satu kalimat apa yang dibela produk ini + satu kalimat apa yang sengaja DITOLAK.
- **Ciri milik** + tabel langkah 3.
- **Logo**: nama produk ditulis dengan huruf dari `font.js`, diatur jarak dan bobotnya. Simbol (untuk 16 px dan ikon aplikasi): huruf pertama dengan huruf yang sama, atau satu ikon jadi dari `ikon.js`/CC0 di atas bidang warna. Jangan menggambar simbol sendiri. Terbaca di 16 px dan jalan satu warna. Tulis di laporan: ikon umum tidak bisa dijadikan merek dagang; produk yang serius dijual sebaiknya memesan logo ke desainer.
- **Suara**: empat kalimat jadi untuk berhasil, gagal, kosong, dan mengajak. Seperti orang yang dikenal pengguna, tetap jelas; di galat, kejelasan menang atas gaya.
- **Warna**: asalnya dari bahan yang sama (sebut bendanya) + warna yang dipakai pesaing dan dihindari.
- **Huruf**: pilih dari `node "$HOME/.claude/skills/ui-designer-ref/font.js" daftar`, alasan dari ciri atau suara. Font di luar daftar hanya bila merek pemilik memang memakainya dan berkasnya ada di proyek. JANGAN meminta pemilik memasang font.
- **Bentuk layar kerja**: bentuk yang paling lazim untuk tugas itu di produk bagus (sebut 3 referensinya) + kenapa cocok untuk tugas dan jumlah item ini. Tidak perlu unik, tetapi beda dari dua kandidat lain.

**Jakob's Law: wajah boleh baru, cara pakai harus sudah dikenal.** Orang menghabiskan sebagian besar waktunya di aplikasi lain, jadi mereka berharap produk ini bekerja seperti itu. Sebelum menulis "Bentuk layar", isi tabel **Yang sudah dikenal** (ambil dari `docs/UX.md` bila ada; bila tidak, turunkan dari pengguna di PRD dan tandai asumsi): `kebiasaan pengguna | dari aplikasi atau benda apa | dipakai di layar ini sebagai apa`, 3-6 baris.
- **Ikut kebiasaan (tidak boleh diciptakan ulang):** letak navigasi, jalan kembali, pencarian, dan aksi utama; bentuk tombol, isian, tab, centang, dan tautan; arti ikon dan warna status; gerakan sentuh; urutan form, masuk, dan bayar; istilah.
- **Boleh khas:** ciri milik, logo, huruf, warna, ilustrasi, suara, gerak, skala dan ritme, dan susunan layar momen serta halaman depan. Isi utama boleh berupa denah atau bentuk lain dari dunia nyata hanya bila datanya memang begitu (denah meja restoran).
- **Isi utama layar kerja memakai bentuk yang sudah biasa** (daftar, tabel, kartu, form, kalender, percakapan, denah). Bentuk ciri milik tidak membungkus atau memotongnya. DILARANG menaruh alat baca baru di layar kerja: skala, grafik buatan sendiri, simbol, atau kode yang artinya harus dipelajari, walau idenya cerdas dan cocok dengan produknya. Tempat ide yang lebih berani adalah layar melihat dan layar momen, itu pun jawabannya tetap tertulis besar.
- **Ide bagus di tempat yang salah: pindahkan, jangan dibuang.** Golongkan dulu tiap layar: **memutuskan** (setujui, isi, bayar, kirim) atau **melihat** (statistik, kalender, riwayat, rekap, rincian). Pola, waktu, perbandingan, dan tren tempatnya di layar melihat, tanpa tombol aksi per baris, dalam bentuk yang sudah dikenal (kalender, garis waktu, grafik batang). Di layar memutuskan cukup kesimpulannya, satu label atau satu angka, dengan tautan ke layar melihat bila lo-fi punya. Satu layar tidak mengerjakan keduanya sekaligus.
- **Tiap elemen harus membantu keputusan.** Untuk tugas utama layar itu tulis: apa yang perlu dibaca orang sebelum menekan tombol (maks 4 hal). Elemen lain di antara nama dan tombol dibuang atau dipindah ke rincian. Informasi yang benar tetapi tidak dipakai memutuskan = beban.
- **Menyimpang dari kebiasaan** hanya bila keuntungannya bisa disebut untuk tugas itu (lebih sedikit langkah atau lebih sedikit salah), maksimal SATU per layar, dan tetap ada petunjuk yang terlihat tanpa pelatihan. "Supaya unik" bukan alasan. Tulis di "Pelanggaran disengaja".

**Tiga kandidat wajib berbeda di ciri milik, momen, dan karakter (huruf, nada, kepadatan).** Tata letak layar kerjanya juga berbeda, masing-masing bentuk yang SUDAH LAZIM untuk tugas itu (mis. daftar dengan aksi per baris, daftar + rincian di samping, satu per satu, tabel, papan, kalender). Tugasnya hanya punya satu bentuk yang masuk akal = tulis alasannya, baru boleh sama. Beda warna atau huruf saja dihitung satu kandidat. Tiap kandidat utuh dan tegas; jangan membuat satu aman, satu sedang, satu berani. **Suaranya juga harus beda:** maksimal satu kandidat bergaya poster (judul sangat tebal atau sempit di bidang warna pekat), dan minimal satu yang terang, lapang, dan berhuruf sedang (bobot judul paling tinggi 600). Khas tidak sama dengan keras: tokoh, gambar yang menjelaskan, dan detail juga bisa membuatnya diingat. Susunan momennya pun berbeda; warna arti (mis. hijau untuk berhasil) boleh sama, tetapi tidak semuanya bidang penuh dengan kata raksasa.

## 5. Uji sebelum menggambar (tulis hasilnya, ganti kandidat yang gagal)
1. **Tukar bidang**: ganti nama produk dengan aplikasi bidang lain (kasir, klinik, HRD). Dinilai dari papan dan momen, bukan layar kerja. Masih cocok = gagal.
2. **Hapus warna**: dalam abu-abu masih dikenali = lulus.
3. **Ceritakan**: bisa digambarkan ke teman dalam satu kalimat tanpa kata "modern", "bersih", "ramah" = lulus.
4. **Pakai tanpa diajari (Jakob)**: orang yang baru pertama membuka layar kerja bisa menunjuk letak aksi utama, jalan kembali, dan arti tiap status dari kebiasaannya di aplikasi lain. Harus dijelaskan dulu = gagal; perbaiki cara pakainya, bukan ciri miliknya.
5. **Tutup cirinya**: bayangkan ciri milik ditutup tangan. Tugas jadi lebih cepat tanpa ciri itu = ciri menghalangi, gagal. Bila yang harus dipelajari adalah ciri itu sendiri, ganti cirinya.
Uji 1, 4, dan 5 harus lulus bersama: khas di wajah, biasa di tangan. Bila bertabrakan, **mudah dipakai menang atas khas**.

## 6. Referensi (juga saat pemilik tidak memberi)
Ikuti `referensi.md` di folder ini: dua Pola, satu Rasa dari bidang lain, satu Benda; satu yang dominan; tabel kunci referensi dengan ukuran. Halaman depan pemasaran BUKAN referensi layar kerja. Referensi pemilik menang atas semuanya. Ketiga kandidat tidak boleh memakai referensi dominan yang sama.

## 7. Papan (mode `papan arah X`, HTML)
Di `docs/mockups/arah-x/`: jalankan `font.js salin docs/mockups/arah-x/fonts "<Family>" ...`, muat `fonts/fonts.css` dan `tokens.css`. Tiga berkas, isi dari PRD/LOFI (tanpa fakta karangan; muka orang di layar kerja = avatar inisial):
- `papan.html` (1440, satu halaman): logo besar + 32 px + 16 px + satu warna; ciri milik dalam empat keadaannya; empat kalimat suara; warna dan huruf dalam pemakaian nyata, bukan deretan kotak swatch saja.
- `momen.html`: SATU momen yang paling mewakili produk, di ukuran perangkat aslinya (`<meta name="papan-ukuran" content="LEBARxTINGGI">`). Di sinilah ciri paling keras. **Gambar utamanya, berurutan:** (1) isi itu sendiri yang dibesarkan sampai menjadi gambar (nama, angka, jam, foto pengguna, layar produk); (2) foto atau gambar dari pemilik; (3) foto, ilustrasi, ikon, atau 3D yang sudah jadi dari `GALERI.md` bagian "Aset jadi". Cara (1) dan (3) boleh digabung. Jangan menggambar benda sendiri. Benda yang disederhanakan menjadi beberapa bidang datar terlihat seperti buatan anak SD: dilarang sebagai gambar utama, cukup di logo. Uji: tunjukkan gambarnya tanpa teks; orang harus langsung menyebut bendanya.
- `kerja.html` (digambar di 1440, harus lolos di 1366x650 dan 1920; ukuran mengikuti `ukuran.md`; tombol utama diberi `data-aksi-utama`): layar kerja yang paling sering dipakai. Isi, field, dan aksi SAMA dengan lo-fi yang disetujui; susunannya bentuk lazim dari referensi, bukan salinan kerangka lo-fi. Tanpa bentuk ciri di dalam isinya. Navigasi, kontrol, dan letak aksi mengikuti tabel "Yang sudah dikenal"; tugas harus tetap cepat dan terbaca.
- `depan.html` (1440; WAJIB bila proyek punya halaman pemasaran): dua bagian saja, pembuka dan satu bagian yang menjelaskan cara kerja atau perbandingan. Aturannya "hangat dan menyambung" di `jenis-layar.md` bagian Pemasaran: tokoh yang utuh dan sedang melakukan sesuatu (foto orang dewasa berlisensi boleh), gambar yang ikut menjelaskan, dan benang yang menyambungkan kedua bagian. Ketiga arah memakai tokoh, susunan, dan suasana yang berbeda; tidak semuanya gelap, tidak semuanya judul raksasa di kiri. Ciri milik ikut tampil, tetapi tidak menggantikan tokohnya.
Semuanya memakai `matang.md`: ikon dari `ikon.js pasang docs/mockups/arah-x/ikon.js <bobot> ...`, logo jadi, avatar inisial, gambar mini berkas. Papan yang masih berisi kotak abu atau `[LOGO]` belum boleh diekspor. Wajah orang: inisial atau ikon orang, tidak digambar sendiri.
Beri atribut `data-merek` pada setiap logo dan nama produk (dipakai uji tutup logo).
Ekspor sekali: `node "$HOME/.claude/skills/ui-designer-ref/papan.js" ekspor docs/mockups/arah-x docs/desain/ekspor/arah-x`. Baris `TEMUAN` (font, luber, aksi utama tidak terlihat) wajib dibereskan. Lihat semua PNG dan `uji/kerja-1366.png` sekali, perbaiki sekali, ekspor lagi, selesai.
