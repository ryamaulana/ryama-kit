# DESIGN · Arah B "Peta jalur"

Status: Approved · 2026-11-04 (pemilik memilih arah B, "Peta jalur")
Token mesin: `docs/design-tokens.css` · Data mockup: `docs/mockups/data-mockup.md`

## Kesan (3 kata)
**tenang · hidup · akrab** (asumsi, minta konfirmasi). Tenang dari Linear, hidup dari n8n (hanya yang aktif menyala), akrab dari aplikasi Claude (pertanyaan berupa percakapan).

## Konsep
Crew Control terasa seperti **peta jalur kereta di peron**, karena pemilik terutama ingin tahu "kerjaan sudah sampai stasiun mana, dan di mana ia berhenti menunggu saya"; ini terlihat dari **grafik bergaya peta jalur (stasiun bulat di garis tebal; ruas yang sudah dilewati abu tua, ruas yang sedang jalan biru dan paling tebal)**, **progres milestone sebagai deret 24 stasiun kecil di bar atas**, dan **stasiun bercincin oranye yang warnanya sama dengan kartu pertanyaannya di Chat**.

## Cara arah ini menjawab ketiga kesan
- **Tenang:** rel yang belum dilewati berwarna abu, stasiun tanpa kotak, dan nama ditulis kecil di bawahnya; satu bahasa bentuk (lingkaran) dipakai di semua layar.
- **Hidup:** titik "kereta" berjalan di ruas biru, dan cabang paralel terlihat sebagai dua rel yang menyala berdampingan.
- **Akrab:** pertanyaan tetap berupa pesan di Chat. Stasiun bercincin oranye di peta menunjuk ke pesan itu dengan warna dan bentuk yang sama, jadi pemilik diajak bicara, bukan dikagetkan alarm.

## Jawaban untuk 3 pertanyaan pemilik
1. **Siapa yang kerja (3 detik):** di peta, hanya ruas dan stasiun Jalan yang biru dengan titik "kereta" bergerak; cabang paralel (fe dan be) terlihat sebagai dua rel biru berdampingan. Kolom kiri memakai bulatan yang sama dan baris kedua berisi item yang dikerjakan.
2. **Ada yang nanya:** stasiun agent itu bercincin oranye di peta, baris agent paling atas di kolom kiri, dan kartu pertanyaan di Chat bertepi oranye; tiga tempat, satu warna, satu bentuk.
3. **Sudah sampai mana:** deret 24 stasiun di bar atas (terisi tinta = selesai, biru = sedang dikerjakan, cincin = sisa) + teks "7/24 item · batch 2"; di peta, ruas bertinta = langkah alur yang sudah lewat.

## Beda dengan arah A dan C
| Aspek | B (ini) | A | C |
|---|---|---|---|
| Struktur | Grafik dominan (~760); Chat 376; kolom agent 248 dengan item | Chat terlebar | Kolom agent terlebar |
| Huruf | Overpass + Overpass Mono (asal huruf rambu jalan) | Plus Jakarta Sans + Commit Mono | Atkinson Hyperlegible Next + Mono |
| Suhu warna | Dingin (abu kebiruan, tinta biru-hitam) | Hangat krem | Netral monokrom |
| Kepadatan | Sedang (baris 36) | Rendah | Rapat tenang |
| Grafis | Peta jalur: lingkaran, garis 3 px, cabang paralel | Node pil, garis rambut | Node teks tanpa kotak |
| Bentuk | Lingkaran sebagai motif + sudut kecil 4/8 | Bulat lembut | Tajam |

## Referensi
| Referensi | Prinsip yang diambil | Yang TIDAK diambil |
|---|---|---|
| n8n, tampilan eksekusi | Graf sebagai tulang layar; node tersambung; yang aktif menyala dan bergerak, sisanya abu | Kartu node berikon, kanvas bertitik, warna per jenis node |
| Aplikasi Claude (chat) | Pertanyaan dan izin sebagai pesan; tombol pilihan langsung kirim; kotak ketik selalu ada | Palet dan tipografi Claude |
| Linear | Sedikit garis dan kotak; hierarki lewat bobot huruf dan abu | Tema gelap-ungu, Inter, tata letak Linear (R-30) |
| Flow Viewer v2 (ditolak) | Pelajaran: node maks 3 info; tidak ada kotak pemberitahuan di atas | Banner, kotak bergaris di semua panel, padat merata |

Library `~/.claude/design-library/` tidak dibuka; token diturunkan dari konsep dan diuji kontras.

## Dial per jenis area
| Jenis | DESIGN_VARIANCE | MOTION_INTENSITY | VISUAL_DENSITY | ENERGY / RHYTHM / MOTION | Alasan |
|---|---|---|---|---|---|
| Dashboard | 5 | 3 | 5 | 2 / 2 / 2 | Peta adalah pusat; satu gerak bermakna (kereta di ruas aktif) |
| Layar tugas | 3 | 2 | 4 | 1 / 2 / 1 | Tugas pendek; peta tidak muncul, motif lingkaran tetap di status |

## Rancangan layar: Layar proyek (layar kunci)
- **Jenis:** dashboard + tugas (Chat). Dial baris Dashboard.
- **Pertanyaan:** apa yang sedang dikerjakan, dan apakah ada yang menunggu saya?
- **Titik fokus:** kartu pertanyaan/izin yang menunggu (tepi oranye) di Chat, diperkuat stasiun bercincin oranye di peta. Tanpa yang menunggu: ruas biru di peta. Alasan: konsep "di mana kereta berhenti menunggu saya".
- **Urutan baca:** 1. kartu menunggu · 2. ruas biru di peta (siapa kerja) · 3. deret 24 stasiun di bar atas · 4. kolom agent untuk rincian item.
- **Blok (1440: rel 56 | agent 248 | peta ~760 | Chat 376):**
  - Bar atas 56: nama proyek 18/600 + path · status · deret 24 stasiun + "7/24 item · batch 2" · token · durasi · [Jeda] [Stop].
  - Kolom agent: bulatan status 12 px (sama dengan stasiun) + nama + status; baris Jalan dan Butuh kamu menambah item yang dikerjakan. Kelompok Selesai/Siap dilipat jadi "4 selesai · 3 siap" yang bisa dibuka.
  - Peta: alur tim dari kiri ke kanan mengikuti definisi tim (F1), dipusatkan vertikal di kanvas; ruas dan stasiun Selesai `--text-2` 3 px (lebih ringan dari biru), ruas Jalan `--run` 4 px dengan titik kereta, Butuh kamu cincin oranye 3 px, Siap cincin abu; label nama di bawah stasiun, kata status + putaran di bawah nama ("Jalan · putaran 3"), dan untuk agent Jalan satu baris langkah alat mono 13 `--text-3` (maks 1 baris per agent). Tidak ada kotak di sekitar stasiun dan tidak ada daftar langkah di bawah peta.
  - Chat: permukaan putih; kartu menunggu bertepi oranye 2 px (penanda keadaan, bukan hiasan).
