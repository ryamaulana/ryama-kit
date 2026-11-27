# DESIGN.md · Arah C "Jalan utama, gedung bertingkat terbuka"

Status: Draft (konsep-3 putaran 2, gerbang 2, menunggu pilihan pemilik). Menggantikan arah C lama (tampak samping), yang ditolak pemilik.
Token mesin: `docs/mockups/arah-c/tokens.css`
Dasar: `docs/PRD.md` (Locked v1.0), `docs/UX.md` (Approved), `docs/desain/LOFI.md` (Approved 2026-11-26). Isi lo-fi tetap; perubahan lebar dan susunan Gedung ditulis di "Usulan ubah lo-fi".

## Kata pemilik yang dipegang
- "gua mau tampilannya bukan dari samping gitu. awalnya isometrix. kalo di klik baru dia ada detail dalem dalem ruangannya"
- "Tampilan dibuat baru dari nol dengan gaya pixel art, jangan mengacu ke web/ yang lama"
- Tidak suka: neon / cyberpunk gelap.

## Konflik dengan PRD (untuk pemilik/orkestrator)
PRD 4 langkah 2 dan PRD 6 menyebut "sudut samping dengan potongan lantai"; kata pemilik terbaru meminta isometrik. Arah ini mengikuti pemilik. Usulan teks PRD: "Kota tampak isometrik; gedung diklik membuka bagian dalam ruangan per lantai." PRD tidak diubah oleh agent ini.

## Kesan (3 kata dari pemilik)
Hangat, ramai, terpercaya.
- Hangat: tanah liat, atap genteng, batu kapur, hijau zaitun; cahaya siang yang teduh, lampu ruangan putih kekuningan.
- Ramai: semua gedung berjajar menghadap satu jalan utama tempat tamu (skill) lalu-lalang; saat gedung dibuka, semua 12 ruangan terlihat bersamaan tanpa scroll, jadi agent yang bekerja paralel tampak serentak.
- Terpercaya: palet tanah yang tenang, garis 1 px seperti denah arsitek, angka rata tabular; tiap ruangan diberi papan nomor dan nama yang sama di gambar dan di daftar.

## Konsep (1 kalimat)
Crew Control 2 terasa seperti jalan utama kota kecil yang gedungnya bisa dibuka seperti maket arsitek, karena pemilik menyusuri proyeknya satu per satu lalu ingin melihat semua agent sebuah proyek bekerja serentak; ini terlihat dari gedung yang berjajar di dua sisi satu jalan diagonal dengan papan nama di trotoar, gedung yang diklik membuka menjadi bertingkat mundur (tiap lantai bergeser ke belakang) sehingga isi 12 ruangan terlihat dari atas sekaligus, dan papan nomor lantai bergaya denah yang dipakai sama di gambar dan di daftar.

## Referensi
Pemilik tidak memberi file referensi. Library desain tidak dipakai.
| Sumber | Prinsip yang diambil | Yang TIDAK diambil |
|---|---|---|
| Kata pemilik "awalnya isometrix, kalo di klik ada detail dalem ruangan" | luar dulu, dalam saat diklik | tampak samping |
| Maket arsitek dan denah bertingkat (umum) | semua ruangan terlihat bersamaan; nomor ruang sebagai penghubung gambar dan daftar; garis tipis | cetak biru biru-putih, garis grid latar |
| Jalan utama kota kecil (umum) | satu sumbu baca: gedung berurutan di sepanjang jalan, posisi tetap | lalu lintas mobil, lampu jalan berkedip |

