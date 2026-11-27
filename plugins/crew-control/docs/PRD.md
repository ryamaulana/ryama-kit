# PRD: Crew Control 2 (kota pixel art untuk ryama-kit)
Status: Locked · Versi: 1.2 · Terakhir diubah: 2026-11-26 (F10: masuk ke gedung, peta kecil kota laptop, Lift HP tanpa geser; atas persetujuan pemilik)

## 1. Masalah & tujuan
Pemilik membangun web dari idenya dengan ryama-kit (tim agent Claude Code) dan ingin bisa menjualnya cepat dan murah. Untuk itu ia perlu melihat sekilas: siapa yang sedang bekerja, apa yang menunggu dirinya, dan apakah run boros atau hemat, lalu bertindak tanpa membuka terminal. Crew Control 2 menampilkan semua itu sebagai kota pixel art: satu gedung per folder yang dijalankan Claude Code, satu lantai per agent, penghuni lantai adalah skill. Backend dan data Crew Control yang ada tetap dipakai; tampilan dibangun ulang dari nol.

## 2. User
| Peran | Kebutuhan utama | Hak akses |
|---|---|---|
| Pemilik (satu-satunya pengguna) | Memantau dan mengendalikan run ryama-kit di laptop dan HP | Semua; tanpa login (127.0.0.1 di laptop, HP lewat Tailscale seperti sekarang) |

## 3. Non-goals (versi ini)
- Tim selain fullstack (`solo`, `ui-designer-kit`) sebagai gedung berlantai: folder mereka tampil sebagai gedung lobi saja (F9).
- Memutar ulang run sebagai animasi (versi berikutnya; versi ini hanya laporan per fase).
- Memulai proyek baru (ide -> PRD) dari Crew Control; proyek baru tetap dari Claude Code.
- Multi-pengguna, akun, klien melihat progres, deploy ke internet.
- Perintah bawaan Claude Code yang khusus terminal (`/clear`, `/mcp`, `/resume`, `/compact`) dari Crew Control.

## 4. Walkthrough
1. Pemilik menjalankan Claude Code di sebuah folder (terminal, aplikasi desktop, atau dari Crew Control). Di kota, gedung untuk folder itu berdiri tanpa didaftarkan.
2. Kota tampak isometrik dan di laptop bisa lebih luas dari layar (geser, perbesar/perkecil, peta kecil); gedung yang diklik dimasuki: bagian dalam ruangan per lantai, dan Esc kembali ke posisi kota yang sama. Satu lantai = satu agent tim fullstack; orkestrator di lobi.
3. Tiap lantai berisi penghuni tetap = skill bawaan agent itu yang terbukti termuat.
4. Saat run berjalan, lantai yang agent-nya bekerja menyala dan penghuninya sibuk; skill yang dipanggil di tengah kerja datang sebagai tamu. Agent paralel = beberapa lantai menyala bersamaan.
5. Meter energi gedung menunjukkan token: hemat / normal / boros. Diklik: laporan per fase dan per lantai dibanding target dan patokan GSD.
6. Ada yang butuh pemilik (izin alat, keputusan, persetujuan desain): gedung memberi tanda, HP menerima notifikasi, pemilik menjawab dari gedung di laptop atau HP.
7. Dari gedung pemilik memulai fase berikutnya (perintah dengan saran otomatis) atau menghentikan run. Sesi yang dijalankan Crew Control bisa dilanjutkan di terminal dengan `claude --resume`.
8. Fase selesai: gedung menyimpan laporan fase (item, waktu, token, kerja ulang).
9. Dari dalam gedung, tautan Detail gedung: tampilan detail folder (sesi, agent, item backlog, kejadian), setara detail folder yang sedang berjalan di Crew Control lama.

## 5. Fitur

