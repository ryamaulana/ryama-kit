# UX: Crew Control 2 (kota pixel art)
Sumber: `docs/PRD.md` (Locked v1.1) · Bahasa UI: id · Tanggal: 2026-11-26 · Revisi 2026-11-26 "masuk ke gedung" (gerbang 1 dibuka ulang untuk Gedung): bagian 1, 2, 3, 4, 5, 6.1, 6.2, 8, 9, 10, 11. Bagian 6.3, 6.4, 7 tidak berubah.
Tampilan dirancang dari nol; `web/` lama tidak dipakai sebagai acuan. Backend `src/` tetap (izin lewat `Harness.answer`, admisi run lewat `Conductor`, event lewat SSE, push lewat `notifier/`).

## 1. Ringkasan untuk pemilik
- **Tugas utama**: menjawab hal yang menunggu kamu (izin, keputusan, persetujuan desain), melanjutkan fase berikutnya, menghentikan run, dan melihat fase mana yang boros.
- **Langkah**: menjawab izin dari HP turun dari 6 ke 2 (ketuk notifikasi, ketuk Izinkan). Melanjutkan fase turun dari 5 ke 2 (masuk gedung, Mulai), karena perintah berikutnya sudah terisi dari backlog. Melihat kenapa gedung boros turun dari 4 ke 1 (klik meter energinya). Revisi "masuk ke gedung" tidak menambah langkah tugas utama; kembali ke kota 1 langkah (Esc) ke posisi yang sama; melihat isi lantai lain +1 klik di Lift (status semua lantai tetap terbaca tanpa klik).
- **Keputusan besar**: (a) Di laptop, klik gedung = masuk ke dalam gedung (gaya The Sims): satu lantai terlihat dari dalam, Lift 12 lantai di kiri, data dan jawaban di laci kanan. Lantai yang terbuka pertama adalah lantai yang paling butuh kamu. Kota tidak terlihat selama di dalam; remah "Kota > nama gedung" dan Esc membawamu kembali ke posisi kota yang sama; tombol Butuh kamu tetap di bilah atas. (b) Kota laptop lebih luas dari layar: peta kecil (gedung yang butuh kamu ditandai walau di luar layar, klik = pindah ke sana) dan Perbesar/Perkecil. (c) Semua hal yang menunggu ada di satu tempat "Butuh kamu" dan bisa dijawab tanpa masuk gedung. (d) Di HP, isi pertama tetap daftar gedung urut yang paling butuh kamu; pita kota kecil boleh di atasnya asal baris pertama daftar terlihat tanpa menggulir.
- Sudah disetujui sebelumnya (2026-11-26): batas meter boros 1,2x target; posisi gedung tetap; keputusan memakai tombol Kirim.
- **Perlu persetujuan (ya/tidak)**:
  1. **Usulan perubahan PRD F10**: batasan "Laptop: kota penuh + gedung terbuka berdampingan" | merugikan karena ruangan yang terlihat dari dalam butuh lebar penuh (kamu minta "bener bener masuk keliatan"); di samping kota hanya tersisa panel 640 px | usulan: "Laptop: kota penuh; gedung dibuka dengan masuk ke dalam, kembali ke posisi kota yang sama dalam 1 langkah" | bila tetap: kembali ke panel samping lo-fi lama. Rekomendasi: **ya** (agent `prd` mengubah F10; dokumen ini sudah ditulis untuk versi baru).
  2. Di HP, Lift 12 lantai diusulkan desain sebagai baris yang digeser ke samping; PRD F10 meminta "tanpa geser horizontal". Rekomendasi: **tidak digeser**, semua 12 lantai terlihat sekaligus di bawah ruangan (bentuknya diatur desainer).
- Pertanyaan bisnis yang masih terbuka: angka patokan GSD (sudah tercatat di PRD, menyusul benchmark).

## 2. Tugas dan langkah
Langkah = klik/ketuk, isi satu field, atau memilih. "Langkah awal" = jalur naif tanpa jalan pintas (buka aplikasi, cari gedung, buka, cari item, aksi, konfirmasi). Hitungan bisa dicek di bagian 8.

