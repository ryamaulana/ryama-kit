# Ukuran: dari perangkat nyata, bukan dari kanvas 1440

Dibaca sebelum rancangan layar (langkah 2) dan mode `papan arah X`. 1440x900 hanya kanvas gambar. Tentukan dulu pasar penggunanya dari PRD. Pasar Indonesia (bawaan bila PRD berbahasa Indonesia); pasar lain: cek sekali StatCounter negara itu atau pakai uji 1366 dan 360 yang sama. Di Indonesia (StatCounter, Sep 2026) desktop: 1280x720 18%, 1366x768 17%, 1920x1080 16%, 1536x864 15%, sedangkan 1440x900 hanya 3,5%; HP terbanyak 360x800. Sesudah bilah browser, laptop umum hanya menampilkan sekitar **1366x650** dan **1280x600**.

## 1. Tabel perangkat (di DESIGN.md, dari UX.md/PRD; tandai asumsi)
| Peran | Perangkat | Area terlihat | Jarak mata | Masukan |
|---|---|---|---|---|
Bawaan bila PRD diam: pekerja di meja = laptop 1366x650, ~60 cm, tetikus; HP = 360x640 terlihat, ~35 cm, jempol; tablet = 1280x752 lanskap, ~50 cm, jari; layar berdiri/dinding = ukuran aslinya, 100-300 cm.

## 2. Ukuran huruf mengikuti jarak
Isi = 16 px pada jarak normal alatnya (HP 35, tablet 50, laptop 60 cm). Lebih jauh: **isi = 16 x jarak / jarak normal**. Tablet dilihat dari 1 m = 32 px. Ini pedoman awal, bukan rumus pasti; uji dengan melihat gambar pada ukuran asli.
- Layar kerja: isi 14-16, keterangan minimal 12, judul layar 24-32. Judul layar bukan otomatis yang terbesar; yang terbesar adalah titik fokus.
- Layar ringkasan dan momen: titik fokus sekitar **1,75x** isi atau lebih, momen utama 3-6x (patokan kit, bukan hasil riset). Daftar, tabel, dan form tidak perlu angka besar; fokusnya cukup jelas lewat posisi, warna, atau ukuran.
- Satu layar kerja: maks 7 ukuran huruf (lazimnya 12, 13, 14, 16, 20, 28) dan 4 bobot, masing-masing punya peran. Tidak ada yang di bawah 12.

## 3. Pembagian ruang layar kerja (di area terlihat 1366x650)
- Navigasi samping 200-248 px. Isi mulai 24-40 px dari navigasi; jangan memusatkan kolom sempit sehingga ada lubang di kiri.
- Kepala halaman (judul + filter) maks 25% tinggi. Kartu fokus maks 40% tinggi. **Aksi utama dan minimal 3 baris berikutnya terlihat tanpa menggulir.**
- Baris daftar: padat 40-48 px, biasa 56-64 px, dengan foto 72-88 px. Pilih dari jumlah item nyata per hari: > 20 item = padat.
- Lebih lebar dari 1440: tentukan apa yang melebar (kolom data) dan apa yang tidak (teks maks 75 karakter, form maks 640 px). Isi maks 1280-1440 px, kecuali tabel dan denah.
- Jarak: dalam grup 8-12, antar grup 24-32. Jarak dalam selalu lebih kecil dari jarak luar.

## 4. Sasaran sentuh
HP 48 px; tetikus tinggi 36-44 px; perangkat bersama yang disentuh sambil berdiri 64 px ke atas, jarak antar tombol minimal 16 px. Tombol setujui dan tolak tidak boleh berdempetan.

## 5. Uji ukuran (sebelum menyerahkan)
1. **1366x650**: titik fokus, aksi utama, 3 baris berikutnya terlihat. Beri `data-aksi-utama` pada tombol utama; `papan.js` memeriksanya.
2. **360**: tidak ada geser horizontal, tombol utama terjangkau jempol.
3. **1920**: tidak melar, tidak menyisakan separuh layar kosong tanpa alasan.
4. **Isi nyata**: nama terpanjang (32 huruf), 0, 1, dan 40 item. Desain yang hanya bagus dengan 5 item belum selesai.