## Beda arah ini dari A dan B (6 aspek)
| Aspek | Arah C |
|---|---|
| Struktur layout | Kota = satu jalan diagonal kiri-atas ke kanan-bawah, gedung berjajar dua sisi, papan nama di trotoar; Gedung = lembar lebar 960 px di atas kota (kota tersisa 480 px di kiri), gedung bertingkat mundur di kiri lembar dan data di kanan |
| Pasangan huruf | Silkscreen (papan nama, nomor lantai, label pendek) + Figtree (isi dan angka) |
| Suhu warna | Tanah teduh: batu kapur, tanah liat, zaitun; teal tua untuk "butuh kamu" |
| Kepadatan | Data tinggi, dekorasi rendah: sedikit ornamen, banyak angka dan label rapi |
| Gambar/grafis | Pixel art palet terbatas (diwarnai ulang ke 6 warna tanah), UI datar dengan garis 1 px seperti denah |
| Bentuk | Sudut hampir tajam 2/4 px, garis 1 px, tanpa bayangan (pemisahan lewat garis dan latar) |

## Usulan ubah lo-fi
1. **Gedung laptop**: lo-fi = panel 640 px. Usulan: lembar 960 px di atas kota (kota tetap terlihat 480 px di kiri, digeser supaya gedung yang dibuka tetap tampak). Alasan: gedung bertingkat mundur 12 lantai butuh lebar sekitar 420 px pada 2x; ditambah kolom data 480 px, 640 tidak cukup tanpa menyusutkan ruangan ke 1x.
2. **Gedung, potongan lantai**: diganti gedung bertingkat mundur isometrik. Tiap lantai bergeser 16 px ke kanan-belakang dari lantai di bawahnya dan tanpa atap, sehingga ruangan semua lantai terlihat dari atas. Isi per lantai tetap; kolom kanan = daftar 12 baris sejajar urutan (nomor lantai sama dengan papan di gambar).
3. **Gedung HP**: layar penuh; gambar bertingkat diganti daftar ubin ruangan: tiap lantai satu ruangan isometrik 2x selebar layar (tinggi 96) dengan data di bawahnya. Urutan bagian lain sama dengan lo-fi.
4. Kota HP tetap seperti lo-fi (daftar dulu); kota mini di bawah berupa potongan jalan utama yang bisa digeser.

## Grid isometrik
- Proyeksi pixel 2:1, ubin 32 x 16 (1x). Jalan utama 2 ubin lebar, trotoar 1 ubin, kavling gedung 2 x 3 ubin di dua sisi jalan. Gedung lobi kavling 2 x 2.
- Skala bulat: kota 2x, lembar gedung 2x (ruangan 64 px lebar dasar x 2). Lebih dari 12 gedung: jalan memanjang, kanvas bergeser sepanjang sumbu jalan; urutan kavling = urutan kemunculan dan tidak berubah.
- Bertingkat mundur: lantai n bergeser (16 px, -8 px) x n pada 1x; lobi di dasar paling depan.

## Dial per jenis area (1-10)
| Jenis | DESIGN_VARIANCE | MOTION_INTENSITY | VISUAL_DENSITY | antislop ENERGY / RHYTHM / MOTION | Alasan singkat |
|---|---|---|---|---|---|
| Dashboard (Kota, Gedung, Detail, Laporan) | 5 | 3 | 7 | 2 / 2 / 1 | ramai lewat jumlah informasi yang terlihat sekaligus, bukan lewat gerak; gerak hanya penghuni dan tamu |
| Layar tugas (Butuh kamu, Kendali run, Pengaturan, Akses ditolak) | 3 | 1 | 5 | 1 / 1 / 1 | satu kolom, garis denah, nol dekorasi |
| Pemasaran | - | - | - | - | tidak ada (UX 7) |

Design Read: dashboard pemantauan pribadi, bahasa visual maket arsitek pixel isometrik dengan palet tanah, dial ENERGY 2 / RHYTHM 2 / MOTION 1 (tugas 1/1/1).

## Rancangan layar

