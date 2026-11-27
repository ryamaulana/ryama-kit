# DESIGN.md · Arah B "Kota kanal, pagi sampai senja"

Status: Draft (arah B dipilih pemilik; `lengkapi arah` selesai 2026-11-26: layar kunci Kota, Gedung, Butuh kamu di 1440 dan 375 + page Komponen; perbaikan kritik ui-critic `docs/desain/kritik-arah-b.md` selesai 2026-11-27; gerbang 2 menunggu persetujuan pemilik).
Token mesin: `docs/mockups/arah-b/tokens.css`
Dasar: `docs/PRD.md` (v1.2), `docs/UX.md` (Approved), `docs/desain/LOFI.md` (Approved 2026-11-26; Kota dan Gedung dibuka ulang lalu disetujui ulang). Isi lo-fi tetap; sisa beda susunan ditulis di "Usulan ubah lo-fi".
Hi-fi: `docs/desain/arah-b.figcraft` (dari `lofi.figcraft`), ekspor `docs/desain/ekspor/arah-b/`.

## Kata pemilik yang dipegang
- "gua mau arah b, tapi gua mau lebih di enchant lagi. bener bener kaya kota hidup diatas air. gamau kaya 1 pulau 1 gedung. terus tambahin pemandangan yang lumayan banyak tapi visualinya tetep kasih kalo dia ga clickable selain yang gedung."
- Pilihan pemilik: daratan "Satu daratan besar bertepi air"; pemandangan "Perahu & kapal lewat", "Burung, awan, ombak", "Pohon, taman, kincir, lampu jalan", "Penduduk kecil berjalan"; penanda "Pudar + tanpa hover + kursor biasa"; waktu "Siklus pagi ke senja mengikuti jam".
- Putaran 3 (tentang hasil putaran 2): "oke ini udah bagus cuma kurang luas aja. terus pas gedungnya di klik gua bener bener masuk keliatan. mungkin kaya the sims kali ya?" Dibaca sebagai: (1) kota tidak boleh lagi terlihat seperti pulau di tengah bingkai; daratan menerus melewati tepi layar dan jauh lebih besar dari layar; (2) klik gedung = kamera masuk ke satu lantai yang terlihat dari dalam (dinding depan dipotong, perabot, penghuni di mejanya), bukan tumpukan lantai kecil dari luar.
- Putaran 4 (tentang hasil putaran 3): "kalo gagal jangan silang. lampunya merah aja. ruang kerja di perbesar ukuran gedungnya yang dibagian dalam". Dibaca sebagai: (1) jendela lantai gagal = lampu merah menyala, tanpa silang dan tanpa asap abu; (2) ruangan lantai yang dimasuki dibuat jauh lebih besar di layar (skala 5x, mengisi kanvas), fasad di bawahnya tinggal 2 lantai.
- Tetap dari sebelumnya: kota isometrik, gedung diklik membuka bagian dalam ruangan per lantai; tidak suka neon/cyberpunk gelap; laptop dan HP sama penting.

## Kesan (3 kata dari pemilik)
Hangat, ramai, terpercaya.
- Hangat: pasir, atap koral, dinding kapur; cahaya berubah pelan dari pagi ke senja mengikuti jam kamu.
- Ramai: satu kota utuh dengan jalan, kanal, jembatan, pasar, taman, kincir, pelabuhan; perahu lewat, burung, penduduk berjalan.
- Terpercaya: hanya gedung yang tegas (warna penuh + garis tinta); semua penanda status (jendela kuning, bendera jingga, asap berry, jendela merah) tidak pernah ikut berubah warna oleh waktu atau pemandangan.

## Konsep (1 kalimat)
Crew Control 2 terasa seperti kota kanal kecil yang hidup dari pagi sampai senja, karena pemilik memantau banyak proyek yang berjalan sendiri dan hanya turun tangan di gedung yang memanggilnya; ini terlihat dari satu daratan bertepi air tempat gedung proyek berdiri di petak bergaris tinta di antara pemandangan yang sengaja dipudarkan, bendera jingga di atap gedung yang butuh kamu, dan cahaya kota yang mengikuti jam tanpa pernah mengubah warna penanda.

## Referensi
Pemilik tidak memberi file referensi. Library desain tidak dipakai.
| Sumber | Prinsip yang diambil | Yang TIDAK diambil |
|---|---|---|
| Kata pemilik "kota hidup diatas air", "gamau 1 pulau 1 gedung" | satu daratan, air masuk ke kota lewat kanal dan kolam, pelabuhan di tepi | gugus pulau-petak arah B lama |
| Kata pemilik "kalo di klik ada detail dalem ruangan", "bener bener masuk keliatan" | dua tingkat pandang; tingkat kedua adalah isi satu lantai dari dalam | tampak samping; tumpukan lantai kecil dari luar (putaran 2) |
| The Sims (disebut pemilik) | dinding depan dipotong rendah supaya ruangan terlihat dari luar-atas; satu lantai sekali pandang dengan tombol naik/turun lantai; orang kecil di perabotnya; penanda di dekat yang butuh perhatian | permata hijau di atas kepala, panel kebutuhan, mode beli/bangun, uang, gaya 3D; penanda kita tetap bendera jingga |
| Diorama/papan permainan (umum) | petak bergaris untuk benda yang bisa dipakai | koin, nyawa, skor, HUD game |
| Peta kota bergaya ilustrasi (umum) | latar boleh ramai bila semuanya satu nada lebih lembut dari isi | label di setiap benda latar |