### F1. Kota dan gedung otomatis · MVP
Setiap folder yang pernah dijalankan Claude Code (sesi terminal/desktop lewat hook, atau run dari Crew Control) menjadi satu gedung.
Acceptance criteria:
- [ ] Diberikan sesi Claude Code baru di folder yang belum pernah tercatat, ketika sesi mulai, maka gedung folder itu muncul di kota dalam <= 5 detik tanpa langkah pendaftaran.
- [ ] Diberikan dua sesi di folder yang sama, maka tetap satu gedung (bukan dua).
- [ ] Diberikan folder yang tidak punya aktivitas >= 7 hari, maka lampu gedungnya mati dan gedung tetap di kota.
- [ ] Gedung bisa dihapus dari kota oleh pemilik (konfirmasi); folder di disk tidak disentuh. Sesi baru di folder itu memunculkan gedungnya lagi.
Edge case:
- Subfolder di dalam repo (mis. `ryama-kit/plugins/crew-control`) -> gedung sendiri, dinamai dari nama foldernya.
- Folder yang dipindah/diganti nama -> gedung lama mati lampu; gedung baru untuk path baru.
- Dua folder bernama sama di path berbeda -> nama gedung ditambah nama folder induknya.
- Server Crew Control mati saat sesi berjalan -> kejadian tidak hilang diam-diam: tetap tercatat dan tampil saat server hidup, atau gedung menandai "data bolong" untuk rentang itu.

### F2. Gedung tim fullstack · MVP
Acceptance criteria:
- [ ] Folder yang sesinya pernah memanggil agent tim fullstack (`fullstack-dev:*` atau `ui-designer-kit:ui-designer`) tampil sebagai gedung bertingkat: satu lantai per agent tim (dari `crew/team.json`), lobi = orkestrator.
- [ ] Urutan lantai tetap dan sama di semua gedung fullstack.
- [ ] Lantai menampilkan nama agent dan status: diam / bekerja / menunggu pemilik / gagal.
Edge case: agent baru ditambahkan ke tim -> lantai baru muncul di semua gedung fullstack tanpa ubah kode tampilan. Agent yang belum pernah dipanggil di gedung itu -> lantai ada tetapi kosong, berlabel "belum bekerja".

### F3. Penghuni tetap dan tamu (skill) · MVP
Acceptance criteria:
- [ ] Penghuni tetap lantai = skill di daftar `skills:` file agent itu yang **terbukti termuat** di transkrip pemanggilan agent tersebut (teks pembuka SKILL.md skill itu ada di transkrip; cara yang sama dengan cek ponytail 25 Nov: 31 dari 51 transkrip). Skill yang terdaftar tetapi tidak pernah termuat di gedung itu TIDAK digambar.
- [ ] Penghuni tetap ikut sibuk saat agent lantainya bekerja.
- [ ] Skill yang dipanggil lewat Skill tool di tengah kerja muncul sebagai tamu di lantai agent pemanggil selama pemanggilan agent itu, lalu pergi.
- [ ] Mengeklik penghuni/tamu menampilkan nama skill dan berapa kali termuat/dipanggil di gedung ini.
Edge case: skill dipanggil oleh orkestrator (bukan subagent) -> tamu di lobi.

### F4. Aktivitas hidup · MVP
Acceptance criteria:
- [ ] Ketika agent mulai bekerja, lantainya menyala dalam <= 3 detik; ketika selesai, kembali diam.
- [ ] Tiga agent paralel = tiga lantai menyala bersamaan, masing-masing dengan id item yang dikerjakan.
- [ ] Gedung menampilkan fase berjalan, gelombang, dan progres item (selesai/total fase).
- [ ] Tiap pemanggilan agent tercatat dengan item-nya (dari baris `ITEM <id>` paket atau path worktree `.wt/<id>/`); pemanggilan tanpa item ditandai "tanpa item", bukan dibuang.

### F5. Meter energi dan laporan fase · MVP
Acceptance criteria:
- [ ] Meter energi gedung = token run berjalan (atau run terakhir) dengan tiga warna: hemat / normal / boros, ambang dari cache read per item dan porsi orkestrator (target bawaan: <= 2,04 jt cache read per item, orkestrator <= 20%), bisa diubah di pengaturan.
- [ ] Laporan per fase berisi angka yang sama dengan `backlog.js laporan` (format STATE.md GSD: item, total waktu, rata-rata per item, paralel, tambahan, ulang) ditambah token per fase, per lantai, porsi orkestrator, dan porsi kerja ulang (item perbaikan).
- [ ] Laporan menampilkan pembanding: run sebelumnya di gedung yang sama dan patokan GSD (bila data benchmark GSD ada).
- [ ] Total token gedung = jumlah SEMUA sesi di folder itu (bukan hanya run terakhir).
Edge case: run tanpa backlog (sesi biasa) -> meter tetap ada tanpa warna hemat/boros (tidak ada item untuk dibagi), laporan hanya token per sesi.

