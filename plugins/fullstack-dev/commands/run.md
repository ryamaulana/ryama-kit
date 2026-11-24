---
description: "Jalankan backlog per fase dengan gelombang paralel (pola GSD): item yang tidak saling bergantung dan tidak berbagi file dikerjakan bersamaan, berhenti di keputusan pemilik, alarm melar, atau akhir fase. Usage: /fullstack-dev:run [jumlah item maks] [--crew] [--milestone <id>]"
argument-hint: "[jumlah item maks, kosong = sampai fase selesai] [--crew] [--milestone <id>]"
model: sonnet
---

Argumen: $ARGUMENTS. Angka = batas jumlah item yang dikerjakan run ini (kosong = sampai milestone/fase berjalan selesai; `1` = hanya satu item). `--milestone <id>` = batasi ke fase itu (tanpa flag: fase pertama yang masih punya item terbuka, urut `milestones` di backlog).

**Mode `--crew`** (dipakai dashboard Crew Control): (a) item `PEMILIK=ya`/`checkpoint` tidak ditanyakan dan tidak di-`decide`, karena dashboard yang menanyakannya; bila hanya checkpoint yang tersisa di gelombang, berhenti dan lapor "menunggu keputusan di dashboard"; (b) tanpa commit dan tanpa AskUserQuestion commit (dashboard yang commit); (c) tanpa saran `/clear`; (d) alarm melar = berhenti dan lapor "menunggu keputusan melar di dashboard"; (e) laporan akhir tetap ditulis. Angka pada argumen tetap batas jumlah item.

Baca skill `backlog` dan `project-context`. Butuh `docs/backlog.json` di folder sesi ini. Kalau belum ada, cari `**/docs/backlog.json` di subfolder (abaikan node_modules): ketemu = sebut path-nya dan minta pemilik membuka sesi di folder itu; tidak ada = jalankan `/fullstack-dev:backlog` dulu. Skrip: `B="node $HOME/.claude/skills/backlog/backlog.js"`.

**Orkestrator ramping (pola GSD).** Kamu hanya mengatur gelombang, mengirim paket, membaca baris status/bukti, dan mencatat. Jangan membaca kode, diff, log panjang, atau screenshot; jangan mengerjakan item sendiri; jangan menjalankan suite penuh. Output perintah selalu dipotong (`| tail -n 15`).

## 0. Mulai
1. `docs/SERAH-TERIMA.md` ada: baca, lanjutkan dari situ, lalu hapus isinya setelah fase berjalan lagi (tulis "dilanjutkan <tanggal>").
2. Item `running` sisa sesi lalu (`$B list --status running`): cek bukti yang diminta paketnya dengan perintah ber-output pendek. Lengkap -> `done --evidence`; tidak lengkap -> `retry <id>` dan item ikut gelombang dengan catatan "lanjutkan dari perubahan yang sudah ada di working tree, jangan mulai dari nol". Jangan membuang perubahan yang belum di-commit.
3. `$B config` (mode, paralel), lalu `$B melar --milestone <fase>`. Keluar kode 3 = **alarm melar**: tanya pemilik lewat AskUserQuestion (Lanjut apa adanya / Potong: tolak item tambahan yang belum jalan / Geser item tambahan ke fase berikutnya; sertakan angka dari skrip), terapkan lewat agent `backlog`, lalu lanjut. Mode `--crew`: berhenti (lihat di atas).

## 1. Gelombang
Ulangi sampai fase selesai, batas jumlah item tercapai, atau ada alasan berhenti:
1. `$B waves --milestone <fase> --json`. Ambil gelombang pertama yang itemnya tidak `[tertahan]`. Tidak ada gelombang = fase selesai (ke langkah 3).
2. Item checkpoint/`PEMILIK=ya` di gelombang: (bukan `--crew`) tanya pemilik lewat AskUserQuestion (satu pertanyaan bisnis, opsi dengan "(rekomendasi)"; mode `otomatis` di kit.json: pilih rekomendasi sendiri hanya bila pertanyaannya bukan bisnis), lalu `decide`.
3. **Worktree** (bila `paralel.worktree` di config bernilai true, gelombang berisi lebih dari satu item kerja, dan BUKAN `--crew`): commit dulu perubahan di folder utama (`git add -A && git commit -m "<fase>: status backlog"`) supaya agent melihat hasil gelombang sebelumnya, lalu `$B worktree buat <id>` untuk tiap item. Paket item otomatis memuat baris "Folder kerja (worktree, wajib)". Mode `--crew` atau gelombang satu item: tanpa worktree (dashboard yang mengurus commit; paralel tetap aman karena `files` tidak tumpang tindih).
   Untuk SEMUA item kerja di gelombang: `$B start <id>` lalu ambil paketnya dengan `$B packet <id1,id2,...>` (paket lengkap per item, termasuk "Hemat token" dan "File") dan kirim apa adanya ke agent yang disebut, **dalam satu pesan berisi beberapa pemanggilan Agent sekaligus** supaya berjalan paralel (maks `paralel.maks_agent`, bawaan 3). Paket ber-`model=` dipanggil dengan parameter `model` itu. Untuk `ui-designer`/`ui-critic`: tanpa keputusan visual dan tanpa menyuruh melewati langkahnya. Jangan menempelkan riwayat chat atau dokumen penuh.
