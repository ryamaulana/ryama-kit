2026-11-25 | rw01-api-riwayat | test/store.test.ts "kode store tidak berisi DELETE/prune" dan test/arsip-lengkap.test.ts DK02-6 gagal karena deleteRun (queries3.ts) dituntut F12; perlu pengecualian di kedua tes | sedang
2026-11-25 | rw01-api-riwayat | ARCHITECTURE.md 6.2 perlu update baris GET /api/runs (400) dan /api/compare (RunStats) | rendah
2026-11-25 | rw01-api-riwayat | konsumen web lama GET /api/runs belum diperiksa terhadap field tambahan | rendah
2026-11-25 | ui-varian-proyek | strip HP sesi desktop berurut '1 butuh kamu · 2 jalan' (kriteria: '2 jalan · 1 butuh kamu'); 'Agent:' hanya untuk pembaca layar (AgentStrip.tsx di luar files) | rendah
2026-11-25 | ui-varian-proyek | preview/main.tsx menyorot rail 'Proyek' untuk keadaan=riwayat-run, harusnya 'Riwayat' (rw02-ui-riwayat) | rendah
2026-11-25 | ui-varian-proyek | audit --tokens: temuan sedang tema gelap pada a.skip kemungkinan positif palsu; fokus/Esc popover Stop sesi desktop belum dicek; kritikus belum menilai | rendah
2026-11-25 | dd02-sesi-desktop | Harness.isOwnSession hanya mengenali proses hidup; hook pertama sesi dashboard setelah proses selesai (restart server) tercatat sebagai run desktop | rendah
2026-11-25 | rw02-ui-riwayat | app/containers/Shell.tsx masih meneruskan SOON_DESTS (mungkin memuat riwayat); fe kosongkan saat menyambung /riwayat (rw03-fe-riwayat) | sedang
2026-11-25 | rw02-ui-riwayat | DESIGN.md perlu rancangan layar Riwayat+Banding (baris tabel 40 bukan 36) dan pelanggaran sengaja 'titik-fokus'; TabBar.tsx bawaan soon masih riwayat; ui-critic perlu menilai | rendah
2026-11-25 | dd03-izin-desktop | Stop dari dashboard tak berpengaruh bila run desktop sudah done (stop() keluar dini untuk status terminal) | rendah
2026-11-25 | tm01-jaminan-tim-data | src/conductor/backlog-flow.ts baris 22 dan 24 masih hardcode '/fullstack-dev:backlog|run'; tim kedua tak memakai templatenya; kriteria 'tanpa hardcode' belum bersih (2 pengecualian di tes) | sedang
2026-11-25 | tm01-jaminan-tim-data | pemindaian hardcode mengecualikan seed.ts dan web/src/ui/preview/* | rendah
2026-11-25 | rw02-ui-riwayat-audit | Banding dibatasi 1056px, Riwayat selebar layar, lo-fi lebar penuh; audit ui-craft tak membaca token gelap | rendah
2026-11-25 | dd04-fe-desktop | di 375px kartu izin dan catatan kotak ketik sesi desktop terpotong di tepi kanan (komponen ui/, perlu ui-designer; mungkin tertangkap ui-critic-fase3) | sedang
2026-11-25 | dd04-fe-desktop | izin tanpa atribusi agent dikaitkan ke subagent berjalan (heuristik agentStates), baris Explore tampil 'Butuh kamu' | rendah
2026-11-25 | dd04-fe-desktop | agent mengirim hook palsu (session s1, prompt 'Periksa struktur folder') ke server Crew Control asli :4780; run palsu 0ca7e5f0 status done tersisa di DB asli; pemilik putuskan hapus (DELETE /api/runs/:id) | rendah
2026-11-25 | rw03-fe-riwayat | nav.ts masih punya SOON_DESTS=['riwayat'] dan isSoon (dites di web-lib.test.ts:124), tak dipakai Shell; hapus di item lain | rendah
2026-11-25 | rw03-fe-riwayat | kepala Riwayat '0 dari 0 run' saat saringan tanpa hasil (tak ada endpoint total); hapus run gagal (409) tanpa pesan; modal hapus/toast/centang-Banding belum diuji di browser | rendah
2026-11-25 | rw03b-fe-run-lama | klik baris Riwayat batch belum ada: BatchHistory (ui/project/ProjectView.tsx) tanpa onSelect; rincian batch hanya lewat baris 'Batch N selesai' di Chat; perlu item ui-designer + fe | sedang
2026-11-25 | rw03b-fe-run-lama | tab Bukti hanya teruji di keadaan kosong (seed tanpa bukti); progres milestone n/N tak tampil (RunDetail.milestone tanpa hitungan); Peta akhir dari activity, bukan tim penuh (run tanpa teamId) | rendah
2026-11-25 | rw03c-fe-banding | kartu A/B mencari run lewat paging GET /api/runs (tak ada saringan id); boros bila riwayat besar; alternatif tambah metadata ke RunStats | rendah
2026-11-25 | qa-fase3 | GAP tinggi-sedang F9-04: kitHealth.ts buildMetrics value:null tetap (Token per milestone, Revisi berulang, Backlog melar), Waktu menunggu baca waitMs bukan ownerWaitMs; KitHealthContainer baris 71 chart series:[]; layar selalu 'belum ada data' | tinggi
2026-11-25 | qa-fase3 | GAP F1-E1: pesan tim rusak (berkas+bagian) tak tampil di NewRunContainer baris 58 / KitHealthContainer | sedang
2026-11-25 | qa-fase3 | GAP F1: backlog-flow.ts baris 22,24 hardcode /fullstack-dev (lihat tm01) | sedang
2026-11-25 | qa-fase3 | kolom kiri '3 di tim' termasuk agent di luar tim; PRD F1 AC1 'kolom kiri dan grafik' ambigu (agent .md baru tak masuk grafik sebelum flow.nodes diperbarui); Riwayat tanpa penanda 'dari desktop' | rendah
2026-11-25 | qa-fase3 | butuh cek manusia: sesi desktop nyata (dd07), visual 1440/375, label Jalan saat sesi lanjutan, kejelasan pesan galat, performa Riwayat banyak run | rendah
2026-11-25 | cyber-fase3 | /hook/desktop hanya cek loopback; lewat tailscale serve semua peer tailnet tampak loopback, tanpa batas laju: banjir run palsu dan hold PermissionRequest tak terbatas (server.ts:427, desktop.ts:37) | sedang
2026-11-25 | cyber-fase3 | DELETE run desktop yang sesinya hidup: hook berikutnya TypeError 500 dan hold bocor (desktop.ts:184-194); belum ada tes; doneBatchId dapat menggantung | sedang
2026-11-25 | cyber-fase3 | compare.ts:30 satu baris run rusak membuat seluruh Riwayat 500; cache transkrip tanpa batas (transcripts.ts:26); tool_input/response desktop disimpan utuh; npm audit 2 rendah (katex via mermaid) | rendah
2026-11-25 | ui-critic-fase3 | FIX 1 (tinggi): Run lama baca-saja menampilkan status hidup (Butuh kamu, Jalan); harus status akhir/Terhenti (AC F12) | tinggi
2026-11-25 | ui-critic-fase3 | FIX 2 (tinggi): judul run tak konsisten antar Riwayat/Run lama/Banding ('/fullstack-dev:run' vs 'Lanjut backlog'); satu sumber judul | sedang
2026-11-25 | ui-critic-fase3 | FIX 3 (tinggi): Banding item selesai/batch 0 vs Riwayat Inti 6/6; data tak tercatat harus '–'; kartu run belum selesai beri 'Masih jalan' | tinggi
2026-11-25 | ui-critic-fase3 | FIX 4 (tinggi): sesi desktop grafik skala pecah (stasiun 48 vs 16), cincin oranye di sesi utama, kartu 'Izin · sesi utama' | tinggi
2026-11-25 | ui-critic-fase3 | FIX 5-7: bar atas sesi desktop tanpa token/durasi berlabel, nama dobel; catatan desain lo-fi bocor ke produk; path proyek 3 format; Token total kartu pertama di Banding 375; DESIGN.md tanpa rancangan layar; bukti 375 Riwayat/desktop tak sah (dirender ~500px) | sedang
2026-11-25 | pf-hook-desktop-batas | batas 600 kejadian/menit dan 32 tahanan belum diuji beban nyata; header X-Forwarded-For dari Claude Code akan ditolak 403; perilaku tailscale serve belum diuji tangan | rendah
2026-11-25 | pf-fe-run-lama-status | agent terpotong di run stopped tampil Selesai (AgentStatus tanpa nilai stopped); tanpa screenshot bukti | rendah
2026-11-25 | pf-kit-health-metrik | KitHealth.tokensPerMilestone tanpa tanggal selesai (acceptedAt); titik grafik disebar rata menurut urutan; perlu kontrak health.ts | sedang
2026-11-25 | pf-kit-health-metrik | titik grafik hanya tautan ke /kesehatan?drill=tokensPerMilestone, bukan ke milestone | rendah
2026-11-25 | pf-ui-desktop-grafik | projectDemo.tsx SessionMap (pratinjau) masih cincin oranye dan skala sendiri; samakan dengan FlowMap; kartu terpotong 375 tak bisa direproduksi (perbaikan pencegahan) | rendah
2026-11-25 | pf-tim-hardcode | perintah Ubah mengasumsikan agent 'backlog' ada di tiap tim (shortcut: di catalog.ts); fullstack.fallback.json tanpa perintah backlog; backlogTemplate(null) memakai tim sah pertama; tes antrean tulis/checkpoint gagal hanya di worktree (lingkungan) | rendah
2026-11-25 | pf-fe-banding-data | RunStats.tokens/itemsDone/batches kini nullable (src/contract/runs.ts, di luar files item; perubahan kontrak longgar); ARCHITECTURE.md baris 259 belum menyebut | rendah
2026-11-25 | pf-ui-desktop-bar | PermissionCard masih menampilkan 'Tanpa "Selalu setujui"' (catatan lo-fi bocor); Token total belum kartu pertama di Banding 375 (historyDemo/ComparisonView); path proyek 3 format di layar lain; bukti 375 Riwayat/Banding perlu render ulang | sedang
2026-11-25 | pf-tim-pesan-rusak | pesan tim rusak di Kesehatan kit memakai slot error dengan tombol 'Coba lagi' yang memuat ulang angka, bukan config (perlu perubahan KitHealthView/ui); tests/test-results dilacak git dan berubah tiap e2e (sebaiknya diabaikan) | rendah
2026-11-25 | pf-fe-desktop-data | path di history.ts, compare.ts, ReviewContainer.tsx belum lewat displayPath; kartu non-izin ikut berlabel 'sesi utama' di desktop; tanpa screenshot/bukti.json | rendah
2026-11-25 | pf-fe-judul-run | respons run lama dari server belum dipastikan membawa title (bila tidak, jatuh ke prompt 80 huruf); tak ada tes dengan respons asli | rendah
2026-11-25 | pf-qa-ulang | e2e F4-08 (tests/e2e/f4-layar.spec.ts:115) usang: tautan 'Mulai run' sengaja membawa ?folder=; perbarui assertion | rendah
2026-11-25 | pf-qa-ulang | e2e F8-03 (fase2.spec.ts:251): item be dd01-plugin-hook tanpa docs/bukti/dd01-plugin-hook (item tak mengubah berkas); perlu bukti mermaid atau pengecualian di tes | sedang
2026-11-25 | pf-qa-ulang | e2e F1-E2 flaky di suite penuh (lulus saat diulang sendiri); penyebab belum diselidiki | rendah
2026-11-25 | pf-qa-ulang | KEPUTUSAN PEMILIK: 3 sisa uji ulang (F4-08, F8-03, F1-E2) diparkir ke fase berikutnya; tidak jadi item | rendah
2026-11-25 | audit-akhir | SEDANG (keamanan V4.1/V12.3) src/policy.ts:36-45: path gaya Git Bash lolos tanpa ditanya (cat /c/Users/x/.ssh/id_rsa, cp -r /d/other/secret .); kenali /<huruf>/ sebagai drive lalu isInside | sedang
2026-11-25 | audit-akhir | SEDANG store/index.ts:147-148 + queries.ts:52: layar hanya memutar ulang 5000 event pertama; run >5000 event kehilangan event tengah; putar ulang per halaman + tes 5001 event | sedang
2026-11-25 | audit-akhir | SEDANG web/src/app/lib/review.ts:10: Review hanya menampilkan bukti pertama tiap item (PRD F7 minta galeri); shortcut terlewati | sedang
2026-11-25 | audit-akhir | rendah: git.ts:33 buffer 2MB sinkron per berkas; git.ts:67 hapus .db/.env ter-commit menolak commit dan menjeda run; GET /api/runs?project= bisa menebak folder; npm audit 2 low (mermaid->katex); shortcut Kesehatan kit (KitHealthContainer:73, kitHealth.ts:107,123) kh01b-fe-tampil diparkir | rendah
2026-11-25 | af-policy-path-gitbash | token POSIX tanpa '/' kedua (/c, /etc) dianggap bendera Windows dan lolos (ls /c tak ditanya); pola drive 's:/' cocok URL sehingga git clone https://... selalu ditanya | rendah
2026-11-25 | af-replay-halaman | archive (index.ts:128) memuat semua event ke memori sekaligus; tanpa bukti.json | rendah
2026-11-25 | laporan-pemilik | Riwayat: saringan Proyek 'crew-control' memberi galat 'Folder proyek harus berupa path absolut'; id tak dikenal kini 200 kosong (server.ts); pemicu asli di UI belum direproduksi (dugaan id basi atau server asli belum restart); perlu restart dashboard agar kode baru dipakai | sedang