### F6. Butuh kamu: izin, keputusan, persetujuan desain · MVP
Acceptance criteria:
- [ ] Permintaan izin alat dari sesi mana pun (terminal, desktop, Crew Control) muncul di gedungnya dan bisa disetujui/ditolak dari laptop dan HP; jawaban sampai ke sesi dalam <= 3 detik.
- [ ] Pertanyaan keputusan (AskUserQuestion orkestrator, alarm melar, lanjut fase) bisa dijawab dari gedung dengan opsi yang sama.
- [ ] Persetujuan desain (gerbang lo-fi/hi-fi): ekspor PNG layar tampil, pemilik memilih Setuju / Ubah (dengan catatan); jawaban diteruskan ke sesi.
- [ ] Setiap hal yang menunggu memicu notifikasi HP (Web Push) satu kali; kota menampilkan jumlah total yang menunggu.
- [ ] Hal yang sudah dijawab di terminal hilang dari gedung (tidak bisa dijawab dua kali).
Edge case: sesi mati sebelum dijawab -> item menunggu ditandai kedaluwarsa, bukan hilang diam-diam.

### F7. Kendali run · MVP
Acceptance criteria:
- [ ] Dari gedung pemilik bisa memulai run baru di folder itu dengan kotak perintah; mengetik `/` menampilkan saran perintah plugin ryama-kit (nama, deskripsi, contoh argumen) yang dibaca dari berkas perintah plugin terpasang.
- [ ] Run yang dimulai dari Crew Control adalah sesi Claude Code biasa: muncul di `claude --resume` di terminal folder itu dan bisa dilanjutkan dari sana.
- [ ] Run yang berjalan (dari mana pun) bisa dihentikan dari gedung; status menjadi "dihentikan" dalam <= 5 detik.
- [ ] Perintah khusus terminal (`/clear`, `/mcp`, `/resume`, `/compact`) tidak muncul di saran dan ditolak dengan pesan yang menjelaskan.
- [ ] Batas run bersamaan untuk run yang dimulai dari Crew Control mengikuti pengaturan (`CREW_MAX_RUNS`); melebihi batas -> antre dengan pesan. Sesi dari terminal tidak dibatasi.
- [ ] Run yang dimulai dari Crew Control (termasuk dari HP) memakai aturan izin yang sama dengan sekarang (`policy.ts`): perintah berisiko tetap meminta persetujuan pemilik, tidak pernah disetujui otomatis karena berasal dari dashboard.
- [ ] Bisa tidaknya sesi Crew Control dilanjutkan dengan `claude --resume` diverifikasi architect di awal; bila tidak bisa, kriteria ini kembali ke pemilik sebelum build.

### F8. Detail gedung · MVP
Dari dalam gedung, tautan Detail gedung: detail folder: sesi dan run (aktif dan lampau), agent per pemanggilan (item, model, token, alat, durasi), backlog per fase, kejadian terbaru, laporan fase (F5), hal yang menunggu (F6).
Acceptance criteria:
- [ ] Semua angka di detail sama dengan sumbernya (`docs/backlog.json`, `backlog.js laporan`, transkrip).
- [ ] Detail bisa dibuka di HP tanpa geser horizontal (lebar 375 px).

### F9. Gedung lobi (folder tanpa tim fullstack) · MVP
- [ ] Folder yang dijalankan tanpa tim fullstack tampil sebagai gedung kecil: lobi saja (pemilik dan Claude), dengan meter energi, hal yang menunggu, dan kendali run (F5-F7).

