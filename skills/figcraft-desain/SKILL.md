---
name: figcraft-desain
description: Cara membuat lo-fi dan hi-fi di FigCraft lewat MCP untuk alur fullstack-dev (gerbang 1 lo-fi, gerbang 2 hi-fi). Dipakai ui-designer saat mode lofi, bangun arah, dan lengkapi arah; juga dibaca ui-critic untuk letak ekspor. Bukan untuk membangun komponen aplikasi.
---

# Desain di FigCraft (lo-fi dan hi-fi)

FigCraft = aplikasi desain open source (storytold/figcraft, status alpha) yang dikendalikan lewat MCP. Di kit ini FigCraft dipakai untuk DUA gerbang desain sebelum kode apa pun ditulis:
- **Gerbang 1, lo-fi**: semua layar, isi + urutan + alur. Disetujui pemilik -> `docs/desain/LOFI.md` Status Approved.
- **Gerbang 2, hi-fi**: arah visual (token, komponen) dibuktikan di satu layar kunci per jenis layar. Disetujui pemilik -> `docs/DESIGN.md` Status Approved.
Build (be, fe, ui-designer di aplikasi) baru dimulai setelah keduanya Approved.

## Server MCP
- `figcraft-live`: menempel ke aplikasi FigCraft (`--control 47800`), pemilik melihat layar bergerak. Didaftarkan lewat pembungkus kit `scripts/figcraft-live.js`, yang **membuka FigCraft sendiri** saat sesi mulai bila belum terbuka; pemilik tidak perlu membukanya manual. **Utamakan ini** bila tool-nya ada dan menjawab.
- `figcraft`: headless, tanpa jendela.
- MCP tersambung saat sesi mulai. Agent tidak bisa menyambung ulang MCP sendiri; bila `figcraft-live` gagal di tengah sesi, agent membuka aplikasinya lewat shell (langkah Cek live 2) dan pemilik cukup menekan Reconnect.
- **Cek live (orkestrator, sebelum mendelegasikan pekerjaan FigCraft; lihat bagian "Cek live").** Subagent tidak bertanya ke pemilik: ia memakai `figcraft-live` bila menjawab, selain itu `figcraft`.
- Cek di awal dengan satu panggilan murah (`list_commands {filter: "template"}`) ke `figcraft-live`, bila gagal ke `figcraft`. Keduanya tidak ada atau gagal: BERHENTI dan lapor ke pemilik ("FigCraft belum tersambung, cek `claude mcp list`"). Jangan diam-diam beralih ke mockup HTML.

## Cek live (dijalankan orkestrator)
1. Panggil `list_commands {filter: "template"}` ke `figcraft-live`. Menjawab: lanjut, sebut "mode live" di ringkasan.
2. Tidak menjawab dan sesi bukan `--crew`/tanpa pemilik: **buka aplikasinya sendiri**, jangan menyuruh pemilik. Windows (Bash tool): `powershell -NoProfile -Command "if (-not (Get-NetTCPConnection -LocalPort 47800 -State Listen -ErrorAction SilentlyContinue)) { Start-Process -FilePath $(if ($env:FIGCRAFT_EXE) { $env:FIGCRAFT_EXE } else { 'C:\Program Files\ArtCraft\FigCraft\figcraft.exe' }) -ArgumentList '--control','47800' }"` lalu tunggu sampai port 47800 terbuka (satu perintah dengan batas ~30 dtk, tanpa polling berulang). macOS/Linux: `figcraft --control 47800 &`. Setelah itu satu AskUserQuestion: "FigCraft sudah aku buka. Ketik `/mcp` -> figcraft-live -> Reconnect supaya kamu bisa melihat layarnya bergerak." Opsi: "Sudah reconnect (rekomendasi)" / "Pakai headless saja". Bila pemilik belum mendaftarkan pembungkus kit, sebut sekali perintah pendaftarannya (lihat README kit, bagian FigCraft) supaya berikutnya tanpa reconnect.
3. "Sudah": cek sekali lagi (langkah 1). Masih gagal: sebut satu baris, lanjut headless. "Headless": lanjut headless; pemilik melihat hasil dari file `.figcraft` dan ekspor PNG.
4. Mode `--crew` atau pemilik tidak ada: langsung headless, jangan bertanya.
- Mode live: panggilan yang gagal karena koneksi TIDAK diulang otomatis, karena aplikasi mungkin sudah menerapkannya. Periksa dokumen (`inspect_document`) dulu sebelum mengulang edit.

