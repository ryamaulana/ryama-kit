---
description: "Petakan kodebase yang sudah ada (pola /gsd-map-codebase) ke docs/peta-kode/: 4 agent paralel (tech, arch, quality, concerns). Usage: /fullstack-dev:peta-kode [--cepat] [--paths a,b] [area]"
argument-hint: "[--cepat] [--paths src/x,src/y] [area, mis. auth]"
---

Argumen: $ARGUMENTS

Dipakai pada proyek yang sudah punya kode (brownfield) sebelum `start` tahap arsitektur/backlog, dan setelah fase yang mengubah banyak file (peta basi = agent menaruh kode di tempat salah).

1. **Cek peta lama.** Ada `docs/peta-kode/`: tampilkan tanggal di baris terakhir tiap dokumen dan tanya lewat AskUserQuestion: Perbarui semua / Perbarui sebagian (`--paths`) / Pakai yang ada. `--paths` atau `--cepat` diberikan: langsung jalan tanpa tanya.
2. **Jalankan agent `pemeta-kode`** dalam SATU pesan berisi beberapa pemanggilan Agent (paralel), masing-masing dengan prompt: `Fokus: <fokus>`, `Tanggal: <hari ini>`, area/--paths bila ada.
   - bawaan: 4 agent (tech, arch, quality, concerns) -> 7 dokumen.
   - `--cepat`: 1 agent fokus `tech+arch` (STACK, STRUKTUR, ARSITEKTUR saja).
   Jangan membaca isi dokumen yang ditulis agent; cukup laporannya (konteks orkestrator tetap kecil).
3. **Cek hasil:** `ls docs/peta-kode` dan `wc -l`. Dokumen yang tidak ada atau < 10 baris: ulang satu kali agent fokus itu. Lalu grep rahasia: `grep -rnE "(sk-|pk_live|AKIA|-----BEGIN|password\s*[:=]\s*\S{6,})" docs/peta-kode`; ada temuan = hapus baris itu dan sebut ke pemilik.
4. **Lapor** (Indonesia, maks 6 baris): dokumen yang ditulis, hal terpenting dari tiap agent, dan langkah berikutnya (`/fullstack-dev:start lanjut` atau `/fullstack-dev:backlog`). Commit oleh pemilik/alur run, bukan di sini.

Pemakai dokumen (dipasang otomatis di paket item backlog bila `docs/peta-kode/` ada):
| Agent / jenis item | Dokumen |
|---|---|
| architect, backlog, pemeriksa-backlog | ARSITEKTUR, STRUKTUR, MASALAH |
| be | ARSITEKTUR, KONVENSI, INTEGRASI |
| fe, ui-designer | STRUKTUR, KONVENSI |
| qa | PENGUJIAN, KONVENSI |
| cyber | MASALAH, INTEGRASI |
