# Rencana perubahan kit

Dicatat 28 Des 2026. Belum dikerjakan. Jangan diterapkan selagi ada sesi yang memakai kit.
Patokan mengubah kit: sekali terjadi = benahi proyeknya; terjadi lagi = benahi kit; bug skrip atau aturan yang bertabrakan = langsung.

## 1. Lo-fi dan UX dirampingkan (disetujui pemilik untuk dicatat)
- **Masalah:** proyek absensi menghasilkan sekitar 290 gambar lo-fi serta UX.md + LOFI.md sekitar 16.000 kata. Letak informasi ikut terkunci sampai hi-fi.
- **Perubahan:**
  - Lo-fi mengunci alur, aksi, isian form, dan navigasi saja.
  - Aplikasi banyak layar: lo-fi hanya untuk alur utama dan layar yang rumit. Landing atau aplikasi kecil: lewati, langsung ke arah desain.
  - UX.md menulis informasi apa yang dibutuhkan dan akibatnya bila terlambat diketahui, bukan urutan panel.
- **Berhasil bila:** proyek kedua sampai ke hi-fi tanpa revisi alur, dengan jauh lebih sedikit gambar dan kata.

## 2. Agent boleh keberatan (ide pemilik) · TERPASANG 28 Des 2026, belum teruji
Aturan yang berlaku: `skills/project-context/SKILL.md` bagian 6; diteruskan oleh `run.md`, `lofi.md`, `ui-direction.md`.
- **Masalah:** agent hanya menurut. Di absensi, kritikus dan desainer sudah menemukan 5 perbaikan beranda, tetapi menyimpannya sebagai usulan, dan tidak ada yang meneruskannya.
- **Aturan:**
  1. Agent yang melihat perintah atau dokumen merugikan hasil WAJIB menulis bagian "Keberatan" di laporannya: `yang dipersoalkan | akibatnya bagi pengguna | usulan | bukti`. Diam-diam menurut dan diam-diam melanggar sama-sama salah.
  2. Orkestrator meneruskannya ke agent pemilik dokumen itu (UX.md: `ux`; DESIGN.md: `ui-designer`; ARCHITECTURE.md: `architect`; PRD: pemilik proyek).
  3. Pemilik dokumen menjawab `terima` atau `tolak` beserta alasannya, dan bila terima langsung memperbarui dokumennya. Satu putaran, tidak berdebat.
  4. Naik ke pemilik proyek hanya bila: menambah atau menghapus fitur atau aksi, menyangkut uang, privasi, atau keamanan, membatalkan keputusan yang pernah ia buat, atau kedua agent tetap tidak sepakat. Dikumpulkan dan ditanyakan sekaligus, dengan rekomendasi.
  5. Semua keputusan dicatat satu baris: siapa keberatan, siapa memutuskan, hasilnya.
- **Tidak dipakai dulu:** agent teams Claude Code (agent mengobrol bebas). Masih eksperimental dan lebih boros token. Pekerjaan kit ini kebanyakan berurutan.
- **Uji:** mulai dari UX dan desain, lalu arsitektur ke coding (`fe`/`be` keberatan pada ARCHITECTURE.md atau item backlog).
- **Berhasil bila:** tidak ada lagi usulan yang mengendap di dokumen, dan jumlah pertanyaan ke pemilik tidak bertambah.

## 3. Ujung ke ujung
- Arsitektur, backlog, coding, QA, dan keamanan belum pernah diuji di proyek ini.
- Setelah itu: proyek kedua di bidang lain (bukti tidak bias), lalu perampingan aturan desain.

## 4. Uji ke pengguna asli (ide pemilik, 28 Des 2026)
- **Masalah:** desain dinilai pemilik, Claude, dan kritikus. Tidak satu pun pengguna aslinya.
- **Perubahan:** sebelum gerbang 2 dikunci, kit menyiapkan bahan uji kecil: 2 versi layar kerja utama, 3 tugas, dan 3 pertanyaan. Pemilik menunjukkannya ke 3-5 orang yang pekerjaannya memang itu.
- **Urutan:** tugas dulu ("kelas mana yang perlu Anda urus?", dicatat waktu dan salahnya), baru ditanya lebih suka yang mana dan kenapa. Selera ditanya terakhir supaya tidak memengaruhi.
- **Cara membaca:** yang lebih cepat dan lebih sedikit salah menang. Bila setara, yang lebih disukai menang.
- **Belum ada pengguna yang bisa ditanya:** keputusan ditandai "dugaan" di DESIGN.md dan boleh dibuka lagi.