- **Konsep terlihat di:** peta jalur, deret stasiun progres, bulatan status di kolom kiri dan HP.
- **Sengaja tidak ada:** banner, kartu KPI, kotak node, ikon per agent, kanvas grid, legenda besar (status dibaca dari kata di bawah stasiun).
- **Keadaan (data asli 07_Sandbox):** prompt bebas tanpa milestone, jadi deret stasiun diganti "Prompt bebas · 9 langkah". (a) pertanyaan warna: stasiun orkestrator bercincin oranye; (b) izin Write `D:\luar-tes.txt`; (c) Dijeda: ruas biru berhenti dan berubah putus-putus abu, status "Dijeda", tombol "Lanjut"; (d) Dihentikan: ruas berhenti di stasiun orkestrator dengan tanda kotak abu, pesan sistem di Chat, kotak ketik diganti "Run dihentikan. Mulai run baru untuk lanjut." + [Run baru].
- **Keadaan berat (data contoh):** dua rel biru paralel (fe x3, be x2), stasiun ui-designer bercincin oranye, 4 stasiun bertinta (prd, ux, architect, backlog), 3 cincin abu (ui-critic, qa, cyber).
- **Mobile 375 (HP):** Chat penuh layar. Kepala: kembali, nama, status, [Jeda] [Stop] 44 px; baris kedua "7/24 item" + deret stasiun dipadatkan jadi garis 24 ruas. Baris "Agent: 2 jalan · 1 butuh kamu" dengan deret 10 bulatan status (bukan peta); ketuk membuka daftar. Tab bawah disembunyikan; kotak ketik menempel bawah.

## Rancangan layar: Layar proyek, HP 375 (`layar-proyek.html`, < 900 px)
- **Jenis:** tugas (Chat) dengan ringkasan dashboard di kepala; dial baris Layar tugas (tanpa peta, PRD F11). Tugas: jawab pertanyaan/izin dan kendalikan run dari HP.
- **Titik fokus:** kartu pertanyaan bertepi oranye di Chat; Chat dibuka tergulir ke bawah supaya kartu terlihat tanpa menggulir. Bulatan oranye pertama di baris Agent menggemakannya.
- **Urutan baca:** 1. kartu menunggu · 2. kepala (nama, status, Jeda/Stop) · 3. garis 24 ruas "UI · 7/24 item" · 4. baris Agent.
- **Blok atas ke bawah:** kepala 2 baris [kembali 44 | nama 18 + "● Jalan · Data contoh" | Jeda Stop 44] (kendali run harus satu ketuk) · progres: teks 13 + garis 24 ruas selebar layar (ruas lewat tebal 4 px tinta/biru, sisa tipis 2 px abu, sama dengan rel peta yang belum dilewati) · baris Agent 44: 10 bulatan + "2 jalan · 1 butuh kamu", ketuk membuka daftar status singkat (pengganti kolom kiri) beserta token, durasi, tim · Chat mengisi sisa layar · kotak ketik menempel bawah dengan safe area.
- **Konsep terlihat di:** garis ruas progres (rel), bulatan status di baris Agent dan daftarnya, cincin oranye di kartu.
- **Sengaja tidak ada:** peta, rel navigasi, tab bawah (sesuai rancangan HP layar ini), tab Detail, daftar langkah di bawah peta, penanda "1 menunggu kamu" di kepala (sudah dibawa baris Agent dan kartu yang terlihat).
- **Lebar 600-899:** tata letak yang sama; isi Chat dan kotak ketik dibatasi `--measure-chat` dan diletakkan di tengah supaya baris tidak terlalu panjang.

## Rancangan layar: (c) Daftar proyek `/` (`daftar-proyek.html`)
- **Jenis:** dashboard, dial baris Dashboard (5 / 3 / 5; ENERGY 2, RHYTHM 2, MOTION 2: tanpa gerak terus-menerus di layar ini, kereta hanya di peta). Jalur penuh (dashboard pertama di daftar).
- **Pertanyaan:** proyek mana yang butuh saya sekarang? **Titik fokus:** cincin oranye + "Butuh kamu" + tombol [Jawab] pada baris teratas (toconnect). Alasan: konsep "di mana kereta berhenti menunggu saya"; angka ringkasan hanya melapor.
- **Urutan baca:** 1. baris toconnect (cincin oranye) · 2. dua baris masalah lain (Siap review, Gagal) dengan tombolnya · 3. kolom jalur yang sejajar (sejauh mana tiap proyek) · 4. deret 5 angka di kepala · 5. proyek diam.
- **Blok 1440 (rel 56 | isi):** kepala: "Proyek" 18/600 + label data contoh, deret 5 angka sebaris (simbol stasiun 12 + angka 18/600 + label 14, angka 0 diciutkan, tiap angka tautan ke kelompoknya; versi awal angka 28 merebut fokus dari baris toconnect, jadi dikecilkan) dan [Run baru] tinta; satu baris tenang "Pemberitahuan ke HP belum aktif." + [Aktifkan] (bisa ditutup). Angka run di kepala berlabel "Run aktif 2/3" (slot run dari batas 3; toconnect ikut dihitung walau menunggu), beda kata dari kelompok "Jalan" karena maknanya beda. Lalu **papan jalur**: kepala kolom menyatu dengan judul kelompok pertama (Perlu diurus · Keadaan · Milestone · Run · Terakhir) dan tiga kelompok: *Perlu diurus* (permukaan putih, baris 72), *Jalan* (permukaan putih, baris 72; judul "Jalan 1" menghitung proyek berkeadaan Jalan saja; katalog-toko di bawah subjudul abu "Jeda limit 1" di kelompok yang sama), *Diam* (langsung di latar, baris 44, tanpa deret, abu).
- **Bentuk per angka:** keadaan = simbol stasiun 16 (cincin oranye Butuh kamu; cincin tinta ganda Siap review = stasiun akhir milestone; cincin merah + silang Gagal/Terputus; isi biru Jalan; cincin abu putus Jeda limit) + kata; progres milestone = deret titik 6 px, satu titik satu item, kiri rata di kolom yang sama (panjang deret = ukuran milestone, posisi biru = di mana kerja sekarang), teks "UI · 7/24 item · batch 2" di bawahnya; token dan durasi = teks angka tabular. Kartu angka menjawab "berapa yang menunggu"; papan menjawab "yang mana".
- **Konsep terlihat di:** simbol stasiun per baris, deret milestone yang sejajar seperti papan keberangkatan, titik Gagal sebagai stasiun bersilang di posisi item yang gagal, angka Butuh kamu di rel = angka di kepala.
- **Sengaja tidak ada:** kartu proyek berjejer, grafik, banner, ikon per proyek, kalimat penjelas di bawah angka, "semua aman".
- **Keadaan:** kosong ("Belum ada run." + [Run baru], tanpa angka), memuat (kerangka baris seukuran baris akhir), galat polling (satu baris di kepala "Tidak bisa memuat ulang. Ini data terakhir pukul 10.48.", data lama tetap), semua diam (tanpa kelompok Perlu diurus). Dibuka lewat `?keadaan=kosong|memuat|galat|diam`.
- **Mobile 375:** rel diganti tab bawah (Proyek, Run baru, Riwayat) 56 + safe area; kepala: judul + ikon Pengaturan 44. Angka jadi kisi 3 kolom tanpa batas langsung di `--bg` (simbol 12 + angka 18/600 + label 13, tinggi 44, angka 0 diciutkan, "lanjut 17.00" disembunyikan); "Perlu diurus" mulai di y 228. Baris proyek menumpuk: simbol + nama + tombol aksi 44 di baris 1, keadaan di baris 2, deret milestone jadi garis ruas selebar layar + teks milestone di baris 3; kolom Run dan Terakhir dilipat ke baris keadaan. Kepala kolom disembunyikan. 900-1279: kolom Run disembunyikan, isinya pindah ke baris kedua Keadaan.
- **Aksi:** [Jawab] terisi oranye (satu-satunya tombol oranye di layar = titik fokus), [Review] dan [Lanjutkan] bergaris, "Lihat alasan" tautan; seluruh baris membuka Layar proyek.
- **Token tambahan:** `--row-proj` 72, `--row-proj-quiet` 44, `--pip` 6, `--tabbar-h` 56, kolom papan `--col-proj-state` 216 · `--col-proj-track` 236 · `--col-proj-run` 168 · `--col-proj-time` 88 · `--col-proj-act` 132.
- **Data:** `data-mockup.md` bagian 4 (toconnect sama dengan Layar proyek: 1 menunggu, 412,6 rb, 1 j 48 mnt; 07_Sandbox asli; sisanya data contoh berlabel).

