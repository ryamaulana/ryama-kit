# DESIGN.md · Arah A "Rumah boneka sore"

Status: Draft (konsep-3 putaran 2, gerbang 2, menunggu pilihan pemilik). Menggantikan arah A lama (tampak samping), yang ditolak pemilik.
Token mesin: `docs/mockups/arah-a/tokens.css`
Dasar: `docs/PRD.md` (Locked v1.0), `docs/UX.md` (Approved), `docs/desain/LOFI.md` (Approved 2026-11-26). Isi dan alur lo-fi tetap; perubahan bentuk yang menyentuh lo-fi ditulis di "Usulan ubah lo-fi".

## Kata pemilik yang dipegang
- "gua mau tampilannya bukan dari samping gitu. awalnya isometrix. kalo di klik baru dia ada detail dalem dalem ruangannya"
- "Tampilan dibuat baru dari nol dengan gaya pixel art, jangan mengacu ke web/ yang lama"
- Tidak suka: neon / cyberpunk gelap.

## Konflik dengan PRD (untuk pemilik/orkestrator)
PRD 4 langkah 2 ("Gedung tampak dari samping, terpotong per lantai") dan PRD 6 ("Gaya visual: pixel art, sudut samping dengan potongan lantai") bertentangan dengan kata pemilik terbaru. Arah ini mengikuti kata pemilik (isometrik). Usulan teks PRD: "Kota tampak isometrik; gedung diklik membuka bagian dalam ruangan per lantai." PRD tidak diubah oleh agent ini.

## Kesan (3 kata dari pemilik)
Hangat, ramai, terpercaya.
- Hangat: cahaya sore keemasan di tanah kota, atap terakota, panel krem; ruangan di dalam gedung diterangi lampu meja kuning.
- Ramai: dari luar, jendela yang menyala; dari dalam, tiap ruangan penuh penghuni di meja dan tamu di pintu.
- Terpercaya: UI di luar gambar datar dan tenang; tiap lantai punya baris data yang sejajar persis dengan ruangannya, jadi gambar dan angka tidak bisa saling membantah.

## Konsep (1 kalimat)
Crew Control 2 terasa seperti rumah boneka yang dinding depannya bisa dibuka, karena pemilik pertama-tama ingin tahu gedung mana yang hidup lalu mengintip siapa yang bekerja di dalamnya; ini terlihat dari kota isometrik di cahaya sore yang hanya menunjukkan luar gedung (jendela menyala, bendera biru di atap yang butuh kamu), gedung yang diklik tampil terpotong tanpa dinding depan sehingga tiap lantai menjadi ruangan berisi meja dan penghuni, dan baris data tiap lantai yang sejajar dengan ruangannya di sebelah kanan.

## Referensi
Pemilik tidak memberi file referensi. Library desain tidak dipakai (tidak ada merek di sana yang cocok dengan kota pixel isometrik).
| Sumber | Prinsip yang diambil | Yang TIDAK diambil |
|---|---|---|
| Kata pemilik "awalnya isometrix, kalo di klik ada detail dalem ruangan" | dua tingkat pandang: luar (kota) lalu dalam (ruangan); isometrik 2:1 | tampak samping, potongan 2D |
| Pola rumah boneka / potongan arsitektur (umum) | dinding depan dilepas, lantai bertumpuk, isi terlihat tanpa memutar kamera | kamera bebas putar, zoom halus (pixel art hanya skala bulat) |

## Beda arah ini dari B dan C (6 aspek)
| Aspek | Arah A |
|---|---|
| Struktur layout | Kota = petak berlian di tengah layar (grid isometrik tetap); Gedung = panel kanan 640 px seperti lo-fi, isinya gedung terpotong (kiri 280 px) dengan baris data tiap lantai sejajar di kanan |
| Pasangan huruf | Pixelify Sans (angka, judul, papan nama) + Plus Jakarta Sans (isi) |
| Suhu warna | Hangat keemasan: krem, coklat tinta, rumput sore, terakota; satu biru kobalt untuk "butuh kamu" |
| Kepadatan | Sedang: keramaian di gambar, UI berjarak lapang |
| Gambar/grafis | Pixel art warna penuh, 2x di kota, 3x di ruangan; UI di luar gambar tidak pixel |
| Bentuk | Sudut lembut 6/10/16 px, garis 2 px, bayangan keras tanpa blur |

