---
description: "Jalankan backlog: ambil item siap, satu agent per item dengan konteks sekecil mungkin, sampai habis atau berhenti di keputusan pemilik. Usage: /fullstack-dev:run [jumlah item, default 5] [--crew] [--milestone <id>]"
argument-hint: "[jumlah item, default 5] [--crew] [--milestone <id>]"
model: sonnet
---

Jumlah item maksimal untuk run ini: $ARGUMENTS (kosong = 5; `1` = hanya item berikutnya).

**Flag (opsional; tanpa flag perilaku di bawah tidak berubah).** `--milestone <id>`: batasi antrean ke milestone itu; pakai `next --milestone <id>` dan `ready --milestone <id>` di semua langkah. `--crew` (dipakai dashboard Crew Control): (a) lewati item `PEMILIK=ya` / `checkpoint`, jangan ditanyakan dan jangan di-`decide`, karena dashboard yang menanyakannya; bila `next` mengembalikan item checkpoint, ambil item siap non-checkpoint lain dari `ready` (dengan `--milestone` bila ada), dan bila hanya checkpoint yang tersisa, berhenti dan lapor "menunggu keputusan di dashboard"; (b) tanpa AskUserQuestion commit (dashboard yang mengurus commit); (c) tanpa saran `/clear` atau batch berikutnya; (d) laporan akhir tetap ditulis. Angka pada argumen tetap batas jumlah item.

Baca skill `backlog` dan `project-context`. Butuh `docs/backlog.json` di folder sesi ini (skrip backlog bekerja relatif ke folder sesi). Kalau belum ada, cari dulu `**/docs/backlog.json` di subfolder (abaikan node_modules): bila ketemu, berhenti dan sebutkan path proyek itu, lalu minta pemilik membuka sesi Claude Code di folder proyek tersebut (proyek = folder tempat sesi dimulai); jangan menyarankan menulis PRD dari awal. Bila tidak ada di mana pun, berhenti dan jalankan `/fullstack-dev:backlog` dulu. Orkestrator tetap ringan: kamu hanya mengatur antrean dan tidak mengerjakan item sendiri.

**Item yang tertinggal dari sesi lalu.** Sebelum mengambil item baru, `node "$HOME/.claude/skills/backlog/backlog.js" list --status running`. Item `running` di awal sesi berarti sesi sebelumnya berhenti di tengah (tidak ada agent yang masih jalan). Untuk tiap item itu, cek bukti yang diminta paketnya dengan perintah ber-output pendek (file ada, tes paket terkait lulus): lengkap → `done --evidence`; tidak lengkap → `retry <id>`, lalu item itu ikut batch ini dengan catatan "lanjutkan dari perubahan yang sudah ada di working tree, jangan mulai dari nol". Jangan membuang perubahan yang belum di-commit.

Kamu berjalan di sonnet (frontmatter perintah ini): orkestrator hanya mengatur antrean, mengirim paket, dan memeriksa bukti; kualitas kode ditentukan agent dan model per item.

**Isi batch.** Mulai dengan `ready`. Bila ada item verifikasi siap (`qa`, `sec`, `review`, `review-kode`, `audit-akhir`; skrip menaruhnya paling atas), minimal satu masuk batch ini. Bila tidak ada, sebut di laporan item `fe`/`be` mana yang menahan QA, dan dahulukan item itu.

Ulangi sampai batas jumlah item tercapai:
1. `node "$HOME/.claude/skills/backlog/backlog.js" next`. Keluar kode 2 = tidak ada item siap: berhenti dan lapor sebabnya (selesai, menunggu keputusan, atau gagal).
2. Item `PEMILIK=ya`: (mode `--crew`: lewati, lihat Flag.) Tanya pemilik lewat AskUserQuestion (satu pertanyaan bisnis, opsi dengan satu "(rekomendasi)"), lalu `decide`. Lanjut.
3. Item biasa: `start <id>`, lalu delegasikan ke agent yang disebut dengan **hanya paket konteks itu** (apa adanya, termasuk baris "Hemat token"; paket ber-`model=` dipanggil dengan parameter `model` itu di tool Agent) (untuk `ui-designer`/`ui-critic`: tanpa keputusan visual dan tanpa menyuruh melewati langkahnya). Jangan menempelkan riwayat chat atau dokumen penuh. Item siap lain yang tidak berbagi file boleh paralel, kecuali dua item yang sama-sama menjalankan e2e atau server uji (kriteria/konteks menyebut e2e, Playwright, atau tests/e2e): jalankan satu per satu, karena keduanya memakai port, proses, dan folder uji yang sama (9 Nov: be dan fe berebut port 4791, satu item menunggu 22 menit).
4. Setelah agent selesai, **periksa buktinya nyata** (file screenshot ada, tes lulus, angka audit tercatat) dengan perintah ber-output pendek: `ls <path>`, tes paket yang disentuh item dengan `| tail -n 15`. Jangan menjalankan ulang seluruh suite dengan output penuh dan jangan membuka screenshot; semua output itu menumpuk di konteksmu dan dibaca ulang di setiap giliran. Lalu `done <id> --evidence "..."`. Gagal atau tanpa bukti: `fail <id> --reason "..."`. Dua kali gagal pada item yang sama = berhenti dan laporkan.
5. Item `ui-critic` yang menghasilkan daftar perbaikan: minta `backlog` menambah SATU item perbaikan berisi seluruh batch (maks 2 putaran per layar), jangan memperbaiki di tempat. Item `ui-designer` setelah DESIGN.md Approved yang tidak mengubah tata letak dikerjakan lewat jalur cepat agent itu.

Akhiri dengan laporan pemilik (Indonesia, maks 15 baris): item yang selesai dengan bukti satu baris per item, yang gagal atau menunggu keputusan, progres selesai/total. Lalu (bukan mode `--crew`) satu AskUserQuestion: commit batch ini ke git lokal (tanpa push)? Opsi: "Commit (rekomendasi)" / "Jangan dulu". Setelah dijawab, tutup dengan satu baris: "Batch berikutnya: ketik `/clear`, lalu `/fullstack-dev:run`." Mode `--crew`: lewati pertanyaan commit dan baris `/clear`.

**Satu sesi = satu batch.** Jangan memulai batch kedua di sesi yang sama, juga bila pemilik menulis "lanjut": konteks orkestrator dibaca ulang di setiap giliran, dan di sesi panjang satu giliran bisa membaca ratusan ribu token. Minta pemilik `/clear` dulu; semua status ada di `docs/backlog.json`. Jangan menambah fitur di luar PRD.