### (a) Kota · 1440
- Jenis: dashboard. Pertanyaan: gedung mana yang butuh aku, mana yang sedang kerja, mana yang boros?
- Titik fokus: papan trotoar berwarna teal tua di depan gedung yang butuh kamu (papan biasa krem bergaris 1 px), karena satu-satunya blok warna penuh di jalan bernada tanah.
- Urutan baca: 1. papan teal + "Menunggu 2"; 2. angka "Menunggu kamu" kiri atas (Figtree 48 tabular, Silkscreen 16 untuk label); 3. jendela menyala dan meter boros di papan lain.
- Blok: bilah atas 48 px bergaris bawah 1 px (nama aplikasi, Butuh kamu + jumlah, Pengaturan) -> baris angka tanpa kartu, dipisah garis tegak 1 px (4 angka satu garis dasar) -> kanvas jalan utama penuh lebar -> tanpa tabel.
- Per gedung: papan trotoar (nama Silkscreen, meter 3 ruas + kata, lencana berkata). Gagal: atap ruangan gagal terbuka dengan silang merah di papan. Lampu mati: kavling berpagar, gedung kurang jenuh.
- Konsep terlihat: jalan utama sebagai satu sumbu baca; papan trotoar bergaya label denah.
- Sengaja tidak ada: grafik, kartu, bayangan, langit (sudut kamera tidak memperlihatkan langit), kendaraan.
- Gedung terbuka: lembar 960 px masuk dari kanan 280 ms; gedung di lembar membuka bertingkat 400 ms.

### (a) Kota · 375
- Judul "Gedung" -> 4 angka 2x2 dipisah garis 1 px -> daftar urut menunggu -> gagal -> boros -> bekerja -> diam -> lampu mati -> potongan jalan utama 1x (bisa digeser).
- Baris 64 px: nomor kavling Silkscreen + gedung isometrik kecil 40 x 56 + nama + lencana + meter; garis 1 px antar baris, tanpa kartu. Tab bawah 3 item 56 px + safe area, garis atas 1 px.
- Fokus: lencana teal di baris teratas.

### Lingkup `bangun arah` (2026-11-26)
- Dibangun di `docs/desain/arah-c.figcraft` (dari `lofi.figcraft`): `kota 1440` (bilah atas, baris angka, kanvas jalan utama + papan) dan `gedung 1440` (kota tersisa 480 + lembar 960). Dua bagian pembeda yang dipilih: (1) kanvas jalan utama dengan papan trotoar, karena papan teal di jalan adalah titik fokus arah ini; (2) gedung bertingkat mundur + daftar lantai, karena cara "membuka maket" adalah pembeda terbesar dari A dan B. Lembar gedung digarap utuh (kepala, Butuh kamu, angka, lantai, Kendali run, tautan) supaya proporsi 960 bisa dinilai.
- Papan: gedung sisi belakang jalan memasang papan di kanan gedung (di rumput belakang), gedung sisi depan di bawah kakinya; papan sisi depan tidak bisa di trotoar karena tertutup gedungnya sendiri.
- Daftar lantai di kiri gambar, tiap baris sejajar tinggi lantainya, dihubungkan garis penunjuk 1 px ke sudut kiri lantai (gaya anotasi denah). Penunjuk dan baris menunggu memakai teal.
- Popover lantai dan penghuni dari lo-fi ditaruh di bawah gambar sebagai contoh keadaan "Saat diketuk", bukan menutupi gambar.
- Lantai menunggu kamu di gambar: lantai `--wait-tint` bergaris teal; bekerja: lantai `--lamp`; gagal: silang `--fail`; belum bekerja: `--lights-off`.

### (b) Butuh kamu · 1440 dan 375
- Jenis: tugas. Tugas: jawab izin, keputusan, persetujuan desain dengan aman.
- Titik fokus: tombol jawab item teratas (Izinkan zaitun tua / Tolak bergaris 1 px), satu-satunya blok warna penuh di lembar.
- Urutan baca: 1. baris kepala "Lt 06 · be · ryama-kit · 4 mnt" (Silkscreen nomor + Figtree); 2. isi (perintah/path di kotak kode, atau pertanyaan + opsi); 3. tombol.
- Laptop: lembar 640 px dari bilah atas di atas kota (lebih sempit dari lembar gedung karena isinya satu kolom). HP: tab layar penuh.
- Blok: judul + jumlah + filter -> (HP) baris notifikasi -> izin -> keputusan -> desain (PNG dalam bingkai 1 px, Perbesar) -> Kedaluwarsa (redup, Tutup).
- Item dipisah garis 1 px, bukan kartu; denah kecil ruangan 48 x 48 di kiri kepala (ruangan peminta disorot teal). Tombol HP 48 px, jarak 12.
- Sengaja tidak ada: gambar kota, ikon dekoratif, gerak.