## Rancangan layar: (b) Review milestone (`review-milestone.html`)
- **Jenis:** layar tugas dengan ringkasan angka (UX 3). Dial baris Layar tugas (3 / 2 / 4; ENERGY 1, RHYTHM 2, MOTION 1). Tugas: menilai 24 item dari bukti, lalu Setujui atau Kirim perbaikan (T5, T5b).
- **Titik fokus:** bukti di galeri (gambar, diagram, grafik, hasil tes); hanya itu yang berukuran besar. Satu aksi tinta: [Setujui]. Alasan: pemilik menilai dari bukti, bukan dari log (UX T5).
- **Urutan baca:** 1. judul "Review · UI" + Setujui · 2. ringkasan angka satu baris (konteks: berapa item, berapa tanpa bukti/hilang, pembanding) · 3. jalur 24 item (di mana yang tanpa bukti, hilang, sudah dicatat) · 4. galeri per batch. Ringkasan sengaja di atas jalur karena angkanya menjelaskan tanda di jalur; ukurannya 16/600, lebih tenang dari bukti.
- **Blok 1440 (rel 56 | isi maks 1280):** kepala (tautan proyek, judul 18, status Siap review, [Kirim perbaikan (n)] [Setujui]) · ringkasan satu baris teks, bukan kartu: item + tanpa bukti, token vs UI sebelumnya, waktu vs UI sebelumnya, commit + file (PRD F7) · jalur item: rel 3 px bertinta dengan 24 stasiun-tombol dikelompokkan per batch, nomor item di bawah · galeri per batch (judul batch + commit + jumlah file), 3 kolom, kartu radius 8 dengan bukti 16:10 di atas, nomor + judul + agent + jenis bukti + keterangan satu kalimat, "Minta perbaikan" di kaki sebagai tombol teks tanpa batas (`--text-2`, tinggi 36, garis bawah saat hover). Batas tinta 3 px hanya pada kartu yang sudah diberi catatan.
- **Bentuk bukti per jenis (F8):** gambar/mockup = screenshot (klik = lihat penuh); Mermaid = diagram SVG dirender; data grafik = garis bertinta dengan label langsung; hasil tes = angka lulus/gagal + nama berkas tes; ringkasan diff/temuan = daftar pendek. Tanpa bukti: area bukti kosong bergaris putus-putus + kalimat. Hilang: path yang hilang, dengan simbol stasiun Gagal (cincin `--bad` 2 px + silang, sama dengan Daftar proyek) di jalur, legenda ("Berkas hilang"), dan judul kartu. Besar: pratinjau + [Buka berkas asli].
- **Konsep terlihat di:** jalur item (review = menyusuri stasiun yang sudah dilewati), bulatan di depan judul kartu, cincin putus-putus = tanpa bukti di jalur dan di kartu, cincin tinta tebal = sudah diberi catatan, di jalur dan di kartu.
- **Sengaja tidak ada:** kartu KPI, grafik ringkasan, filter/sortir (24 item cukup disusuri), biru (tidak ada yang Jalan), oranye (bukan "butuh kamu" dari agent; layar ini sendiri adalah tugasnya), kolom agent dan peta.
- **Mobile 375:** rel navigasi hilang; kepala: tautan "toconnect" 44 px + judul + status; ringkasan jadi dua baris teks 14 ("24 item · 2 tanpa bukti · 1 hilang" / "1,32 jt token · 5 j 50 mnt · 5 commit"), pembanding UI sebelumnya di panel yang dibuka ketukan; jalur diganti bilah lengket "Item 6 dari 24" + garis 24 ruas (posisi item saat ini 4 px `--ink`, sisanya 2 px abu, berkas hilang `--bad`); bukti pertama mulai di y 240; kartu satu kolom; [Kirim perbaikan (n)] [Setujui] menempel di bawah (48 px, ruang bawah dicadangkan).
- **Keadaan (hash di URL mockup):** `#memuat` kerangka kartu sebesar kartu akhir · `#galat` satu catatan di atas + [Coba lagi] · `#kosong` "Belum ada milestone untuk direview." + tautan proyek · `#disetujui` baca saja + "Disetujui 4 Nov, 16.20". Interaksi: Minta perbaikan -> catatan di kartu -> tombol kepala menghitung; Setujui dengan catatan belum dikirim -> konfirmasi kecil; klik bukti -> lihat penuh dengan Sebelumnya/Berikutnya/Esc.
- **Data:** DATA CONTOH (milestone UI 24 item, 5 batch, toconnect), berlabel di layar. Gambar bukti = screenshot `layar-proyek.html` arah ini, disimpan di `bukti-contoh/`.

## Rancangan layar: Kerangka (NavRail + AppShell + PageHead), aplikasi `web/src/ui/`
- Jenis: kerangka bersama semua layar laptop (≥ 900); dial Layar tugas. Porting `.rail` dari `layar-proyek.html`, tanpa perubahan bentuk.
- Fokus: kerangka tidak merebut fokus layar; satu-satunya tombol tinta = [Run baru] (aksi global), lencana oranye Proyek = satu-satunya warna jenuh (Butuh kamu). Urutan baca: judul halaman → isi → rel.
- Riwayat dan Kesehatan kit (Fase 3) tetap di rel dengan label "segera" 12 `--text-3` di bawah ikon, bukan tautan dan tidak bisa difokus; nama lengkap untuk pembaca layar "Riwayat, segera hadir". Pengaturan = tombol pembuka panel (aria-expanded).
- Tidak ada: label teks di item aktif (rel 56 tetap ikon + tooltip), hamburger. < 900 (TabBar HP) di luar lingkup item ini; rel tetap tampil.
- Audit tema gelap: skrip ui-craft hanya membaca nilai pertama tiap token, jadi token gelap diperiksa dengan salinan design-tokens.css yang blok gelapnya di depan (bukan nilai baru).

