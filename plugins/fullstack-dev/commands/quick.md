---
description: "Tugas kecil di luar backlog (pola /gsd-quick): satu perbaikan, ubahan kecil, atau pertanyaan teknis, dikerjakan satu agent tanpa seremoni fase. Usage: /fullstack-dev:quick <tugas> [--paralel tugas2 | tugas3]"
argument-hint: "<tugas kecil> [--paralel tugas lain | tugas lain]"
model: sonnet
---

Tugas dari pemilik: $ARGUMENTS

Untuk pekerjaan kecil yang tidak layak masuk backlog: bug satu-dua file, ubahan teks atau gaya kecil, tambah satu validasi, pertanyaan "kenapa X". Benchmark SDD: spesifikasi dan seremoni tidak menambah mutu untuk perubahan 1-2 file, hanya menambah biaya. Kalau ternyata besar, berhenti dan arahkan ke backlog.

1. **Ukur dulu (tanpa membaca banyak).** Dengan Grep/Glob tentukan file yang kemungkinan disentuh. Lebih dari ~5 file, butuh endpoint/layar baru, mengubah isi/alur layar yang sudah disetujui di lo-fi, atau di luar PRD: jangan dikerjakan; sebut alasannya dan perintah yang tepat (`/fullstack-dev:backlog <tugas>` atau `/fullstack-dev:lofi <layar>`).
2. **Pilih satu agent**: `be` (server, data, API), `fe` (penyambungan, state, routing), `ui-designer` (tampilan; jalur cepat, DESIGN.md Approved), `qa` (tambah atau perbaiki tes), atau jawab sendiri bila hanya pertanyaan. Kirim paket ringkas: tugas apa adanya (kutip), daftar file yang boleh diubah, definisi selesai satu kalimat, dan aturan "Hemat token" yang sama dengan paket backlog (`node "$HOME/.claude/skills/backlog/backlog.js" next` tidak dipakai; tulis langsung).
3. **`--paralel`**: tugas-tugas yang dipisah `|` dan daftar filenya tidak tumpang tindih dikirim dalam satu pesan berisi beberapa pemanggilan Agent (maks 3). Yang tumpang tindih dikerjakan berurutan.
4. **Cek**: typecheck + tes yang terkait saja (`| tail -n 15`). Bukan e2e penuh dan bukan kritikus, kecuali tugasnya memang soal itu.
5. **Catat**: tulis satu baris di `docs/TEMUAN.md` bila menemukan hal lain (jangan dikerjakan). Bila proyek punya backlog, tidak menambah item; tugas quick tercatat lewat commit.
6. **Laporan** (maks 8 baris): yang diubah, bukti tes, sisa risiko. Lalu AskUserQuestion "Commit ke git lokal (tanpa push)?" opsi "Commit (rekomendasi)" / "Jangan dulu".