### Gedung, Detail gedung, Laporan energi
- Gedung: lembar 960: kiri gedung bertingkat mundur dengan papan nomor tiap lantai; kanan kepala, Butuh kamu, angka + meter, daftar 12 lantai (nomor, agent, status berkata, item), Kendali run, tautan. Hover/fokus baris = ruangan bergaris teal di gambar, dan sebaliknya.
- Detail gedung: halaman penuh, tabel bergaris 1 px, angka tabular rata kanan, gagal di atas; nomor lantai Silkscreen sebagai penghubung ke gambar.
- Laporan energi: batang mendatar tipis per fase dengan garis ambang tegak 1 px; lantai terbesar ditandai nomor lantainya, bukan warna tambahan.

### Layar tugas lain
- Pengaturan: satu kolom 560 px, label di atas field, garis 1 px. Akses ditolak: kavling kosong berpagar + teks UX 9.

## Warna
| Token | Nilai | Dipakai untuk | Kontras |
|---|---|---|---|
| --bg | #EFEDE6 | latar (batu kapur) | |
| --surface | #FBFAF6 | lembar, item | |
| --surface-sunk | #E4E0D4 | kerangka, sumur field | |
| --text | #26231E | teks utama | 15.0:1 |
| --text-muted | #5E584E | sekunder | 6.7:1 |
| --rule | #D6D1C4 | garis 1 px pemisah | |
| --border-strong | #6F6859 | batas field/kontrol | 5.3:1 surface, 4.7:1 bg |
| --action | #4C5A2A | tombol utama (zaitun tua) | teks putih 7.5:1 |
| --wait | #0E6B73 | Butuh kamu: papan trotoar, lencana, sorot ruangan | 6.0:1; papan vs tanah 3.4:1 |
| --lamp | #FFD98A | lampu ruangan (gambar saja) | 7.1:1 vs jendela padam |
| --fail | #A8322A | gagal + silang | 6.4:1 |
| --energy-hemat / normal / boros | #3E6E3A / #87600A / #A8322A | meter + kata | 5.8 / 5.4 / 6.4 |
Palet inti: batu kapur + tanah liat + zaitun; aksen teal tua untuk Butuh kamu. Pixel art diwarnai ulang ke 6 warna tanah (lihat tokens.css) supaya kota padat tetap tenang. Satu tema terang.

## Tipografi
- Label: Silkscreen (OFL), hanya 16 px (kelipatan desain 8 px), huruf kapital bawaan font, untuk papan nama, nomor lantai "LT 06", label angka. Tidak dipakai untuk kalimat. Alasan: meniru huruf label maket/denah dan menyatu dengan pixel art.
- Isi dan angka: Figtree (OFL), geometris hangat, angka tabular. Alasan: angka besar 48 tetap tenang dan terpercaya; kalimat Indonesia nyaman di 14-16.
- Kode: ui-monospace / Cascadia Mono untuk perintah dan path.
- Skala: 12 / 14 / 16 / 20 / 24 / 32 / 48. Line-height isi 1.5, judul 1.15. Silkscreen tidak diberi letter-spacing tambahan (sudah lebar).

## Spacing & layout
- Skala 4 / 8 / 12 / 16 / 24 / 32 / 48 / 64. Bilah atas 48, lembar gedung 960, lembar Butuh kamu 640, tab bawah 56 + safe area.
- Breakpoint menurut isi: < 720 HP; 720-1279 lembar gedung menutupi kota penuh dengan tombol Tutup; >= 1280 kota 480 + lembar 960 (1440).

## Bentuk
- Radius 2 (lencana, field), 4 (tombol, lembar). Tanpa bayangan: lembar dipisah dari kota dengan garis 1 px --border-strong dan latar --surface.
- Garis 1 px untuk semua pemisah; 2 px hanya untuk cincin fokus dan sorot ruangan.