## Tool
`list_commands {filter?}`, `run_command {command, params}`, `batch {commands, label?}`, `create_node {type, x, y, width, height, parent, index, name, text, path, props}`, `set_properties {ids, props}`, `inspect_document {depth, allPages}`, `get_node {id, depth}`, `select {ids}`, `export {ids, format, scale|size, path?}`, `screenshot {ids?, scale?, maxSize?, window?}`, `open_file {path}`, `save_file {path?}`, `undo`, `redo`; tool pointer/key/type_text/inspect_ui hanya untuk mode live dan jarang perlu.

## Hemat token
- Ada 400+ perintah. `list_commands` SELALU dengan `filter` (mis. `autoLayout`, `variable`, `component`, `prototype`, `export`); jangan tanpa filter.
- Kelompokkan edit satu bagian layar dalam satu `batch` (satu langkah undo; langkah berikut bisa merujuk hasil sebelumnya dengan `{"$step": n}`).
- `inspect_document` dengan `depth` kecil (2-3) dan hanya page aktif; `get_node` untuk satu frame.
- `screenshot` dengan `maxSize` 1200 untuk cek sendiri; jangan screenshot setelah setiap langkah kecil, cukup per bagian layar.
- Perintah yang gagal dua kali: catat di laporan, pakai cara yang lebih sederhana (mis. `create_node` biasa), jangan berputar.

## File dan nama
Semua path ABSOLUT (folder proyek + path di bawah). Simpan (`save_file`) setelah setiap layar selesai.
| Tahap | File | Ekspor PNG |
|---|---|---|
| Lo-fi | `docs/desain/lofi.figcraft` | `docs/desain/ekspor/lofi/<id-layar>-<lebar>.png` |
| Konsep arah X | `docs/desain/arah-x.figcraft` (dibuka dari `lofi.figcraft`, lalu `save_file` ke path baru) | `docs/desain/ekspor/arah-x/<id-layar>-<lebar>.png` |
| Hi-fi terkunci | `docs/desain/hifi.figcraft` (salinan arah terpilih) | `docs/desain/ekspor/hifi/<id-layar>-<lebar>.png` |
- `<id-layar>` = id layar di peta layar `docs/UX.md` (huruf kecil, tanda hubung). Nama frame = `<id-layar> <lebar>`, mis. `ujian-kerjakan 1440`. Lebar: 1440 dan 375.
- Satu page per alur/area (mis. `Peserta`, `Admin klien`, `Operator`, `Pemasaran`).
- `lofi.figcraft` tidak diubah setelah gerbang 1, kecuali gerbang 1 dibuka ulang untuk layar tertentu.
- Arah yang ditolak dipindah ke `docs/desain/_arah-ditolak/`.

**Satu agent FigCraft pada satu waktu.** Server memegang satu sesi dokumen; dua agent paralel saling menimpa dokumen aktif. Orkestrator menjalankan pekerjaan FigCraft berurutan.

## Alur kerja per layar
1. `open_file` file tahapnya (atau `run_command {command: "file.newFromTemplate", params: {template: "wireframe-kit"}}` untuk lo-fi pertama kali, lalu `save_file` ke path lo-fi).
2. Buat frame `<id-layar> 1440` lalu **kerangka dulu**: satu `batch` yang membuat semua bagian sebagai kotak kosong berlabel nama bagian (urutan final), supaya pemilik yang menonton mode live melihat seluruh susunan dan tahu sudah sampai mana. Lalu isi bagian demi bagian, satu `batch` per bagian (jangan per elemen: tiap panggilan = satu giliran model, jadi per elemen jauh lebih lambat). Pakai auto layout (`list_commands {filter: "layout"}`) supaya versi 375 bisa disusun ulang, bukan diperkecil.
3. Frame `<id-layar> 375` disusun ulang untuk mobile (kolom, navigasi, tabel jadi kartu/daftar bila perlu).
4. Cek: `inspect_document` (semua bagian ada, urutan benar) + `screenshot` frame. Perbaiki sekali.
5. `export {ids: [frame], format: "png", size: "2x" untuk 375 / "1x" untuk 1440, path: <ekspor>}` lalu `save_file`.

