---
name: kontrak-bukti
description: Kontrak bukti untuk semua agent tim Fullstack - format bukti.json, lokasi docs/bukti/<item>/, dan jenis bukti per pekerjaan agar dashboard Crew Control bisa merendernya. Dibaca fe, be, ui-designer, qa, cyber sebelum melapor selesai.
---

# Kontrak bukti

Tiap item yang selesai menyimpan bukti di proyek, dengan keterangan satu kalimat per entri. Tanpa ini dashboard menampilkan item sebagai "tanpa bukti".

## Lokasi
`<proyek>/docs/bukti/<item-id>/` berisi `bukti.json` dan berkas buktinya. Berkas boleh di path lain di dalam proyek, asal `path` relatif ke root proyek. Jangan menaruh rahasia, token, atau data pribadi di bukti.

## Format `bukti.json`
```json
{ "item": "t12-review", "entries": [
  { "kind": "image",   "path": "docs/bukti/t12-review/review-1440.png", "caption": "Review milestone di 1440 px, keadaan berat" },
  { "kind": "mermaid", "path": "docs/bukti/t12-review/alur.mmd", "caption": "Alur Setujui sampai milestone berikutnya" },
  { "kind": "tests",   "path": "docs/bukti/t12-review/tes.json", "caption": "Tes review lulus" }
]}
```
Aturan: `item` = id item backlog; `entries` tidak kosong; `caption` satu kalimat; tidak ada field lain. Berkas yang disebut harus ada (entri tanpa berkas tampil "hilang").

| `kind` | Berkas | Dirender sebagai |
|---|---|---|
| `image` | png, jpg, webp, gif (maks 5 MB disarankan) | gambar |
| `mockup` | html (+ aset relatif di foldernya) | iframe sandbox |
| `mermaid` | `.mmd` | diagram Mermaid |
| `chart` | `.json` `{ "type": "line"\|"bar", "x": [..], "series": [{ "name", "values": [..] }], "unit"? }` | grafik garis/batang |
| `tests` | `.json` `{ "passed", "failed", "skipped"?, "command", "files": [..] }` | angka lulus/gagal + berkas tes |
| `summary` | `.md` | markdown aman |
| `video` | mp4, webm | pemutar video |

## Jenis per pekerjaan
- UI (fe, ui-designer): `image` (screenshot layar nyata, mis. 1440 dan 375) atau `mockup`.
- Backend (be): `mermaid` (diagram struktur DB atau alur logika) + `tests` (hasil tes yang dijalankan).
- Stress/performa (qa): `chart` (latensi atau throughput terhadap beban).
- Keamanan (cyber): `summary` (temuan, tingkat, perbaikan).
- Tanpa visual (refactor, config, dokumen): `summary` berisi sebelum/sesudah + `tests`.

## Langkah
1. Simpan berkas bukti di `docs/bukti/<item-id>/`.
2. Tulis `bukti.json` (satu entri per berkas, caption satu kalimat).
3. Sebut path `bukti.json` di laporan akhir dan di `--evidence` backlog.
