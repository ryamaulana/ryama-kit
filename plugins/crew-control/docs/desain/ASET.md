# Aset gambar · Crew Control 2

Status: sementara (bangun arah, 2026-11-26). Diputuskan final saat build sesuai arah yang dipilih.

## Yang dipakai di hi-fi arah A (isometrik, "Rumah boneka sore")
| Aset | Sumber | Lisensi | Catatan |
|---|---|---|---|
| Kota isometrik (tanah, petak, 8 gedung, jendela, cerobong, asap, tiang bendera), gedung terpotong (12 ruangan, meja, penghuni, tamu, pintu, lampu) | Digambar per piksel oleh skrip `docs/desain/aset/arah-a/buat-sprite.cjs` dari warna `docs/mockups/arah-a/tokens.css`; hasil `kota-2x.png`, `kota-sorot-ryama-kit-2x.png`, `gedung-terpotong-ryama-kit-3x.png` | milik proyek | Proyeksi 2:1, ubin 32x16 (1x), diperbesar bulat 2x (kota) dan 3x (ruangan). Paket aset luar belum diperiksa; skrip ini bisa menjadi dasar sprite di build. |
| Kain bendera + angka, papan nama, lencana | Layer UI di FigCraft (bukan gambar) | milik proyek | Angka harus tajam dan bisa dibaca pembaca layar |
| Pixelify Sans | Google Fonts (sudah terpasang di FigCraft) | OFL 1.1 | Angka, judul layar, papan nama |
| Plus Jakarta Sans | Google Fonts, `docs/desain/font/PlusJakartaSans-wght.ttf` (dimuat ke FigCraft dengan `text.loadFont`) | OFL 1.1 | Teks isi. Buka ulang `arah-a.figcraft`: muat file ini dulu bila huruf hilang. |

## Yang dipakai di hi-fi arah B
| Aset | Sumber | Lisensi | Catatan |
|---|---|---|---|
| Kota kanal isometrik (satu daratan bertepi air, jalan, kanal, jembatan, kolam, pelabuhan, taman, bunga, kebun, ladang + kincir, alun-alun, pasar, lampu jalan, penduduk, perahu, kapal, burung, awan; 12 gedung di petak bergaris (2 terpotong di tepi, 2 hanya di peta kecil), jendela kuning/merah, asap boros, bendera di atap) dan isi lantai 7 ui-designer ryama-kit dari dalam (dinding depan dipotong rendah, meja, monitor, rak, tanaman, 5 penghuni, tamu di pintu lift, bendera di meja lantai) | Digambar per piksel oleh `docs/desain/aset/arah-b/buat-sprite.cjs` dari `docs/mockups/arah-b/tokens.css` (revisi 2026-11-26 putaran 2); hasil (putaran 4) `kota-pagi-2x.png`, `kota-senja-2x.png` (daratan sekitar 5 kali layar), `peta-kecil-pagi.png`, `peta-kecil-senja.png`, `lantai-ui-designer-sore-5x.png` (isi satu lantai dari dalam pada 5x + 2 fasad, menutup kanvas Gedung; env GEDUNG_H), jangkar + cek tabrakan papan di `jangkar.json` | milik proyek | Proyeksi 2:1, ubin 32x16 (1x), 2x. Pemandangan dicampur ke `--scenery-haze` (pudar, tanpa garis tinta); warna waktu diterapkan di akhir kecuali warna penanda. |
| Angka suar, papan nama, papan angka, label lantai | Layer UI di FigCraft (bukan gambar) | milik proyek | Teks tetap tajam dan bisa dibaca pembaca layar |
| Tiny5 | Google Fonts (github.com/google/fonts, ofl/tiny5, variable), `docs/desain/font/Tiny5-var.ttf` | OFL 1.1 | Angka papan, judul, label lantai; muat dengan `text.loadFont` saat membuka `arah-b.figcraft` |
| Rubik | Google Fonts (ofl/rubik, variable wght), `docs/desain/font/Rubik-wght.ttf` | OFL 1.1 | Teks isi; muat dengan `text.loadFont` |

## Yang dipakai di hi-fi arah C ("Jalan utama, gedung bertingkat terbuka")
| Aset | Sumber | Lisensi | Catatan |
|---|---|---|---|
| Kota isometrik (papan maket, jalan utama diagonal, trotoar, 8 gedung, jendela menyala/teal/merah, pagar lampu mati, tamu) dan ryama-kit bertingkat mundur (12 lantai tanpa atap, meja, penghuni, tamu, silang gagal, sorot teal) | Digambar per piksel oleh `docs/desain/aset/arah-c/buat-sprite.cjs` dari `docs/mockups/arah-c/tokens.css`; hasil `kota-2x.png`, `kota-sorot-ryama-kit-2x.png`, `gedung-bertingkat-ryama-kit-2x.png`, jangkar di `jangkar.json` | milik proyek | Proyeksi 2:1, ubin 32x16 (1x), diperbesar bulat 2x |
| Papan trotoar, nomor lantai, garis penunjuk, lencana | Layer UI di FigCraft (bukan gambar) | milik proyek | Teks tetap tajam dan terbaca pembaca layar |
| Silkscreen | Google Fonts (ofl/silkscreen), `docs/desain/font/Silkscreen-Regular.ttf` | OFL 1.1 | Label 16 px; muat dengan `text.loadFont` |
| Figtree | Google Fonts (ofl/figtree, variable wght), `docs/desain/font/Figtree-wght.ttf` | OFL 1.1 | Isi dan angka; muat dengan `text.loadFont` |

## Belum diputuskan
- Paket aset pixel CC0 (kandidat: paket isometrik Kenney). Belum diunduh; interior ruangan hampir pasti tidak ada, jadi gambar dari skrip arah A tetap dipakai untuk ruangan.
- Sprite penghuni bergerak (2 frame) dan kibar bendera belum digambar; hi-fi hanya pose diam.
