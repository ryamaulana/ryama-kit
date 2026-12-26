# Changelog

## Belum dirilis (fullstack-dev, ui-designer-kit, crew-control, solo)

### Identitas sebelum gaya, font bawaan kit, lo-fi lebih ramping (23 Des)
Dasar: tiga arah attendance system tanpa referensi terasa generik (nama "Sistem Absensi Siswa", `[LOGO]`, kesan "modern, cepat, segar"; semua memakai kerangka lo-fi yang sama; font jatuh ke pengganti), sedangkan satu proyek lain bagus karena pemilik membawa karakter dan mereknya sendiri. Token ui-designer: lo-fi 50 layar/290 PNG = 78% cache read di attendance; satu sesi di proyek lain sampai 160 panggilan alat (30 jt).
- **`identitas.md`** (baru, `ui-designer-ref`): inventaris merek, bahan dari dunia pengguna, satu ciri milik yang berubah mengikuti keadaan, nama/logo/suara/bentuk layar, tiga uji generik, aturan referensi (layar produk sungguhan dan benda nyata, bukan halaman depan). Kerangka logo/posisi diadaptasi dari rampstackco/claude-skills (MIT).
- **`ui-direction`**: `konsep-3` + `bangun arah` di FigCraft diganti `identitas-3` + tiga `papan` HTML paralel (papan, momen, kerja); **uji tutup logo** oleh `ui-critic` SEBELUM pemilik melihat, ulang sekali bila GENERIK/KEMBAR. FigCraft baru dipakai setelah arah dipilih. `lengkapi arah` satu pemanggilan per layar.
- **Font**: 22 font OFL di kit, `font.js` (daftar/salin/pasang); `figcraft-live.js` menyalinnya otomatis sebelum FigCraft terbuka. Pemilik tidak pernah diminta memasang font.
- **`papan.js`**: ekspor semua papan sekali jalan + versi tanpa merek + gambar banding abu-abu; melaporkan font yang bukan dari kit dan isi yang meluber.
- **Lo-fi**: state yang tidak mengubah susunan ditulis di tabel LOFI.md, tidak digambar; maks 6 layar per pemanggilan; CHECKPOINT di sekitar 40 panggilan alat.
- **Kit tetap umum**: contoh dari satu proyek diganti contoh lintas bidang, butir yang tidak berlaku dikeluarkan dari skor matang, ukuran layar mengikuti pasar di PRD, dan `scripts-validate.js` gagal bila nama proyek pemilik muncul di aturan kit.
- **Istilah seragam**: tabel "Kata baku" di `ux-writing-id` (satu makna satu kata di seluruh produk, kata yang sudah biasa dilihat pengguna) dan padanan istilah internal ke istilah umum di `project-context` untuk laporan ke pemilik; audit `copy-istilah` menandai dua sebutan untuk satu makna di satu layar.
- **`matang.md`** (standar penyelesaian): sebab utama hasil terlihat seperti wireframe berwarna adalah kit hanya berisi larangan (`antislop` R-04 "lebih baik tanpa ikon"; ketiga rancangan attendance menulis "sengaja tidak ada: kartu, bayangan, avatar"). Sekarang ikon fungsional, avatar, label status, lapisan permukaan, dan logo jadi wajib dan menang atas antislop; bidang warna penuh maks 10%; uji matang skor minimal 8 oleh desainer dan `ui-critic` (putusan POLOS). Kalibrasi `contoh/kalibrasi-hp.png` dan `kalibrasi-meja.png`: dua bidang dan gaya yang bertolak belakang, isi tiap pasang sama.
- **Ikon kit**: Phosphor (MIT) 1.512 ikon x 4 bobot, `ikon.js`. `papan.js` juga memeriksa ikon, placeholder, bobot, ukuran huruf, dan tepi kartu yang meleset.
- **`referensi.md` + `referensi.js`**: tiga peran (pola, rasa dari bidang lain, benda), satu dominan, saringan, tabel kunci dengan ukuran; `ui-designer` boleh memakai Refero MCP bila tersambung, tanpa itu mengambil layar asli dari halaman bantuan.
- **`ukuran.md`**: area terlihat nyata (1366x650, 360) menggantikan asumsi 1440x900; skala huruf menurut jarak mata; batas tinggi kepala/kartu fokus; `papan.js` memeriksa aksi utama di 1366x650 dan peluberan di 1920; audit ditambah 360 dan 1366.
- **Jakob's Law diperluas ke isi utama layar** (24 Des): sebuah opsi dengan alat baca buatan sendiri di layar persetujuan lolos karena ujinya hanya memeriksa menu, tombol, dan status; pemilik menilainya membingungkan. Sekarang layar kerja wajib memakai bentuk yang sudah biasa, maks 4 hal dibaca per keputusan, layar memutuskan dipisah dari layar melihat (visual statistik dipindah, bukan dibuang), ada uji "tutup cirinya", dan mudah dipakai menang atas khas. Nama dengan domain yang sudah dipakai diganti sebelum diajukan.
- **Jakob's Law** jadi penyeimbang identitas: tabel "Yang sudah dikenal" di UX.md dan DESIGN.md, daftar yang wajib ikut kebiasaan vs boleh khas, uji "pakai tanpa diajari", dan putusan AKRAB/ASING dari `ui-critic` sebelum pemilik memilih.
- **Hi-fi** boleh lepas dari kerangka lo-fi asal isi, field, dan aksi sama.
- **Detailing** (24 Des): `matang.md` bagian 7-9 diganti dua belas aturan D1-D12 yang tidak memuat gaya (data kosong, penekanan, pengulangan, umpan balik, urungkan, isi ekstrem, kelurusan, konsep). Dijalankan sekali setelah arah dipilih. Aturan gaya bawaan (bayangan 1-2 px, radius, 85-90% netral) dihapus: gaya permukaan milik konsep. Dasar: heuristik Nielsen, Impeccable `polish`, Web Interface Guidelines (Vercel); ditulis ulang.
- **Susunan H1-H6** (25 Des): sebuah beranda pemantauan menonjolkan angka yang normal, mengulang objek yang sama di empat bagian, dan memakai bentuk ciri di dua belas baris, tetapi lolos D1-D12 karena urutannya "sudah begitu di lo-fi". Sekarang susunan diputuskan sebelum menggambar; lo-fi mengunci field dan aksi, bukan urutan dan bobot; masalah mendahului angka sehat; ciri milik maksimal di satu bagian per layar kerja; kritikus menguji susunan paling dulu.
- **D5 dipertegas**: batas teks yang bisa dihitung per baris, angka, dan pemberitahuan, plus uji hapus oleh kritikus.
- **Kamus layar** (25 Des): istilah dan susunan diambil dari 3-5 produk sejenis (minimal 2 berbahasa sama) dan ditulis di `docs/referensi/KAMUS.md` sebelum layar disusun. Sebelumnya referensi hanya dibaca saat memilih arah, jadi teks layar berikutnya dikarang dari kepala.
- **Referensi jadi prinsip pertama** (25 Des): folder `referensi/` berisi 17 layar dari 11 produk nyata, daftar galeri, dan referensi tulisan. `ui-designer` dan `solo-ui` wajib melihat minimal 10 produk sebelum merancang; `ui-critic` memulai dengan uji sanding. Larangan memakai produk terbaik sebagai acuan utama dibatasi ke bahan arah, bukan patokan mutu.
- **Aturan diadu dengan 77 layar produk nyata** (25 Des, `referensi/ANALISIS.md`): dihapus atau diganti: ciri milik wajib bekerja di layar kerja, susunan layar kerja harus unik, layar biasa dinilai GENERIK, maksimal 5 kata per baris, judul berupa kabar, tombol berikon dan tombol di tiap baris, bobot huruf baku.
- **Prinsip bersumber** (25 Des, `referensi/PRINSIP.md`): `design-principles` ditulis ulang dari riset dan pedoman resmi; dihapus: 7±2, 60/30/10, Rams, irama kartu, fokus wajib 1,75x di semua layar; ditambah: form, tabel vs kartu, konfirmasi vs urungkan, WCAG 2.2; uji tutup logo dan putusan GENERIC tidak lagi berlaku untuk layar kerja.
- **Basis rasa** (26 Des, pilihan pemilik): Awwwards, CSS Design Awards, dan FWA untuk halaman depan, papan merek, dan momen; tata letak layar kerja tetap dari produk sungguhan. 22 halaman ditambahkan ke `daftar.tsv` (cara `juara`).
- **Aset jadi, bukan buatan AI** (26 Des, aturan pemilik): foto, ilustrasi, ikon, dan simbol logo harus karya yang sudah ada dan berlisensi jelas; `papan.js` menandai gambar besar tanpa `data-sumber`, `ui-critic` menambah uji aset.
- **Prompt pendek harus cukup** (26 Des): `ui-direction` membaca keadaan dan "Keputusan pemilik" di DESIGN.md, melanjutkan sendiri, dan mencatat ucapan pemilik; sebelumnya pemilik harus menulis ulang semuanya di tiap sesi.
- Belum diuji dengan agent di proyek nyata.

