---
name: ux-writing-id
description: 'Tambahan untuk skill ux-writing pada UI berbahasa Indonesia - nada "kamu", batas kata yang diukur audit, larangan slogan/rima dan klaim di luar PRD. Menang bila bertentangan dengan ux-writing. Dipakai ui-designer, ui-critic, dan ux hanya bila bahasa UI Indonesia (bahasa Inggris: ux-writing-en).'
---

# UX writing Indonesia (tambahan, menang atas `ux-writing`)

Prinsip umum (purposeful, concise, conversational, clear; pola tombol, error, empty state, konfirmasi) ada di skill `ux-writing`. Baca itu dulu. Di sini hanya yang khusus kit ini.

## Aturan tambahan

0. **Referensi sebelum menulis.** Baca `docs/referensi/KAMUS.md` (cara membuatnya: `ui-designer-ref/referensi.md` bagian 0). Label dan judul memakai kata di sana. Lalu **uji ucap**: baca keras-keras; apakah pengguna di bidang itu akan mengatakannya begitu? Kata yang punya dua arti di bidangnya diganti (mis. "belum masuk" bisa berarti data atau orangnya).

1. **Bahasa Indonesia wajar, sapaan "kamu".** Tanpa seruan berlebihan; maksimal 1 tanda seru per layar. Istilah Inggris hanya yang memang dipakai pengguna. Sentence case tetap (huruf besar di awal kalimat saja).
2. **Tugas dulu, merek belakangan.** Judul layar fungsional menyebut tugasnya ("Masuk"), bukan slogan. Tanpa rima atau kiasan di layar fungsional (masuk, daftar, bayar, ujian berlangsung). Halaman pemasaran: bagian P1-P7.
3. **Jangan mengulang.** Kalimat yang kalau dihapus tidak mengurangi informasi, dihapus.
4. **Fakta hanya dari PRD.** Angka, fitur, "otomatis", "gratis" harus bisa ditunjuk ke PRD. Belum ada di PRD: tulis netral dan catat sebagai pertanyaan ke user. Jangan mengarang.
5. **Satu istilah satu makna.** Mulai dari tabel "Kata baku" di bawah; daftar istilah khusus produk (maks 10 baris, hanya yang tidak ada di tabel atau sengaja berbeda) ditulis di `docs/DESIGN.md` bagian "Istilah & nada" sebelum menulis teks.
6. **Placeholder = contoh isi** ("nama@email.com"), bukan aturan. Aturan ("minimal 8 karakter") jadi teks bantu permanen, hanya di layar yang membuat data (daftar, ganti sandi). Layar masuk: tanpa aturan.
7. **Batas kata (lebih ketat dari ux-writing, diukur audit):**

| Elemen | Batas |
|---|---|
| Judul layar | 1-6 kata, maks 8 |
| Subjudul | 1 kalimat, ≤ 16 kata; tidak perlu bila judul sudah cukup |
| Penjelasan di halaman pemasaran | 1-2 kalimat, panjangnya mengikuti isi (P4) |
| Kalimat isi | ≤ 20 kata; paragraf ≤ 2 kalimat |
| Tombol | 1-3 kata, kata kerja + objek |
| Tautan | tidak terpotong di ujung baris (`white-space: nowrap`) |

Dari `ux-writing` tidak dipakai: panjang baris 40-60 (pakai 50-75), persentase pemahaman per jumlah kata (sumbernya tidak ditemukan), dan validasi selagi mengetik (`design-principles` bagian C).
Kata pembeda ditaruh di dua kata pertama judul, tautan, dan baris daftar.

## Teks di layar kerja dan dashboard (T1-T6)

PRD dan UX.md menentukan ARTI dan angkanya, bukan kata yang tampil di layar. Keduanya ditulis untuk tim, jadi penuh nama internal.

