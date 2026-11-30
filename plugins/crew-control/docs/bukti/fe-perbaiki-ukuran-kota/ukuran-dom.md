Ukuran diukur dari DOM di Chrome headless, aplikasi hasil build, data contoh (`npm run seed`). Galat JavaScript: 0.

| Layar | Wadah | Ukuran wadah | Canvas CSS | Buffer canvas | Sampel piksel terisi |
|---|---|---|---|---|---|
| 1440x1024 | slot kanvas | 1440x960 | 1440x960 | 1440x960 | 100% |
| 375x812 | pita | 375x158 | 375x158 | 375x158 | 100% |
| 1440, perbesar, lalu 1100x800 | slot kanvas | 1085x960 | 1085x960 | 1085x960 | 100% |

Kode lama: kedua tes regresi gagal (canvas 300x150, bukan seukuran wadah). Setelah perbaikan: 2 lulus.