## Beda arah ini dari A dan C (6 aspek)
| Aspek | Arah B |
|---|---|
| Struktur layout | Kota = satu daratan isometrik bertepi air, kanal dan kolam di dalamnya; gedung proyek di petak tetap di antara blok pemandangan; Gedung = kamera bergeser, lantai terurai di kanvas, data di laci kanan 440 |
| Pasangan huruf | Tiny5 (angka papan, judul, label lantai, angka bendera) + Rubik (isi) |
| Suhu warna | Hangat terang, berubah pagi > siang > sore > senja; laut tetap biru-toska; jingga hanya untuk "butuh kamu" |
| Kepadatan | Tinggi di kanvas (pemandangan), papan data tetap lega |
| Gambar/grafis | Pixel art di kota DAN di UI (bingkai tebal, tombol bertangga) |
| Bentuk | Tanpa radius bulat; garis luar 2 px; bayangan blok tanpa blur |

## Daratan (grid isometrik)
- Proyeksi pixel 2:1, ubin 32 x 16 (1x), keluar 2x. **Putaran 3: daratan sekitar 60 x 60 ubin (kira-kira 5 kali layar 1440), lebih besar dari layar ke semua arah.** Layar pertama menunjukkan distrik proyek; daratan menerus melewati tepi atas, kiri, dan kanan; laut hanya di kiri bawah (pelabuhan). Tidak ada lagi tepi pulau yang terlihat mengelilingi kota.
- Air di dalam kota: sungai dari danau barat (keluar tepi kiri) menyusuri j=10 ke kolam tengah; kanal i=5 dari sungai ke pelabuhan; kanal j=-5 di utara; danau timur di atas api-gudang; teluk kecil di kanan bawah. Dinding tepi batu 6 px di semua tepi yang menghadap air. Jembatan di setiap jalan yang menyeberang air.
- Jalan tiap 5 ubin membagi daratan menjadi blok 4 x 4. Blok pemandangan di luar distrik dipilih bergilir (taman, hutan kecil, kebun, ladang + kincir, alun-alun + air mancur, pasar) supaya kota terasa berlanjut.
- Satu blok = satu petak proyek atau satu blok pemandangan. Proyek ke-n mendapat petak ke-n dari daftar tetap (urut kemunculan, posisi tidak pernah pindah; UX persetujuan 2). Satu proyek per kolom layar (kolom = i - j), supaya gedung tidak saling menutupi dan papan nama tidak menabrak. Delapan petak pertama tetap di distrik tengah (posisi putaran 2); petak 9 dan seterusnya di blok luar distrik (kanvas digeser, peta kecil menunjukkan letaknya).
- **Peta kecil** (pojok kanan atas kanvas, 286 x 272): judul "Peta kecil · 12 gedung", baris perbesaran [Perkecil] "1x · maks 2x" [Perbesar] (Perkecil nonaktif di 1x), daratan diperkecil 12x (kotak tinta = bagian yang terlihat, kotak bergaris = gedung, jingga = butuh kamu, termasuk di luar layar), keterangan "Jingga: butuh kamu · klik untuk pindah". Klik peta = kamera pindah. **Saat laci Butuh kamu terbuka** peta kecil bergeser ke kiri laci (kanan atas bagian kota yang masih terlihat, celah 16 dari papan angka; papan angka rapat ke gap 8) dan tetap berwarna penuh di atas kabut, supaya PRD F10 "peta kecil selalu terlihat" tetap benar.
- **Gedung terpotong di tepi** (lo-fi): kebun-data (tepi kiri, bendera 2) dan bot-laporan (tepi kanan); papan namanya dijepit ke dalam layar supaya tanda tetap terbaca. Dua gedung lain hanya di peta kecil. Total 12 gedung, 4 bekerja, 5 item menunggu (angka contoh lo-fi diselaraskan: lo-fi menulis 3 menunggu walau kebun-data 2 menunggu).
- Gedung fullstack tapak 2 x 2 ubin di tengah petak, 12 lantai x 8 px; lobi saja = rumah 1 x 1, 2 lantai.