### Waterfall bertahap + gelombang paralel (pola GSD) + rem melar (24 Nov)
Dasar: backlog crew-control 112 -> 214 item (136 tambahan: 42 dikerjakan, 80 diparkir), `origin` hanya terisi 18/214, run terasa lambat dan saling tunggu. Pemilik memilih alur seperti SDLC waterfall dan arsitektur eksekusi GSD (agent dan skill tetap milik kit). Detail: `docs/RENCANA-ALUR-BERTAHAP.md`, `docs/PERBANDINGAN-GSD.md`.
- **backlog.js**: perintah `waves` (gelombang dari `needs` + `files`, maks `paralel.maks_agent`; item verifikasi, tanpa files, atau e2e berjalan sendiri), `melar` (alarm item tambahan per milestone > batas, keluar kode 3), `config` (`docs/kit.json`); field `files`; `origin` otomatis (`asli` saat rencana awal, `ditambah` sesudahnya), `perbaikan` wajib `--fix-of`; `add` item verifikasi baru di tengah jalan butuh `--disetujui-pemilik` atau `--park`. Paket item: aturan CHECKPOINT (konteks penuh), GAGAL + opsi pemulihan, TEMUAN.md, hanya ubah File paket.
- **Skill backlog**: aturan 2-4 ditulis ulang (fase Fondasi, Backend || UI, Frontend, Pengujian, Perbaikan; item per modul; verifikasi dikunci di Pengujian), aturan 11 rem melar, bagian kit.json, aturan menjalankan per gelombang (bukan "satu sesi satu batch").
- **Agent baru `pemeriksa-backlog`** (pola Plan Checker GSD): cakupan kriteria, item di luar PRD, fase, verifikasi, ukuran, files, konteks paket, melar; BLOCK/FLAG/PASS, maks 2 putaran.
- **`/fullstack-dev:run`** ditulis ulang: gelombang paralel dalam satu pesan, jalan sampai fase selesai, orkestrator ramping, CHECKPOINT -> agent segar, commit per gelombang oleh orkestrator (bukan `--crew`), alarm melar, `docs/SERAH-TERIMA.md` saat berhenti di tengah.
- **`start`**: backlog + pemeriksa-backlog, tabel fase/gelombang untuk persetujuan, `docs/kit.json` bawaan; build per fase.
- **qa**: verifikasi goal-backward + deteksi stub; kegagalan dilaporkan satu isu per baris untuk perbaikan paralel. **cyber**: OWASP ASVS (tingkat dan ambang blokir dari kit.json), temuan di bawah ambang ke TEMUAN.md; berbahasa Indonesia. **security-checklists**: bagian OWASP ASVS L1/L2. **architect**: be dan fe wajib mengimpor modul kontrak, typecheck mencakup keduanya.
- **Perintah baru `/fullstack-dev:quick`** (pola `/gsd-quick`): tugas 1-5 file tanpa backlog, `--paralel` untuk beberapa tugas lepas.
- **team.json**: `milestoneKinds` = Fondasi, Backend, UI, Frontend, Pengujian, Perbaikan; alur memuat `pemeriksa-backlog`. Tes crew-control `kit-fullstack-team` disesuaikan.
- **Worktree** (`backlog.js worktree buat|gabung|hapus|daftar`, `paralel.worktree: true` bawaan): tiap item paralel di `.wt/<id>` (branch `wt/<id>`), node_modules ditautkan (junction di Windows, tanpa install ulang), `.env*` disalin, `.wt/` lewat `.git/info/exclude`. `gabung`: commit di worktree, `merge --no-ff`, lepas tautan dulu baru hapus worktree (node_modules utama aman); konflik = kode 4, item diulang tanpa paralel. Tidak dipakai di `--crew` (dashboard yang commit) dan gelombang satu item. Diuji di Linux dan Windows (24 Nov: junction node_modules, dua gabung bersih, node_modules utama utuh). `backlog.js` juga membaca berkas UTF-16/BOM (PowerShell 5.1 `>`) dan mencari repo dari folder terdekat yang ada.
- **Run lintas fase** `/fullstack-dev:run --semua` (pola `/gsd-autonomous`): lanjut ke fase berikutnya tanpa `/clear`; mode interaktif berhenti sekali sebelum Pengujian dan Perbaikan; konteks orkestrator ~150K = SERAH-TERIMA lalu sesi baru. Perintah skrip `fase` (urutan dan fase berikutnya).
- **Profil model diterapkan skrip**: `packet`/`waves` mengisi model dari `profil_model` (hemat/seimbang/mutu) + `profil_model_override` per agent di kit.json; field `model` item tetap menang; `audit-akhir` selalu opus.
- **Audit prompt GSD (A-H, `docs/AUDIT-PROMPT-GSD.md`)**: (A) aturan penyimpangan 1-4 + batas 3 perbaikan + penjaga 5 panggilan baca + larangan substitusi paket di paket item; (B) field `verify` (perintah otomatis < 60 dtk) di item, paket, dan bukti run; (C) `validate` + pemeriksa-backlog: ambang file (> 10 peringatan, >= 15 pecah), be/fe tanpa verify, bahasa pengurangan lingkup; (D) qa: artefak tiga tingkat (VERIFIED/ORPHANED/STUB/MISSING), aliran data, key links, status gaps_found/human_needed/passed; (E) tingkat konteks orkestrator 30/50/70%; (F) run/start mengingatkan mematikan server MCP yang tidak dipakai (skema alat dibaca tiap giliran); (G) item `tracer` wajib di Fondasi; (H) self-check agent sebelum melapor. `PERLU-KEPUTUSAN` (aturan 4) diarahkan ke architect.
- **Peta kode (pola `/gsd-map-codebase`)**: agent baru `pemeta-kode` (fokus tech/arch/quality/concerns -> `docs/peta-kode/` STACK, INTEGRASI, ARSITEKTUR, STRUKTUR, KONVENSI, PENGUJIAN, MASALAH; tanpa membaca rahasia, setiap temuan ber-path) dan perintah `/fullstack-dev:peta-kode [--cepat] [--paths]` (4 agent paralel). `start` menjalankannya otomatis di proyek yang sudah punya kode; architect, backlog, dan pemeriksa-backlog membacanya; paket item menautkan dokumen yang relevan per agent (be, fe, ui-designer, qa, cyber); run menyarankan peta ulang `--paths` setelah fase yang mengubah banyak file.
- **Audit kedua GSD (execute-phase, gates, anti-pattern)**: orkestrator satu-satunya penulis status (paket tidak lagi menyuruh agent menjalankan `backlog.js start/done`), staging spesifik (bukan `git add -A`), gerbang typecheck + unit setelah gabung per gelombang, gagal karena limit dibedakan dari gagal item, `human_needed` menahan fase, pemeriksa-backlog maks 3 putaran dengan deteksi macet.
- **Dari uji kecil Dompet Kecil (24 Nov)**: (1) Backend dan UI benar-benar bersamaan: `fase` mengeluarkan `backend,ui`, `waves`/`melar`/`laporan` menerima daftar fase dipisah koma (uji: 5 gelombang gabungan). (2) Verifikasi baca-saja (review kode, keamanan, kritik UI) satu gelombang paralel; qa/e2e tetap sendiri (uji Pengujian 26 menit berurutan). (3) Temuan agent ditulis di laporan dengan awalan `TEMUAN:`, orkestrator yang menulis `docs/TEMUAN.md` (agent paralel tidak menulis berkas bersama). (4) Putusan pemeriksa-backlog dicatat per putaran di `docs/bukti/pemeriksa-backlog.md`. (5) Perintah `laporan`: metrik format STATE.md GSD (Velocity, By Phase: item, total, rata/item) + paralel efektif, tambahan, ulang; ditulis ke `docs/LAPORAN-RUN.md` tiap akhir fase. GSD dipakai sebagai patokan pengukuran.
- **Dari run crew-control Fase 3 (25 Nov)**: worktree + commit per gelombang terbukti (53 commit, semua gabung bersih, tanpa sisa `.wt`), verifikasi baca-saja paralel terbukti. Celah: item Fase 3 masuk backlog lama tanpa milestone (waterfall tidak berlaku) dan sinkron lo-fi berjalan bersamaan dengan layar UI (8 dari 15 item Perbaikan dari ui-critic). Diperbaiki: `validate` memperingatkan item todo tanpa milestone dan item desain/lo-fi yang bukan prasyarat ui-designer/fe; pemeriksa-backlog 8b/8c BLOCK; agent backlog membuat fase untuk pekerjaan baru di backlog lama dan menyarankan `peta-kode`.
- **Orkestrator lebih hemat (data crew-control Fase 3: orkestrator 38% token, cache read per item naik 0,80 -> 1,10 jt)**: perintah `backlog.js gelombang buka|tutup` menggantikan ~10 langkah per gelombang (waves, start, commit status, worktree buat, packet, gabung, verify per item, done, TEMUAN, gerbang, md, melar, commit) dengan dua panggilan; `verify` item dijalankan skrip setelah gabung (keluar 6 bila gagal). `run` ditulis ulang untuk memakainya; ambang konteks orkestrator 150K -> 100K. crew-control: id item dibaca dari path worktree `.wt/<id>/` bila prompt tidak memuat `ITEM <id>` (60% pemanggilan Fase 3 tanpa atribusi item).
- **FigCraft dibuka otomatis**: pembungkus MCP `scripts/figcraft-live.js` membuka FigCraft (`--control 47800`) bila port belum terbuka, menunggu siap, lalu menjalankan `figcraft-cli mcp --attach`. Skill `figcraft-desain` Cek live: agent membuka aplikasinya lewat PowerShell sendiri, pemilik cukup Reconnect.
- **ui-designer lebih ramping saat build**: `ux-writing` (14 KB) tidak lagi dimuat bawaan, hanya lewat Skill di langkah teks desain; item kode ui-designer (fase UI/Frontend/Perbaikan) memuat `ponytail` lite lewat paket. Cek transkrip crew-control Fase 3: ponytail termuat di 31 dari 51 transkrip agent (semua be/fe).
- **Paket item lewat berkas** (crew-control 28 Nov: `run --semua` berhenti untuk `/clear` tiap 1-3 gelombang karena konteks orkestrator penuh): `gelombang buka` menulis paket ke `.wt/paket/<id>.md` dan hanya mencetak satu baris per item (keluaran ~10 KB -> ~0,4 KB per gelombang 2 item); orkestrator mengirim prompt dua baris, agent membaca paketnya sendiri; `gelombang tutup` membersihkan berkas paket.
- Proyek yang backlog-nya masih irisan vertikal tetap bisa jalan (gelombang dihitung dari needs/files yang ada).
- Belum diuji di proyek nyata. Usulan uji: `07_Sandbox/uji-harness/ryama` (PRD Dompet Kecil dipangkas) dibanding data crew-control lama.