| Tugas | Langkah awal | Langkah rancangan | Apa yang dihapus |
|---|---|---|---|
| T1 Jawab izin alat (HP, dari notifikasi) | 6 | 2 | cari dan buka gedung, buka item, konfirmasi; notifikasi membuka item langsung |
| T1b Jawab izin alat (laptop) | 4 | 2 | cari lantai dan item; klik tanda gedung = masuk ke lantai peminta dengan item di atas laci, atau jawab di "Butuh kamu" |
| T2 Jawab keputusan | 6 | 3 | cari gedung dan item; opsi tampil apa adanya, satu ketuk Kirim |
| T3 Setujui desain | 6 | 2 (Setuju) / 4 (Ubah + catatan) | buka gedung, buka galeri terpisah; PNG tampil di item itu |
| T4 Lanjut fase berikutnya | 5 | 2 | ketik perintah dan argumen; kotak perintah sudah berisi saran dari backlog |
| T4b Mulai run dengan perintah sendiri | 5 | 5 | tidak ada; saran `/` menggantikan mengetik nama perintah lengkap |
| T5 Hentikan run | 4 | 3 | cari tombol di halaman detail; tombol ada di kepala gedung |
| T6 Lihat kenapa boros | 4 | 1 | buka gedung, buka detail, cari fase; meter di gedung membuka laporan dengan fase terboros ditandai |
| T7 Hapus gedung dari kota | 4 | 4 | tidak ada; konfirmasi wajib (PRD F1) |
| T8 Ubah ambang energi | 3 | 3 | tidak ada |
| T9 Nyalakan notifikasi HP | 4 | 2 | buka pengaturan; ditawarkan di "Butuh kamu" saat pertama dibuka di HP |
| T10 Lihat isi lantai lain (revisi masuk gedung) | 0 (lo-fi: semua lantai sebaris di panel) | 1 | tidak ada yang dihapus; bertambah 1 klik di Lift untuk melihat penghuni/tamu lantai lain. Nama, status, dan item tiap lantai tetap terbaca di Lift tanpa klik |
| T11 Kembali ke kota | 1 (Tutup panel) | 1 | Esc atau remah "Kota"; kamera kembali ke posisi dan perbesaran sebelum masuk |
| T12 Temukan gedung di luar layar (kota laptop) | 3+ (geser kanvas sambil mencari) | 1 | klik petak gedung di peta kecil; gedung yang butuh kamu juga bisa dijangkau dari "Butuh kamu" |

## 3. Penggolongan layar
Jenis mengikuti kolom "Jenis" di PRD. Satu koreksi: "Kendali run" bukan layar sendiri, melainkan bagian di dalam layar Gedung (alasannya: run dimulai/dihentikan untuk gedung yang sedang dilihat; halaman terpisah menambah 1 langkah dan memutus konteks).

| Layar | Jenis | Skill dan referensi yang dipakai |
|---|---|---|
| Kota | dashboard | `dashboard-design`; ref 18, 21, 05, 13a (peta kecil, perbesar, geser kanvas); `ux-ref/dashboard.md` |
| Gedung (masuk ke lantai; PRD menyebutnya "potongan lantai") | dashboard (dengan bagian tugas: jawab, kendali run) | `dashboard-design`; ref 18, 21, 05 (remah); `ux-designer` ref 06 |
| Detail gedung | dashboard | `dashboard-design`; ref 18, 21, 05 |
| Laporan energi | dashboard | `dashboard-design`; ref 18, 21, 05 |
| Butuh kamu (kotak tunggu) | tugas | `ux-designer`; ref 05, 06, 07, 16, 21 |
| Kendali run (bagian di Gedung) | tugas | `ux-designer`; ref 05, 06, 07 |
| Pengaturan | tugas | `ux-designer`; ref 05, 06, 07 |
| Akses ditolak | tugas (pesan sistem) | `ux-designer`; `ux-writing-id` |

Pemasaran: tidak ada.

## 4. Peta layar dan navigasi
```
Kota  /
├── Gedung  /gedung/:id?lantai=<agent>   (laptop dan HP: masuk penuh ke dalam gedung, menggantikan kota)
│   ├── Detail gedung  /gedung/:id/detail      (halaman penuh, kembali ke Gedung di lantai yang sama)
│   ├── Laporan energi /gedung/:id/energi      (halaman penuh, kembali ke Gedung di lantai yang sama)
│   └── [bagian] Lift (pilih lantai), ruangan lantai terpilih, laci: Kendali run, Butuh kamu gedung ini; popover lantai/penghuni/tamu
├── Butuh kamu  /tunggu            (laptop: laci dari bilah atas, di Kota maupun di dalam Gedung; HP: tab)
└── Pengaturan  /pengaturan
```
- **Laptop**: bilah atas berisi nama aplikasi (ke Kota), tombol "Butuh kamu" dengan jumlah, dan Pengaturan. Tanpa sidebar: hanya 3 tujuan, kota butuh lebar penuh. Bilah atas sama di Kota dan di dalam Gedung.
- **Masuk dan keluar gedung**: klik gedung (atau Enter pada gedung terfokus) = masuk; di dalam, baris remah "Kota > <nama gedung>" di atas ruangan; klik "Kota", Esc, atau Back browser = keluar. Keluar mengembalikan kota ke posisi geser dan perbesaran yang sama seperti sebelum masuk, dan fokus keyboard kembali ke gedung tadi. Pindah lantai mengganti `?lantai=` tanpa menambah riwayat browser, jadi satu Back selalu kembali ke Kota. Esc menutup popover/laci Butuh kamu/modal dulu bila ada yang terbuka; baru Esc berikutnya keluar gedung.
- **Kota laptop lebih luas dari layar**: geser kanvas (seret, panah keyboard), Perbesar/Perkecil (tombol dan +/-; roda/pinch memperbesar di sekitar kursor), peta kecil (klik = kamera pindah ke titik itu; gedung yang butuh kamu ditandai termasuk yang di luar layar). Posisi kamera kota diingat di perangkat ini, jadi membuka aplikasi lagi kembali ke tempat terakhir. Posisi awal pertama kali: distrik tengah (8 gedung pertama).
- **HP (375 px)**: tab bawah 3 item: Gedung, Butuh kamu (dengan jumlah), Pengaturan. Alasan: 3 tujuan, aksi sering dilakukan dengan satu jempol. Gedung dibuka layar penuh dengan tombol kembali (ke daftar, di posisi gulir yang sama).
- **Di mana saya**: judul tiap layar = nama gedung atau nama layar; di dalam gedung judul = nama gedung, subjudul = nomor dan nama lantai terpilih, lantai terpilih juga tersorot di Lift; Detail dan Laporan punya jalan kembali ke Gedung.
- Tautan langsung dari notifikasi HP membuka `/tunggu#<id item>`; item itu terbuka di atas.
- Kota punya padanan daftar yang bisa dibaca pembaca layar dan dijelajah keyboard (gedung = tombol berlabel nama + status), karena gambar pixel tidak terbaca mesin.

