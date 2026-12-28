---
description: "Gerbang 1: lo-fi SEMUA layar di FigCraft (isi, urutan, alur), disetujui pemilik sebelum arah visual dan sebelum kode. Usage: /fullstack-dev:lofi [catatan, atau id layar untuk membuka ulang gerbang 1 bagi layar itu]"
argument-hint: "[catatan pemilik | id layar yang direvisi]"
---

Catatan dari pemilik: $ARGUMENTS

Tujuan: semua yang memengaruhi be dan fe (layar apa saja, isi dan field tiap layar, aksi, alur, navigasi, state) diputuskan dan disetujui di sini, supaya revisi tidak merembet ke kode. Gaya visual BUKAN urusan tahap ini. Orkestrator hanya kurir: kata-kata pemilik dikirim apa adanya; keputusan susunan milik `ui-designer`.

Syarat: PRD dan `docs/UX.md` ada (UX disetujui pemilik). Bila belum, berhenti dan jalankan `/fullstack-dev:start`.

1. **Lingkup.** Ambil daftar layar dari peta layar `docs/UX.md` (bagian Peta layar dan Penggolongan). Argumen berisi id layar = buka ulang gerbang 1 hanya untuk layar itu (dan layar yang alurnya tersambung); layar lain tidak disentuh.
1b. **FigCraft.** Jalankan "Cek live" dari skill `figcraft-desain` (tanya pemilik membuka FigCraft bila mode live belum tersambung) sebelum desainer dipanggil.
2. **Bangun.** SATU `ui-designer` dengan mode `lofi`, dipanggil dengan parameter `model: sonnet` di tool Agent (lo-fi adalah kerja susunan dengan aturan tertulis, bukan selera; sonnet jauh lebih cepat; konsep dan hi-fi tetap model bawaan agent): kirim path PRD, `docs/UX.md`, `.agents/product-marketing.md` bila ada, daftar layar, catatan pemilik (kutip). Desainer memakai skill `figcraft-desain`. Paling banyak **6 layar per pemanggilan**, dikelompokkan per area (mis. Peserta, Admin klien, Operator, Pemasaran), tiap pemanggilan agent BARU, BERURUTAN (FigCraft satu sesi dokumen; jangan paralel). Kirim hanya daftar layar kelompok itu, bukan hasil kelompok sebelumnya. Laporan `CHECKPOINT`: lanjutkan dengan agent baru dari catatannya.
3. **Catat.** Desainer menulis/memperbarui `docs/desain/LOFI.md`:
   - kepala: `Status: Draft` (atau `Approved <tanggal>`), path `docs/desain/lofi.figcraft`;
   - tabel: id layar | jenis | frame (1440/375/state) | ekspor PNG | field data yang tampil | aksi | state (teks dan aksi tiap state; hanya state yang mengubah susunan yang digambar, lihat skill `figcraft-desain`);
   - "Usulan ubah UX" bila menyusun layar membuktikan UX.md kurang: ditulis sebagai `KEBERATAN:` dan dijawab agent `ux` (`project-context` bagian 6); hanya yang memenuhi syaratnya naik ke pemilik.
4. **Minta persetujuan (gerbang 1).** Sebelum bertanya, pastikan laporan desainer menyebut lolos H1, H3, H4, H6 (`matang.md` bagian 7) untuk tiap layar dashboard dan layar kerja utama; yang gagal diperbaiki dulu. Tampilkan: jumlah layar, jumlah state yang digambar dan yang ditulis di tabel, tabel ringkas per area, path folder ekspor `docs/desain/ekspor/lofi/`, dan ajakan membuka `lofi.figcraft` di FigCraft (alur utama bisa diklik di mode presentasi). Tanya lewat AskUserQuestion berjudul "Gerbang desain" dengan satu baris `Ekspor: docs/desain/ekspor/lofi/` (konvensi ADR 0002, dikenali Crew Control untuk persetujuan dari HP): Setuju / Ubah (dengan catatan per layar). Ubah: kirim catatan apa adanya ke `ui-designer` mode `lofi` untuk layar itu saja, maks 2 putaran; sisa masalah jadi catatan terbuka.
5. **Kunci.** Setuju: ubah kepala LOFI.md menjadi `Status: Approved <tanggal>`; perbarui `docs/PROJECT.md` (tahap: lofi approved). Field data dan aksi di tabel LOFI.md menjadi masukan `architect` (kontrak data). Lanjut ke `/fullstack-dev:ui-direction` (gerbang 2).

Setelah Approved, perubahan isi/alur sebuah layar hanya lewat perintah ini dengan id layar (gerbang 1 dibuka ulang untuk layar itu), lalu hi-fi dan item build yang terdampak diperbarui. Jangan menambah fitur di luar PRD.