### Perapian kit 13 Nov (struktur, instruksi, kecepatan run)
- **Struktur**: flow-viewer keluar dari marketplace dan diarsipkan di `_arsip/flow-viewer` (bersama `.flow-viewer/` root dan `docs/DESIGN.md` Flow Viewer). `install-global.ps1|sh` memasang `crew-control` dan melepas `flow-viewer` lama. Yang sudah terpasang: `claude plugin uninstall flow-viewer@ryama-kit`.
- **Bahasa**: semua agent, command, dan skill lokal fullstack-dev ditulis dalam bahasa Indonesia (architect, qa, ui-critic, build, boilerplate, fe-only, prd-check, ui-only, playwright-review, security-checklists, description semua agent). Isi aturan tidak diubah; rujukan ke gerbang desain ikut diselaraskan (architect membaca LOFI.md, ui-only/build mengarah ke lofi + ui-direction).
- **ux** dipecah seperti ui-designer: 12 -> 9 KB; bagian dashboard, pemasaran, dan mode audit pindah ke skill `ux-ref`, dibaca hanya bila jenis layar itu ada di lingkup.
- **Kecepatan run** (sisa evaluasi 9 Nov):
  - Aturan macet di paket setiap item (backlog.js, bagian Hemat token): bukan batas giliran keras; ~15 giliran tanpa kemajuan -> tulis hipotesis, satu putaran lagi tanpa kemajuan -> berhenti dan lapor `MACET:`. `run` mencatatnya sebagai `fail` dan membawa isi MACET ke paket saat `retry`.
  - `run` langkah 2b: sampai 3 item `usaha=s` dengan agent dan model yang sama, saling lepas, bukan verifikasi/e2e, dikirim dalam satu pemanggilan agent. Agent (yang menerima paket) mengerjakan berurutan dan melaporkan bukti per item.