## Usulan ubah lo-fi
1. **Gedung (laptop dan HP)**: bagian "potongan lantai 12 baris" diganti "gedung terpotong isometrik": 12 ruangan bertumpuk (11 agent + lobi di dasar), tiap ruangan memperlihatkan meja agent, penghuni (skill), dan tamu di pintu. Isi per lantai tetap (nama agent, status, item, penghuni, tamu). Di laptop, baris data tiap lantai (nama, status, item) sejajar di kanan ruangannya, jadi daftar 12 baris tetap ada. Urutan bagian panel tidak berubah.
2. **Kota laptop**: kartu gedung diganti gedung isometrik di petak tetap. Nama, lencana menunggu/gagal/data bolong, dan meter tetap ada sebagai papan di depan petak (bukan hanya gambar). Ini bentuk, bukan perubahan isi.
3. Tidak ada perubahan alur atau navigasi. HP tetap daftar dulu, kota mini di bawah.

## Grid isometrik (berlaku semua layar)
- Proyeksi pixel 2:1. Ubin dasar 32 x 16 px (1x). Gedung fullstack: tapak 2 x 2 ubin, 12 lantai x 8 px. Gedung lobi: tapak 1 x 1, 1 lantai. Petak kota: 3 x 3 ubin (gedung + jalan setapak + papan nama).
- Skala hanya bulat: kota 2x (gedung 128 x 256 px), ruangan di panel 3x. Lebih dari 12 gedung: kota 2x dapat digeser (seret/scroll), posisi gedung tetap; tidak pernah diperkecil ke skala pecahan.
- Cahaya datang dari kiri atas: sisi kiri gedung terang, sisi kanan gelap satu tingkat. Bayangan gedung jatuh ke kanan bawah sebagai ubin gelap, bukan blur.

## Dial per jenis area (1-10)
| Jenis | DESIGN_VARIANCE | MOTION_INTENSITY | VISUAL_DENSITY | antislop ENERGY / RHYTHM / MOTION | Alasan singkat |
|---|---|---|---|---|---|
| Dashboard (Kota, Gedung, Detail, Laporan) | 6 | 4 | 5 | 2 / 2 / 2 | gambar kota membawa keramaian; data di sekitarnya tetap tenang dan sejajar |
| Layar tugas (Butuh kamu, Kendali run, Pengaturan, Akses ditolak) | 3 | 2 | 4 | 1 / 1 / 1 | menjawab izin harus cepat dan tidak salah ketuk; gambar hanya thumbnail ruangan |
| Pemasaran | - | - | - | - | tidak ada di proyek (UX 7) |

Design Read: dashboard pemantauan pribadi untuk satu pemilik yang paham pengembangan, bahasa visual kota pixel isometrik di cahaya sore, dial ENERGY 2 / RHYTHM 2 / MOTION 2 (tugas 1/1/1).

## Rancangan layar

### (a) Kota · 1440
- Jenis: dashboard (dial baris Dashboard). Pertanyaan: gedung mana yang butuh aku, mana yang sedang kerja, mana yang boros?
- Titik fokus: bendera biru di atap gedung yang butuh kamu, satu-satunya warna dingin di kota sore, karena menjawab bagian pertama pertanyaan dan bisa langsung diklik.
- Urutan baca: 1. bendera biru + jumlah di bendera; 2. angka "Menunggu kamu" kiri atas (Pixelify 32, terlama 12 mnt); 3. jendela yang menyala dan meter merah di papan gedung boros.
- Blok: bilah atas 56 px (nama aplikasi, Butuh kamu + jumlah, Pengaturan; navigasi UX 4) -> bilah angka tanpa kartu, 4 angka di satu garis dasar (jawaban ringkas, UX 6.1) -> kanvas kota isometrik penuh lebar (tampilan utama tempat masalah terlihat) -> tidak ada tabel.
- Per gedung: gambar luar saja (jendela lantai bekerja menyala kuning, jendela diam gelap, lampu mati = fasad kurang jenuh tanpa asap cerobong); papan nama di depan petak: nama, meter batang 3 segmen + kata, lencana berkata (Menunggu 2, Gagal, Data bolong). Gedung lobi lebih kecil di petak yang sama.
- Konsep terlihat: kota hanya memperlihatkan luar; dalam baru terbuka saat diklik (rumah boneka tertutup).
- Sengaja tidak ada: grafik, kartu angka berbingkai, minimap, cuaca/waktu dekoratif, kamera putar.
- Gedung terbuka: panel 640 px masuk dari kanan; kota bergeser sehingga gedung yang dibuka tetap terlihat di kiri dan diberi alas sorot krem.