### F10. Laptop dan HP · MVP
- [ ] Laptop: kota penuh; gedung dibuka dengan masuk ke dalam, kembali ke posisi kota yang sama dalam 1 langkah.
- [ ] Diberikan kota laptop lebih luas dari layar, ketika pemilik menggeser kanvas atau memakai Perbesar/Perkecil, maka bagian kota lain tampil; peta kecil selalu terlihat dan menandai gedung yang butuh pemilik, termasuk yang di luar layar.
- [ ] Diberikan peta kecil di kota laptop, ketika pemilik mengeklik petak sebuah gedung, maka kamera pindah sehingga gedung itu di tengah layar.
- [ ] Diberikan pemilik sudah menggeser/memperbesar kota lalu masuk ke sebuah gedung, ketika ia menekan Esc, mengeklik "Kota" di remah, atau Back browser, maka kota tampil dengan posisi geser dan perbesaran yang sama seperti sebelum masuk.
- [ ] Diberikan popover, laci, atau modal terbuka di dalam gedung, ketika pemilik menekan Esc, maka hanya itu yang tertutup; Esc berikutnya keluar ke kota.
- [ ] HP (375 px): daftar gedung yang butuh perhatian di atas, gedung bisa dibuka; semua aksi F6-F7 bisa dilakukan; tanpa geser horizontal.
- [ ] Diberikan gedung fullstack dibuka di HP (375 px), maka Lift (daftar lantai) menampilkan semua lantai (saat ini 12) sekaligus dengan status masing-masing, tanpa geser horizontal.
- [ ] Dibuka dari HP hanya lewat Tailscale (aturan akses sekarang tetap).

### F11. Satu sumber data · MVP
- [ ] Server memakai satu lokasi database yang sama, dijalankan lewat `npm start`, hook sesi, atau Task Scheduler (25 Nov: server menyala dengan `data/crew.db` sementara hook menulis ke `~/.claude/crew-control/crew.db`, data run hilang dari tampilan).
- [ ] Tes otomatis (e2e) tidak menulis ke database atau port dashboard asli.

### F12. Putar ulang run · Nanti
Animasi run lama bisa ditonton ulang langkah demi langkah.

## 6. Layar
| Layar | Jenis | Tujuan | Fitur terkait | Wireframe |
|---|---|---|---|---|
| Kota | dashboard | "Gedung mana yang butuh aku, mana yang sedang kerja, mana yang boros?" | F1, F4, F5, F6, F9, F10 (peta kecil, perbesar/perkecil di laptop) | lo-fi (gerbang 1) |
| Gedung (potongan lantai: Lift + ruangan lantai dari dalam) | dashboard | "Siapa sedang mengerjakan apa di proyek ini, dan apa yang menunggu aku?" | F2-F7, F10 (masuk penuh di laptop, Esc kembali ke kota) | lo-fi (Gedung dibuka ulang di gerbang 1 untuk revisi masuk) |
| Detail gedung | dashboard | "Apa yang terjadi di run ini dan berapa biayanya?" | F8, F5 | lo-fi |
| Laporan energi | dashboard | "Fase mana yang boros, dan kenapa (lantai, orkestrator, kerja ulang)?" | F5 | lo-fi |
| Kotak tunggu (HP) | tugas | "Jawab izin/keputusan/desain secepatnya" | F6, F10 | lo-fi |
| Kendali run | tugas | "Mulai atau hentikan run di folder ini" | F7 | lo-fi |
| Pengaturan | tugas | Ambang meter energi, batas run, notifikasi | F5, F7, F6 | lo-fi |

Gaya visual: pixel art, kota tampak isometrik; gedung diklik dimasuki dan memperlihatkan bagian dalam ruangan per lantai (gaya The Sims). Detail gaya ditetapkan di arah desain (gerbang 2), tidak di PRD.

## 7. Data model
Memakai model Crew Control yang ada (proyek, run, sesi, aktivitas agent, item, milestone, batch, bukti, langganan push). Tambahan:
| Entitas | Field penting | Relasi | Catatan |
|---|---|---|---|
| Gedung | path folder, nama, tim (fullstack / lobi), terakhir aktif, dihapus? | 1 proyek | = proyek yang ada + jenis tim + status lampu |
| Lantai | agent, urutan | dari `crew/team.json` | tidak disimpan per gedung |
| Penghuni | gedung, agent, skill, jumlah termuat, terakhir termuat | aktivitas agent | hanya skill yang terbukti termuat |
| Kunjungan tamu | aktivitas agent, skill, waktu | aktivitas | dari log Skill tool |
| Laporan fase | gedung, fase, item, waktu, paralel, tambahan, ulang, token per lantai, porsi orkestrator | run, item | dihitung ulang dari sumber, bisa disimpan sebagai cache |
| Pengaturan energi | ambang cache read per item, ambang porsi orkestrator | - | bawaan 2,04 jt dan 20% |