- Sengaja belum: solo tidak ikut gerbang desain (keputusan pemilik: hanya fullstack); agent deploy/CI.

### Dua gerbang desain di FigCraft: lo-fi lalu hi-fi, baru kode (fullstack-dev, ui-designer-kit)
Dasar: pemilik 11-12 Nov: arah desain disetujui tetapi layar sisanya dirancang di tengah build, jadi fe/be revisi berulang. Isi/alur (yang memengaruhi be dan fe) belum pernah dikunci sebelum kode.
- Skill baru `figcraft-desain`: FigCraft (storytold/figcraft, alpha) lewat MCP `figcraft-live` (attach, layar bergerak) atau `figcraft` (headless); tool, hemat token (`list_commands` selalu ber-filter), nama file/frame/ekspor, aturan lo-fi dan hi-fi, selalu berurutan. Butuh install-global dijalankan ulang + `claude mcp add` per komputer.
- Perintah baru `/fullstack-dev:lofi` (gerbang 1): lo-fi SEMUA layar (abu-abu, isi, field, aksi, alur, state), `docs/desain/LOFI.md` Approved. Bisa dibuka ulang per layar.
- `ui-direction` (gerbang 2): syarat LOFI.md Approved; 3 arah dibangun BERURUTAN di FigCraft di atas lo-fi (bukan HTML paralel); arah terpilih dilengkapi page Komponen + layar kunci per jenis; disimpan sebagai `docs/desain/hifi.figcraft`. Proyek lama tanpa `docs/desain/` tetap memakai alur HTML.
- `start`: tahap 2b lo-fi; arsitektur dan backlog hanya setelah dua gerbang; architect menerima LOFI.md sebagai masukan kontrak data.
- `ui-designer`: mode `lofi` dan `lengkapi arah`; `bangun arah X` di FigCraft; tool MCP FigCraft; saat build tidak merancang ulang, kebutuhan ubah dilaporkan `PERLU-GERBANG 1|2`.
- `run`: item `PERLU-GERBANG` = `fail` dengan alasan, tidak ditambal agent lain. `backlog`: Susun awal butuh dua gerbang, tanpa item perancangan, paket layar membawa ekspor lo-fi/hi-fi; permintaan ubah isi/alur = item keputusan buka ulang gerbang 1.
- `ui-critic`: menilai desain FigCraft dari ekspor PNG; layar aplikasi dibandingkan dengan desain yang disetujui (`LOFI-DRIFT`, `HIFI-DRIFT`).
- Template DESIGN.md: rujukan file desain dan baris Motion per gerakan (FigCraft tidak punya timeline/easing; spesifikasi ditulis, kode yang mewujudkan).
- Uji pertama 12 Nov (portofolio Tuan V): lo-fi ~14 menit, konsep-3 ~5 menit, arah A ~11 menit (Home penuh 7.000 px + gambar). Pemilik: masih ada pola slop, lambat, live melompat per bagian. Perbaikan:
  - lo-fi memuat `antislop-ui` + `antislop-layoutmobile` + skill per jenis (`dashboard-design`, `cro`) dan memakai checklist struktur; `bangun arah X` memuat `antislop` core + `antislop-ui` + `design-taste-frontend` (pencegah slop penuh dari lo-fi sampai hi-fi).
  - Tahap pilih arah hanya atas lipatan + dua bagian pembeda; halaman penuh di `lengkapi arah`.
  - FigCraft: kerangka semua bagian dulu (kotak berlabel), lalu isi per bagian, supaya progres terlihat di mode live.
  - `/fullstack-dev:lofi` memanggil ui-designer dengan `model: sonnet`.
  - Hook baru `log-skill.js` (PostToolUse Skill): setiap skill yang dimuat lewat tool Skill dicatat di `.claude/agent-log.txt` proyek beserta agent-nya.
- `ui-designer` dipecah: inti di agent (26,5 -> 17,5 KB); mode desain, jenis layar, layar di aplikasi, dan template DESIGN.md pindah ke skill `ui-designer-ref` yang dibaca per file sesuai tugas.

### Run lebih cepat: tunggu, e2e, dan paralel (fullstack-dev, backlog, crew-control)
Dasar: run 9 Nov 11.49 crew-control (6 item kecil, 88 menit). `fx-selidiki-flaky-laju` 57 menit/65 giliran, ~45 menit menunggu belasan e2e penuh dengan `until`/`sleep` dan bentrok proses/port dengan agent fe paralel. Detail: `docs/EVALUASI-KIT.md` (Evaluasi 9 Nov).
- backlog.js (aturan "Hemat token" di tiap paket): dilarang menunggu dengan polling; perintah lama sekali jalan (atau di latar + notifikasi); saat menyelidiki/memperbaiki hanya tes terkait, suite penuh untuk bukti akhir.
- run: dua item yang sama-sama menjalankan e2e/server uji tidak diparalelkan.
- be, fe: `diagnosing-bugs` juga untuk item selidiki/investigasi/flaky.
- crew-control: `E2E_NO_BUILD=1` melewati build di webServer Playwright; ARCHITECTURE bagian 12 menulis perintah e2e dan cara putaran berulang.
- Sengaja belum: batas giliran/checkpoint "tanpa kemajuan" dan penggabungan item kecil (diukur dulu di Fase 2 crew-control).

### Plugin baru: solo (agent ahli per peran)
- `solo-prd`, `solo-ux`, `solo-architect`, `solo-ui`, `solo-ui-critic`, `solo-fe`, `solo-be`, `solo-qa`, `solo-cyber`: tiap agent = satu ahli, dipanggil manual dengan input apa pun. Membaca folder sendiri (proyek, medium, tahap), menentukan jenis pekerjaan sendiri (jawab, dari nol, lanjutkan, poles, rombak, audit), lalu langsung kerja, memberi penilaian jujur dengan opsi, atau bertanya "mau diapain" dengan rekomendasi. Tidak terbatas pada web (mobile, desktop, grafis, CLI, ML, IoT). Tanpa orkestrator, backlog, atau tahap; dokumen alur dipakai bila ada. Skill per peran dibundel di `skills:`, yang besar dimuat sendiri. Cara kerja bersama di skill lokal `solo-mode`.
- `solo-ui` mencakup poles, rombak, arah baru (Tahap A: layar inti dulu, lalu pemilik menilai arah), dan penilaian; identitas yang sudah dipakai tidak diganti tanpa persetujuan.
- Agent `fullstack-dev` tidak berubah. `backlog` tidak dibuat versi solo.
- scripts-validate: skill lokal plugin lain di kit dianggap ada (solo memakai `security-checklists` dan `playwright-review` dari fullstack-dev).

