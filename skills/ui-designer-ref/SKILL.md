---
name: ui-designer-ref
description: Referensi internal agent ui-designer (ryama-kit), dibaca per file sesuai tugas - mode desain dan gerbang, jenis layar dashboard/pemasaran, layar di aplikasi. Bukan untuk dipanggil langsung.
---

# Referensi ui-designer
Dipisah dari agent supaya tidak dibaca ulang di setiap giliran bila tidak relevan. Agent membaca file yang sesuai tugas:
- `mode-desain.md`: mode `lofi`, `identitas-3`, `papan arah X`, `lengkapi arah`, Tahap A/B dan dua gerbang.
- `identitas.md`: inventaris merek, ciri milik, nama/logo/suara, uji generik, papan identitas.
- `referensi.md` + `referensi.js`: cara mencari, menyaring, dan mengunci referensi; ambil layar asli dari halaman bantuan.
- `matang.md` + `contoh/`: standar penyelesaian (kerangka, ikon, status, permukaan, presisi) dan uji matang.
- `ikon.js` + `ikon/`: Phosphor, 4 bobot, jalan tanpa internet.
- `ukuran.md`: ukuran dari perangkat nyata, skala huruf menurut jarak, pembagian ruang, uji ukuran.
- `font.js` + `fonts/`: font kit (daftar, salin, pasang). `papan.js`: ekspor papan dan gambar banding.
- `jenis-layar.md`: dashboard dan halaman pemasaran (skill tambahan, ukuran, rancang, cek).
- `aplikasi.md`: layar sebagai komponen di aplikasi, desain yang sudah disetujui, KOMPONEN.md, item yang dipecah.
- `DESIGN.template.md`: template DESIGN.md.