| # | Aturan | Buruk → baik |
|---|---|---|
| T1 | Nama internal (fitur, status sistem, istilah data) tidak tampil. Kata lolos hanya bila pengguna memang mengucapkannya sehari-hari; selain itu tulis apa yang terjadi | "3 fulfillment tertunda" → "3 pesanan belum dikirim" |
| T2 | Angka = label + nilai. Satu keterangan saja, dan hanya bila tanpa itu angkanya salah dibaca. Jangan persen dan pecahannya sekaligus, jangan sisipkan data lain di bawahnya | "Terjual 80%, 40 dari 50, rata-rata 75%, 2 cabang belum lapor" → "Terjual 40 dari 50" |
| T3 | Baris masalah = apa yang terjadi, dalam satu kalimat yang bisa diucapkan. Bukan potongan berpemisah koma atau titik. Tombolnya sudah menyebut aksinya, jadi kalimatnya tidak | "Printer kasir. Offline, sejak Sen 4 Mei" → "Printer kasir mati sejak Senin" |
| T4 | Yang normal, yang tidak perlu ditindak, dan cara kerja sistem tidak ditulis di halaman pertama | "Kuota terlewati, tidak ada biaya tambahan" → pindah ke halaman langganan |
| T5 | Judul bagian = nama bendanya. Cara mengurutkan, rentang, dan ambang bukan bagian dari judul | "Semua produk, stok terendah dulu" → "Produk" |
| T6 | Keterangan yang mengulang judul, label, warna, atau tombol di dekatnya dihapus | "Cari pasien" + "Gunakan kolom ini untuk mencari pasien" → "Cari pasien" |

**Daftar teks (wajib, sebelum layar diekspor, juga saat permintaannya hanya mengganti teks).** Salin SEMUA teks layar selain data contoh ke `docs/bukti/<slug>/teks.md`: `teks | tanpa ini pengguna salah apa? | tetap / ganti jadi / hapus`. Kolom tengah tidak bisa diisi dengan akibat nyata = hapus. Baca daftarnya tanpa melihat layar: seperti orang memberi tahu rekan kerjanya, atau seperti catatan sistem? Yang kedua ditulis ulang. **"Tetap" harus dibuktikan:** tulis dulu versi yang lebih pendek atau lebih biasa, baru putuskan. Hampir semua baris "tetap" berarti belum diperiksa. Halaman pemasaran diperiksa dengan P1-P7, dan kolom tengahnya menjadi `pertanyaan pembeli mana yang dijawab?`; tidak ada di tabel pertanyaan UX.md = hapus atau pindah ke bantuan. Field yang dihapus dari halaman tetap ada di rinciannya. Peringatan soal uang, data hilang, keselamatan, atau privasi tidak dihapus.

Dasar: Material Design (hindari nama buatan untuk fitur), GOV.UK (bahasa yang sama dengan pengguna), GitLab (teks panjang tanda desainnya perlu diperbaiki), Shopify (isi yang sama tidak ditampilkan dua kali di satu halaman).

## Teks halaman pemasaran (P1-P7)

Isinya dari `copywriting` (pertanyaan pembeli dan faktanya). Di sini cara menulisnya: **memberi tahu, bukan membujuk.** Teks terasa buatan mesin ketika setiap baris berusaha meyakinkan. Catatan di UX.md adalah bahan, bukan kalimat jadi.

| # | Aturan | Buruk → baik |
|---|---|---|
| P1 | Judul utama = benda apa dan untuk siapa. Boleh terdengar biasa; gambar yang membawa rasa | "Antrean beres sebelum dokter datang" → "Aplikasi antrean untuk klinik dan praktik dokter" |
| P2 | Judul bagian = nama benda atau kegiatannya, tanpa titik di akhir. Harus bisa diucapkan wajar; desain menyediakan dua baris bukan alasan mengisi dua baris, dan dua hal berbeda tidak digabung | "Stok selalu aman terkendali." → "Stok gudang" |
| P3 | Penjelasan = kejadiannya: siapa melakukan apa, lalu keluar apa. Detailnya dari keseharian pemakai. Aturan sistem dan spesifikasi perangkat bukan detail: pindah ke bantuan, kecuali menentukan bisa atau tidaknya dipakai | "Laporan rapi tanpa repot" → "Penjualan dijumlah per shift, jadi kasir pagi dan sore tidak tercampur" |
| P4 | Panjang mengikuti isi. Bagian yang berjajar tidak boleh sama polanya, jumlah kalimatnya, dan kata pembukanya; jangan mengisi kata supaya rata | tiga kartu masing-masing dua kalimat → satu pendek, satu panjang, satu pendek |
| P5 | Tidak dipakai: dua kalimat pendek berpasangan, "tanpa X", "tidak perlu X lagi", "cukup X", "tinggal X", "X terisi sendiri, Y langsung tahu", pertanyaan yang dijawab sendiri | "Pasien datang. Datanya sudah siap." → "Resepsionis bisa membuka riwayat pasien dari nomor HP" |
| P6 | Isi contoh ditulis seperti pengirimnya sungguh mengetik: lembaga pakai salam dan lengkap, orang biasa pendek dan tidak rapi | "Baik, terima kasih atas informasinya." → "oke mbak, sy ambil sore ya" |
| P7 | Batas yang memengaruhi pembaca ditulis di tempatnya, singkat; syarat panjang di halaman harga | disembunyikan → "Mulai paket Pro" |