## 5. Pola per tugas
| Tugas | Pola | Alasan |
|---|---|---|
| Buka gedung (laptop) | masuk penuh: kanvas ruangan + Lift kiri, laci data kanan; remah + Esc untuk keluar | pemilik minta "bener bener masuk keliatan"; ruangan dari dalam butuh lebar. Konteks kota diganti remah dan kembali ke posisi kota yang sama. Menunggu perubahan PRD F10 (bagian 1 no. 1) |
| Pilih lantai | tombol di Lift (atau panah atas/bawah saat Lift terfokus), ganti di tempat | satu lantai sekali pandang; status semua lantai tetap terbaca di Lift sehingga lantai bermasalah tidak tersembunyi |
| Buka gedung (HP) | halaman penuh dengan kembali: ruangan lantai terpilih, Lift di bawahnya (semua 12 terlihat), lalu laci sebagai isi bergulir | lebar 375 px; tanpa geser horizontal (PRD F10) |
| Butuh kamu dari bilah atas saat di dalam gedung (laptop) | laci yang sama menggantikan laci gedung sementara; Tutup/Esc kembali ke laci gedung | tidak keluar gedung hanya untuk menjawab gedung lain |
| Pindah ke bagian kota yang jauh | peta kecil (klik) | lebih cepat daripada menggeser kanvas (ref 13a minimap) |
| Jawab izin / keputusan / desain | di tempat (dalam item Butuh kamu, di panel gedung atau tab) | tanpa layar tambahan; jawaban 1-2 ketuk |
| Lihat PNG desain lebih besar | tampilan penuh layar dengan tutup | gambar butuh lebar; kembali ke item yang sama |
| Catatan "Ubah" desain | field yang terbuka di dalam item | 1 field, tidak perlu modal |
| Hentikan run | modal konfirmasi | aksi memutus kerja agent paralel; satu pertanyaan, dua tombol setara |
| Hapus gedung | modal konfirmasi | diwajibkan PRD F1; jelaskan folder di disk tidak disentuh |
| Kotak perintah + saran `/` | daftar saran di bawah field (combobox) | memilih lebih cepat daripada mengetik nama perintah |
| Klik meja lantai / penghuni / tamu di ruangan | popover | info pendek (nama, status, jumlah termuat), tidak memindah layar |
| Detail gedung, Laporan energi | halaman penuh | butuh lebar untuk daftar per pemanggilan dan per fase |
| Pengaturan | halaman dengan satu form, tombol Simpan | 4 nilai; mengubah ambang mewarnai ulang semua gedung, jadi disimpan dengan sengaja |

## 6. Dashboard
Bentuk (grafik, kartu, warna, gaya pixel) milik `ui-designer`. Di sini: isi, aturan, urutan. Semua kata di dashboard berupa nama, angka, satuan, baseline 1-2 kata; penjelasan di tooltip.

### 6.1 Kota
- **Pertanyaan**: gedung mana yang butuh aku, mana yang sedang kerja, mana yang boros?
- **Angka** (bilah ringkas di atas kota):
  1. Menunggu kamu: jumlah semua item menunggu (F6). Baseline: umur item tertua ("terlama 12 mnt").
  2. Gedung bekerja: jumlah gedung dengan agent bekerja sekarang (F4).
  3. Gedung boros: jumlah gedung dengan meter boros pada run berjalan/terakhir (F5).
  4. Run antre: jumlah run dari Crew Control yang menunggu slot (F7, `CREW_MAX_RUNS`); disembunyikan bila 0.
