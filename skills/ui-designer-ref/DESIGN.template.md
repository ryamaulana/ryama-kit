# DESIGN.md

> Sumber kebenaran visual project ini. Ditulis oleh agent ui-designer dari referensi,
> disetujui user. Semua UI wajib mengikuti file ini. Ubah di sini dulu, baru di kode.

Status: Draft | Approved (tanggal)
Token mesin: `docs/design-tokens.css` (semua halaman hanya memakai `var(--...)` dari file ini)
Desain disetujui: lo-fi `docs/desain/lofi.figcraft` (gerbang 1, `docs/desain/LOFI.md`), hi-fi `docs/desain/hifi.figcraft` (gerbang 2, ekspor `docs/desain/ekspor/hifi/`). Variables FigCraft = nilai token di atas.

## Kesan (3 kata dari pemilik)
<!-- contoh: tenang, tegas, jujur. Tandai "(asumsi)" bila diturunkan agent dan belum dikonfirmasi. -->

## Konsep (1 kalimat)
<!-- "<produk> terasa seperti <metafora/suasana> karena <tugas utama pengguna>; ini terlihat dari <2-3 keputusan visual>."
     Kalau kalimatnya cocok untuk produk apa pun, tulis ulang. -->

## Referensi
| File / link | Prinsip yang diambil | Yang TIDAK diambil |
|---|---|---|
| docs/references/ref-1.png | | |

## Rancangan layar
<!-- Ditulis SEBELUM kode, maks 8 baris per layar. -->
### <nama layar>
- Jenis layar (tugas / dashboard / pemasaran):
- Tugas pengguna (dashboard: pertanyaan layar; pemasaran: aksi yang diinginkan dari pengunjung):
- Titik fokus (satu) dan alasannya:
- Urutan baca: 1. 2. 3.
- Blok dari atas ke bawah (+ alasan satu frasa):
- Konsep terlihat di:
- Sengaja tidak ada:

## Dial per jenis area (1-10)
<!-- Token dan nada sama untuk semua jenis; dial dan komposisi boleh berbeda per jenis.
     Isi hanya jenis yang ada di proyek (lihat UX.md bagian Penggolongan). -->
| Jenis | DESIGN_VARIANCE | MOTION_INTENSITY | VISUAL_DENSITY | antislop ENERGY / RHYTHM / MOTION | Alasan singkat |
|---|---|---|---|---|---|
| Layar tugas | | | | | |
| Dashboard | | | | | |
| Pemasaran | | | | | |

## Warna
| Token | Light | Dark | Dipakai untuk |
|---|---|---|---|
| --bg | | | latar halaman |
| --surface | | | kartu, panel |
| --text | | | teks utama |
| --text-muted | | | teks sekunder |
| --border | | | garis pemisah |
| --accent | | | CTA, link, fokus |
| --danger | | | error |
| --success | | | sukses |

## Tipografi
- Font heading:
- Font body:
- Font mono (kalau perlu):
- Skala: 12 / 14 / 16 / 20 / 24 / 32 / 48
- Line-height body: , heading:
- Letter-spacing heading:

## Spacing & layout
- Unit dasar: 4px
- Skala: 4 / 8 / 12 / 16 / 24 / 32 / 48 / 64 / 96
- Lebar konten maks:
- Grid:
- Breakpoint: 375 (mobile) · 768 · 1024 · 1440

## Bentuk
- Radius: kecil , sedang , besar
- Shadow:
- Border:

## Komponen
- Tombol (primary / secondary / ghost):
- Input & form:
- Kartu:
- Navigasi:
- Tabel / list:
- Empty state:

## Motion
- Durasi default:
- Easing:
- Yang dianimasikan:
- Yang TIDAK dianimasikan:
- Per gerakan penting (dari transisi prototype hi-fi): elemen | pemicu | durasi | easing

## Istilah & nada (maks 10 baris)
-

## Larangan khusus project ini
-

## Pelanggaran disengaja
| Temuan audit | Di mana | Alasan |
|---|---|---|

## Decision log
| Tanggal | Perubahan | Alasan |
|---|---|---|