## Komponen
- Tombol: utama zaitun tua penuh; sekunder garis 1 px --border-strong; bahaya teks merah bergaris merah, hanya di modal. Tinggi 40 / 48 HP.
- Papan trotoar: krem bergaris 1 px; gedung bertanda = papan teal penuh, teks putih.
- Lencana: kotak kecil bergaris 1 px berisi bentuk + kata dalam Figtree ("Menunggu 2", silang + "Gagal", patahan + "Data bolong"); Silkscreen hanya untuk nomor dan papan nama.
- Meter: 3 ruas tipis + kata.
- Kosong/memuat/galat: jalan utama kosong dengan kavling berpagar; memuat = garis kavling tanpa gedung.

## Motion
- Mikro 120 ms; lembar 280 ms; gedung membuka bertingkat 400 ms (transform per lantai, berurutan 20 ms).
- Penghuni 2 frame 3 fps di lantai bekerja; tamu berjalan di jalan utama hanya saat skill dipanggil. Tidak ada kibar/suar.
- Berhenti saat tab tidak terlihat; `prefers-reduced-motion`: gedung langsung terbuka, tanpa jalan.

## Istilah & nada (maks 10 baris)
- Sapaan "kamu", kalimat pendek, tanpa seruan.
- Gedung, lantai, lobi, penghuni, tamu sesuai UX 10. Nomor lantai ditulis "Lt 06" (urutan `crew/team.json`, lobi = "Lobi").
- Butuh kamu; Izinkan / Tolak; Kirim; Setuju / Ubah.
- Meter energi: hemat / normal / boros; "—" tanpa status.
- Kedaluwarsa, lampu mati, data bolong, antre, dihentikan, belum bekerja.

## Larangan khusus arah ini
- Teal hanya untuk Butuh kamu; zaitun hanya untuk aksi.
- Tidak ada bayangan, gradien, glow, atau grid latar (garis denah hanya pada gambar gedung dan pemisah isi).
- Tidak ada latar gelap.

## Aset
Semua sprite digambar per piksel oleh `docs/desain/aset/arah-c/buat-sprite.cjs` dari warna `tokens.css` (paket CC0 tidak dipakai). Huruf: `docs/desain/font/Silkscreen-Regular.ttf`, `Figtree-wght.ttf` (muat dengan `text.loadFont` saat membuka `arah-c.figcraft`). Dicatat di `docs/desain/ASET.md`.

## Pelanggaran disengaja
| Temuan audit | Di mana | Alasan |
|---|---|---|
| Label huruf kapital lebar (Silkscreen) | label angka, papan nama, nomor lantai | Silkscreen memang kapital dan lebar; dipakai hanya 16 px untuk label pendek, tidak untuk kalimat (identitas papan denah) |
| Teks 12 px | baris kedua daftar lantai, kata status lencana | keterangan sekunder di baris 40 px yang sejajar tinggi lantai di gambar; tetap kontras 6:1 ke atas |
| Meter tanpa status ditulis "tanpa data", bukan "—" | papan ujian-online, dotfiles | larangan tanda pisah panjang (antislop R-02); usul istilah ini dipakai juga di UX |
| Tombol Kirim nonaktif | item keputusan | belum ada opsi terpilih (lo-fi: "Pilih opsi, lalu Kirim."), jadi Izinkan tetap satu-satunya aksi penuh |

## Decision log
| Tanggal | Perubahan | Alasan |
|---|---|---|
| 2026-11-26 | Arah C lama diganti jalan utama isometrik dengan gedung bertingkat mundur | Pemilik menolak tampak samping |
| 2026-11-26 | Dibangun di FigCraft: kota 1440 + gedung 1440; jalan utama di atas papan maket (sudut kanvas kosong = latar batu kapur) | Bentuk maket menjaga sudut kanvas tenang tanpa ornamen pengisi |
| 2026-11-26 | Papan kavling di kepala gedung bergaris netral, bukan teal | Teal hanya untuk Butuh kamu |