- **Per gedung** (di gambar kota dan di daftar HP): nama, status lampu (aktif / diam / lampu mati), jumlah menunggu, meter energi, jumlah lantai bekerja.
- **Aturan masalah**:
  - Menunggu: gedung punya >= 1 item menunggu -> tanda di gedung + jumlah.
  - Gagal: >= 1 lantai berstatus gagal pada run berjalan/terakhir -> tanda gagal.
  - Boros: meter gedung boros (lihat 6.4) -> meter berwarna masalah.
  - Data bolong: ada rentang tanpa kejadian karena server mati (F1) -> tanda kecil "data bolong".
  - Kedaluwarsa: item menunggu yang sesinya mati -> dihitung terpisah, tidak masuk angka "Menunggu kamu".
- **Aksi**: tanda menunggu -> masuk gedung di lantai peminta, item menunggu di atas laci (laptop) atau Butuh kamu tersaring ke gedung itu (HP); tanda gagal -> masuk gedung di lantai gagal; meter boros -> Laporan energi gedung itu; gedung mana pun -> masuk Gedung (lantai pertama menurut aturan 6.2); tanda jingga di peta kecil -> kamera pindah ke gedung itu.
- **Urutan informasi**: angka ringkas -> gedung yang butuh kamu -> kota (semua gedung, posisi tetap) -> tidak ada tabel.
  - Laptop: kota penuh dan lebih luas dari layar; gedung tetap di posisinya, masalah ditandai di gedungnya. Peta kecil + Perbesar/Perkecil adalah navigasi, bukan angka baru. Gedung bermasalah di luar layar tetap terhitung di angka ringkas dan tertanda di peta kecil, jadi tidak ada masalah yang hanya terlihat setelah menggeser.
  - HP: daftar gedung diurutkan: menunggu (terlama dulu) -> gagal -> boros -> bekerja -> diam -> lampu mati. Pita kota (potongan daratan yang sama, berpusat awal di gedung berbendera teratas, bisa digeser di dalam pita) boleh di atas angka ringkas, dengan syarat baris pertama daftar tetap terlihat tanpa menggulir di 375 x 667. Mengetuk gedung di pita = sama dengan mengetuk barisnya.
- **Gedung lobi (F9)**: tampil lebih kecil, tanpa lantai; tetap punya meter, menunggu, kendali run.

### 6.2 Gedung (potongan lantai)
Revisi 2026-11-26: "potongan lantai" kini tampil sebagai Lift + satu ruangan lantai dilihat dari dalam (judul bagian dipertahankan karena dirujuk dokumen lain).
- **Pertanyaan**: siapa sedang mengerjakan apa di proyek ini, dan apa yang menunggu aku?
- **Angka**:
  1. Progres fase: item selesai / total item fase berjalan (F4), dengan nama fase.
  2. Gelombang: nomor gelombang berjalan (F4).
  3. Lantai bekerja: jumlah agent bekerja sekarang (F4).
  4. Menunggu kamu: jumlah item gedung ini (F6).
  5. Meter energi: status + cache read per item vs ambang (F5). Tanpa backlog: total token sesi tanpa status.
- **Per lantai**: nama agent, status (diam / bekerja / menunggu kamu / gagal / belum bekerja), id item yang dikerjakan (atau "tanpa item"), penghuni tetap (skill terbukti termuat), tamu (skill dipanggil saat ini). Urutan lantai dari `crew/team.json` (prd, ux, architect, backlog, pemeriksa-backlog, be, ui-designer, fe, qa, ui-critic, cyber), lobi = orkestrator. Gedung lobi: hanya lobi (kamu dan Claude).
- **Pembagian isi per lantai (revisi masuk gedung)**:
  - **Lift** (semua lantai, atas ke bawah, lobi paling bawah): nomor, nama agent, status berkata, id item bila bekerja/menunggu/gagal. Ini menggantikan daftar "Potongan lantai" lama, jadi status semua lantai tetap terbaca tanpa klik. Status tidak boleh hanya warna: selalu ada kata.
  - **Ruangan lantai terpilih**: penghuni tetap dan tamu (orangnya, nama lewat popover), tanda status lantai yang sama dengan di Lift, item yang dikerjakan. Lantai di bawahnya terlihat sebagai fasad dengan arti tanda yang sama seperti di kota.
  - Gedung lobi (F9): tanpa Lift, langsung ruangan lobi.