## 8. Constraint
- Laptop Windows pemilik; Node >= 22.13; backend Fastify + SQLite + TypeScript yang ada dipertahankan; web React. Tanpa layanan cloud.
- Akses: 127.0.0.1 dan Tailscale saja (aturan `CREW_HOST` sekarang).
- Pixel art harus ringan: kota dengan 20 gedung tetap mulus di laptop (>= 30 fps) dan tidak menguras baterai HP saat tab di latar (animasi berhenti saat tab tidak terlihat).
- Tampilan lama di `web/` tidak dijadikan acuan desain.
- Aset pixel art (gedung, lantai, karakter, ikon) dari paket aset gratis berlisensi bebas yang mengizinkan pemakaian dan modifikasi (utamakan CC0). Dipilih di tahap arah desain; nama paket, sumber, dan lisensi dicatat di `docs/desain/ASET.md`; atribusi dipasang bila lisensinya meminta. Bagian yang tidak ada di paket digambar mengikuti gaya paket.

## 9. Open questions
- (tidak ada yang memblokir MVP)
- Nanti: angka patokan GSD untuk meter energi, setelah benchmark `gsd-kecil` dijalankan.

## 10. Decision log
| Tanggal | Keputusan | Alasan |
|---|---|---|
| 2026-11-25 | Pemakai hanya pemilik | Crew Control adalah visualisasi ryama-kit untuk pemiliknya |
| 2026-11-25 | Satu gedung per folder yang dijalankan Claude Code, otomatis | Mengikuti cara kerja nyata; tanpa pendaftaran |
| 2026-11-25 | Lantai = agent, penghuni = skill, lobi = orkestrator; penghuni tetap hanya yang terbukti termuat | Visual tidak boleh menampilkan skill yang tidak pernah dipakai |
| 2026-11-25 | Versi ini hanya tim fullstack berlantai; folder lain gedung lobi | Fokus; tim lain menyusul |
| 2026-11-25 | Pertanyaan utama: butuh aku / siapa kerja apa / boros atau hemat | Jawaban wawancara pemilik |
| 2026-11-25 | Aksi dari gedung: izin, keputusan, persetujuan desain, mulai/hentikan run | Jawaban wawancara pemilik |
| 2026-11-25 | Meter energi + laporan fase; putar ulang menyusul | Laporan cukup untuk menilai boros/hemat lebih dulu |
| 2026-11-25 | Laptop + HP; run bisa dimulai dari Crew Control (sesi Claude Code sungguhan, bisa `--resume`) | Jawaban wawancara pemilik |
| 2026-11-25 | Folder lama: lampu mati, tetap di kota; folder tanpa tim: gedung lobi | Jawaban wawancara pemilik (1a, 2a) |
| 2026-11-25 | Dokumen lama dihapus, tampilan dibangun dari nol | Menghindari bias dari UX lama |
| 2026-11-25 | Aset pixel art dari paket gratis berlisensi bebas | Pilihan pemilik: lebih cepat cantik daripada digambar agent |
| 2026-11-25 | Meter energi memakai ambang tetap (2,04 jt cache read per item, orkestrator 20%); patokan GSD menyusul | Benchmark GSD belum dijalankan |
| 2026-11-26 | v1.2 F10: "kota penuh + gedung terbuka berdampingan" diganti "kota penuh; gedung dibuka dengan masuk ke dalam, kembali ke posisi kota yang sama dalam 1 langkah"; kota laptop boleh lebih luas dari layar dengan peta kecil dan Perbesar/Perkecil; Esc menutup lapisan teratas dulu | Pemilik ingin kota isometrik luas dan masuk ke lantai gedung (gaya The Sims); jawaban pemilik "Ubah F10 (rekomendasi)" |
| 2026-11-26 | v1.2 Walkthrough langkah 9 dan F8: "Gedung diklik" diganti "Dari dalam gedung, tautan Detail gedung" | Klik gedung kini berarti masuk (F10); sesuai UX.md 6.2; persetujuan pemilik "Ubah satu kalimat itu" |
| 2026-11-26 | v1.2 F10: Lift di HP menampilkan semua lantai (12) sekaligus, tanpa geser horizontal | Persetujuan pemilik; konsisten dengan aturan HP tanpa geser horizontal |