## Masuk ke gedung (tingkat pandang kedua, putaran 3)
- Klik gedung: kamera mendekat ke gedung (280 ms), atap dan lantai di atas lantai terpilih memudar, lalu isi lantai terlihat dari dalam pada skala 3x (`--scale-room`). Kota tidak terlihat lagi kecuali lewat jendela ruangan; jalan pulang selalu ada: remah "Kota › ryama-kit" dan Keluar gedung (Esc) mengembalikan kamera ke posisi semula.
- Satu lantai sekali pandang, seperti rumah boneka dengan dinding depan dipotong rendah: lantai kayu, dua dinding belakang (jendela berisi laut dan awan, papan tugas, pintu lift), perabot (meja lantai dengan monitor, meja penghuni, rak, tanaman, karpet).
- Lantai = agent. Orang di ruangan = penghuni (skill yang terbukti termuat), duduk di meja; tamu (skill dipanggil sekarang) berdiri di depan pintu lift. Bendera jingga berdiri di meja lantai bila lantai menunggu kamu; jendela menyala merah (`--lamp-fail`) bila gagal; lampu meja kuning bila bekerja atau menunggu; ruangan abu tanpa orang bila belum bekerja.
- **Penanda gagal (putaran 4)**: lampu merah saja, di semua tempat: jendela lantai di kota dan di fasad, kotak kecil merah di tombol lift dan di lencana "Gagal". Tidak ada silang, tidak ada asap abu. Merah tidak boleh menjadi satu-satunya pembeda, jadi lampu merah SELALU berdampingan dengan kata "gagal" (lift: "gagal · t14"; papan nama: lencana "Gagal"; legenda: "Jendela merah: gagal"); di kota, gedung berjendela merah selalu punya papan berlencana "Gagal". Merah lampu (#E5332A) beda dari koral atap (#E2725B) dan berry boros.
- **Ukuran ruangan (putaran 4)**: `--scale-room` 5 (dari 3). Lantai 5 x 4 ubin, dinding 40 px (1x): ruangan 720 px lebar dan sekitar 560 px tinggi di kanvas 1020; orang 90-100 px, meja lantai 160 px. Ruangan memakai x 270-990 di kanan lift 216 px. Di bawahnya hanya 2 fasad lantai (lo-fi) berlabel yang bisa diklik; lantai ketiga memudar (dither) ke langit kabut `--sky`.
- Di bawah ruangan terlihat 2 fasad lantai (jendela dengan arti yang sama seperti di kota) dengan label "Lantai 6 · be · bekerja · t12" (klik = pindah lantai); lantai di atas dipotong. Jadi kamu tetap tahu sedang di lantai berapa.
- **Lift** (panel kiri kanvas, 216 px): 12 tombol urut lo-fi (11 cyber di atas ... 1 prd, L lobi); tiap tombol = nomor, nama agent, status berkata + kotak lampu (jingga = menunggu, merah = gagal, kuning = bekerja, gelap = diam, pasir = belum bekerja). Lantai terpilih gelap (tinta, teks terang); lantai bermasalah (gagal, menunggu) bergaris tebal. Di bawah judul lift ada dua tombol "↑ Naik" dan "↓ Turun" (tinggi 32, sekunder pasir), juga tombol panah atas/bawah keyboard; di HP tidak ada (ketuk baris lantai).
- Bendera di meja lantai memuat angka item lantai itu (Tiny5 48 di 1440, 24 di 375), sama dengan bendera atap di kota. Lift menggantikan daftar "Potongan lantai" di laci (Usulan ubah lo-fi 1).
- Lantai yang dibuka pertama: lantai dengan item Butuh kamu teratas di laci; bila tidak ada, lantai gagal; bila tidak ada, lantai bekerja teratas; bila tidak ada, lobi.
- Popover penghuni/tamu/lantai (UX 6.2) muncul di atas orang atau meja yang diketuk, tanpa pindah layar.

## Pemandangan tidak bisa diklik (aturan pembeda)
| | Gedung proyek + petaknya (bisa diklik) | Pemandangan (tidak bisa diklik) |
|---|---|---|
| Warna | penuh, token apa adanya | dicampur 32% ke `--scenery-haze` (pudar) |
| Garis | garis tinta `--outline` 1 px (2 px di 2x) di sekeliling gedung dan petak | tanpa garis tinta |
| Hover | gedung naik 4 px, papan nama garis 3 px, kursor tangan | tidak ada |
| Kursor / fokus | `cursor: pointer`, bisa difokus Tab (urutan = urutan kemunculan), Enter membuka | kursor biasa, tidak bisa difokus, `aria-hidden` |
| Isi | jendela, bendera, asap, tamu di pintu = status | jalan, kanal, jembatan, pohon, taman, bunga, kebun, ladang, kincir, alun-alun + air mancur, pasar, lampu jalan, penduduk, perahu, kapal, burung, awan, ombak |
- Legenda kota menulis satu baris: "Pudar: pemandangan, tidak bisa diklik".
- Tidak ada bangunan pemandangan yang mirip gedung (tanpa rumah atau menara hiasan), supaya "bangunan = proyek" tetap benar. Kincir sengaja berbentuk lain.
- Pemandangan tidak pernah memakai jingga `--wait-fill`, kuning `--lamp`, merah `--fail`, atau berry `--smoke-boros`. Lampu jalan memakai `--streetlamp-on` (putih hangat), bukan kuning jendela kerja.
- Awan hanya di atas laut, tidak pernah menutup petak proyek.

## Siklus waktu (pagi ke senja mengikuti jam)
| Waktu (jam lokal) | Kanvas darat | Air | Lampu jalan | Lainnya |
|---|---|---|---|---|
| Pagi 05.00-09.59 | campur 10% `--tod-pagi-tint` | campur 10% | mati | |
| Siang 10.00-14.59 | warna asli | warna asli | mati | |
| Sore 15.00-17.29 | campur 18% jingga muda | campur 18% toska muda | menyala | kilau matahari di air |
| Senja 17.30-04.59 | campur 30% koral | campur 30% biru senja | menyala | kilau di air; tidak ada malam |
- Tidak berubah oleh waktu: semua UI (bilah, papan, laci, legenda, lencana), garis tinta, jendela kuning lantai bekerja, bendera jingga, jendela merah gagal, asap berry. Karena itu kontras teks tidak pernah turun dan arti warna tetap.
- Tanpa tema gelap: senja adalah titik paling gelap, latar tetap terang (land terang, laut biru muda).
- Pergantian: crossfade 2 detik saat batas jam lewat; `prefers-reduced-motion` = langsung berganti.
- Bukti di Tahap A: `kota 1440` (pagi), `kota 1440 senja`, `gedung 1440` (sore, di dalam lantai ui-designer).
- Biaya build: palet per waktu dihitung sekali dari atlas sprite (tiap piksel atlas menyimpan peran warna, bukan warna jadi; 4 tabel warna) sekitar 1 hari kerja di pipeline sprite + 0,5 hari tes; runtime hanya menggambar ulang kanvas 4 kali sehari, tanpa biaya per frame. Gerak pemandangan (perahu 2 frame, penduduk 4 frame, burung 2 frame, awan geser): lapisan sprite terpisah, maks 40 benda bergerak, 6 fps, sekitar 1-1,5 hari. Total tambahan dibanding arah B lama: 2,5-3 hari.

## Dial per jenis area (1-10)
| Jenis | DESIGN_VARIANCE | MOTION_INTENSITY | VISUAL_DENSITY | antislop ENERGY / RHYTHM / MOTION | Alasan singkat |
|---|---|---|---|---|---|
| Dashboard (Kota, Gedung, Detail, Laporan) | 7 | 6 | 8 (kanvas) / 6 (papan) | 3 / 3 / 2 | "kota hidup" dibawa penuh di kanvas; papan data tetap lega supaya angka terbaca |
| Layar tugas (Butuh kamu, Kendali run, Pengaturan, Akses ditolak) | 4 | 3 | 5 | 2 / 1 / 1 | bingkai mainan tetap ada, satu kolom, tanpa gerak pemandangan |
| Pemasaran | - | - | - | - | tidak ada (UX 7) |

Design Read: dashboard pemantauan pribadi, bahasa visual kota kanal isometrik pixel art yang hidup dari pagi ke senja, dial ENERGY 3 / RHYTHM 3 / MOTION 2 (tugas 2/1/1).

## Usulan ubah lo-fi
Lo-fi Kota dan Gedung yang dibuka ulang sudah memuat masuk gedung, peta kecil, dan perbesaran. Sisa beda di hi-fi (komposisi, bukan isi):
1. **Kota laptop**: judul "Kota" di bilah atas (Crew Control | Kota); 4 angka menggantung di atas kanvas, bukan baris terpisah; peta kecil dan perbesaran digabung di pojok kanan atas (lo-fi: perbesaran kanan atas, peta kecil kanan bawah) supaya pojok kanan bawah tidak menutup papan nama. Legenda di dalam kanvas, bawah.
2. **Gedung laptop**: judul kanvas = lantai terpilih ("Lantai 7 · ui-designer" + "menunggu kamu · item t13"); nama gedung ada di remah dan kepala laci. 4 angka 2 x 2 (lo-fi sebaris: di 372 px label terpotong). Opsi keputusan berupa radio sebaris yang membungkus (seperti lo-fi). Penghuni dan tamu tertulis di kartu bawah lift (isi lo-fi "Penghuni tetap (5) dan tamu (1)").
3. **Papan nama di kota**: lencana hanya "Menunggu 2" (tanpa "· 12 mnt"); status "aktif · 3 bekerja". Alasan: papan 152 px tidak menabrak gedung di kolom sebelah.
4. HP (Kota 375; Gedung 375 dengan 12 lantai satu kolom tanpa geser) mengikuti lo-fi; hi-fi digambar di `lengkapi arah`.
5. **Butuh kamu laptop**: lo-fi menggambar halaman tengah; hi-fi memakai laci 420 dari bilah atas di atas kota yang diam (UX 3 dan frame lo-fi `gedung 1440 laci-butuh-kamu`). Isi dan urutan sama.
6. **Baris notifikasi HP**: Nyalakan memakai tombol sekunder dan Tutup tombol teks (lo-fi: Nyalakan gelap), supaya Izinkan tetap satu-satunya tombol berisi warna di layar.
7. **Isi contoh diselaraskan ke kota hi-fi** (5 menunggu: ryama-kit 2, kebun-data 2, crew-control 1); item desain milik crew-control (lo-fi: ryama-kit), gedung ke-12 diberi nama contoh `catatan-rapat`.

## Rancangan layar

### Lingkup `bangun arah` (Tahap A)
- `kota 1440` utuh (pagi) + `kota 1440 senja` (frame yang sama, gambar senja) untuk membuktikan siklus waktu.
- `gedung 1440` (sore): di dalam lantai 7 ui-designer ryama-kit (5x) + lift 12 lantai + laci 420 (kepala, Butuh kamu, angka, Kendali run, tautan).

### (a) Kota · 1440
- Jenis: dashboard. Pertanyaan: gedung mana yang butuh aku, mana yang sedang kerja, mana yang boros?
- Titik fokus: bendera jingga berangka di atap gedung yang butuh kamu, karena jingga hanya ada di situ (dan di papan Menunggu kamu) dan berdiri paling tinggi di atas kota yang pudar. Bendera 64 x 48 (2x sprite lama), angka Tiny5 32, garis tinta 2.
- Bobot papan nama mengikuti masalah: papan menunggu, gagal, atau boros = garis 2 + bayangan blok 4; papan tanpa masalah (diam, bekerja hemat/normal, lampu mati, lobi saja, data bolong) = garis 1, tanpa bayangan. Gedung berjendela merah selalu punya lencana "Gagal" di papannya (ryama-kit: "Menunggu 2" lalu "Gagal" di bawahnya; papan tumbuh 29 px, tidak menabrak, dicek di frame).
- Papan angka: angka Tiny5 32 (Menunggu kamu 48), label Rubik 14 medium `--text-muted`, keterangan 12 `--text-muted`. Legenda: "Asap ungu: boros".
- Urutan baca: 1. bendera jingga + angka; 2. papan "Menunggu kamu" kiri atas; 3. asap berry gedung boros, jendela kuning, jendela merah (+ lencana "Gagal").
- Blok: bilah atas 64 -> 4 papan angka menggantung (Menunggu kamu lebih lebar) -> kanvas kota penuh lebar: daratan menerus ke semua tepi, 8 gedung di tengah + 2 terpotong di tepi, papan nama 152 px di bawah tiap petak -> legenda bawah + peta kecil dengan perbesaran 1x (Perkecil nonaktif) kanan atas.
- Konsep terlihat: air di dalam kota (sungai, kanal, kolam, danau, pelabuhan kiri bawah), daratan yang menerus keluar layar, pemandangan pudar, petak bergaris tinta, cahaya pagi/senja; peta kecil menunjukkan kota jauh lebih luas dari yang terlihat.
- Sengaja tidak ada: grafik, kartu putih polos, label pada benda pemandangan, malam, kamera putar.

### (c) Gedung · 1440 (masuk ke dalam, putaran 3; laci lengkap di lengkapi arah)
- Jenis: dashboard. Pertanyaan: siapa di gedung ini yang menungguku, siapa yang macet, apa yang sedang dikerjakan?
- Titik fokus: ruangan lantai 7 dengan bendera jingga di meja lantai + popover "ui-designer · menunggu kamu", karena ruangan adalah benda terbesar di layar dan jingga besar hanya ada di situ; di lift tombol berbendera mengulang arti yang sama kecil.
- Urutan baca: 1. ruangan ui-designer dengan bendera; 2. lift (lantai bermasalah bergaris tebal: fe lampu merah "gagal", architect bendera); 3. laci: item Izin teratas.
- Kanvas 1020 px: remah + Esc + judul lantai di atas; lift 216 px kiri + kartu penghuni/tamu di bawahnya; ruangan 5x (720 px) di kanan lift; 2 fasad lantai (6 be, 5 pemeriksa-backlog) berlabel, lalu memudar ke langit kabut berawan (kita di lantai 7, di atas kota air).
- Mobile 375 (lo-fi, belum hi-fi): kepala -> Butuh kamu -> ruangan selebar layar -> lift 12 lantai satu kolom tanpa geser -> angka 2x2 + meter -> Kendali run -> tautan.
- Konsep terlihat: jendela ruangan berisi laut dan awan (kota di atas air), fasad dengan jendela kuning/merah yang sama dengan kota, garis tinta hanya pada benda yang bisa diketuk.
- Sengaja tidak ada: angka di kanvas, lantai di atas lantai terpilih, nama di atas setiap orang (nama lewat popover), gerak pemandangan.

### Lingkup `lengkapi arah` (2026-11-26)
Layar kunci per jenis, 1440 dan 375: (a) Kota (dashboard), (b) Butuh kamu (tugas), (c) Gedung (dashboard, dengan laci penuh). Page `Komponen` berisi semua komponen dan varian state. Layar lain dibangun di aplikasi dari frame lo-fi + pola layar kunci jenis yang sama (frame lo-fi abu-abu di file ini sengaja dibiarkan).

### (a) Kota · 375
- Jenis: dashboard, dial baris Dashboard (papan). Pertanyaan sama dengan 1440; di HP jawabannya dibaca dari daftar, bukan dari kanvas.
- Titik fokus: baris pertama daftar (ryama-kit, lencana jingga "Menunggu 2", bergaris tebal), karena urutan daftar = urutan masalah dan jingga hanya ada di baris menunggu dan angka Menunggu kamu.
- Urutan baca: 1. angka "Menunggu kamu 5" (jingga, papan kiri atas); 2. baris pertama daftar; 3. baris gagal (lampu merah + "Gagal") dan meter boros.
- Blok: kepala 56 ("Gedung" + status sambungan) -> pita kota 160 (potongan daratan 1x dari gambar 2x, berpusat di ryama-kit; pudar tetap pudar; ketuk gedung = baris yang sama) -> 4 angka 2x2 (papan pixel, Menunggu kamu satu-satunya jingga) -> keterangan urutan satu baris -> daftar 12 gedung (kartu baris 343: nama + status, lencana berkata, meter 3 bata + kata) -> tab bawah 3 item 56 + safe area.
- Konsep terlihat: pita kota air yang sama dengan laptop, papan bergaris tinta, bata meter, bendera mini di lencana.
- Sengaja tidak ada: peta kecil, Perbesar/Perkecil, legenda penuh (daftar sudah berkata), grafik.
- Mobile: kanvas penuh diganti pita + daftar; 4 angka sebaris jadi 2x2; navigasi bilah atas jadi tab bawah.

### (b) Butuh kamu · 1440 dan 375
- Jenis: tugas, dial baris Layar tugas (4/3/5, ENERGY 2 / RHYTHM 1 / MOTION 1). Tugas: menjawab permintaan sesi secepatnya tanpa pindah konteks.
- Titik fokus: tombol Izinkan pada item teratas (toska tua, satu-satunya tombol berisi warna di seluruh laci), karena izin adalah item yang menahan agent paling cepat.
- Aturan satu tombol berisi: hanya item teratas yang belum dijawab memakai tombol utama berisi. Aksi item lain (Izinkan, Kirim, Setuju) memakai tombol utama keadaan "Tenang": latar `--surface`, garis 2 `--action`, teks `--action`, bayangan 4. Item yang difokus/dipilih naik menjadi berisi; item teratas yang dijawab menyerahkan tombol berisi ke item berikutnya. Tolak/Ubah/Tutup tetap sekunder pasir.
- Opsi keputusan = radio (pilih satu), bukan kotak centang. Sebelum ada pilihan: "Pilih opsi, lalu Kirim." dan Kirim nonaktif; sesudahnya "Terpilih: SQLite".
- Kota di belakang laci dicampur 40% ke `--scenery-haze` (kabut) dan berhenti bergerak, supaya laci jadi pusat tunggal; peta kecil di atas kabut, di kiri laci.
- Urutan baca: 1. judul "Butuh kamu" + lencana "5 menunggu"; 2. item izin teratas dan tombolnya; 3. item berikutnya (keputusan, desain), lalu Kedaluwarsa redup di bawah.
- Laptop (UX 3: laci dari bilah atas): kota tetap terlihat di kiri dan berhenti bergerak; laci 420 kanan menutup sisa kanvas; tombol "Butuh kamu" di bilah atas dalam keadaan terbuka (terisi tinta); kepala laci = judul + lencana + Tutup (Esc) -> saring gedung -> item izin (ryama-kit, kebun-data) -> keputusan (ryama-kit, kebun-data) -> desain (crew-control, PNG lo-fi kota + Perbesar, Setuju/Ubah) -> Kedaluwarsa (redup, Tutup). Lo-fi menggambar halaman tengah; laci mengikuti UX 3 dan frame lo-fi `gedung 1440 laci-butuh-kamu` (komposisi, bukan isi).
- HP: tab layar penuh, kepala 56 "Butuh kamu" (judul hanya sekali, menjawab LOFI "Belum digambar" no. 4) -> lencana jumlah + saring -> baris "Nyalakan notifikasi" (bisa ditutup) -> item dalam urutan yang sama -> Kedaluwarsa -> tab bawah (Butuh kamu aktif).
- Konsep terlihat: lencana berkata dengan kotak jingga kecil (bendera mini), item sebagai papan bergaris tinta dengan bayangan blok, kota yang diam di belakang laci.
- Sengaja tidak ada: pemandangan bergerak, ilustrasi, angka lain selain jumlah menunggu.

### (c) Gedung · 375
- Jenis: dashboard (papan). Titik fokus: item izin teratas di "Butuh kamu di gedung ini" (di atas ruangan, sesuai lo-fi/LOFI), karena di HP jawaban lebih penting dari gambar.
- Urutan baca: 1. nama gedung + status run; 2. item Butuh kamu; 3. ruangan lantai 7 dengan bendera; 4. Lift.
- Blok: kepala 56 ("Kota" kembali + "ryama-kit") -> path, lencana Run berjalan, Hentikan/Lainnya -> Butuh kamu di gedung ini (2) -> judul lantai -> ruangan 343 x 300 (gambar 5x yang sama, dipotong ke ruangan, tampil 2,5x; ekspor 2x = piksel asli) -> kartu "Lantai 7 · Penghuni (5) · Tamu (1)" (daftar penghuni, tamu, petunjuk ketuk, dan label orang yang diketuk "skill: ui-craft (penghuni) · termuat 4 kali di gedung ini"; padanan F3 untuk popover laptop) -> Lift 12 lantai satu kolom, baris 44, semua terlihat tanpa geser, lantai terpilih gelap, menunggu/gagal bergaris tebal -> angka 2x2 + meter -> Kendali run -> tautan -> tab bawah.
- Mobile: lift kiri + ruangan kanan (laptop) jadi tumpuk; laci kanan jadi isi bergulir; popover jadi label di bawah ruangan.
- Gedung 1440 dan 375 (laci): Izinkan item teratas tetap berisi, Kirim memakai "Tenang"; angka 2x2 Tiny5 32 dengan label medium redup; meter energi = komponen 3 bata + kata ("boros"), rincian "2,9 jt per item · ambang 2,04 jt" di baris kedua (12 redup); menu Lainnya: tombol nonaktif "Hapus dari kota" + teks bantu "Hentikan run dulu untuk menghapus."
- Bilah atas di dalam gedung: "Crew Control | ryama-kit" (bukan "Kota"; remah sudah "Kota › ryama-kit"). Bantuan remah: "Esc untuk kembali ke kota". Catatan "[muncul saat orang diketuk]" dipindah ke anotasi di luar frame.

### Komponen (page `Komponen`)
Tombol utama (default, hover, fokus, ditekan, nonaktif, tenang), tombol sekunder (default, hover, fokus, ditekan, nonaktif); kotak Perintah (default, fokus, nonaktif, galat); opsi radio (default, terpilih, hover, fokus, nonaktif); lencana (Izin, Keputusan, Desain, Menunggu n, Gagal, Run berjalan, Data bolong); meter energi (hemat, normal, boros, tanpa data); papan angka (biasa, menunggu); tombol lift (biasa, hover, fokus, terpilih, menunggu, gagal, belum bekerja); item Butuh kamu (izin: default, memuat, galat "Belum terkirim. Coba lagi.", kedaluwarsa, sudah dijawab di terminal); catatan Ubah (default, galat); baris gedung 375 (default, ditekan, fokus); tab bawah (default, aktif, fokus). Fokus = cincin tinta 3 px dengan celah pasir 2 px (bayangan sebar, bukan blur).

### Gedung, Detail gedung, Laporan energi, Pengaturan, Akses ditolak
- Seperti putaran lalu: Detail = halaman penuh di atas pasir, tabel dalam bingkai pixel; Laporan = batang bata per fase; Pengaturan satu kolom 560 px; Akses ditolak = daratan kosong dengan papan kata.

## Warna
| Token | Nilai | Dipakai untuk | Kontras |
|---|---|---|---|
| --bg | #F4E4C4 | latar (pasir) | |
| --surface | #FFFDF7 | papan, item, laci | |
| --surface-sunk | #EAD6AE | kerangka memuat, papan lampu mati | |
| --text | #22303A | teks utama | 13.3:1 |
| --text-muted | #55626B | sekunder | 6.2:1 |
| --outline | #22303A | garis tinta: bingkai UI, gedung, petak bisa diklik | 13.3:1 |
| --action | #0F6E6A | tombol utama | teks putih 6.1:1 |
| --wait / --wait-fill | #A8420A / #FF7A2E | Butuh kamu: lencana / bendera | 6.0:1 surface |
| --fail | #B3261E | teks/lencana gagal | 6.4:1 |
| --lamp-fail | #E5332A | lampu merah: jendela lantai gagal, kotak lampu di lift dan lencana (selalu + kata "gagal") | grafis |
| --energy-hemat / normal / boros | #2A7035 / #8A5B00 / #8E2C6E | meter + kata | 4.8 / 5.8 / 7.5 |
| --sky | #DBE1D3 | langit kabut kanvas Gedung | |
| Kanvas | --sea, --sand, --grass, --road, --plaza, --quay, --tree-dark, --field, --roof, --wall-* | hanya di gambar pixel | |
| Pemandangan | --scenery-haze #EDE6D6, --scenery-mix 0.32 | pudar | |
| Waktu | --tod-*-tint / -water / -mix | siklus pagi ke senja | |
Palet inti tetap: pasir + tinta biru-hitam + toska; aksen jingga hanya Butuh kamu. Satu tema terang; tema gelap tidak dibuat.

## Tipografi
- Display: Tiny5 (OFL), 24 / 32 / 48: 24 judul dan label lantai, 32 angka nilai di papan dan bendera atap (Tiny5 tampil sekitar separuh ukurannya, jadi 24 kalah dari label Rubik), 48 angka Menunggu kamu dan bendera di ruangan.
- Isi: Rubik (OFL), angka tabular. Kode: ui-monospace / Cascadia Mono.
- Skala: 12 / 14 / 16 / 20 / 24 / 32 / 48. Line-height isi 1.5, judul 1.1.

## Spacing & layout
- Skala 4 / 8 / 12 / 16 / 24 / 32 / 48 / 64. Bilah atas 64, kepala HP 56, laci 420, tab bawah 56 + safe area, papan nama 152, target sentuh HP 44. Lift 216 di gedung, peta kecil 286 x 272 di kanan atas kanvas kota. Ruangan `--scale-room` 5.
- Breakpoint: < 720 HP (pita + daftar); 720-1199 kota + laci menutup sebagian; >= 1200 berdampingan.

## Bentuk
- Radius 0; sudut tangga pixel 4 px pada papan, tombol, laci (9-slice, di kode). Lencana 2 px.
- Bayangan blok tanpa blur, maks 3: 2 px (lencana, baris gedung HP), 4 px (papan, tombol), 8 px (laci, modal).
- Fokus: cincin tinta 3 px dengan celah pasir 2 px (`--focus-shadow`), pada semua komponen interaktif.

## Komponen
- Tombol utama toska tua bertangga, turun 2 px saat ditekan; satu yang berisi per tampilan, sisanya keadaan "Tenang" (garis toska, latar surface); sekunder pasir berbingkai; bahaya hanya di modal.
- Opsi pilih-satu = radio pixel 16 (cincin tangga 2 px `--outline`, titik 8 x 8 `--text` bila terpilih).
- Papan nama: nama, "aktif · n bekerja" / "diam" / "lampu mati", lencana berkata, meter 3 bata + kata; tiang 4 px ke sudut depan petak. Garis 2 + bayangan 4 hanya bila menunggu, gagal, atau boros; selain itu garis 1 tanpa bayangan.
- Meter energi selalu komponen 3 bata + kata, di kota, daftar HP, dan laci gedung; angka rinci (per item, ambang) di baris kedua 12 redup.
- Kosong/memuat/galat: daratan dengan satu petak kosong bergaris + papan teks UX 9; memuat = daratan tanpa gedung, pemandangan diam.

## Motion
- Mikro 160 ms; kamera bergeser 280 ms; urai lantai 400 ms (transform); tutup 280 ms.
- Pemandangan (hanya di Kota): perahu dan kapal menyusuri tepi 2 frame, penduduk berjalan di jalan 4 frame, burung 2 frame, awan geser lambat, ombak di tepi 2 frame; semua 6 fps, lambat, tanpa kedip. Tujuan: kota terasa hidup tanpa menarik mata dari bendera.
- Tamu berjalan ke pintu gedung hanya saat skill dipanggil; bendera bergoyang 2 frame hanya 3 detik setelah item baru.
- Berhenti: tab tidak terlihat, laci atau gedung terbuka, `prefers-reduced-motion` (pemandangan diam, urai langsung terbuka, waktu langsung berganti).

## Istilah & nada (maks 10 baris)
- Sapaan "kamu", kalimat pendek, tanpa seruan; bingkai mainan tidak berarti bahasa main-main.
- Gedung, lantai, lobi, penghuni, tamu sesuai UX 10; "petak", "kanal", "bendera", "pemandangan" hanya nama bentuk di dokumen, satu-satunya yang muncul di layar adalah baris legenda "Pudar: pemandangan, tidak bisa diklik".
- Butuh kamu; Izinkan / Tolak; Kirim; Setuju / Ubah.
- Meter energi: hemat / normal / boros; "tanpa data" bila tidak ada status.
- Kedaluwarsa, lampu mati, data bolong, antre, dihentikan, belum bekerja.

## Larangan khusus arah ini
- Jingga hanya untuk Butuh kamu; toska tua hanya untuk aksi; kuning `--lamp` hanya jendela lantai bekerja.
- Pemandangan tidak boleh bergaris tinta, tidak boleh berbentuk gedung, tidak boleh menutup petak proyek.
- Tidak ada koin, skor, nyawa, suara game, laut malam, atau latar gelap.

## Aset
Digambar per piksel oleh `docs/desain/aset/arah-b/buat-sprite.cjs` dari `tokens.css`: `kota-pagi-2x.png`, `kota-senja-2x.png`, `peta-kecil-pagi.png`, `peta-kecil-senja.png`, `lantai-ui-designer-sore-5x.png` (isi lantai + 2 fasad, menutup kanvas 1020 x 1320; env `GEDUNG_H` = tinggi kanvas), jangkar posisi + cek tabrakan papan di `jangkar.json`. Dicatat di `docs/desain/ASET.md`.

## Pelanggaran disengaja
| Temuan | Di mana | Alasan |
|---|---|---|
| Bayangan laci `-8 8` | laci gedung 1440 | Laci menempel di kanan; bayangan dicerminkan supaya jatuh ke kanvas |
| Dua skala pixel (kota 2x, isi lantai 5x) | Kota vs Gedung | Skala berganti bersama kamera masuk; dalam satu layar tetap satu skala |
| Sudut tangga pixel belum digambar | papan dan tombol di FigCraft | FigCraft hanya punya radius; dibuat di kode (9-slice) |
| "tanpa data" menggantikan "—" di meter | papan nama | R-02 melarang tanda pisah panjang; kata lebih jelas bagi pembaca layar |
| Kota 1440 setinggi 1024 | kanvas kota | legenda di bawah lipatan 900; papan nama baris bawah butuh ruang |
| Gedung 1440 setinggi 1380 | frame gedung | laci digambar utuh; di aplikasi kanvas setinggi layar dan laci bergulir sendiri (lo-fi) |
| Gerak pemandangan berulang tanpa pemicu (antislop "Endless loops") | kanvas Kota | Diminta pemilik ("kota hidup"); lambat 6 fps, pudar, berhenti saat tab tersembunyi, laci/gedung terbuka, dan reduced-motion |
| Warna kanvas berubah per jam | kanvas Kota dan Gedung | Diminta pemilik; hanya kanvas pemandangan, warna penanda dan UI tidak berubah |
| Frame `butuh-kamu 1440` setinggi 1808 dengan pasir kosong di kiri bawah | Butuh kamu laptop | Laci digambar utuh untuk penilaian; di aplikasi frame setinggi layar dan laci bergulir sendiri, kota tetap memenuhi kiri |
| Ruangan lantai di 375 tampil 2,5x (gambar 5x dipotong) | Gedung 375 | Ekspor 2x = piksel asli; di aplikasi digambar ulang pada skala bulat 2x atau 3x |
| Sentence case, bukan Title Case | semua tombol dan judul | ux-writing-id (DESIGN) menang atas web-interface-guidelines |
| Sebagian warna di layar belum terikat variable (nilai hex sama persis dengan token) | frame layar lama | Variable diikat di komponen utama; nilai layar disalin dari putaran sebelumnya, dicek sama dengan tokens.css |
| Pengulangan isi laci gedung (frame, bukan instance) di Gedung 1440/375 | laci gedung | Disalin dari putaran 4 yang sudah dinilai; pola yang sama ada sebagai komponen di page Komponen untuk build |
| Radio digambar sebagai lingkaran (radius 8, titik radius 4), bukan cincin tangga | semua opsi keputusan di FigCraft | Sama dengan sudut tangga: FigCraft hanya punya radius; kode menggambar cincin tangga 2 px dan titik 8 x 8 persegi |
| Bendera atap 2x digambar sebagai kotak FigCraft di atas sprite lama | kanvas Kota 1440, senja, Butuh kamu | Sprite bendera di `buat-sprite.cjs` belum digambar ulang 2x; build menggambar bendera 64 x 48 di atlas, tiang tetap dari sprite |
| Kota di Butuh kamu 1440 dan Kota senja adalah salinan kanvas Kota 1440 (bukan instance) | page Kota dan Butuh kamu | Disalin setelah perbaikan supaya ketiganya sama; gambar senja dan peta kecil senja ditukar di salinan |
| Baris ryama-kit di Kota 375 tiga baris (meter turun ke baris ketiga) | daftar gedung HP | Dua lencana harus sebaris (Menunggu 2 · 12 mnt + Gagal), 311 px tidak cukup untuk meter juga |
| Gedung 1440 setinggi 1440 (dari 1380) | frame gedung | Laci tumbuh karena meter dua baris dan teks bantu Hapus; di aplikasi laci bergulir sendiri |

## Decision log
| Tanggal | Perubahan | Alasan |
|---|---|---|
| 2026-11-26 | Arah B lama diganti diorama pulau isometrik dengan lantai terurai | Pemilik menolak tampak samping |
| 2026-11-26 | Pulau per gedung diganti satu daratan bertepi air dengan kanal, pemandangan pudar, siklus pagi ke senja; bendera pindah dari dermaga ke atap | Pemilik memilih arah B dan minta "kota hidup diatas air", "gamau 1 pulau 1 gedung"; bendera di atap tidak bisa tertukar gedung di kota yang padat |
| 2026-11-26 | Daratan menerus ke luar layar (sekitar 5 kali layar) + peta kecil; klik gedung = masuk ke satu lantai dari dalam (3x) dengan lift 12 lantai, menggantikan urai lantai | Pemilik: "kurang luas", "bener bener masuk keliatan ... kaya the sims" |
| 2026-11-26 | Gagal = lampu merah (tanpa silang, tanpa asap abu) + kata "gagal"; ruangan 5x mengisi kanvas, 2 fasad; lift urut lo-fi, laci 420; kota 12 gedung (2 terpotong di tepi), peta kecil + perbesaran 1x | Pemilik: "kalo gagal jangan silang. lampunya merah aja. ruang kerja di perbesar"; lo-fi Kota/Gedung disetujui ulang |
| 2026-11-27 | Perbaikan kritik ui-critic (FIX, 1 putaran): satu tombol berisi per tampilan (keadaan Tenang), lencana Gagal di papan ryama-kit 1440/375, bendera 2x, bobot papan menurut masalah, angka papan Tiny5 32 + label redup, radio, meter 3 bata di laci, kartu penghuni/tamu Gedung 375, bilah atas gedung "ryama-kit", kabut 40% + peta kecil kiri laci di Butuh kamu, tombol Naik/Turun lift, angka di bendera ruangan, teks (Asap ungu, Terpilih, Hapus + bantu, Esc), latar `--bg` di ekspor Komponen | `docs/desain/kritik-arah-b.md`; senja vs pagi tidak dikerjakan (bukan syarat MVP) |
| 2026-11-26 | Lengkapi arah: Kota 375, Gedung 375, Butuh kamu 1440/375, page Komponen (14 komponen, varian state); token `--lift-w` 216 (sama dengan DESIGN), `--focus-gap`, `--focus-shadow`; `docs/design-tokens.css` ditulis | Pemilik: "Lanjut lengkapi arah" |