## Rancangan layar: Run baru `/baru` (NewRunView + FolderPopover), aplikasi `web/src/ui/`
- **Jenis:** layar tugas, dial Layar tugas (3 / 2 / 4; ENERGY 1, RHYTHM 2, MOTION 1). Jalur penuh (tanpa mockup). Lingkup ≥ 900 (1440 dan 900); lembar bawah HP menyusul.
- **Tugas:** memulai satu run di folder yang benar dengan perintah tim yang benar, satu kirim. **Titik fokus:** kotak ketik putih di tengah latar `--bg`, dengan [Mulai] tinta di pojok kanan bawahnya (satu-satunya tombol tinta di isi). Alasan: yang ditulis adalah satu-satunya hal yang tidak bisa ditebak bawaan pintar.
- **Urutan baca:** 1. kotak ketik + contoh isinya · 2. tombol folder (kiri bawah kotak) yang menulis jejak path · 3. chip perintah di atas kotak · 4. Tim dan Model di kanan bawah · 5. baris peringatan/galat di bawah kotak.
- **Blok (kolom tengah `--measure-chat` 680, mulai 96 dari kepala):** PageHead "Run baru" + sub folder kerja (mono) · chip perintah (radiogroup; terpilih = tepi tinta + bulatan 8 isi, yang lain garis `--line`) · kartu kotak ketik (`--surface`, radius 8, tepi `--line`, fokus-dalam tepi `--edge`): textarea 16/1.55 tumbuh 3-12 baris, lalu bilah dalam kartu: [Folder] kiri, [Tim] [Model] [Mulai] kanan · di bawah kartu: satu baris tetap peringatan folder kerja (ikon segitiga `--text-2`, teks `--text`), atau baris galat (ikon lingkaran `--bad`, teks `--text`, tautan aksi) · petunjuk tombol 12 `--text-3` "Enter mengirim, Shift+Enter baris baru" rata kanan.
- **Popover folder (440 × maks 480, radius 8, satu-satunya bayangan `--shadow-pop`):** kotak "Cari folder" · "Terakhir dipakai" (maks 5; nama 14/600 + path mono 13; label "sedang jalan" dengan bulatan biru) · "Jelajah": jejak stasiun (bulatan 6 + nama, terakhir tebal, akar tanpa tombol naik) · baris subfolder 40 (klik = masuk, ikon › di kanan, [Pilih] garis selalu tampil) · kaki: [Pakai <nama>] tinta kecil + [Folder baru di sini] → kotak nama + Enter. Galat buat folder menempel di bawah kotak nama.
- **Menu Tim/Model:** listbox di atas tombol; tiap pilihan nama 14/600 + keterangan 13 `--text-2`, terpilih bertanda centang. Model tampil di tombol sebagai nama saja.
- **Konsep terlihat di:** tombol folder menulis path sebagai deret stasiun kecil (bulatan 4 di antara segmen mono, segmen terakhir = nama folder Overpass 600); jejak Jelajah memakai bentuk yang sama; chip perintah terpilih membawa bulatan stasiun; label "sedang jalan" = bulatan biru Jalan.
- **Sengaja tidak ada:** sapaan, kartu saran prompt, ilustrasi, riwayat run di layar ini, tombol Mulai nonaktif, tombol naik di atas folder kerja.
- **Keadaan:** galat 409 sibuk ("Proyek ini sudah punya run aktif." [Buka run]) · 409 kapasitas ("Sudah 3 run jalan bersamaan. Hentikan satu atau tunggu." [Lihat proyek]) · teks kosong ("Tulis dulu apa yang mau dikerjakan.") · folder hilang (galat menempel di tombol folder + popover terbuka di induk) · popover memuat (kerangka 4 baris; fe menunda 300 ms) / kosong ("Belum ada folder di sini." + [Folder baru di sini]) / galat ("Folder tidak bisa dibaca." + [Coba lagi]) · mengirim ([Mulai] berlabel "Memulai…", aria-busy). Pratinjau: `/app/preview.html?layar=baru&keadaan=…`.
- **900:** kolom tetap 680 bila muat, gutter 24; bilah kotak ketik membungkus Tim/Model ke kanan tanpa memotong nama folder (nama folder elipsis di tengah jejak, segmen terakhir utuh).

## Rancangan layar: Daftar proyek, porting ke aplikasi (ProjectListView)
- Jalur cepat dari `daftar-proyek.html` (Approved): tata letak, token, dan keadaan sama. Tambahan: TabBar HP (< 900) di AppShell menggantikan rel; Riwayat di TabBar berlabel "segera" (Fase 3), bukan tautan. Ringkasan angka 0 diciutkan oleh komponen. Label "dari desktop" = chip di samping status.

## Rancangan layar: Chat + Detail agent, porting ke aplikasi (ChatPanel, AgentDetail)
- **Jenis:** tugas (Chat) di dalam layar dashboard; dial Layar tugas. Tugas: jawab, setujui/tolak, kirim pesan tanpa meninggalkan peta.
- **Titik fokus:** kartu menunggu (tepi oranye 2). **Urutan baca:** 1 kartu menunggu, 2 pesan agent terakhir, 3 kotak ketik. Detail: nama + status, lalu model terdeklarasi vs terpakai, lalu daftar.
- **Konsep terlihat di:** Mark kecil (cincin) di kicker kartu, bulatan pesan sistem, blok gagal berbentuk silang, StatusDot di kepala Detail.
- **Sengaja tidak ada:** avatar, gelembung agent, tombol Setujui terpicu Enter, galeri bukti (Fase 2), konfirmasi "Selalu setujui" (diganti Batalkan).
- **Mobile 375:** panel yang sama selebar layar, target 44, kartu tidak berubah susunan; peta/kolom agent urusan item HP.
- **Catatan untuk audit:** `/app/preview.html?layar=chat&chat=banyak|tolak|izin&keadaan=jeda|henti|selesai|desktop`; `layar=proyek&chat=sistem|terjawab|bacasaja&tab=detail&agent=fe|ui-critic`.

## Wujud arah per jenis layar
- **Dashboard · (c) Daftar proyek (layar kunci berikutnya):**
  - Kepala: 5 angka dalam satu deret label + angka Overpass 600 (angka 0 diciutkan); [Run baru] tinta.
  - Tiap proyek satu baris: cincin oranye + jumlah "butuh kamu" di depan nama, nama + path, lalu deret stasiun milestone mini selebar tetap (24 titik 6 px, rata pada kolom yang sama). Karena posisinya sejajar, progres semua proyek bisa dibandingkan sekali lirik. Urutan mengikuti UX 6.1 (perlu diurus, jalan, diam); proyek diam tanpa deret, abu.
  - Fokus: cincin oranye pada baris teratas.
  - HP: deret stasiun menjadi garis ruas selebar layar di bawah nama; baris 64.
- **Dashboard · Kesehatan kit:** 6 angka Overpass 28 + pembanding; grafik token per milestone sebagai garis dengan titik stasiun per milestone; milestone sejenis yang dibandingkan berupa garis abu.
- **Tugas · (b) Review milestone (layar kunci berikutnya):**
  - Kepala: "Review · UI", ringkasan (item, tanpa bukti, token dan waktu vs milestone sejenis), [Setujui] tinta + [Kirim perbaikan (n)].
  - Di bawah kepala ada deret stasiun item milestone yang sama dengan bar atas Layar proyek. Satu stasiun = satu item; klik stasiun melompat ke kartunya. Stasiun item tanpa bukti berupa cincin putus-putus, dan stasiun yang sudah diberi catatan perbaikan bercincin tinta tebal.
  - Galeri: kartu sudut 8 dengan gambar dominan, label item dengan bulatan status, keterangan satu kalimat; 3 kolom di 1440.
  - Konsep: review = menyusuri stasiun yang sudah dilewati.
  - HP: deret diganti penghitung "3 dari 24"; kartu satu kolom; aksi menempel bawah.
- **Tugas · Run baru:** kotak ketik putih di tengah latar abu dingin; chip perintah; tombol folder menampilkan jejak path sebagai "stasiun" kecil (01_Workspace › clients › toconnect).
- **Tugas · Riwayat:** tabel baris 36, status dengan bulatan.
- **HP umum:** bulatan status sebagai bahasa tunggal di semua daftar; tanpa peta.

## Warna (peran, terang / gelap)
| Token | Terang | Gelap | Peran |
|---|---|---|---|
| `--bg` | #F1F3F5 | #171B21 | latar, kanvas peta |
| `--surface` | #FFFFFF | #1E232A | Chat, popover, kotak ketik |
| `--sunk` | #E6EAEE | #13171C | rel navigasi, hover |
| `--line` | #D6DCE2 | #2E353E | pemisah halus |
| `--edge` | #7D8894 | #6F7A86 | rel peta yang belum dilewati, batas tombol (3:1) |
| `--text` / `--text-2` / `--text-3` | #141A21 / #46515D / #5A6571 | #EEF1F4 / #B9C1CA / #98A2AD | utama / sekunder / redup |
| `--ink` | = `--text` | = `--text` | tombol utama, item review ada bukti |
| `--run` / `--run-soft` | #1F5BD1 / #E2EAFB | #7AA7FF / #1B2A45 | Jalan: ruas aktif, kereta |
| `--ask` / `--ask-soft` | #AD3A0A / #FDE7DB | #FF9A62 / #3D2216 | Butuh kamu: cincin, tepi kartu, teks |
| `--bad` / `--bad-soft` | #A3122A / #FBE3E7 | #FF8A9A / #3D1A22 | Gagal, Terputus (selalu dengan ikon silang) |

