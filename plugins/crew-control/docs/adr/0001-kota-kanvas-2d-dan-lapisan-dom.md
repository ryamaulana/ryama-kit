# Kota dan ruangan digambar di Canvas 2D buatan sendiri, teks dan interaksi di lapisan DOM

Kota isometrik (daratan sekitar 60 x 60 ubin, 20 gedung, >= 30 fps, hemat baterai HP) dan ruangan lantai 5x digambar dengan Canvas 2D sendiri di `client/src/render/`: daratan dipra-render sekali ke kanvas luar layar, tiap frame hanya lapisan dinamis (jendela, bendera, penghuni, tamu), rAF berhenti saat tab tersembunyi. Papan nama, lencana, angka, dan tombol gedung adalah elemen DOM yang diposisikan mengikuti kamera, supaya Tab/Enter, pembaca layar, dan teks tajam berfungsi tanpa meniru aksesibilitas di dalam kanvas.

## Considered Options
- PixiJS/WebGL: lebih cepat untuk ribuan sprite, tetapi menambah ratusan KB dan lapisan aksesibilitas sendiri; kebutuhan kita (puluhan sprite bergerak, MVP pemandangan diam) tidak membutuhkannya.
- SVG/DOM penuh: ribuan ubin sebagai node membuat geser/perbesar berat di HP dan piksel kabur saat skala tidak bulat.

## Consequences
Hit-test gedung di kanvas dan tombol DOM harus memakai satu fungsi proyeksi yang sama (`render/iso.ts`). Siklus waktu dan gerak pemandangan (item lanjutan) masuk sebagai tabel warna dan lapisan `scenery` di renderer yang sama.