### Agent ux per jenis layar + skill luar untuk landing dan dashboard (fullstack-dev)
Dasar: TOconnect 3 Nov: landing tidak meyakinkan dan dashboard operator/admin klien penuh tabel. Agent `ux` hanya menghitung langkah; audit UX v1.5 tidak membuka satu pun referensi ux-designer. Detail: `docs/TEMUAN-2026-11-03-landing-dashboard.md`.
- Skill baru dari GitHub (MIT, isi tanpa ubahan, `description` diganti, evals/ tidak disalin): `product-marketing`, `cro`, `copywriting` (coreyhaines31/marketingskills 88c79f6), `dashboard-design` (abdiraimov-otabek/dashboard-design-skill b813324). Skill baru butuh install-global dijalankan ulang.
- Agent `ux` ditulis ulang sebagai router: tiap layar digolongkan (layar tugas / dashboard / pemasaran), skill dan referensi ux-designer WAJIB per jenis, ukuran per jenis (langkah; pertanyaan + 3-6 angka + aturan masalah + aksi; paham dalam 5 detik + bukti jujur). Mode audit memakai lensa per jenis. UX.md punya bagian Penggolongan, Dashboard, Pemasaran. Laporan wajib mencantumkan skill/referensi yang dimuat.
- Dipertimbangkan, tidak dipakai: `kpi-dashboard-design` (wshobson/agents; dashboard bisnis SaaS + SQL, tidak cocok untuk panel admin), ui-ux-pro-max (katalog gaya, bertabrakan dengan prinsip ui-designer).
- Lanjutan (3 Nov malam, sisi ux): agent `prd` memegang konteks bisnis (tool Skill; `product-marketing` interaktif lewat AskUserQuestion; wawancara area 9 pemasaran dan 10 dashboard; tabel Layar punya kolom Jenis; template 6b Konteks bisnis). `prd-review` temuan 10 (pemasaran tanpa konteks bisnis = Tinggi) dan 11 (dashboard tanpa pertanyaan per peran = Sedang). `ux` memakai kolom Jenis dan konteks dari prd tanpa menimpa jawaban pemilik, dan menulis "Usulan perubahan PRD" bila batasan PRD merugikan tujuan layar.

- Penyesuaian setelah uji prd-check Flow Viewer (3 Nov 21.00): temuan 11 dan area 10 per layar/panel data, bukan per peran (audit tidak menangkap panel Backlog yang hanya "persen, grup, item perlu keputusan"); tabel Layar tanpa kolom Jenis = Rendah.

- ux: UX.md yang sudah ada diperbarui per bagian, nomor bagian lama dipertahankan (uji Flow Viewer: tulis ulang utuh membuat rujukan TASKS/backlog/DESIGN usang).

- run: bila `docs/backlog.json` tidak ada di folder sesi tetapi ada di subfolder (mis. `plugins/flow-viewer`), sebut path itu dan minta sesi dibuka di sana, bukan menyarankan menulis PRD dari awal (uji 4 Nov: sesi di root kit).

- backlog: nilai `urgent` (diurutkan sebelum verifikasi dan irisan yang sudah dimulai). Dasar: uji Flow Viewer 4 Nov, pemilik minta bug keamanan dan tombol Laporan paling awal, agent backlog memberi `high`, tetapi `run` mengambil 4 item irisan server yang sudah dimulai lebih dulu.

- qa: uji regresi bug wajib meniru cara bug terjadi (klik nyata di posisi elemen, elementFromPoint untuk tumpang tindih; force/dispatchEvent/handler langsung tidak sah), uji balik = kembalikan perbaikan yang sebenarnya, lingkungan tidak stabil diperbaiki atau dilaporkan, bukan tesnya dilemahkan. Dasar: uji R1 Flow Viewer memakai dispatchEvent sehingga bug tumpang tindih tidak bisa tertangkap.
- backlog/run: catatan "Terbuka"/"belum diuji" di laporan agent dijadikan item diparkir oleh orkestrator (bukan hilang di evidence); `urgent` disebut di aturan verifikasi.

### UI per jenis layar (ui-designer-kit, fullstack-dev)
- ui-designer: prinsip konsistensi hanya untuk identitas (konsep, token, nada); dial dan komposisi per jenis layar. Bagian baru "Jenis layar": dashboard memakai `dashboard-design` (bentuk per angka, hierarki, komponen, QA total/kalimat/salience; tabel penuh sebagai isi pertama = gagal), pemasaran memakai `.agents/product-marketing.md` + `copywriting` (fokus = janji nilai atau produk, elemen wajib PRD harus menunjukkan produk, bukti produk asli, isi `[NEED]` tidak tampil). Pola antislop dilarang sebagai bawaan, bukan bila menjawab pertanyaan layar (ditulis di rancangan). Layar pertama sebuah jenis selalu jalur penuh. DESIGN.md lama dilengkapi tabel dial per jenis. `konsep-3` menulis wujud arah di tiap jenis layar.
- Template DESIGN.md: "Dial per jenis area" (tugas / dashboard / pemasaran) menggantikan satu "Dial taste"; rancangan layar mencantumkan jenis.
- ui-direction: langkah 0 jenis layar; tidak menanyakan "layar kunci mana"; layar kunci (a)-(d) per jenis; arah terpilih dilengkapi dan dinilai di setiap jenis sebelum dikunci; jawaban pemilik tidak dipersempit (biaya disebut, lalu dikerjakan). start.md dan README diselaraskan.
- backlog aturan 6: item ux/ui-designer/ui-critic untuk dashboard atau pemasaran wajib memuat konteks jenis layar (UX.md Penggolongan + Dashboard/Pemasaran, DESIGN.md dial per jenis, product-marketing); ui-designer dan ui-critic boleh membacanya walau tidak tercantum di paket.
- ui-critic: membaca UX.md (Penggolongan, Dashboard, Pemasaran) dan product-marketing; uji per jenis (5 detik + `cro` untuk pemasaran, first-glance + Critique `dashboard-design` untuk dashboard); temuan UX-GAP; putusan baru GOAL. Sekaligus pemeriksa mandiri isi UX.