- **Lantai yang terbuka pertama** (berurutan, yang pertama terpenuhi): lantai peminta item Butuh kamu teratas di laci -> lantai gagal teratas -> lantai bekerja teratas -> lobi. Bila masuk lewat tanda di kota atau item Butuh kamu, lantai item itu yang terbuka. `?lantai=` di alamat menang (muat ulang tetap di lantai yang sama).
- **Aturan masalah**: lantai gagal; item menunggu dari agent di lantai itu (tanda di lantai, di Lift, dan di ruangan); meter boros; run dihentikan karena limit (status run). Masalah di lantai yang tidak terpilih tetap terlihat di Lift.
- **Aksi**: item menunggu -> dijawab di bagian "Butuh kamu" laci; memilih item di laci memindah ruangan ke lantai peminta; lantai di Lift -> ruangan lantai itu; lantai gagal -> Detail gedung pada pemanggilan yang gagal (dari popover lantai); meter -> Laporan energi; run berjalan -> Hentikan.
- **Urutan informasi**:
  - Laptop: kanvas kiri = remah "Kota > <gedung>" + judul lantai -> Lift -> ruangan (tampilan utama). Laci kanan = kepala (nama gedung, path folder, status run, tombol Hentikan bila berjalan) -> Butuh kamu (gedung ini, bisa dijawab) -> angka fase + meter -> Kendali run (kotak perintah) -> tautan Detail gedung. Menu lainnya: Hapus dari kota. Daftar "Potongan lantai" tidak ada lagi di laci (isinya di Lift).
  - HP: kepala -> Butuh kamu gedung ini -> ruangan lantai terpilih -> Lift (semua lantai terlihat, tanpa geser horizontal) -> angka fase + meter -> Kendali run -> tautan Detail. Butuh kamu ditaruh di atas ruangan karena di HP jawaban lebih sering daripada melihat ruangan.
- **Popover lantai** (klik meja lantai di ruangan): agent, status, item, durasi berjalan, tautan "Lihat pemanggilan" (Detail).
- **Popover penghuni/tamu (F3)**: nama skill, termuat N kali di gedung ini (penghuni) atau dipanggil N kali (tamu).

### 6.3 Detail gedung
- **Pertanyaan**: apa yang terjadi di run ini dan berapa biayanya?
- **Pilihan run**: run berjalan (atau terakhir) sebagai bawaan; daftar run lampau untuk berpindah.
- **Angka** (untuk run terpilih):
  1. Token run: total, dengan cache read per item (F5). Baseline: run sebelumnya.
  2. Item: selesai / total (backlog.json).
  3. Durasi run.
  4. Kerja ulang: jumlah item perbaikan (F5).
  5. Total token gedung: semua sesi di folder ini (F5); dipisah dari angka run supaya tidak tertukar.
- **Aturan masalah**: pemanggilan gagal; item backlog gagal/diulang; menunggu; data bolong pada rentang tertentu.
- **Aksi**: menunggu -> jawab di tempat; meter -> Laporan energi; pemanggilan gagal -> baris terbuka berisi kejadian terakhirnya.
- **Urutan informasi**: kepala (gedung, pilihan run, status) -> angka -> Butuh kamu (bila ada) -> backlog per fase (fase, item selesai/total, item gagal disorot) -> pemanggilan agent (agent, item, model, token, alat, durasi; urut terbaru; yang gagal di atas) -> kejadian terbaru -> sesi lain di folder ini.
- **HP 375 px**: baris pemanggilan menjadi blok bertumpuk (agent + item di atas, angka di bawah); tanpa geser horizontal (F8).
- **Sumber angka**: `docs/backlog.json`, `backlog.js laporan`, transkrip; angka sama persis dengan sumber (F8).

### 6.4 Laporan energi
- **Pertanyaan**: fase mana yang boros, dan kenapa (lantai, orkestrator, kerja ulang)?
- **Angka run** (run terpilih, bawaan run berjalan/terakhir):
  1. Cache read per item. Baseline: ambang (bawaan 2,04 jt) dan run sebelumnya.
  2. Porsi orkestrator. Baseline: ambang (bawaan 20%) dan run sebelumnya.
  3. Porsi kerja ulang (token item perbaikan / total). Baseline: run sebelumnya.
  4. Total token run. Baseline: run sebelumnya; patokan GSD "—" sampai data ada.
- **Status meter** (dipakai di semua layar): dihitung untuk cache read per item dan porsi orkestrator; status = yang terburuk.
  - hemat: <= ambang
  - normal: > ambang dan <= 1,2 x ambang
  - boros: > 1,2 x ambang
  - tanpa status: run tanpa backlog (tidak ada item) atau item selesai = 0
  (Batas 1,2x menunggu persetujuan, bagian 1 no. 1.)
- **Per fase** (urut kronologis): status, cache read per item, porsi orkestrator, porsi kerja ulang, token; lalu angka `backlog.js laporan`: item, total waktu, rata-rata per item, paralel, tambahan, ulang.
- **Per lantai** (untuk fase terpilih, bawaan fase terboros): token per agent, terbesar di atas, dengan porsinya dari total fase.
- **Aturan masalah**: fase boros/normal ditandai di barisnya; lantai terbesar pada fase boros ditandai. Porsi kerja ulang ditampilkan tanpa warna (PRD tidak memberi ambang).
- **Aksi**: fase -> pilih untuk melihat per lantai; lantai -> Detail gedung tersaring ke pemanggilan agent itu pada fase tersebut; ambang -> Pengaturan.
- **Urutan informasi**: kepala (gedung, pilihan run, run pembanding) -> 4 angka run -> per fase -> per lantai fase terpilih.

## 7. Pemasaran
Tidak ada (aplikasi pribadi pemilik, tanpa halaman publik). `.agents/product-marketing.md` tidak dibuat.