Aturan: aksen yang disengaja = **biru ruas aktif** (hidup); oranye hanya untuk Butuh kamu. Aksi utama = tinta. Selesai di peta = `--text-2` (rel yang sudah dilewati, lebih ringan dari ruas biru), bukan hijau. Gelap = slate, bukan hitam.

## Tipografi
- **Overpass** (400, 600, 700) untuk semua teks dan angka; **Overpass Mono** (400) untuk path, perintah, dan nama alat. Alasannya, Overpass diturunkan dari huruf rambu jalan raya (Highway Gothic), sehingga label stasiun, path, dan angka terbaca sebagai satu papan petunjuk, sesuai konsep peta jalur. Keluarga Red Hat di draf awal diganti karena huruf itu identitas merek lain.
- Skala: 12 / 13 / 14 / 16 / 18 / 28. Label stasiun 13; teks UI 14; Chat 16; nama proyek 18; angka besar 28 (Kesehatan kit).
- Line-height 1.45 (Chat 1.55), judul 1.2. Angka `tabular-nums`.

## Spasi, layout, bentuk
- Skala 4: 4 · 8 · 12 · 16 · 24 · 32 · 48. Baris agent 36; jarak antar stasiun peta minimum 96 horizontal, 56 antar rel paralel.
- Breakpoint menurut isi: ≥ 1280 penuh; 1024-1279 kolom agent menjadi 64 (bulatan + inisial nama, nama penuh di tooltip dan Detail) supaya peta tetap lega; < 900 tata letak HP.
- Radius: 4 (tombol, chip, input), 8 (kartu Chat, popover), 999 hanya untuk stasiun dan bulatan status. Bayangan: hanya popover.
- Garis peta 3 px (`--track-w`); ruas Jalan 4 px (`--track-live`) supaya terbaca kedua setelah kartu oranye; rel paralel berjarak 56.
- Kesehatan kit (2026-11-09): baris tabel 40 (`--row-table`), kolom Yang perlu diurus 360 (`--col-health-issues`), tinggi grafik 288 (`--chart-h`), bilah bagian 3 px (`--share-w`).

## Komponen inti
- **Stasiun:** lingkaran 16 (Selesai terisi `--text-2` + centang 10 px; Jalan terisi biru + titik kereta 6 px di ruas sebelumnya; Butuh kamu cincin oranye 3 px + "?" 10 px; Gagal cincin merah + silang; Siap cincin abu 2 px). Label: nama 13/500, status 12 abu, "x3" bila berulang.
- **Baris agent:** bulatan 12 + nama + status; baris kedua (item) 13 abu hanya untuk Jalan/Butuh kamu.
- **Kartu pertanyaan/izin:** permukaan putih, tepi 2 px oranye, radius 8; pertanyaan 16/700; pilihan = tombol garis 4 radius dengan keterangan 13; izin menampilkan blok mono berlatar `--sunk`.
- **Kartu terjawab, pesan sistem:** satu baris 13 abu; pesan sistem di tengah dengan bulatan kecil tinta di depannya.

## Motion
120-200 ms ease-out untuk interaksi. Satu gerak terus-menerus: titik kereta 6 px berjalan di ruas biru (1,6 dtk, linear), hanya saat run Jalan. Butuh kamu diam. `prefers-reduced-motion`: titik kereta disembunyikan, ruas tetap biru.

## Istilah & nada
- Run, Proyek, Folder kerja, Butuh kamu, Pertanyaan, Izin, Milestone, Batch, Bukti (UX.md 10). Kata "stasiun" hanya istilah desain, tidak tampil di UI.
- Status: Jalan · Butuh kamu · Siap · Selesai · Gagal · Dilewati · Dijeda · Jeda limit · Siap review · Dihentikan · Terputus.
- Kendali: Jeda · Lanjut · Stop · Lanjutkan. Izin: Setujui · Tolak · Selalu setujui.
- Sapaan "kamu"; tanpa tanda seru; tombol 1-3 kata; waktu "14.37"; token "1,2 rb".
- Penanda: "1 menunggu kamu ↓". Kotak ketik: "Tulis ke orkestrator".
- Kesehatan kit: "Yang perlu diurus", "belum ada data" (bukan 0), "sebagian", "lalu <nilai>" + "naik/turun n%" (persen) atau "n poin" (selisih persen), "dari 3 item" untuk basis < 5; Asal item: awal · ditambah · perbaikan.

## Larangan khusus
- Tidak ada kotak di sekitar stasiun; info stasiun maks 3 (nama, status, putaran).
- Biru hanya untuk Jalan; oranye hanya untuk Butuh kamu.
- Tidak ada banner atau kartu KPI. Data contoh selalu berlabel.

## Perbaikan kritik lp13 (layar proyek)
- Status agent: pertanyaan tanpa atribusi hanya mewarnai satu agent Jalan (paling akhir mulai; seri: lebih awal di alur). Peta: RailMap (rel 3 px --text-2 lewat, 4 px --run + titik kereta, rel paralel fe/be, simpul sesudahnya ikut jalur fe), tanpa kanvas bertitik, dipusatkan; zoom = 3 ikon 32 kanan bawah; Grafik/Timeline dihapus (Timeline: Fase 2).
- Bar atas: pips 24 + "UI · 7/24 item · batch 2" (milestone run, atau milestone aktif proyek); perintah run hanya tooltip nama. HP < 900: kepala 2 baris + garis 24 ruas + baris Agent (AgentStrip), tanpa tab bawah, target sentuh min 44. Rel navigasi: "segera" jadi cincin kecil di pojok ikon.