### Hemat token (fullstack-dev, ui-designer-kit)
Dasar: run TryoutHub (29-30 Okt): 166 juta token mentah untuk 33/147 item, limit tercapai dua kali. 94% dari empat agent opus: be 31% (621 giliran), ui-designer 28% (59 gambar, konteks 189k), orkestrator 26% (satu sesi untuk 6 batch, konteks 254k), architect 9% (5 putaran sinkron ulang).
- run: item `running` dari sesi yang berhenti di tengah dicek dulu di awal run (bukti lengkap → done, kalau tidak → retry dan lanjut dari working tree). Dulu item itu tertahan selamanya karena `next` hanya mengambil item siap.
- Orkestrator: satu sesi = satu batch. `run` berakhir dengan laporan maks 15 baris, satu pertanyaan commit lokal, lalu `/clear` + `/fullstack-dev:run`. Hook session-start ikut mengingatkan. Bukti dicek dengan output pendek (`ls`, tes paket `| tail`), bukan suite penuh atau screenshot.
- backlog.js: field `model` per item (validasi opus/sonnet/haiku), tampil di paket (`model=` + instruksi parameter Agent), `ready`, dan BACKLOG.md. Perintah baru `set <id,...> --model|--size` untuk item yang belum jalan. Paket item non-keputusan membawa aturan "Hemat token" (perintah digabung dan dipotong, baca per bagian, laporan maks 15 baris).
- be: bawaan sonnet; opus lewat `model` item untuk logika sulit. TDD per seam (tes satu seam sekaligus, lalu implementasi), bukan satu tes satu implementasi.
- ui-designer: `model: sonnet` untuk porting mockup Approved, perbaikan kritikus, dan jalur cepat; screenshot dibaca paling akhir, perbaikan non-layout dibuktikan dengan angka audit.
- agent backlog: mode "Atur model" untuk backlog lama.
- prd-review: temuan baru untuk format data masuk/keluar (file contoh asli wajib, tanpa itu = Tinggi) dan batas angka.

### Konteks awal dan giliran (fullstack-dev, ui-designer-kit)
Dasar: 10 batch 31 Okt-1 Nov: 2,7 jt token mentah/item, opus 24%. ui-designer mulai di 77k (ui-critic 30k), orkestrator 78k, qa rata-rata 48 giliran, satu item be `l` 12,7 jt (konteks 28k -> 336k).
- ui-designer: daftar `tools:` (Read, Write, Edit, Glob, Grep, Bash, Skill, WebFetch). Tanpa daftar itu agent mewarisi definisi semua tool MCP.
- ui-designer-kit: Playwright MCP dinonaktifkan (`.mcp.json` -> `.mcp.json.disabled`); tidak dipakai agent, perintah, atau skill mana pun (audit memakai skrip Node, qa memakai Playwright test), tetapi definisi tool-nya dimuat di setiap sesi. Kembalikan nama file bila dibutuhkan.
- qa: anggaran token: satu perintah lingkungan dari "Run locally", tulis semua tes item dulu, jalankan sekali dengan reporter ringkas, perbaiki kegagalan sekaligus, maksimal 2 kali ulang, detail dari output/trace.
- backlog: item `l` untuk be/fe/qa dipecah per seam (aturan 3); `validate` memperingatkan item yang belum dipecah; mode "Atur model" agent backlog ikut memecahnya.

### Model sesuai berat kerjaan, ui-designer lebih ramping (fullstack-dev, ui-designer-kit)
Dasar: tiga batch pertama dengan kit hemat (30 Okt sore): token mentah per item turun dari 5,0 jt ke ~2,2 jt, tetapi 90% masih opus: ui-designer 54% (tiap pemanggilan mulai di ~89k; perkiraan ~56k dari dua skill luar yang dimuat di awal), orkestrator 30%.
- Prinsip: opus untuk keputusan sulit dan penilaian kualitas; sonnet untuk pekerjaan yang mengikuti pola/kontrak yang ada, selalu dengan pemeriksa (tes atau ui-critic opus). Tabel per agent/pekerjaan di skill backlog (aturan 7); agent backlog mengisinya otomatis.
- `/fullstack-dev:run` berjalan di sonnet (frontmatter `model: sonnet`). Orkestrator tidak menulis kode.
- ui-designer: `design-taste-frontend` dan `web-design-guidelines` tidak lagi dimuat di awal; dimuat lewat Skill di langkah 4 (bangun) dan 5c (audit). Jalur cepat/perbaikan tidak memuat taste.
- `docs/KOMPONEN.md`: indeks komponen tampilan (satu baris per komponen) dibaca ui-designer dan fe sebagai ganti membuka semua file komponen.
- Layar baru yang besar dipecah dua item: `Bagian: bangun` lalu `<id>-audit` (`Bagian: audit`, konteks bersih). Item yang bergantung pindah ke item audit. Aturan 8 skill backlog.
- backlog.js: urutan `ready`/`next` = item verifikasi (qa, sec, review, review-kode, audit-akhir) dulu, lalu irisan yang sudah dimulai, lalu nilai. `ready` menampilkan jenis item. `run` wajib memuat minimal satu item verifikasi per batch bila ada yang siap, dan melaporkan item fe/be yang menahan QA. Dasar: setelah 48 item, QA 0/15 dan fe 4/24 karena item bernilai tinggi dari irisan baru selalu didahulukan.

### Log token untuk AI (flow-viewer)
- `server/tokens.js` (baru): analisis transkrip per pemanggilan agent: ID item backlog (dari `ITEM <id>` di prompt), model, giliran, konteks awal/puncak/akhir, token per model, output tool terbesar yang masuk konteks (perkiraan karakter/4, gambar ~1.600), cache yang ditulis ulang (>= 20k dan >= 60% konteks giliran itu; biasanya setelah sesi menganggur), laporan subagent yang masuk ke orkestrator, dan pesan limit.
- Tiap agent menyimpan `invocations` (satu baris per pemanggilan); sesi utama menyimpan `main.tokens`. Token sesi utama sekarang dihitung sejak run mulai (dulu satu sesi yang melewati beberapa run dihitung penuh di tiap run).
- Waktu sesi utama aktif dicatat (`mainSegs`) untuk memisahkan kerja, menunggu pemilik, dan limit.
- `server/token-report.js` (baru) + `GET /report/tokens.md|.json?project=`: laporan per proyek lintas run (per run, per agent, pemanggilan termahal per item, orkestrator, output tool terbesar, waktu kerja/nunggu/limit, setara per item). Salinannya ditulis ke `<proyek>/.flow-viewer/laporan-token.md` (folder meng-ignore dirinya sendiri), diperbarui maksimal tiap menit saat sesi utama berhenti.
- `POST /history/rescan?id=`: analisis ulang run lama dari `events.jsonl` (path transkrip dan id agent dalam rentang waktu run). Tombol "Analisis" dan "Laporan" di tiap baris Riwayat; tab "Pemanggilan" di panel agent.
- Perbaikan: `server.js` membaca `skills:`/`tools:` berbentuk daftar YAML bertingkat (dulu kosong untuk be, qa, cyber). Modul `agents.js` sudah benar, tetapi server memakai pembacanya sendiri.
- Perbaikan: token dobel. Event dari satu subagent membawa `agent_transcript_path` miliknya; dulu path itu dipakai untuk semua id agent sejenis, sehingga dua-tiga pemanggilan terbaca sebagai file yang sama (run 30 Okt 16.08 tercatat 23 jt, aslinya ~12 jt). Kini path itu hanya untuk id pengirim, dan file yang sama dihitung sekali. Analisis ulang menghitung ulang total agent dan run.
- Perbaikan: pemanggilan agent yang masih berjalan saat run berikutnya mulai terekam di dua run. Laporan proyek menghitungnya sekali (run tempat ia mulai); analisis ulang dan hook tidak lagi memasukkannya ke run berikutnya.
- Perbaikan: laporan agent latar dihitung dari pesan notifikasi (`task-notification`), bukan dari tanda mulai Agent (dulu selalu 1.092 karakter).
- Riwayat: "Buka" menampilkan kanvas dulu (panel tidak menutupinya); baris run yang sedang berjalan bertombol "Lihat live".
- Tes: `test/unit/tokens.test.js` (6 kasus); tes agents menyesuaikan be = sonnet.