### Lingkup `bangun arah` (2026-11-26, `docs/desain/arah-a.figcraft`)
- Layar (a) Kota 1440: atas lipatan (bilah atas + bilah angka) + DUA bagian paling membedakan: (1) kanvas kota isometrik dengan papan nama dan bendera; (2) gedung terbuka: panel 640 dengan rumah boneka terpotong dan baris data per lantai (frame `gedung 1440`). Alasan: keduanya adalah wujud langsung dari kata pemilik ("awalnya isometrix, kalo di klik ada detail dalem ruangannya"); bagian lain tidak membedakan arah.
- Dibiarkan abu-abu lo-fi: Butuh kamu gedung ini, angka fase + meter, popover, Kendali run, tautan (panel gedung); semua frame lain.
- Papan nama 152 px (bukan lebih lebar) karena jarak antar gedung di kota 2x adalah 160 px; status lampu dan "N lantai bekerja" dipisah dua baris agar muat.
- Gambar pixel: dibuat skrip `docs/desain/aset/arah-a/buat-sprite.cjs` dari tokens.css (1x lalu diperbesar bulat 2x/3x); jangkar papan, bendera, dan baris lantai di `jangkar.json`.

### (a) Kota · 375
- Daftar dulu (lo-fi): judul "Gedung", 4 angka 2x2, daftar urut menunggu -> gagal -> boros -> bekerja -> diam -> lampu mati.
- Tiap baris: potret gedung isometrik 48 x 64 (2x, dipotong dari sprite kota, jendela menyala sama dengan kota), nama, lencana berkata, meter. Baris 72 px, seluruh baris target ketuk.
- Di bawah daftar: kota mini isometrik 1x selebar layar, bisa digeser, tiap gedung tetap bisa diketuk (target 44 px ditambah area transparan).
- Tab bawah 3 item 56 px + safe area. Fokus: lencana biru "Menunggu" di baris teratas.

### (b) Butuh kamu · 1440 dan 375
- Jenis: tugas (dial baris Layar tugas). Tugas: jawab izin, keputusan, dan persetujuan desain secepatnya tanpa membuka gedung.
- Titik fokus: pasangan tombol item teratas (Izinkan / Tolak, atau Kirim), karena itulah satu-satunya hal yang harus dilakukan di layar ini.
- Urutan baca: 1. kepala item teratas (gedung · lantai · sejak) dan isi permintaan; 2. tombol jawab; 3. item berikutnya.
- Laptop: panel 640 px dari bilah atas, di tempat yang sama dengan panel gedung (satu slot panel, tidak bertumpuk). HP: tab layar penuh.
- Blok: judul + jumlah + filter gedung -> (HP) baris "Nyalakan notifikasi" yang bisa ditutup -> item izin -> item keputusan -> item desain -> Kedaluwarsa (redup, Tutup).
- Item: thumbnail ruangan isometrik 64 x 64 (3x, potongan lantai yang bertanya, agent mengangkat tangan) di kiri kepala item; perintah/path dalam kotak kode apa adanya; tombol Izinkan (utama, coklat tinta) dan Tolak (sekunder, garis) setara lebar di HP (48 px, jarak 12).
- Konsep terlihat: thumbnail ruangan menunjukkan dari ruangan mana permintaan datang, sama dengan ruangan di gedung terpotong.
- Sengaja tidak ada: gambar kota besar, animasi selain munculnya toast, opsi "Selalu izinkan" kecuali sesi menawarkannya (UX 8).

