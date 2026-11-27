# Kritik ui-critic: arah B (2026-11-27)

Putusan: FIX. Satu putaran perbaikan oleh ui-designer; gerbang 2 tidak dibuka ulang. Hasil kritikus dikutip dari laporan agent ui-critic.

## Batch perbaikan (urut dampak)
1. **Butuh kamu 1440/375 dan laci Gedung**: tombol toska berisi muncul 3-4 kali sehingga fokus pecah.
   - Hanya item teratas yang belum dijawab memakai tombol utama `--action` berisi.
   - Tombol aksi item lain (Izinkan, Kirim, Setuju) memakai gaya sekunder: latar `--surface`, garis 2 px `--action`, teks `--action`, bayangan 4 px.
   - Item yang difokus atau dipilih boleh naik menjadi tombol utama.
   - Di Gedung, Izinkan tetap berisi dan Kirim menjadi sekunder.
2. **Kota 1440 (papan ryama-kit) dan Kota 375 (baris ryama-kit)**: lantai gagal tidak bertanda walau jendela merah.
   - Tambah lencana "Gagal" (`--fail`, kotak `--lamp-fail`) di bawah "Menunggu 2". Papan 152 px tumbuh satu baris; cek ulang tabrakan di `jangkar.json`.
   - Di baris HP, kedua lencana sebaris.
   - Aturan UX 6.1 menang atas isi contoh lo-fi; gerbang tidak dibuka.
3. **Kota 1440**: bendera kalah oleh 18 persegi putih bergaris.
   - Bendera 2x (sekitar 64x48 px, angka Tiny5 32).
   - Papan gedung tanpa masalah (diam, lampu mati, hemat tanpa lencana): garis 1 px `--outline`, tanpa bayangan blok.
   - Garis 2 px + bayangan 4 px hanya untuk papan menunggu, gagal, atau boros.
4. **Papan angka (Kota 1440/375, laci Gedung 1440/375)**: angka Tiny5 sekitar 12 px lebih kecil dari labelnya.
   - Semua angka nilai Tiny5 32 px (Menunggu kamu tetap 48), termasuk pecahan "7 / 12".
   - Label Rubik 12/14 medium `--text-muted`, tidak tebal hitam.
5. **Opsi keputusan (Gedung, Butuh kamu, Komponen)**: kotak centang untuk pilih-satu.
   - Radio pixel 16 px: cincin tangga 2 px `--outline`, titik 8x8 `--text` bila terpilih.
   - Sembunyikan "Pilih opsi, lalu Kirim." setelah ada pilihan; tampilkan "Terpilih: <opsi>".
6. **Meter energi di laci Gedung 1440/375**: batang utuh, beda dari komponen, teks meluap di 375.
   - Pakai komponen 3 bata + kata, sama dengan Kota.
   - Teks "2,9 jt per item · ambang 2,04 jt" di baris kedua (12 px `--text-muted`).
7. **Gedung 375 dan bilah atas Gedung 1440**: isi F3 hilang di HP, lokasi salah terbaca.
   - Di bawah ruangan 375, tambah label lantai dan baris "Penghuni (5) · Tamu (1)" seperti kartu di bawah lift versi laptop.
   - Bilah atas di dalam gedung: "Crew Control | ryama-kit", atau hapus label "Kota" karena remah sudah "Kota › ryama-kit".

## Tambahan kecil
- Ekspor ulang `komponen.png` dengan latar `--bg` (sekarang hitam, judul seksi tidak terbaca).
- Saat laci Butuh kamu terbuka, campur kanvas kota 40% ke `--scenery-haze` agar laci jadi pusat tunggal (kota tetap terlihat dan berhenti bergerak).

## Teks (ux-writing-id)
| Asli | Pengganti |
|---|---|
| "Pilih opsi, lalu Kirim." (saat sudah terpilih) | Tampil hanya sebelum ada opsi; sesudahnya "Terpilih: SQLite" |
| "boros · 2,9 jt / 2,04 jt" | "boros · 2,9 jt per item · ambang 2,04 jt" |
| "Asap gelap: boros" (legenda) | "Asap ungu: boros" |
| "Hapus dari kota (tidak tersedia: hentikan run dulu)" sebagai label tombol | Tombol nonaktif "Hapus dari kota" + teks bantu "Hentikan run dulu untuk menghapus." |
| "Esc: kembali ke kota, posisi sama" | "Esc untuk kembali ke kota" |
| "[muncul saat orang diketuk]" di dalam frame Gedung 1440 | Jadikan anotasi di luar frame |

## Kriteria PRD yang tampak belum terpenuhi
- F10 "peta kecil selalu terlihat": di Butuh kamu 1440 laci 420 menutup peta kecil. Pilih: geser peta kecil ke kiri laci saat laci terbuka, atau catat pengecualian di DESIGN.
- F3 (klik penghuni → nama skill + jumlah): di 375 tidak ada padanan (lihat perbaikan 7).
- F2 status "gagal": tampil di Lift, tidak naik ke tanda gedung di Kota (lihat perbaikan 2).

## Referensi (3 perbedaan)
1. The Sims: penanda menempel di meja lantai lebih kuat daripada popover jauh di pojok kanan atas; tambahkan angka item pada bendera di ruangan.
2. The Sims: DESIGN menjanjikan panah naik/turun lantai, di Lift hanya teks "↑ ↓ pindah lantai"; wujudkan tombol panah atau ubah janjinya di DESIGN.
3. Gedung diam/lampu mati berbobot sama dengan gedung bermasalah; terapkan "isi lebih tegas dari latar" di antara gedung (lihat perbaikan 3).

## Masalah terbuka untuk pemilik (bukan syarat putaran ini)
- Senja masih terlalu mirip pagi. Bila siklus waktu dikerjakan setelah MVP, campuran 30% koral perlu lebih terasa.