### Riwayat run dibuka penuh lagi
- Tombol "Buka" di Riwayat memuat run lama ke kanvas dan semua panel (Chat, Backlog, File, Skill, Token, Agent, Log), seperti mode "Lihat" di 1.7.1. Bar "Melihat riwayat · hanya baca" berisi tombol Ringkasan dan Kembali ke live; Esc juga kembali ke live. Dulu v2 hanya membuka modal ringkasan.
- Server menyimpan detail per agent ke snapshot riwayat (tugas, hasil, 200 aktivitas terakhir, file). Run yang tersimpan sebelum perubahan ini hanya punya beberapa aktivitas terakhir per agent.
- Durasi run yang tidak ditutup dihitung sampai update terakhir, bukan sampai sekarang (dulu ringkasan menulis 21j 55m untuk run 17j 11m).

## 1.10.0 - 2026-10-29 (ui-designer-kit, fullstack-dev)

Persiapan masuk tahap build. Dasar: cross-check; bagian build (architect, backlog, be, fe, qa, cyber) belum pernah dijalankan di proyek mana pun.

### Jembatan mockup -> aplikasi
- ui-designer: bagian baru "Layar di aplikasi". Setelah boilerplate ada, layar dibangun sebagai komponen tampilan di framework aplikasi (porting mockup Approved = jalur cepat), token diimpor sekali, data lewat props, fixture untuk state kosong/memuat/galat, audit di halaman preview. Laporan menambah tabel "Kontrak komponen".
- fe: menyambung data, state, routing ke komponen itu tanpa mengubah markup/kelas/gaya; perubahan visual jadi item ui-designer.
- backlog: urutan dalam irisan = be + ui-designer (paralel) -> fe -> ui-critic -> qa.
- build `fe-only`: urutan ui-designer dulu, lalu fe.

### Kontrak dan lingkungan
- architect: modul kontrak bersama (zod per endpoint untuk TypeScript, `openapi.yaml` untuk lainnya), letak folder komponen tampilan vs container, bagian "Run locally" (tool, env var, migrate + seed, dev server, tes), dan "Deploy" ringkas.
- be: validasi dengan modul kontrak; perintah run lokal dan seed data realistis tetap jalan.
- fe: tipe diimpor dari modul kontrak.

### qa
- Model haiku -> sonnet.
- playwright-review ditulis ulang: locator berbasis peran/label, assertion web-first tanpa sleep, data tes mandiri + reset DB, storageState untuk login, webServer dari "Run locally", bukti galat utuh, flaky = gagal.
- App dijalankan dengan perintah "Run locally".

### Hook
- post-edit: pengingat UI hanya untuk sesi utama dan sekali per sesi; pengingat keamanan sekali per file dan tidak untuk cyber. Dulu muncul di setiap edit, termasuk di agent fe/ui-designer.
- session-start: PRD dibaca dari `docs/PROJECT.md` (tidak dikunci `docs/PRD.md`); di folder yang bukan proyek kit hanya satu baris.
- `boilerplate` dan `ui-only`: PRD dicari lewat project-context.