## Pelanggaran disengaja
| Temuan audit | Di mana | Alasan |
|---|---|---|
| copy-ulang "Bash npm test -- runs" (rendah) | `layar-proyek.html`: baris langkah di Chat dan baris alat di bawah stasiun be | Baris langkah di Chat dilipat (riwayat percakapan); baris di peta adalah keadaan saat ini. Sumber datanya sama, tempatnya berbeda |
| copy-tombol 5-6 kata (rendah) | baris agent di kolom kiri | Seluruh baris adalah tombol pembuka Detail; isinya data (nama, status, item), bukan label aksi |
| Titik tengah "·" diganti bulatan 4 px (`.sep`, aria-hidden) | semua teks berpemisah | Glyph titik tengah Overpass menempel ke kata sesudahnya. Bulatan juga mengulang motif stasiun |
| titik-fokus h1 "toconnect" vs kartu pertanyaan (rendah) | `layar-proyek.html` @375 | Ukuran huruf hampir sama (18 vs 16/700), tetapi kartu membawa tepi oranye 2 px dan menempati sepertiga layar; h1 18 tetap dipakai agar sama dengan laptop |
| titik-fokus: 4 (1440) / 7 (375) tombol berlatar solid (sedang) | `daftar-proyek.html` | Di 1440: + rel dan [Run baru] adalah aksi global yang sama (DESIGN: Run baru tinta), [Jawab] adalah fokus. Di 375 (kini 0 sedang) lima angka tanpa latar di `--bg`; satu-satunya warna jenuh adalah [Jawab] |
| kandidat fokus h1 "Proyek" vs angka "1" (rendah) | `daftar-proyek.html` | Skrip mengukur ukuran huruf; fokus dirancang pada tombol oranye [Jawab] + cincin oranye baris toconnect, yang terbaca pertama di kedua screenshot |
| kartu-seragam 63 (rendah) | `daftar-proyek.html` | Yang terhitung adalah baris daftar dan titik deret milestone, bukan kartu fitur; baris berbeda tinggi per kelompok (72 / 44) |
| Path proyek diam terpotong dengan elipsis di laptop | `daftar-proyek.html` kelompok Diam | Baris diam 44 px satu baris; nama tetap utuh, path lengkap di `title` dan di HP |
| Baris Agent HP ditulis "2 jalan · 1 butuh kamu" (jalan dulu, sesuai UX 8 dan lo-fi) | `layar-proyek.html` < 900, sesi desktop | Urutan kolom kiri (butuh kamu di atas) tetap; di baris satu-baris HP, yang menunggu sudah terbaca dari bulatan oranye dan kartu di Chat, jadi jumlah jalan boleh lebih dulu (dibaca bersama kata "butuh kamu") |
| titik-fokus: 7 tombol berlatar solid di 1440, 4 di 375 (sedang) | `review-milestone.html` | Yang terhitung adalah area bukti (tombol "lihat penuh" berlatar `--sunk`) + [Run baru] di rel; satu-satunya tombol tinta di isi adalah [Setujui] |
| copy-tombol 6-16 kata (rendah) | `review-milestone.html`, area bukti | Seluruh bukti adalah tombol pembuka Lihat penuh; nama aksesnya `aria-label` "Lihat penuh: <judul item>", teks di dalamnya adalah isi bukti |
| kartu-seragam 19 (rendah) / copy-ulang "Agent tidak menyimpan hasil…" (rendah) | `review-milestone.html` | Galeri bukti memang koleksi sejenis (PRD F7); hierarki datang dari isi bukti dan bulatan status. Kalimat tanpa bukti sama untuk dua item karena keadaannya sama |
| titik-fokus: 4-5 tombol berlatar solid saat popover/menu terbuka (sedang) | Run baru `?keadaan=folder*`, `model` | Yang terhitung: [Run baru] di rel, [Mulai], [Pakai <folder>] di popover, chip terpilih, tombol folder/menu yang terbuka. Popover adalah lapisan sementara dengan aksinya sendiri; saat tertutup (`keadaan=isi`) 0 temuan sedang |
| copy-tombol 6 kata: tombol folder dan baris Terakhir dipakai (rendah) | Run baru | Isinya data (jejak path), bukan label aksi; nama aksesnya "Folder: …" dan "Pakai <nama>" |
| big-n 28/700 hasil tes jadi "elemen terkuat" | `review-milestone.html` | Angka lulus adalah bukti itu sendiri (fokus rancangan = bukti); 28 adalah ukuran angka besar di skala |
| titik-fokus: dua angka 28 hampir sama kuat (rendah) | Kesehatan kit | Keenam angka memang setara ukurannya; fokus dibedakan lewat warna `--bad` + chip ambang pada angka yang melewati aturan, dan skrip menempatkan angka merah "58,9 rb" sebagai elemen terkuat |
| `--bad` dipakai untuk "melewati ambang" selain Gagal | Kesehatan kit | Perubahan buruk pada basis >= 5 adalah hal yang harus diurus (dashboard-design: merah hanya untuk perubahan buruk); ikonnya segitiga peringatan, bukan silang Gagal, dan selalu dengan chip teks ambang |
| titik-fokus: "Bash: git status" vs h1 "flow-viewer" hampir sama kuat (rendah) | Sesi desktop @375 dan 1440 | Kartu izin dirancang sebagai fokus (tepi oranye 2 px, [Setujui] tinta); h1 18/600 sama dengan Layar proyek. Ukuran huruf judul kartu 16/700 hampir sama dengan h1, tetapi kartu membawa tepi oranye dan sepertiga layar |
| copy-tombol 6 kata (rendah) | baris agent "sesi utama, Butuh kamu, Izin Bash git status" | Seluruh baris adalah tombol pembuka Detail; isinya data, bukan label aksi (sama dengan baris agent Layar proyek) |

## Decision log
| Tanggal | Perubahan | Alasan |
|---|---|---|
| 2026-11-04 | Arah B ditulis (konsep-3) | Brief pemilik: Claude, n8n, Linear; tolak v2 |
| 2026-11-04 | Dilengkapi: blok kesan, wujud layar (b) Review dan (c) Daftar proyek + HP; huruf Red Hat diganti Overpass | Brief pemilik: tiap arah menjawab semua kesan; layar kunci tahap berikutnya |
| 2026-11-04 | Mockup `layar-proyek.html` (1440, keadaan berat) dibangun; huruf disimpan lokal di `fonts/` | `bangun arah B`. Peta dibuat dua baris: baris 1 perencanaan (prd sampai backlog), rel membelok, lalu baris 2 batch (ui-designer, fe/be paralel, ui-critic, qa, cyber). Alasannya, 9 posisi dengan jarak min 96 tidak muat dalam satu baris selebar 712 |
| 2026-11-04 | `layar-proyek.html` responsif: HP < 900 (Chat penuh layar, kepala 2 baris, garis 24 ruas, baris Agent dengan daftar lipat); token `--tap`, `--seg-thin`, `--measure-chat` | Pemilik memilih arah B. Satu berkas supaya HP dan laptop tidak bercabang. Ikut diperbaiki: bar atas melebar ke 1391 px di 900-1279 (path dan token/durasi disembunyikan < 1280, deret stasiun < 1200; teks "UI · 7/24 item" tetap) |
| 2026-11-04 | Mockup `daftar-proyek.html` (c) Daftar proyek, 1440 + 375 + 900-1279; data contoh di `data-mockup.md` bagian 4; token papan ditambah | Layar dashboard kedua setelah arah B dipilih. Papan jalur: deret milestone sejajar per proyek; masalah ditandai di barisnya, tanpa kartu angka |
| 2026-11-04 | Mockup `review-milestone.html` (b) Review milestone, 1440 + 375 + 900-1279; gambar bukti contoh di `bukti-contoh/` (screenshot `layar-proyek.html`); screenshot audit di `screenshots/review/` | Layar tugas pertama. Jalur 24 item per batch di bawah kepala; galeri per batch. Tanpa token baru. Setujui di mockup menampilkan keadaan "Disetujui" di tempat (aplikasi asli kembali ke Layar proyek, UX T5) |
| 2026-11-04 | Perbaikan dari ui-critic (satu putaran, 7 butir + copy + opsional Kirim). Review: berkas hilang = simbol Gagal + legenda + ruas `--bad` di HP; Minta perbaikan jadi tombol teks, batas tinta hanya kartu bercatatan; ringkasan HP dua baris + panel pembanding; ruas posisi 4 px; hint kepala dihapus; urutan baca ringkasan di posisi 2. Daftar proyek: "Jalan 1" + subjudul "Jeda limit 1"; angka kepala "Run aktif 2/3"; angka HP kisi 3 kolom tanpa batas; pemberitahuan satu kalimat. Layar proyek: ruas Selesai `--text-2` 3 px, ruas Jalan 4 px (token baru `--track-live`); blok "Langkah yang sedang jalan" dihapus, diganti satu baris alat mono di bawah fe/be; peta dipusatkan; label "Jalan · putaran n"; Kirim pesan tenang (`--sunk`) saat kotak kosong | Kritik: titik berkas hilang sama dengan Ada bukti; angka Jalan beda arti; ruas Selesai lebih berat dari biru; blok di luar Rancangan; 24 tombol bergaris; kepala HP terlalu tinggi |