## Aturan lo-fi (gerbang 1)
Tujuan: pemilik menyetujui APA yang ada di tiap layar dan BAGAIMANA alurnya, bukan gayanya.
- Abu-abu saja (3-4 tingkat), satu font sistem, tanpa gambar asli (kotak placeholder bersilang + label isi), tanpa ikon dekoratif, tanpa bayangan/gradien.
- Isi wajib per layar: semua bagian dari UX.md dalam urutan prioritas, field data yang tampil (nama field nyata dari PRD/UX, contoh nilai realistis), aksi utama (paling menonjol) dan aksi lain, navigasi.
- Teks: judul dan label kunci memakai kata dari UX.md (bagian Istilah). Teks panjang boleh placeholder bertanda `[isi: ...]`.
- State: tiap layar yang punya state kosong/galat/tanpa izin di UX.md mendapat frame tambahan `<id-layar> 1440 kosong` dst. (cukup 1440).
- Alur: sambungkan tombol ke layar tujuan dengan prototype connection (`list_commands {filter: "prototype"}`) untuk alur utama, supaya pemilik bisa mengekliknya.
- Cakupan: SEMUA layar di peta layar UX.md. Layar admin yang mirip boleh berbagi pola, tapi tetap satu frame per layar.
- Bentuk komposisi (kolom, proporsi, kartu vs daftar) boleh diputuskan di lo-fi sebagai usulan; hi-fi boleh menyempurnakannya.

## Aturan hi-fi (gerbang 2)
- Mulai dari file lo-fi (salinan). **Isi, urutan prioritas, alur, dan navigasi sama dengan lo-fi yang disetujui.** Hi-fi boleh mengubah komposisi (proporsi, kolom, penempatan, kartu vs daftar) bila itu bagian dari arah, tetapi tidak menambah/menghapus bagian, field, atau aksi. Bila arah butuh itu: tulis sebagai "Usulan ubah lo-fi" di laporan, pemilik yang memutuskan (gerbang 1 dibuka ulang untuk layar itu).
- Token: buat variables FigCraft (warna, termasuk mode terang/gelap bila ada; radius; spacing) dengan NILAI SAMA PERSIS dengan `tokens.css` folder arahnya. DESIGN.md + tokens.css tetap sumber kebenaran untuk kode.
- Komponen: tombol, input, kartu, baris tabel, badge, navigasi sebagai komponen + varian (state: default, hover, fokus, disabled, galat) di page `Komponen`. Layar memakai instance.
- Teks final (copywriting/ux-writing), bukan placeholder; bagian `[NEED]` tidak ditampilkan.
- Gerakan: bila arah punya gerakan penting, tunjukkan dengan transisi prototype (Smart Animate-style) pada alur utama, dan tulis spesifikasinya di DESIGN.md bagian Motion (elemen, pemicu, durasi, easing). FigCraft tidak punya timeline/easing detail; kode yang mewujudkannya.
- Cakupan gerbang 2: design system (page `Komponen`) + layar kunci per jenis (dari `/fullstack-dev:ui-direction`), 1440 dan 375. Layar lain dibangun di aplikasi dari frame lo-fi + pola layar kunci jenis yang sama.

## Cek sebelum melapor
- Semua frame dalam lingkup ada (bandingkan dengan peta layar UX.md / daftar layar kunci), nama sesuai aturan, ekspor PNG ada di path yang benar (`ls`).
- Lo-fi: tidak ada warna/gambar/gaya. Hi-fi: tidak ada nilai warna/radius lepas di luar variables (`inspect_document` pada frame).
- Audit terukur `ui-craft` tidak berjalan di FigCraft; ukuran teks minimum (14px badan, 12px keterangan) dan target sentuh 44px di 375 dicek lewat `get_node`. Audit penuh terjadi di aplikasi.
- Laporan menyebut: server yang dipakai (live/headless), file, daftar frame, path ekspor, perintah yang gagal (bila ada).