## 8. Alur utama
**T1 Jawab izin alat dari HP (2 langkah)**
1. Ketuk notifikasi "Izin: <alat> di <gedung>" -> Butuh kamu terbuka, item itu di atas dan terbuka: gedung, agent/lantai, alat, perintah atau path yang diminta, sejak kapan.
2. Ketuk Izinkan atau Tolak -> item hilang, toast "Terkirim ke <gedung>" (4-8 dtk). Jawaban sampai ke sesi <= 3 dtk (F6).
- Gagal: sesi sudah mati -> item berubah "Kedaluwarsa", tombol diganti Tutup. Sudah dijawab di terminal -> "Sudah dijawab di terminal", tanpa tombol jawab. Jaringan putus -> tombol aktif kembali, pesan "Belum terkirim. Coba lagi."
- Laptop (T1b): klik tanda di gedung (1) -> masuk gedung di lantai peminta, item di atas laci -> Izinkan/Tolak (2). Atau tombol "Butuh kamu" di bilah atas (1) -> Izinkan/Tolak (2), dari Kota maupun dari dalam gedung lain.
- "Selalu izinkan" hanya muncul bila sesi menawarkannya dan `policy.ts` mengizinkan; perintah berisiko tidak pernah punya opsi ini (F7).

**T2 Jawab keputusan (3 langkah)**
1. Ketuk notifikasi (atau item di Butuh kamu) -> pertanyaan dan opsi yang sama dengan di terminal.
2. Pilih opsi (pilihan ganda: pilih beberapa).
3. Ketuk Kirim.
- Opsi "Lainnya": pilih (2), ketik jawaban (3), Kirim (4).
- Gagal: sama dengan T1.

**T3 Persetujuan desain (2 / 4 langkah)**
1. Ketuk notifikasi -> item berisi ekspor PNG layar (gerbang lo-fi/hi-fi), bisa diperbesar.
2. Ketuk Setuju -> terkirim.
- Ubah: 2. Ketuk Ubah -> field catatan terbuka dan terfokus; 3. Ketik catatan; 4. Kirim. Kirim tanpa catatan ditahan dengan pesan di field "Tulis apa yang perlu diubah."
- PNG gagal dimuat: nama file tetap tampil dengan "Gambar tidak bisa dimuat"; Setuju tetap ada (keputusan pemilik).

**T4 Lanjut fase berikutnya (2 langkah)**
1. Klik gedung -> masuk gedung; kotak perintah di laci sudah berisi saran perintah berikutnya dari backlog (template "Lanjut backlog" di `crew/team.json`, milestone berikutnya yang belum selesai).
2. Klik Mulai -> status run "berjalan", lantai menyala saat agent mulai (<= 3 dtk, F4).
- Run lain sedang berjalan di gedung ini -> Mulai tidak tersedia dengan alasan tertulis "Run sedang berjalan di gedung ini." (1 run per proyek, `Conductor`).
- Batas run tercapai -> run masuk antre, pesan "Antre: 2 dari 2 run berjalan. Mulai otomatis saat ada slot." dengan tombol Batalkan antre.
- Gedung tanpa backlog -> kotak perintah kosong, contoh di placeholder.
- Setelah mulai: baris kecil "Lanjutkan di terminal: claude --resume" dengan tombol salin (F7).

**T4b Mulai run dengan perintah sendiri (5 langkah)**
1. Klik gedung (masuk). 2. Klik kotak perintah (isi saran terseleksi). 3. Ketik `/`, pilih perintah dari saran (nama, deskripsi, contoh argumen). 4. Isi argumen. 5. Mulai.
- Perintah khusus terminal (`/clear`, `/mcp`, `/resume`, `/compact`) tidak ada di saran; bila diketik: "/clear hanya bisa dipakai di terminal." Mulai tidak dikirim.
- Perintah tidak dikenal tetap dikirim sebagai prompt bebas (sesuai template "Prompt bebas").

**T5 Hentikan run (3 langkah)**
1. Klik gedung (masuk). 2. Klik Hentikan (kepala gedung di laci). 3. Modal "Hentikan run di <gedung>?" isi: jumlah agent yang sedang bekerja; tombol Hentikan run / Batal.
- Status "menghentikan..." lalu "dihentikan" <= 5 dtk (F7). Gagal berhenti dalam 5 dtk -> "Belum berhenti. Coba lagi."

**T6 Lihat kenapa boros (1 langkah)**
1. Klik meter energi di gedung (di kota, di daftar HP, atau di laci gedung) -> Laporan energi gedung itu, fase terboros terpilih, per lantainya tampil.

**T7 Hapus gedung (4 langkah)**
1. Buka gedung. 2. Menu lainnya. 3. Hapus dari kota. 4. Modal: "Hapus <gedung> dari kota? Folder di disk tidak disentuh. Gedung muncul lagi bila ada sesi baru di folder ini." Tombol Hapus dari kota / Batal.
- Run sedang berjalan -> Hapus tidak tersedia dengan alasan "Hentikan run dulu."