Cadangan file 1.9.2: `D:\01_Workspace\_diag\backup-1.9.2\`.

## 1.9.2 - 2026-10-29 (skills)

- Description dipersempit pada antislop, antislop-ui, antislop-layoutmobile, ponytail, ux-designer, ux-writing, diagnosing-bugs: menyebut agent pemakainya dan bahwa sesi utama/orkestrator mendelegasikan, bukan memuat sendiri. Mencegah orkestrator terpicu otomatis memuat skill desain lalu ikut mendesain. Isi skill tidak diubah; dicatat di SOURCE.txt masing-masing.
- ux-writing-id: description dibungkus tanda kutip. Teks "(bahasa Inggris: ux-writing-en)" membuat frontmatter tidak valid YAML, sehingga skill ini berisiko gagal terbaca.

## 1.9.1 - 2026-10-29 (ui-designer-kit, fullstack-dev)

Dasar: cross-check skill terhadap agent dan repo sumber (tanpa uji jalan). Masalah utama: agent fullstack tidak punya tool `Skill` sehingga instruksi "muat skill X" tidak bisa dijalankan; jalur cepat ui-designer memuat antislop-ui tanpa core padahal Delivery Gate ada di core.

### Skill baru
- `antislop-layoutmobile` (anti-slop 5ca57fe): rancangan mobile 375 di langkah 2, checklist di langkah 5.
- `diagnosing-bugs` (mattpocock 59db609): be dan fe untuk item bug, retry, atau tes gagal tanpa sebab jelas.

### ui-designer
- Langkah 2 memuat antislop + antislop-ui + antislop-layoutmobile; rancangan layar wajib menulis apa yang berubah di 375.
- Jalur cepat dan `bangun arah X`: antislop-ui tanpa core memakai "UI Skill Checklist" sebagai gate (dulu meminta Delivery Gate yang tidak dimuat).

### fullstack-dev
- Tool `Skill` ditambahkan ke be, fe, qa, cyber, ux.
- architect: preload `security-checklists` untuk threat model.
- cyber: ponytail-review/audit tidak lagi di-preload; dimuat lewat Skill hanya di item `review-kode`/`audit-akhir`. Audit akhir mendaftar komentar `shortcut:`.
- ux: tidak lagi memuat ux-writing-id DAN -en; satu tambahan bahasa lewat Skill.
- fe: tdd lewat Skill untuk logika non-trivial; diagnosing-bugs untuk bug.
- qa: PRD dicari lewat project-context (tidak lagi dikunci `docs/PRD.md`), membaca `tdd/tests.md`, kutip galat utuh.
- backlog: mode sinkron mengumpulkan komentar `shortcut:` jadi item atau catatan audit-akhir (pengganti ponytail-debt).

### project-context
- Bagian 6: mode ringkas (caveman) tidak berlaku untuk dokumen `docs/`, laporan ke pemilik, teks UI, dan bukti.

Pasang ulang skill baru: jalankan lagi `install-global.ps1` (junction per folder; skill lama dilewati).
Cadangan file 1.9.0: `D:\01_Workspace\_diag\backup-1.9.0\`.

## 1.9.0 - 2026-10-28 (ui-designer-kit, fullstack-dev)

Dasar: dua uji landing page dengan 1.8.0. Token turun jauh (desainer 691k dan 7m40s, dari 5,71M dan 57m), tetapi hasilnya masih template. Log Flow Viewer menunjukkan akar masalahnya: orkestrator (sesi utama) menulis ulang permintaan pemilik menjadi brief yang sudah menentukan gaya ("matahari besar", "A serif krem, B grid dingin") dan menyuruh "tanpa dokumen tambahan". Desainer menuruti tugas itu dan melewati langkah Arah/Rancang, sehingga antislop tidak pernah dimuat dan tidak ada rancangan yang bisa dinilai kritikus. Kerangka section juga sudah dikunci di UX ("3 langkah", "6 butir").

### Orkestrator = kurir
- Hook SessionStart, `start`, `build`, `run`, `ui-direction`: ke ui-designer/ux/ui-critic hanya dikirim kata-kata pemilik apa adanya, path dokumen, dan lingkup. Dilarang menulis keputusan visual atau menyuruh melewati langkah/dokumen agent.

### ui-direction dua tahap
- Satu `ui-designer` (mode `konsep-3`) menulis tiga arah sebagai teks (`docs/mockups/arah-X/DESIGN.md` + `tokens.css`); ia yang menentukan perbedaannya, dan tiap arah menjawab SEMUA kesan pemilik.
- Tiga `ui-designer` paralel membangun masing-masing dari DESIGN.md arahnya, tanpa catatan gaya dari orkestrator.

### ui-designer
- Langkah Arah, Rancang, dan Cek tidak bisa digugurkan isi tugas; "tanpa dokumen/cepat" = ringkas, bukan dilewati. Arahan visual orkestrator = masukan.
- DESIGN.md + token selalu di folder kerja (mockup arah, sub-proyek seperti `docs/landing/`, atau `docs/`).
- Daftar bagian PRD/UX = daftar isi, bukan tata letak; desainer boleh menggabung, memecah, mengurutkan ulang, dan memilih bentuk. Rancangan per bagian wajib menyebut bukti visual; bagian teks-saja atau kartu seragam harus beralasan; konsep terlihat di lebih dari hero dan penutup.
- Bila Playwright tidak ditemukan: laporkan perintah pasang, jangan berburu di Temp/cache.

### ux
- Menentukan isi, urutan argumen, alur, dan state; bentuk visual (kartu, angka 1-2-3, grid) milik ui-designer.

### ui-critic
- Gerbang NO-PLAN: layar tanpa konsep atau rancangan tidak bisa lulus. Daftar bagian yang mengikuti PRD/UX satu-satu dengan bentuk seragam = GENERIC kecuali beralasan. Tidak mengambil screenshot sendiri.

### Audit ui-craft
- Playwright dipasang sekali di `skills/ui-craft` (`package.json`, install-global). Skrip mencetak perintah pasang yang tepat dan melarang pencarian di folder lain.

Cadangan file 1.8.0: `D:\01_Workspace\_diag\backup-1.8.0\`.

## 1.8.0 - 2026-10-27 (ui-designer-kit, fullstack-dev)

Masalah: lama walau hanya satu layar, boros token, hasil tidak konsisten dan sering norak. Penyebab yang ditemukan: arah visual diambil dari katalog gaya merek (bukan dari tugas pengguna), prinsip desain dimuat tapi tidak pernah dipakai di langkah mana pun, dan agent bekerja lewat ratusan giliran kecil (edit, screenshot, audit, ulang) yang masing-masing membaca ulang seluruh konteks.

### ui-designer
- `model: opus` dikunci.
- Alur baru: **arah** (kesan 3 kata pemilik + konsep 1 kalimat; referensi diambil prinsipnya, library hanya untuk token sesudah konsep, tidak lagi menyalin DESIGN.md merek) -> **rancang** (titik fokus, urutan baca, blok, yang sengaja tidak ada; ditulis sebelum kode) -> **token** di `docs/design-tokens.css` -> **bangun sekali** -> **cek sekali** (satu perintah audit + screenshot, cocokkan dengan rancangan, Delivery Gate antislop) -> **satu batch perbaikan**, maks 2 putaran.
- **Jalur cepat**: DESIGN.md Approved + edit tanpa ubah tata letak -> baca DESIGN.md, token, dan file layar saja; 1 audit, 1 putaran, tanpa kritikus.
- antislop dan antislop-ui tetap dipakai, dimuat di langkah rancang (mencegah, bukan menyaring).
- `ux-writing-id` dan `ux-writing-en` tidak lagi dimuat berdua; yang sesuai bahasa UI dipanggil saat menulis teks.
- Template DESIGN.md: bagian Status, Kesan, Konsep, Referensi (prinsip diambil/tidak), Rancangan layar, Istilah & nada, Pelanggaran disengaja.

### ui-critic
- Menilai hasil terhadap **konsep dan rancangan layar** (uji sipit mata, satu fokus, tutup logo), bukan hanya kecocokan token. Wajib 3 perbedaan konkret vs referensi pemilik bila ada.
- Memakai ulang `audit.json` desainer; skill dikurangi ke design-principles + ux-writing (bahasa yang sesuai via Skill), supaya sudut pandangnya beda dari desainer.
- Keluaran satu batch perbaikan; verdict PASS | FIX | GENERIC | DIRECTION. Hanya dipanggil untuk layar baru atau perubahan tata letak.

### Audit ui-craft (skill, berlaku lewat junction)
- `--tokens docs/design-tokens.css`: warna, radius, ukuran huruf, dan font di luar token jadi temuan; VERDICT GAGAL bila ada.
- Hitungan baru: keluarga huruf (maks 2), kelompok warna jenuh, grup kartu identik, dua kandidat fokus yang bersaing, luas blok warna jenuh di layar pertama.
- SKILL.md menegaskan: audit = perintilan; lulus audit tidak berarti desain bagus.

### fe
- Token dibaca dari `docs/design-tokens.css` (file yang sama dengan audit), bukan file token bebas.

### architect, qa
- architect tidak lagi menulis TASKS.md bila proyek memakai backlog (dulu dobel dengan `backlog.json`).
- qa memakai lebar mobile 375 seperti ui-designer (dulu 390).

### Orkestrasi
- `ui-direction`: 3 konsep pada **1 layar kunci desktop** (dulu 3 arah x 2 layar x 2 lebar + kritikus pada ketiganya); layar kedua, mobile, dan kritikus hanya untuk arah terpilih.
- `build`, `run`, `fe-only`, `start`, skill `backlog`: ui-critic per kelompok layar baru/ubah tata letak, perbaikan sebagai satu item batch.

Cadangan file 1.7.1: `D:\01_Workspace\_diag\backup-1.7.1\`.