## Rancangan layar: Panel Pengaturan (SettingsPanel, jalur cepat)
Layar tugas (dial 3/2/4). Tugas: nyalakan/matikan bunyi, pilih tema. Fokus: saklar Bunyi (baris pertama, tinta penuh saat Nyala). Baca: judul > Bunyi > Tema. Panel kanan 336 px, bayangan --shadow-pop; saklar menulis "Nyala/Mati" (bukan hanya warna); tema 3 segmen, terpilih = tinta penuh. Fase 2 (nt03): Pemberitahuan (tombol Aktifkan garis; Aktif = centang + teks; ditolak/tak didukung = tombol mati + petunjuk di blok --sunk), Ukuran batch bawaan (stepper 1..10), Folder kerja (mono, hanya dibaca). Urutan: Bunyi, Pemberitahuan, Tema, Batch, Folder; fokus tetap Bunyi. HP: lembar kanan, target 44.

## Rancangan layar: Kesehatan kit `/kesehatan` (KitHealthView, aplikasi `web/src/ui/`)
- **Jenis:** dashboard (dial 5 / 3 / 5; ENERGY 2, RHYTHM 2, MOTION 1: tanpa kereta, tidak ada yang sedang jalan di sini). Pertanyaan (UX 6.3): di mana kit boros atau membuat saya menunggu, dan apakah membaik dibanding periode sebelumnya?
- **Titik fokus:** angka yang melewati ambang (angka 28 berwarna `--bad` + chip ambang "> 1,5× median"). Alasannya, masalah harus terbaca dalam 3 detik, dan angka sehat tetap tinta/abu supaya tenang sampai ada yang salah. Merah dipakai karena ini perubahan buruk pada basis >= 5 (sama dengan Gagal di Daftar proyek: hal yang harus diurus); ikonnya segitiga peringatan, bukan silang Gagal.
- **Urutan baca:** 1) angka bermasalah di deret 6 angka, 2) "Yang perlu diurus" di kanan grafik (fakta + tautan bukti), 3) grafik token per milestone, lalu rincian dan tabel.
- **Blok atas ke bawah:** PageHead "Kesehatan kit" + rentang + "dibanding <periode sebelumnya>" (menjawab "dibanding apa") · saringan Proyek / Tim / Rentang di kanan kepala (UX: saringan pertama, disimpan di URL oleh fe) · deret 6 angka tanpa kartu, di atas `--bg`, dipisah garis tipis vertikal (DESIGN: tanpa kartu KPI; label 13, angka 28, pembanding 13 "dari 36,8 rb · naik 52%") · baris dua kolom: grafik (lebar) | Yang perlu diurus (360) supaya angka, masalah, dan grafik muat di atas lipatan 1440x900 · rincian tiga kolom berbeda lebar (token per agent 2fr dengan bilah bagian 3 px, menunggu per proyek 1fr, revisi per agent 1fr) · tabel item 50/halaman (diurut lewat kepala kolom, disaring Asal + cari).
- **Bentuk tiap angka:** token per item, token per milestone, menunggu, revisi, melar = angka + pembanding periode lalu (teks, delta abu kecuali melewati ambang); agent paling boros = nama + bagian % (bilah 3 px di peringkat). Riwayat token per milestone = posisi (garis), karena pertanyaannya "membaik atau tidak dari waktu ke waktu".
- **Konsep terlihat:** grafik = rel peta: garis 3 px jenis milestone terpilih dengan titik stasiun 12 per milestone selesai, label langsung di ujung garis; jenis lain garis abu tipis; periode sebelumnya berlatar `--sunk` dengan label. Bilah bagian per agent = ruas rel tipis. Status di tabel memakai bulatan yang sama dengan seluruh produk.
- **Sengaja tidak ada:** kartu KPI, donat, legenda terpisah (label langsung), kalimat penjelas di bawah angka (penjelasan aturan di `title`), warna biru (tidak ada yang Jalan), tombol perbaikan kit (aksi = membuka bukti asal).
- **Keadaan:** belum ada data (struktur tetap, tiap angka "belum ada data", satu baris "Angka muncul setelah run pertama selesai.", tanpa Yang perlu diurus) · sebagian (angka dari data belum lengkap diberi label "sebagian"; slot kh01b token per milestone dan melar "belum ada data") · basis < 5 ("dari 3 item", tanpa persen, tanpa tanda) · memuat (angka lama diredupkan, `aria-busy`) · galat (satu catatan di bawah kepala + [Coba lagi]). HP < 900 (tanpa tab, dibuka dari tautan): angka 2 kolom, grafik selebar layar, rincian dan tabel bertumpuk; tabel menggulir di dalam wadahnya.
- **Pratinjau:** `/app/preview.html?layar=kesehatan&tema=terang|gelap&keadaan=sebagian|kosong|memuat|galat|kecil`.
| 2026-11-10 | Token `--scrim` (latar Lihat penuh Review) | rv04: dialog bukti butuh latar redup; satu nilai untuk dua tema |