**T8 Ubah ambang energi (3 langkah)**
1. Buka Pengaturan. 2. Ubah nilai (cache read per item atau porsi orkestrator). 3. Simpan -> toast "Tersimpan"; meter semua gedung dihitung ulang.
- Nilai tidak valid (kosong, <= 0, porsi > 100) -> pesan di bawah field saat keluar dari field. Ada "Kembalikan bawaan" (2,04 jt dan 20%).
- Isi Pengaturan: ambang cache read per item, ambang porsi orkestrator, batas run bersamaan (hanya ditampilkan dengan keterangan "diatur lewat CREW_MAX_RUNS" bila backend belum bisa mengubahnya; asumsi), notifikasi HP (nyala/mati per perangkat ini, tombol kirim tes).

**T9 Nyalakan notifikasi HP (2 langkah)**
1. Pertama kali Butuh kamu dibuka di HP dan notifikasi belum menyala: baris "Nyalakan notifikasi supaya izin tidak menunggu lama." dengan tombol Nyalakan. 2. Izinkan di dialog browser.
- Ditolak browser -> baris berubah: cara menyalakan dari pengaturan browser. Baris bisa ditutup dan tidak muncul lagi; tetap ada di Pengaturan.

**T10 Lihat isi lantai lain (1 langkah, di dalam gedung)**
1. Klik lantai di Lift (atau panah atas/bawah saat Lift terfokus) -> ruangan berganti ke lantai itu; judul lantai dan sorotan Lift ikut berganti; laci tidak berubah.
- Lantai belum bekerja -> ruangan kosong dengan kata "Belum bekerja di gedung ini."; tetap bisa dipilih.
- Gedung lobi -> tidak ada Lift; langkah ini tidak berlaku.

**T11 Kembali ke kota (1 langkah)**
1. Esc, klik "Kota" di remah, atau Back browser -> kota tampil di posisi geser dan perbesaran yang sama seperti sebelum masuk; fokus keyboard di gedung tadi.
- Ada popover, laci Butuh kamu, atau modal terbuka -> Esc menutup itu dulu; Esc berikutnya keluar gedung.
- Masuk gedung langsung dari tautan (mis. notifikasi atau alamat yang disimpan) -> kota tampil di posisi terakhir yang diingat perangkat ini; bila belum ada, berpusat di gedung itu.

**T12 Temukan gedung di luar layar (kota laptop, 1 langkah)**
1. Klik petak gedung di peta kecil -> kamera bergeser sehingga gedung itu di tengah layar. Klik gedungnya lagi = masuk (T4 dst.).
- Alternatif tanpa peta: geser kanvas (seret, panah), atau Tab menelusuri gedung urut kemunculan (kamera mengikuti gedung terfokus).
- Perbesar sudah maksimum (2x) -> tombol Perbesar tidak tersedia dengan keterangan "Sudah perbesaran terbesar"; sama untuk Perkecil di 1x.

## 9. State per layar
| Layar | Kosong | Memuat | Galat | Sukses / lainnya | Tanpa izin |
|---|---|---|---|---|---|
| Kota | "Belum ada gedung. Jalankan Claude Code di folder mana pun; gedungnya muncul di sini." | siluet kota tanpa angka (setelah 300 ms) | "Tidak bisa memuat kota." + Coba lagi | data lama tetap tampil saat memuat ulang; koneksi live putus -> baris "Terputus. Data terakhir 10.42" dan sambung ulang otomatis; 1 gedung -> tetap kota, tanpa ringkasan berulang; peta kecil memuat bersama kota (kotak tinta posisi tetap tampil); gedung baru muncul di luar layar -> tertanda di peta kecil, kamera tidak melompat sendiri | lihat Akses ditolak |
| Gedung | gedung baru tanpa run: semua lantai "belum bekerja" di Lift, ruangan kosong, meter "—" | Lift berisi nama lantai dari tim (status kerangka), ruangan tanpa orang, laci kerangka | "Tidak bisa memuat gedung." + Coba lagi; remah dan Esc tetap bisa dipakai untuk keluar | gedung dihapus saat terbuka -> "Gedung ini sudah dihapus dari kota." + ke Kota; `?lantai=` tidak dikenal -> buka lantai pertama menurut aturan 6.2 tanpa pesan; data bolong -> tanda pada rentang; status lantai berubah saat terbuka -> Lift dan ruangan berganti di tempat, ruangan tidak pindah lantai sendiri | sama |
| Detail gedung | run tanpa backlog: bagian backlog "Tidak ada backlog di folder ini"; tanpa kejadian: "Belum ada kejadian" | blok angka kosong + 5 baris kerangka | per bagian: "Tidak bisa memuat <bagian>." + Coba lagi, bagian lain tetap tampil | backlog.json rusak -> "backlog.json tidak bisa dibaca", angka token tetap tampil | sama |
| Laporan energi | run tanpa item -> "Laporan fase butuh backlog. Run ini hanya punya token per sesi." + token per sesi | angka "—" + kerangka | "Tidak bisa menghitung laporan." + Coba lagi | run pertama -> pembanding "run sebelumnya: —"; patokan GSD "—" dengan tooltip "Belum ada data patokan"; fase berjalan ditandai belum selesai | sama |
| Butuh kamu | "Tidak ada yang menunggu kamu." | 3 baris kerangka | "Tidak bisa memuat daftar." + Coba lagi | kedaluwarsa di bagian bawah, redup, dengan Tutup; sudah dijawab di terminal -> hilang (bila sedang terbuka: pesan sebentar) | sama |
| Kendali run | tanpa backlog: kotak kosong | Mulai -> "Memulai..." | "Run tidak bisa dimulai: <alasan dari server>" | antre, berjalan, dihentikan (lihat T4, T5) | sama |
| Pengaturan | tidak ada | nilai kerangka | simpan gagal -> "Belum tersimpan. Coba lagi." nilai yang diketik tetap | "Tersimpan" | sama |
| Akses ditolak | - | - | - | "Akses ditolak. Buka Crew Control di laptop ini atau lewat Tailscale." | (layar ini sendiri) |