### Gedung, Detail gedung, Laporan energi (wujud arah untuk dashboard lain)
- Gedung: kepala -> Butuh kamu gedung ini -> angka fase + meter -> gedung terpotong (tampilan utama): ruangan 3x setinggi 72 px per lantai, lobi paling bawah 96 px; kanan tiap ruangan baris data sejajar (agent, status berkata, item). Lantai gagal: lampu ruangan padam dan tanda silang merah di dinding belakang + kata "Gagal". Klik ruangan = popover lantai; klik penghuni = popover skill. HP: ruangan selebar layar (2x), baris data di bawah tiap ruangan.
- Detail gedung: halaman penuh krem, tanpa gambar besar; potret gedung 2x di kepala sebagai penanda tempat. Tabel pemanggilan dengan angka tabular rata kanan; gagal di atas.
- Laporan energi: batang mendatar per fase dengan garis ambang tegak; lantai terbesar fase terboros ditandai dengan potret ruangan kecil di depan barisnya, supaya "lantai" tetap terbaca sebagai ruangan.

### Layar tugas lain
- Pengaturan dan Akses ditolak: satu kolom 560 px di atas krem, tanpa gambar; Akses ditolak memakai potret gedung lampu mati sebagai satu-satunya gambar.

## Warna
| Token | Nilai | Dipakai untuk | Kontras |
|---|---|---|---|
| --bg | #F6EBDA | latar halaman (krem) | |
| --surface | #FFFAF2 | panel, item, papan nama | |
| --surface-sunk | #EEDFCB | kerangka memuat, sumur input | |
| --text | #2B1E14 | teks utama | 15.6:1 di surface |
| --text-muted | #6B5444 | teks sekunder | 6.8:1 |
| --border | #DFCBB2 | garis dekoratif | |
| --border-strong | #7E604A | batas field dan kontrol | 4.9:1 di bg |
| --action | #4A2E1E | tombol utama (Izinkan, Kirim, Mulai) | teks krem 11.9:1 |
| --wait | #2457B8 | Butuh kamu: bendera, lencana, cincin fokus | 6.5:1; bendera vs rumput 3.0:1 |
| --lamp | #F3B23A | jendela/lampu ruangan menyala (hanya gambar, bukan teks) | 6.0:1 vs jendela padam |
| --fail | #B0261E | gagal (dengan silang + kata) | 6.4:1 |
| --energy-hemat / normal / boros | #36702F / #8D5C00 / #B0261E | meter (selalu dengan kata) | 5.1 / 5.5 / 6.4 |
Palet inti: krem + coklat tinta + rumput sore; satu aksen biru kobalt (Butuh kamu). Status punya peran sendiri dan selalu dengan bentuk + kata. Satu tema terang: alat pemantau siang hari di laptop dan HP, kesan hangat; tema gelap tidak dibuat (R-21: tidak ada alasan merek, dan "gelap" dekat dengan yang tidak disukai pemilik).

## Tipografi
- Display: Pixelify Sans (OFL), hanya angka ringkas, judul layar, papan nama gedung. Alasan: huruf pixel yang tetap terbaca di 24-48 px, menyatukan UI dengan gambar tanpa membuat kalimat bergaya game.
- Isi: Plus Jakarta Sans (OFL), dibuat studio Jakarta, bentuk bulat hangat, punya angka tabular. Alasan: teks Indonesia panjang (pertanyaan keputusan, path) tetap nyaman di 14-16 px.
- Kode: ui-monospace / Cascadia Mono, hanya perintah dan path apa adanya.
- Skala: 12 / 14 / 16 / 20 / 24 / 32 / 48. Line-height isi 1.55, judul 1.15. Angka: `font-variant-numeric: tabular-nums`.

## Spacing & layout
- Skala 4 / 8 / 12 / 16 / 24 / 32 / 48 / 64. Bilah atas 56, panel 640, tab bawah 56 + safe area, lebar isi maks 1280 (halaman Detail/Laporan).
- Breakpoint menurut isi: < 720 daftar (HP); 720-1199 kota penuh + gedung sebagai lembar penuh di atas kota; >= 1200 kota + panel 640 berdampingan.

## Bentuk
- Radius 6 (lencana, field), 10 (item, tombol), 16 (panel, modal).
- Bayangan tanpa blur, maks 3: alas papan nama, item terbuka, tepi panel di atas kota.
- Garis 2 px untuk kontrol dan papan; outline pixel gambar 1 px gelap pada skala asli.