Nada boleh lebih hidup bila "Suara pengguna" di KAMUS.md memang begitu; P5 tetap berlaku. Uji: tunjuk tiap kalimat, ini memberi tahu atau membujuk? Yang membujuk diganti dengan kejadian yang membuktikannya. Lalu baca semua teks halaman berurutan: dua bagian dengan irama sama = tulis ulang salah satunya.

## Kata baku (Jakob's Law: pakai kata yang sudah biasa dilihat pengguna)

Satu makna satu kata di SELURUH produk: layar, tombol, notifikasi, pesan WA, email. Kolom kiri dipakai apa adanya; kolom kanan tidak muncul di layar. Istilah yang diucapkan pengguna di bidangnya (terbukti di KAMUS.md) dan yang diputuskan pemilik menang atas tabel ini. Istilah yang hanya ada di PRD/UX.md melewati T1 dulu.

| Pakai | Jangan |
|---|---|
| Masuk / Keluar / Daftar | Login, Sign in / Logout, Sign out / Register, Sign up |
| Beranda (halaman pertama), Dashboard (halaman angka) | Home, Dasbor, Papan pemuka |
| Simpan / Batal / Hapus / Tutup | Save, Rekam / Cancel, Batalkan / Delete, Buang / Close |
| Tambah / Edit / Salin | Buat baru, Create / Ubah, Sunting / Copy, Duplikat |
| Cari / Filter / Urutkan | Telusuri / Saring, Penyaring / Sortir |
| Kembali / Lanjut / Selesai | Back / Next, Berikutnya / Done, Finish |
| Setujui / Tolak / Kirim | Approve, Terima / Reject / Submit |
| Download / Upload / Cetak | Unduh / Unggah / Print |
| Pengaturan / Notifikasi / Profil / Riwayat | Setelan, Settings / Pemberitahuan / Akun saya / History, Log |
| Kata sandi / Email / Kode OTP | Password, Sandi / Surel / Kode verifikasi |
| Coba lagi / Urungkan / Lihat semua | Ulangi, Retry / Undo / Selengkapnya |
| "Gagal menyimpan. Coba lagi." | Galat, Error 500, Terjadi kesalahan |
| "Belum ada <benda>." | Data kosong, No data |

- Tombol tetap menyebut objek bila bisa ambigu: "Kirim kode", "Hapus produk".
- "Batal" menutup tanpa menyimpan; membatalkan pesanan atau jadwal ditulis lengkap: "Batalkan pesanan".
- Produk resmi pemerintah boleh memilih Unduh/Unggah; pilih satu, catat di "Istilah & nada", pakai di semua layar.

## Contoh kalibrasi (layar masuk sebuah aplikasi latihan ujian, teks asli buruk)

| Asli | Masalah | Perbaikan |
|---|---|---|
| "Isi bulatannya, hitung waktunya." | rima, kiasan, tidak bilang produk | "Tryout dengan timer per bagian" (jika di PRD) |
| "Tryout dengan timer per bagian dan lembar jawaban yang tersimpan otomatis, seperti ujian sungguhan." | dua fitur + perbandingan kabur, 16 kata | satu fakta dari PRD, mis. "Jawabanmu tersimpan otomatis." |
| "Masuk ke akunmu" | "ke akunmu" tidak menambah informasi | "Masuk" |
| "Lanjutkan tryout yang sedang berjalan atau lihat skor terakhirmu." | iklan di halaman tugas, dua tujuan | hapus, atau "Lanjutkan tryout atau lihat skor." |
| Placeholder sandi "Minimal 8 karakter" | aturan di layar masuk | kosongkan; aturan pindah ke layar Daftar |
| "…Syarat layanan dan Kebijakan privasi" terpotong | tautan terbelah | `nowrap` atau pendekkan |

## Uji sebelum menyerahkan

Uji hapus (tiap kalimat), uji tutup merek (paham produk dan langkah berikutnya hanya dari teks), uji hitung (tabel di atas), uji jejak (tiap klaim ke PRD), uji ulang (info muncul dua kali?), dan daftar teks (T1-T6 untuk layar kerja, P1-P7 untuk halaman pemasaran).

Critic: skor copy 1-5, tiap pelanggaran ditulis **kutipan asli → masalah → pengganti**. Audit `ui-craft` mengukur: panjang judul/kalimat/tombol, placeholder berisi aturan, kalimat berulang, tautan terpotong, kata pengisi, tanda seru. Kejelasan makna dinilai critic.