Animasi: berhenti saat tab tidak terlihat (PRD 8); `prefers-reduced-motion` -> tanpa gerak jalan/kedip, status tetap terbaca lewat label; masuk dan keluar gedung langsung berganti tanpa gerak kamera.

## 10. Istilah
Maks 10 baris untuk `DESIGN.md` (Istilah & nada). Sapaan "kamu", kalimat pendek, tanpa seruan.

| Istilah | Arti di UI | Jangan dipakai |
|---|---|---|
| Gedung | satu folder yang dijalankan Claude Code | proyek, repo |
| Lantai | satu agent tim fullstack | node, worker |
| Lobi | orkestrator (gedung fullstack) atau kamu + Claude (gedung lobi) | |
| Penghuni / tamu | skill terbukti termuat / skill dipanggil saat ini | plugin |
| Butuh kamu | semua item menunggu jawaban (izin, keputusan, persetujuan desain) | inbox, notifikasi |
| Izinkan / Tolak | jawaban izin alat | approve, allow |
| Run | satu sesi kerja Claude Code di gedung | job, eksekusi |
| Fase / item | milestone backlog / satu item backlog | task, tiket |
| Meter energi: hemat / normal / boros | status token run | efisiensi, skor |
| Kedaluwarsa | item menunggu yang sesinya sudah berakhir | gagal, expired |

Lainnya: "lampu mati" (tidak aktif >= 7 hari), "kerja ulang" (token item perbaikan), "data bolong", "antre", "dihentikan", "belum bekerja", "Lift" (daftar lantai di dalam gedung), "Kota" (remah kembali), "Perbesar / Perkecil", "Peta kota" (nama aksesibel peta kecil).

## 11. Asumsi dan pertanyaan terbuka
- Batas status meter 1,2x ambang (persetujuan no. 1).
- "Langkah awal" di bagian 2 adalah jalur naif, bukan pengukuran aplikasi lama (aplikasi lama tidak dijadikan acuan).
- Run yang antre mulai otomatis saat ada slot dan bisa dibatalkan; PRD hanya menyebut "antre dengan pesan".
- Saran perintah berikutnya (T4) diambil dari milestone backlog pertama yang belum selesai; bila tidak bisa ditentukan, kotak kosong.
- "Selalu izinkan" hanya bila sesi menawarkan dan aturan izin (`policy.ts`) mengizinkan; architect memastikan.
- Batas run bersamaan mungkin hanya bisa dibaca (env `CREW_MAX_RUNS`), belum bisa diubah dari UI; architect memastikan.
- Notifikasi HP satu kali per item (F6); tidak ada pengingat ulang.
- Gedung dengan status gagal pada run terakhir tetap bertanda sampai run berikutnya dimulai.
- Patokan GSD: menunggu benchmark (PRD bagian 9).
- `claude --resume` untuk sesi Crew Control diverifikasi architect (F7); bila tidak bisa, baris "Lanjutkan di terminal" dihapus.
- Revisi "masuk ke gedung" (2026-11-26) mengandaikan PRD F10 diubah (bagian 1 no. 1). Bila pemilik menolak, Gedung laptop kembali ke panel samping lo-fi lama dan T10 menjadi 0 langkah.
- Lift di HP tanpa geser horizontal (bagian 1 no. 2) menyimpang dari usulan desain "baris yang bisa digeser" sampai pemilik memutuskan.
- Pita kota HP yang bisa digeser dianggap menggeser peta di dalam pita, bukan halaman; halaman tetap tanpa geser horizontal (F10).
- Posisi kamera kota diingat per perangkat (bukan per akun; hanya ada satu pengguna).
- Di HP, Butuh kamu gedung ini ditaruh di atas ruangan (berbeda dari usulan desain: ruangan di atas) karena jawaban adalah tugas utama di HP.