4. Tunggu semua agent gelombang selesai. Bila memakai worktree: untuk tiap item `$B worktree gabung <id>` lebih dulu (commit di worktree, merge ke folder utama, hapus worktree; node_modules tertaut dilepas dulu sehingga node_modules utama aman). Keluar kode 4 = `KONFLIK` -> `fail <id> --reason "KONFLIK merge; ulang tanpa paralel"` lalu `$B worktree hapus <id>`; item itu dikerjakan ulang di gelombang berikutnya. Bukti diperiksa di folder utama SETELAH digabung. Untuk tiap item, periksa bukti nyata dengan perintah ber-output pendek (`ls <path>`, tes paket terkait `| tail -n 15`), lalu:
   - lengkap -> `done <id> --evidence "..."`;
   - agent mengembalikan `CHECKPOINT:` (konteks penuh, belum selesai) -> biarkan `running`, kirim agent SEGAR dengan paket yang sama + blok CHECKPOINT sebagai "lanjutkan dari sini" (maks 2 kali per item, setelah itu `fail`);
   - `MACET:` atau `GAGAL:` -> `fail <id> --reason "<isi blok>"`; pilih opsi pemulihan yang ditawarkan agent bila jelas (ulang dengan catatan, atau agent lain), selain itu sebut di laporan. Saat item itu di-`retry`, sertakan isi blok di paket sebagai "sudah dicoba, jangan diulang" (item selidiki/flaky: tambah catatan pakai `diagnosing-bugs`);
   - `PERLU-GERBANG 1|2` -> `fail <id> --reason "PERLU-GERBANG n: <layar, alasan>"`, jangan ditambal agent lain; sebut perintah yang tepat (`/fullstack-dev:lofi <id layar>` atau `/fullstack-dev:ui-direction`). Item lain yang tidak bergantung pada layar itu boleh lanjut.
   - Dua kali gagal pada item yang sama (status `failed`) = item itu berhenti dan menunggu pemilik; gelombang lain yang tidak bergantung padanya tetap jalan.
5. Temuan dan catatan "Terbuka" dari laporan agent: tulis satu baris per temuan di `docs/TEMUAN.md` (tanggal | item | temuan | berat). Temuan tinggi atau keamanan sedang ke atas: serahkan ke agent `backlog` (fase Perbaikan, aturan 10-11 skill backlog). Jangan menambah item sendiri.
6. (Bukan `--crew`, mode bukan `otomatis` atau pemilik sudah setuju commit otomatis) Commit lokal per gelombang: `git add -A && git commit -m "<fase>: gelombang <n> (<id item>)"` tanpa push. Agent tidak pernah commit; orkestrator yang commit.
7. Setelah tiap gelombang: `$B melar --milestone <fase>` (item tambahan dari langkah 5). Kode 3 = alarm melar seperti langkah 0.3.

**Berhenti** bila: batas jumlah item tercapai, hanya item `failed`/checkpoint `--crew` yang tersisa, alarm melar di `--crew`, atau konteksmu sendiri sudah besar (patokan ~150K). Berhenti di tengah fase: tulis `docs/SERAH-TERIMA.md` (fase, gelombang terakhir, item terbuka/gagal beserta alasannya, keputusan yang menunggu, temuan baru) supaya sesi berikutnya langsung lanjut.

## 2. Pengecualian paralel
- Item verifikasi, item tanpa `files`, dan item yang menjalankan e2e/server uji selalu sendirian (skrip `waves` sudah memisahkannya).
- Worktree mencegah dua agent paralel saling melihat file setengah jadi saat tes/typecheck dan saling menimpa. Agent di worktree tidak boleh `npm install` paket baru (node_modules tertaut ke folder utama); butuh paket baru = dilaporkan, orkestrator memasangnya di folder utama setelah gelombang. Sisa worktree dari run yang terputus: `$B worktree daftar`, lalu `gabung` (bila ada hasil yang mau dipakai) atau `hapus`. Jangan menjalankan dua proses e2e/server uji bersamaan (9 Nov: dua agent berebut port 4791).
- Dua item paralel melaporkan perubahan di luar `files`-nya dan saling tumpang tindih: hentikan gelombang berikutnya, jalankan `typecheck`/tes terkait sekali, dan sebut di laporan; perbaikan lewat agent `backlog` (item kecil `ditambah`).

## 3. Akhir fase
- Fase build (Fondasi/Backend/UI/Frontend) selesai: jalankan sekali build + typecheck + unit test seluruh proyek (output dipotong) sebagai bukti fase. Gagal = serahkan ke agent `backlog` sebagai item fase Perbaikan, jangan diperbaiki di tempat.
- Fase Pengujian selesai: minta agent `backlog` menyusun fase Perbaikan dari temuan (satu item per isu, paralel; rem rantai perbaikan dan TEMUAN.md berlaku).
- Laporan pemilik (Indonesia, maks 15 baris): fase dan gelombang yang dijalankan (berapa item paralel), item selesai dengan bukti satu baris per item, yang gagal/menunggu keputusan, angka melar, temuan baru di TEMUAN.md, progres selesai/total, dan langkah berikutnya (fase berikutnya: `/fullstack-dev:run --milestone <fase berikutnya>`). Bukan `--crew` dan commit per gelombang tidak dijalankan: satu AskUserQuestion "Commit hasil fase ke git lokal (tanpa push)?" dengan opsi "Commit (rekomendasi)" / "Jangan dulu".

Jangan menambah fitur di luar PRD. Proyek lama yang backlog-nya masih irisan vertikal tanpa milestone fase tetap bisa dijalankan dengan perintah ini: gelombang dihitung dari `needs` dan `files` yang ada.