## Komponen
- Tombol: utama coklat tinta penuh; sekunder garis 2 px; hapus/hentikan = teks merah + garis merah, hanya di modal konfirmasi. Tinggi 40 (laptop) / 48 (HP).
- Lencana status: bentuk + kata (bendera kecil + "Menunggu 2", silang + "Gagal", titik pecah + "Data bolong").
- Meter energi: batang 3 segmen pixel + kata (hemat/normal/boros); tanpa status = "—".
- Papan nama gedung: krem, Pixelify 16, berdiri di depan petak; gedung bertanda mendapat papan bergaris biru 2 px.
- Popover lantai/penghuni: krem, radius 10, panah pixel.
- Kosong/memuat/galat: siluet kota isometrik krem tanpa jendela (memuat); kosong: satu petak tanah dengan papan "Belum ada gedung" + teks UX 9.

## Motion
- Mikro 160 ms ease-out; panel masuk 280 ms (transform); lampu ruangan menyala 400 ms (opacity).
- Penghuni sibuk: 2 frame 4 fps hanya di lantai bekerja; tamu masuk dari pintu 600 ms lalu duduk. Bendera biru berkibar 2 frame, berhenti setelah 3 detik lalu hanya ulang saat ada item baru (tanpa loop tanpa akhir).
- Berhenti saat tab tidak terlihat; `prefers-reduced-motion`: tanpa gerak jalan/kibar, status tetap lewat kata.

## Istilah & nada (maks 10 baris)
- Sapaan "kamu", kalimat pendek, tanpa seruan, tanpa kiasan di layar.
- Gedung, lantai, lobi, penghuni, tamu: seperti UX 10. "Ruangan" hanya di gambar/alt, bukan istilah baru di label.
- Butuh kamu; Izinkan / Tolak; Kirim; Setuju / Ubah.
- Meter energi: hemat / normal / boros; "—" bila tanpa status.
- Kedaluwarsa, lampu mati, data bolong, antre, dihentikan, belum bekerja.
- Dashboard: nama, angka, satuan, baseline 1-2 kata; penjelasan di tooltip.

## Larangan khusus arah ini
- Tidak ada warna dingin lain selain biru Butuh kamu (tidak untuk tautan, tidak untuk grafik).
- Tidak ada skala pecahan untuk pixel art; tidak ada blur, glow, atau gradien di UI.
- Tidak ada langit malam atau latar gelap.

## Aset
Kandidat paket isometrik CC0 (mis. paket isometrik Kenney) dicek di `bangun arah`: apakah ada interior ruangan. Bila tidak ada, ruangan digambar sendiri mengikuti ubin dan palet paket; dicatat di `docs/desain/ASET.md`.

## Pelanggaran disengaja
| Temuan audit | Di mana | Alasan |
|---|---|---|
| Ukuran 48 px tidak dipakai; angka bilah memakai 32 | bilah angka Kota | fokus layar adalah bendera biru di atap, bukan angka; angka 48 biru ternyata menyaingi bendera |
| Nilai tanpa status ditulis "–" (tanda pisah pendek), bukan "—" | meter energi, kolom item | antislop R-02 melarang em dash; makna sama dengan "—" di Istilah |
| Warna sprite (piksel gambar) tidak terikat variable per piksel | gambar kota dan gedung terpotong (PNG) | semua warnanya berasal dari tokens.css lewat skrip; UI di luar gambar memakai variable |
| Bayangan `#DFCBB2` dan `#2B1E141F` ditulis sebagai nilai efek | papan nama, legenda, tepi panel | = --shadow-1 dan --shadow-3 di tokens.css; FigCraft tidak mengikat efek ke variable warna di batch ini |

## Decision log
| Tanggal | Perubahan | Alasan |
|---|---|---|
| 2026-11-26 | Arah A lama (tampak samping) diganti rumah boneka isometrik | Pemilik menolak tampak samping: "awalnya isometrix, kalo di klik ada detail dalem ruangan" |
| 2026-11-26 | Bangun arah: 7 token sprite ditambah (--ground-grass-alt, --room-floor-dim, --room-wall-dim, --lights-off-shade, --lights-off-roof, --figure-skin, --sprite-outline) | ruangan padam, gedung lampu mati, penghuni, dan ubin selang-seling butuh warna yang belum ada |
| 2026-11-26 | Ruangan dipotong sebagai pita V (dinding depan kiri dan kanan dilepas); baris data sejajar dengan pita di sudut kanan gedung | pada isometrik 2:1, hanya di sudut kanan tiap ruangan setinggi tepat 72 px, jadi baris data bisa sejajar persis |