## Rancangan layar: HP < 900 (hp01: MobileProjectView, FolderSheet, TabBar, Pengaturan)
- **MobileProjectView** (jalur cepat, port Rancangan HP 375 di atas): komponen sendiri supaya peta tidak dirender di HP. Kepala 2 baris ("● Jalan · Data contoh" pindah ke baris status agar nama tidak terpotong), garis 24 ruas, baris Agent (daftar status saja, tanpa tombol, karena tab Detail tidak ada di HP), `ChatPanel tabs={false}`. 600-899: isi Chat dan kotak ketik dibatasi `--measure-chat` lewat padding.
- **FolderSheet** (layar tugas, dial 3/2/4): lembar bawah di atas `--scrim`, isi sama dengan FolderPopover. Fokus: daftar Terakhir dipakai (baris pertama = folder terpilih). Kepala "Pilih folder" + Tutup 44; semua baris, jejak, dan tombol 44; masuk 200 ms naik (dimatikan bila reduced motion); tanpa fokus otomatis ke Cari (papan ketik menutupi daftar); fokus berputar di dalam lembar, Esc/latar/Tutup menutup dan fokus kembali ke tombol folder. Sengaja tidak ada: pegangan seret (tidak ada gestur seret).
- **Run baru HP**: chip, tombol folder, Tim, Model, Mulai 44; jarak atas 24 (bukan 96).
- Pratinjau: `layar=hp-proyek[&keadaan=jeda|henti|stop]`, `layar=baru&keadaan=folder&lembar=1`, `layar=daftar&pengaturan=1`.
- **Pelanggaran disengaja (audit hp01):** `token-warna` di tema gelap = nilai blok `[data-theme="dark"]` design-tokens.css (#171B21, #EEF1F4, #1E232A, …) yang tidak dibaca skrip audit; bukan nilai lepas. `titik-fokus` "5 tombol solid" di lembar folder menghitung kontrol di bawah latar redup; "9 tombol solid" di Pengaturan = segmen Tema + stepper yang sudah ada sejak nt03.

## Ikon aplikasi dan halaman offline (nt05, Approved 2026-11-18 oleh pemilik)
Status: usulan 2026-11-18, belum Approved. Bagian lain DESIGN.md tidak berubah.
- **Ikon** (sumber: `docs/mockups/ikon/ikon.html`): potongan peta jalur bergaya peta kereta, satu belokan 45°. Stasiun kiri terisi `--text-2` (sudah dilewati), ruas miring biru `--run` lebih tebal (Jalan) menuju stasiun biru terisi, lalu ruas abu `--edge` ke stasiun cincin abu (Siap). Latar `--bg` gelap #171B21 di semua varian (ikon tidak ikut tema). Tanpa oranye (oranye hanya Butuh kamu), tanpa huruf, tanpa gradien. Perbandingan tebal mengikuti token: rel : ruas Jalan : stasiun = 3 : 4 : 16.
- Varian: `icon-192/512.png` (purpose any) = ubin sudut membulat 22%, sudut transparan, untuk desktop dan favicon; `icon-maskable-192/512.png` = latar penuh, gambar di dalam zona aman (lingkaran 80%); `apple-touch-icon.png` 180 = latar penuh tanpa transparansi (iOS membulatkan sendiri). Manifest: name "Crew Control", theme_color dan background_color = `--bg` gelap #171B21 (layar pembuka HP tidak berkedip putih).
- **Halaman offline** `web/public/offline.html` (layar tugas, dial 3/2/1): berdiri sendiri, gaya inline dengan nilai token yang sama (terang/gelap ikut sistem; pilihan tema aplikasi tidak terbaca karena CSP melarang skrip inline). Tugas: tahu kenapa Crew Control tidak terbuka dan memulihkannya. Fokus: judul "Crew Control tidak terjangkau" 28/700 (satu-satunya pemakaian 28 di luar angka besar, karena halaman ini hanya punya satu pesan). Urutan baca: judul → peta dua stasiun (HP ini, Laptop kerja) dengan ruas putus-putus "Tailscale · Terputus" bersilang merah → 2 langkah bernomor bulat → [Muat ulang] tinta (tautan ke `/`, tanpa skrip). Konsep terlihat di peta mini itu: jalur yang putus, memakai komponen Stasiun yang sama.
- Sengaja tidak ada: logo besar, ilustrasi, tombol kedua, pesan teknis (kode galat). 375: satu kolom, peta selebar layar, tombol selebar kolom setinggi 44; 1440: kolom `--measure-note` 480 di tengah layar.
- Huruf: Overpass hanya bila terpasang di perangkat (font aplikasi ada di bundel yang tidak ikut tersimpan); cadangan Segoe UI / Roboto / system-ui.

## Rancangan layar: Riwayat, Banding, Run lama, Sesi desktop (fase 3, F10/F12)
Tiga layar tugas memakai dial baris "Layar tugas" (3 / 2 / 4); Sesi desktop memakai baris "Dashboard" (5 / 3 / 5) karena varian Layar proyek. Konsep peta jalur dipakai hemat: hanya bulatan status dan peta akhir, tanpa kereta bergerak di layar baca-saja.

### Riwayat `/riwayat` (HistoryView)
- **Tugas:** menemukan satu run lama, atau memilih 2 untuk dibanding. **Titik fokus:** judul run di baris yang dicari; saat 2 baris dicentang, bilah "2 run dipilih" + [Banding] (satu-satunya tombol tinta di isi). Alasan: pertanyaannya "cari satu baris", bukan angka.
- **Urutan baca:** 1) saringan Proyek / Status / cari, 2) judul run + status teks, 3) token, durasi, tanggal rata kanan.
- **Blok:** PageHead + saringan (disimpan di URL) | tabel penuh, baris 40 px (sah untuk "cari satu baris"; angka rata kanan, tabular) | paginasi. Bilah pilihan muncul hanya setelah ada centangan. Judul run satu sumber dengan Run lama dan Banding.
- **Konsep terlihat di:** bulatan status yang sama dengan seluruh produk. **Sengaja tidak ada:** kartu KPI, grafik, ikon per baris. Data tak tercatat ditulis "–", bukan 0.
- **Mobile 375:** tabel jadi daftar kartu 2 baris; tiga saringan tetap; bilah "2 run dipilih + Banding" menempel di atas tab bawah.

### Banding `/riwayat/banding?a=&b=`
- **Tugas:** apakah run B lebih hemat dari run A. **Titik fokus:** token total dan selisih B - A. **Urutan baca:** kartu A | B (judul, proyek, tim, model, tanggal) > baris Token total + selisih > rincian (masuk, keluar, cache tulis, cache baca) > durasi, item selesai, token per item, menunggu, batch.
- **Blok:** dua kartu identitas berdampingan (bukan kartu KPI) | tabel metrik tiga kolom A, B, selisih; selisih abu, kecuali memburuk melewati ambang. Peringatan "Tidak setara: tim atau perintah berbeda." satu baris di atas tabel. Token total = masuk + keluar + cache tulis; data tak tercatat "–", run belum selesai diberi "Masih jalan".
- **Sengaja tidak ada:** grafik selisih, penilaian "menang/kalah". Galat "Pilih tepat 2 run." + [Ke Riwayat].
- **Mobile 375:** kartu A/B di atas berdampingan, lalu satu kartu per metrik (A, B, selisih); kartu pertama adalah Token total, bukan metrik lain.

### Run lama `/riwayat/:id` (varian history Layar proyek, baca saja)
- **Tugas:** melihat bagaimana run itu berakhir. **Titik fokus:** status akhir + angka bar atas (Milestone, Batch, Token, Durasi, Model, Mulai, berlabel). **Urutan baca:** 1) bar atas (status akhir, chip "Baca saja"), 2) tab Riwayat batch, 3) Chat baca saja.
- **Blok:** bar atas dengan tautan nama proyek di atas judul | pita "Bukan run terakhir proyek" + [Buka run terakhir proyek] | agent (status akhir, tanpa status hidup) | tab Peta akhir / Riwayat batch (tabel baris 40) / Bukti | Chat tanpa kotak ketik dan tombol jawab.
- **Konsep:** peta akhir = rel `--text-2` semua selesai, tanpa kereta bergerak. **Sengaja tidak ada:** Jeda, Stop, status Butuh kamu/Jalan, pips milestone di bar (angka berlabel menggantikannya).
- **Mobile 375:** satu kolom; baris "Agent: 6 selesai"; tab Chat / Batch / Bukti; peta akhir tidak ditampilkan (PRD F11).

### Sesi desktop (varian desktop Layar proyek, F10)
- **Tugas:** menyetujui izin yang diminta sesi di aplikasi desktop, atau menghentikannya. **Titik fokus:** kartu izin menunggu (tepi oranye) + [Setujui]; sama dengan Layar proyek. **Urutan baca:** 1) kartu izin, 2) bar atas: status Jalan + chip "dari desktop" + Token + Durasi berlabel, 3) peta sesi utama dan 2 subagent.
- **Blok:** bar atas 56 (judul = nama proyek, path hanya induknya supaya nama tidak dobel; Token dan Durasi berlabel; "1 menunggu kamu"; hanya [Stop], tanpa Jeda) | kolom agent (sesi utama + subagent) | peta jalur 3 simpul, ruas sesi utama bercabang ke dua subagent | Chat dengan kartu izin tanpa "Selalu setujui", kotak ketik diganti catatan "Sesi dari aplikasi desktop tidak bisa dikirimi pesan dari sini."
- **Konsep:** stasiun bercincin oranye + kartu oranye + baris agent, seperti Layar proyek; skala stasiun sama (tanpa ukuran khusus).
- **Sengaja tidak ada:** milestone, batch, timeline, deret 24 stasiun, catatan desain di layar (keterangan seperti "tanpa milestone dan tim" hanya milik dokumen lo-fi).
- **Mobile 375:** kepala 2 baris, baris Agent "2 jalan · 1 butuh kamu", Chat penuh; token dan durasi berlabel ("Token 156 rb · Durasi 38 mnt") di dalam baris Agent yang dibuka.
