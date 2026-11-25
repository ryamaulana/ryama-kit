# Backlog - crew-control

Diperbarui otomatis oleh backlog.js. Jangan edit tangan; ubah lewat perintah atau agent backlog.

**Progres: 144/145 selesai** · berjalan 0 · siap 1 · menunggu 0 · gagal 0

## Siap dikerjakan

| ID | Jenis | Judul | Agent | Nilai/Usaha |
|---|---|---|---|---|
| dd07-uji-tangan-desktop | keputusan | Uji tangan 2 menit sesi desktop, lalu putuskan mematikan Flow Viewer (keputusan pemilik) | - | mid/s |

## Selesai

| ID | Judul | Bukti |
|---|---|---|
| f01-contract-pindah | Kontrak data dan Harness/Store dipindah ke folder modul tanpa mengubah perilaku (mekanis) | typecheck bersih; npm test 50 lulus 0 gagal; src/contract/, src/harness/, src/store/ ada, file lama hilang |
| f03-skema-kontrak | Skema kontrak Fase 1: umum, galat, tim, run, pesan, proyek, pengaturan, jeda limit | typecheck bersih; test/contract.test.ts 7 lulus; npm test 57 lulus 0 gagal |
| f04-vite-boilerplate | Kerangka aplikasi tampilan: Vite, React, alias kontrak, server melayani hasil build | build sukses; typecheck server+web bersih; 50 tes lulus; npm audit 0 vuln; web/vite.config.ts, web/src/main.tsx ada |
| f05-store-v2-inti | Penyimpanan v2 (1/2): proyek, run, sesi, milestone, batch, item | migrasi user_version 2 di src/store/migrations.ts; node --test store.test.ts lulus (33/33 gabungan store,teams,limits,web-lib) |
| f06-store-v2-sisanya | Penyimpanan v2 (2/2): bukti, pesan, aktivitas agent, aturan izin, push, notifikasi, pengaturan | tsc bersih; npm test 97 lulus/1 gagal (A3 policy, sudah gagal sebelumnya); 4 tes store baru; src/store/queries3.ts ada |
| f12-spike-asumsi | Cek asumsi T1 dan T2 dengan claude asli | docs/SPIKE.md bagian Cek T1/T2 (baris 112); test/fixtures/stream/subagent-background-haiku.jsonl; T1 dan T2 terbukti |
| f14-ketat-resume | Pengetatan: ketik-lanjut hanya untuk run terakhir Selesai; restart tidak mengubah run tanpa sesi | npm test 99 lulus/1 gagal (A3 lama); tes baru harness.test.ts batas status+restart |
| f16-ui-kerangka | Kerangka halaman: rel navigasi, token desain, gaya dasar, tema terang/gelap | docs/bukti/f16-ui-kerangka/{terang,gelap}/audit-{1440,900}.png + audit.json (high/medium/low=0), NavRail + KOMPONEN.md ada, typecheck lulus |
| f17-fe-kerangka | Kerangka aplikasi: rute, klien API, tema | typecheck+build bersih; 4 tes lib baru di test/web-lib.test.ts; file routes.tsx/api.ts/theme.ts/nav.ts ada; kegagalan A3 policy sudah ada sebelumnya |
| rb01-katalog-tim | Server membaca daftar agent dan perintah tim Fullstack dari plugin yang terpasang (agents/*.md) | src/teams/catalog.ts, fixture test/fixtures/teams {tiruan,rusak}; teams.test.ts lulus |
| rb02-folder-proyek | Jelajah dan buat folder proyek di bawah folder kerja | npm test 105 lulus/1 gagal (A3 lama); tsc bersih; test/folders.test.ts ada |
| rb03a-conductor-inti | Pengatur run: mesin status, satu run aktif per proyek, kapasitas | npm test 121 lulus/1 gagal (A3 lama); tsc bersih; 10 tes baru test/conductor.test.ts |
| rb03b-free-flow | Run prompt bebas dan perintah sesi (FreeFlow) | npm test 132 lulus/1 gagal (A3 lama); typecheck bersih; test/free-flow.test.ts |
| rb04-api-mulai-run | Mulai run lewat API dengan model dan perintah dari tim | npm test 136/137 lulus, tsc bersih; semua tes rb04 hijau. 1 gagal lama di test/policy.test.ts A3 (policy.ts dan tesnya tidak disentuh) |
| rb05-ui-run-baru | Layar Run baru dan Daftar proyek (bangun dan audit dalam satu item) | docs/bukti/rb05-ui-run-baru/bukti.json (26 screenshot terang/gelap); audit ui-craft id 0 temuan tinggi; typecheck+build bersih |
| rb06-fe-run-baru | Menyambung Run baru: ingat folder dan model, Enter untuk mulai | tes web-lib+web 21 lulus/0 gagal; tsc -p web bersih; build berhasil; belum diuji di browser dengan server nyata |
| lp01-transkrip | Token dan model per pemanggilan agent dari transkrip | test/transcripts.test.ts 5 lulus/0 gagal; npm test penuh 131 lulus/1 gagal (A3 lama); src/transcripts.ts ada |
| lp02-aktivitas-agent | Status agent live dari aliran sesi | npm test 147/148 lulus (1 gagal lama: policy A3), typecheck bersih, activity.test.ts 6/6 |
| lp03-api-detail-run | API detail run dan detail agent | test/run-detail-api.test.ts 4/4 lulus (SSE <1 dtk, 250 langkah dipotong 200); npm test 152 lulus 1 gagal (policy A3 Glob absolut, sudah gagal sebelum item ini); typecheck bersih |
| lp04-seed-demo | Data contoh berlabel dari run asli dan satu skenario tim fullstack (npm run seed) | npm test hasil lihat laporan; test/seed.test.ts; src/seed.ts; data/demo.db diabaikan git |
| lp05-ui-kerangka-proyek | Layar proyek (1/3): bar atas, kolom agent, rangka tiga kolom | typecheck lulus; screenshot+audit 1440 di docs/bukti/lp05-ui-kerangka-proyek/{terang,gelap,stop,henti,enam}; audit terang/stop/henti/enam lulus, gelap 1 temuan sedang (batasan skrip token warna, dicek visual) |
| lp06-ui-peta | Layar proyek (2/3): peta jalur, bangun dan audit dalam satu item | tsc -p web bersih; screenshot+audit 1440 di docs/bukti/lp06-ui-peta/{terang,gelap,kosong}, bukti.json; audit terang/kosong tanpa tinggi/sedang, gelap 1 sedang (batasan skrip token, a.skip) |
| lp07-ui-chat | Layar proyek (3/3): panel Chat, kartu, dan tab Detail agent | tsc -p web bersih; screenshot+audit 375/1440 di docs/mockups/arah-b/screenshots/lp07/*; tinggi 0, token luar 0; ui-critic perlu menilai |
| lp10-fe-lib-run | Logika tampilan murni: status run, format, susunan Chat, status agent, tata letak peta | web/src/app/lib/{runState,format,agentStates,chatItems,railLayout}.ts; web-lib.test.ts lulus |
| lp12a-fe-proyek-data | Layar proyek: data live, bar atas, kolom agent, Jeda/Lanjut/Stop | 3 file baru ada (ProjectContainer, useRunStream, projectScreen); test/web-lib.test.ts 20/20 lulus; npm run build sukses; typecheck bersih (laporan agent). Belum dicek di browser |
| lp12b-fe-peta | Layar proyek: peta jalur dengan zoom, geser, pas layar (tanpa timeline) | screenshot docs/bukti/lp12b-fe-peta/peta-12-agent.png ada; Playwright 12 simpul/12 ruas, zoom/geser/pas layar OK (laporan agent); web-lib 22/22 lulus; typecheck bersih |
| lp12c-fe-detail-agent | Layar proyek: tab Detail agent dan lencana Chat | agentDetail.ts ada; web-lib 23/23 lulus; build sukses; typecheck bersih (laporan agent). Zoom tetap dan layar belum diuji di browser |
| lp13-critic-proyek | Kritik layar proyek yang sudah tersambung data (peta, Chat, Detail agent) | Kritik FIX: docs/bukti/lp13-critic-proyek/ (audit.json, audit-375.png, audit-1440.png). 375: tinggi 7/sedang 18; 1440: tinggi 0. Nilai 1440: hierarki 2, kontras 4, fokus 3, kesatuan 2, proporsi 2, token 5, mobile 1. 7 perbaikan dicatat. |
| ch01-pesan-jawab | Pesan Chat dan jawaban: pertanyaan dan izin, jawaban pertama menang | npm test 148/149 lulus (1 gagal lama: policy A3), tsc bersih; tes F5 dua jawaban bersamaan 200+409. SSE <2 dtk belum diukur angka |
| ch02-izin-aturan | Izin otomatis A3 dan aturan "Selalu setujui" per proyek | npm test 188/188 lulus (termasuk policy A3 Glob absolut yang tadinya gagal, kini diperbaiki); typecheck bersih; test/rules.test.ts baru |
| ch03-kirim-lanjutkan | Kirim pesan, lanjutkan run Selesai, tombol Lanjutkan | npm test 195/195 lulus (7 tes ch03 baru di test/server.test.ts); tsc --noEmit bersih |
| ch04-fe-chat | Chat: jawab pertanyaan, kotak ketik, baca saja | typecheck bersih; test/answers.test.ts 4 lulus; npm test 212 lulus; build berhasil; file answers.ts, ChatContainer.tsx ada. Belum dicek browser. |
| ch05-fe-izin | Chat: kartu izin, serta tampilan Gagal/Terputus/Jeda limit dengan Lanjutkan | typecheck bersih; npm test 213 lulus 0 gagal; build berhasil. Screenshot BELUM diambil (kriteria screenshot belum terpenuhi), diparkir. |
| ll01-parser-limit | Fixture dan pengenalan batas pemakaian serta jam reset | src/harness/limits.ts + 12 fixture test/fixtures/limits; limits.test.ts lulus |
| ll02-jeda-panjang | Jeda lebih dari 50 menit dan lanjut dari sesi terlepas | npm test 202/202 lulus (6 tes baru test/jeda-panjang.test.ts, jam tiruan); tsc --noEmit bersih |
| ll03-limit-jadwal | Jeda limit: lanjut otomatis setelah reset, bertahan saat restart, pemulihan setelah restart | npm test 208/208 lulus (4 tes baru test/limit-jadwal.test.ts, jam tiruan); tsc --noEmit bersih. Jalur BacklogFlow (Fase 2) tidak ada |
| pb01-api-proyek | API daftar proyek, detail proyek, pengaturan | test/projects-api.test.ts 2 tes lulus; npm test 134 lulus/1 gagal (A3 lama); src/board.ts ada |
| pb03-fe-daftar | Daftar proyek: polling 3 detik dan aksi satu klik | 3 file baru ada (ProjectListContainer, projectList, useProjects); test/web-lib.test.ts 22/22 lulus; build dan typecheck bersih (laporan agent). Belum dicek di browser |
| hapus-web-lama | Hapus tampilan polos lama setelah rute React hidup | web/app.js, lib.js dihapus; typecheck bersih; npm test 207 lulus 0 gagal; build berhasil (web/dist/index.html) |
| nt01-fe-judul-bunyi | Judul tab dan bunyi untuk pertanyaan, izin, run gagal/terhenti, dan batas pemakaian (bisa dimatikan) | npm test 217 lulus 0 gagal (3 tes baru notify); typecheck bersih; lib notify.ts + hook useNotify.ts. Tombol bunyi belum ada UI-nya (diparkir); belum dicoba di browser |
| qa-fase1 | Uji Fase 1 sekali: Run baru, layar proyek, Chat, jeda limit, Daftar proyek, judul tab dan bunyi | Playwright tests/e2e (45 tes): 37 lulus, 5 gagal (F2-01,F2-05,F2-03,F6-04,F13-02), 2 flaky (F5-03b,F5-04b), 1 dilewati; npm test 218/219; typecheck bersih; screenshot docs/screenshots/qa-fase1-*. Temuan jadi item. |
| cyber-fase1 | Tinjauan keamanan dan kode Fase 1 sekali: mulai run, Harness, izin, Chat, penyimpanan, penyajian teks agent, jaringan Tailscale | docs/bukti/cyber-fase1.md: PASS, 0 critical/high, 2 medium (M1 security.ts:61 daftar Tailscale lolos via IP; M2 policy.ts izin otomatis), 5 low; npm audit 0 vuln; panduan tailscale serve ada di README bagian 4 |
| f08-kit-backlog-milestone | Skrip backlog: milestone, asal item, perbaikan | backlog.js: milestone/origin/fixOf, --milestone di ready/next, validate; 9 skenario manual lulus; docs/bukti/f08-kit-backlog-milestone/{bukti.json,tes.json}; validate 161 item valid |
| f07-kit-team-json | Kit Fullstack: crew/team.json dan agent backlog mengusulkan milestone | kit-fullstack-team.test.ts 4 lulus 0 gagal; plugins/fullstack-dev/crew/team.json + agents/backlog.md mode Milestone; docs/bukti/f07-kit-team-json/bukti.json |
| f10-kit-run-crew | Kit Fullstack: /fullstack-dev:run mode --crew | run.md menerima --crew/--milestone (diff 6+/4-); docs/bukti/f10-kit-run-crew/{bukti.json,diff.patch}; teks prompt, tanpa tes |
| f11-kit-kontrak-bukti | Kit Fullstack: skill kontrak-bukti untuk semua agent | SKILL.md kontrak-bukti ada di plugins/fullstack-dev/skills; dirujuk agent fe, be, qa, cyber, ui-designer (grep ok). Rujukan team.json belum: team.json belum ada, diisi f07-kit-team-json (evidence.contract=skills/kontrak-bukti/SKILL.md). |
| bk01-port-backlog | Server membaca dan mengubah backlog proyek lewat skrip tim | test/backlog.test.ts 8 lulus 0 gagal; npm test 278 lulus 0 gagal 1 dilewati; docs/bukti/bk01-port-backlog/bukti.json |
| bk02-git-commit | Commit otomatis per batch dengan penolakan berkas rahasia | test/git.test.ts 7/7 lulus; npm test agent: 257 lulus, 1 gagal (kit-health-api, selisih 1 ms, lulus 4/4 saat dijalankan ulang = tes waktu rapuh) |
| bk03-flow-usulan | Lanjut backlog (1/3): usulan milestone dan persetujuan | backlog-flow.test.ts 7/7 lulus; npm test 294 lulus 0 gagal (laporan agent); docs/bukti/bk03-flow-usulan/bukti.json |
| bk04-flow-batch | Lanjut backlog (2/3): batch, diff, commit, riwayat batch | npm test 299 lulus 0 gagal 1 dilewati (diperiksa ulang); tes 12 item batch 5 = 3 batch + 3 commit; docs/bukti/bk04-flow-batch/bukti.json |
| bk05-flow-henti | Lanjut backlog (3/3): aturan berhenti, keputusan pemilik, Siap review | npm test 303 lulus 0 gagal 1 dilewati (diperiksa ulang); backlog-flow.test.ts 14/14; docs/bukti/bk05-flow-henti/bukti.json |
| bk06-fe-milestone | Chat: usulan milestone, keputusan, riwayat batch, progres di bar atas | web-lib.test.ts 38 lulus 0 gagal (diperiksa ulang); tsc web bersih; docs/bukti/bk06-fe-milestone/bukti.json + screenshot 1440/375. Catatan: API tiruan, belum e2e dengan server asli |
| rv01-bukti-scan | Server memindai bukti item dari kontrak bukti | evidence.test.ts 5 lulus 0 gagal; tsc bersih; npm test 266 lulus, 1 gagal flaky kit-health-api (lulus 4/4 sendiri); docs/bukti/rv01-bukti-scan/bukti.json |
| rv02-bukti-sajikan | Menyajikan berkas bukti dan aset mockup dengan aman | evidence-api.test.ts + evidence.test.ts 8 lulus 0 gagal 1 dilewati (symlink, OS tak izinkan); npm test 269 lulus 0 gagal; tsc bersih; docs/bukti/rv02-bukti-sajikan/bukti.json |
| rv03-api-review | API Review milestone: lihat, setujui, minta perbaikan | npm test (diperiksa ulang, lihat hasil di laporan batch); test/review-api.test.ts 5 tes; docs/bukti/rv03-api-review/bukti.json. BEDA dari kriteria: setelah Setujui milestone berikutnya diusulkan (needs_owner), tidak mulai otomatis (ARCHITECTURE 7.C langkah 3) |
| rv04-ui-review | Layar Review milestone dan galeri bukti (bangun dan audit dalam satu item) | tsc web bersih; audit ui-craft --lang id terang 0 tinggi; 4 screenshot terang/gelap 1440+375 di docs/bukti/rv04-ui-review/; BELUM: klik Lightbox/catatan/popover, gelap verdict gagal (2 token-warna, dugaan false positive) |
| rv05-fe-render-bukti | Render bukti aman: Mermaid, grafik, markdown, iframe sandbox | evidence-render.test.ts 8 lulus 0 gagal (XSS markdown/tes/chart/mermaid); tsc root+web bersih; vite build ok; Playwright nyata __xss null; docs/bukti/rv05-fe-render-bukti/{bukti.json,render-1440.png,render-375.png}; npm test 1 gagal flaky kit-health |
| rv06-fe-review | Review: Setujui, Minta perbaikan per item, Kirim perbaikan | typecheck+build bersih; test/review-web.test.ts 2/2 lulus (dicek ulang); screenshot 1440/375 di docs/bukti/rv06-fe-review/ (API dimock); POST fixes terbukti |
| rv07-critic-review | Kritik layar Review milestone | ui-critic putaran 1 verdict FIX; skor hierarki 3 kontras 4 fokus 3 kesatuan 4 proporsi 4 token 4 mobile 3 copy 4; 1 blocker (baris ringkasan = KPI row), 3 major, 2 minor; audit 0 tinggi terang/gelap |
| nt01-notifier | Pemicu pemberitahuan dan dedupe | npm test 324/325 lulus 0 gagal; test/notifier.test.ts 5/5 lulus (dicek ulang); tsc bersih; docs/bukti/nt01-notifier/bukti.json; src/notifier/index.ts startNotifier |
| nt02-webpush | Web Push: kunci VAPID, kirim, berlangganan | test/webpush.test.ts 5 lulus (SSRF allowlist, rute, VAPID, sender); webpush+notifier+arsip 16/16 lulus dicek ulang; npm test 335/337, 2 gagal hanya di test/kit-health-batch.test.ts milik kh01b yang masih jalan; docs/bukti/nt02-webpush/bukti.json |
| nt03-ui-pengaturan | Panel Pengaturan dan baris Aktifkan pemberitahuan | docs/bukti/nt03-ui-pengaturan/bukti.json + screenshot terang/gelap 1440/375, keadaan ditolak/tak-didukung; ui-craft 0 tinggi; typecheck lulus |
| nt04-fe-pengaturan | Pengaturan tersambung: tema, bunyi, batch bawaan, judul tab, notifikasi desktop | web-lib.test.ts 33 lulus 0 gagal; tsc web bersih; build berhasil; docs/bukti/nt04-fe-pengaturan/bukti.json. KURANG: kontras WCAG AA belum diukur, pintu Pengaturan di HP belum ada, hook Notification belum dites (diparkir: nt04-tindak-lanjut, nt04-ui-pintu-hp) |
| nt05-fe-push-pwa | Push HP dan aplikasi terpasang (service worker, manifest) | test/push-pwa.test.ts 5/5 lulus; ikon 192/512/maskable + apple-touch ada di web/public/icons; bukti di docs/bukti/nt05-fe-push-pwa/ (bukti.json, screenshot 1440/375 terang+gelap). npm test penuh+build tidak dijalankan ulang (hasil sebelumnya 344/345, 0 gagal) |
| hp01-ui-mobile | Tampilan HP (bangun dan audit dalam satu item) | docs/bukti/hp01-ui-mobile/bukti.json (7 screenshot terang/gelap proyek/folder/pengaturan); typecheck web lulus; build lulus; ui-craft 375/768 0 tinggi |
| hp02-fe-mobile | HP tersambung: ganti tampilan di bawah 900 px, bilah tab, lembar folder | test/breakpoint.test.ts 1/1 lulus (dicek ulang); tsc web + build bersih; 5 screenshot 375 + 1 di 1440 di docs/bukti/hp02-fe-mobile/; tanpa gulir mendatar; Review 375 dari bukti rv06 |
| dk01-data-lengkap | Data fase 2 tetap lengkap: arsip run, bahan metrik Kesehatan kit, peristiwa pemberitahuan | npm test 318 lulus/0 gagal (3 baru di test/run-archive.test.ts, dicek ulang 3/3 lulus); tsc bersih; docs/bukti/dk01-data-lengkap/bukti.json; Store.runArchive + metrik di src/store/archive.ts |
| dk02-qa-data-lengkap | Uji arsip: run lama bisa dibuka lengkap kelak dan tidak ada data yang hilang | test/arsip-lengkap.test.ts 6/6 lulus (dicek ulang; stabil 3x); DB v1 terbaca utuh setelah migrasi; pencarian kode hapus di docs/bukti/dk02/kode-hapus.txt; docs/bukti/dk02/bukti.json |
| qa-fase2 | Uji Fase 2 sekali: batch, milestone, Review, kontrak bukti, push HP dan PWA | Laporan uji docs/bukti/qa-fase2/bukti.json: e2e 19/21 lulus, 2 gagal (F8-02 bukti 29/36=0.806<0.9; F8-03 be tanpa diagram: bk02-git-commit); npm test 347/0 gagal; 1 bug server (GET /api/runs/:id 500 pada pesan kind milestone) |
| hp05-dokumen-jalankan | Panduan menjalankan dan memasang (laptop, tailscale serve), tanpa tampilan HP | README.md ada; npm ci, build (1.77s), npm start (GET /app/ 200) dijalankan. tailscale serve dan claude plugin disable tidak bisa diverifikasi di sandbox (Tailscale tidak terpasang); perintah diambil dari ARCHITECTURE.md#13 |
| cyber-fase2 | Tinjauan keamanan dan kode Fase 2 sekali: commit otomatis, CLI backlog, penyajian bukti, Web Push, jaringan (Tailscale, CSP, batas laju) | PASS: 0 kritis/tinggi, 2 medium (Tailscale users kosong = semua peer; penahan rahasia commit hanya cek nama), 7 rendah; docs/bukti/cyber-fase2/laporan.md + bukti.json; sisi klien Web Push belum ditinjau |
| dd01-plugin-hook | Crew Control sebagai plugin dengan hook sesi desktop | node --import tsx --test test/desktop.test.ts: 11 lulus; 9 hook valid |
| dd02-sesi-desktop | Sesi desktop tampil sebagai run berlabel dari desktop | test/desktop.test.ts 14 lulus, tsc bersih; docs/bukti/dd02-sesi-desktop/bukti.json |
| dd03-izin-desktop | Jawab izin sesi desktop dari dashboard dan Stop | test/desktop.test.ts 15 lulus; docs/bukti/dd03-izin-desktop/bukti.json |
| dd04-fe-desktop | Tampilan sesi desktop tersambung: label dan hanya Stop | web-lib.test 40 lulus, tsc web bersih, npm test 375 lulus; docs/bukti/dd04-fe-desktop/bukti.json |
| rw01-api-riwayat | API Riwayat: daftar run berfilter, banding, hapus | test/history-api.test.ts 6 lulus, tsc bersih; bukti docs/bukti/rw01-api-riwayat/bukti.json |
| rw02-ui-riwayat | Layar Riwayat dan Banding: bangun | tsc web bersih, npm test 369 lulus, audit ui-craft 12 keadaan lulus; docs/bukti/rw02-ui-riwayat/bukti.json |
| rw03-fe-riwayat | Riwayat tersambung: cari, saring, hapus, buka run | history-web.test 6 lulus, npm test lulus, tsc bersih; docs/bukti/rw03-fe-riwayat/bukti.json |
| kh02-api-kesehatan | API Kesehatan kit: saringan, tabel item, telusur angka | npm test 244/244 pada 2 dari 3 jalan saya (1 jalan 1 gagal, tak stabil); test/kit-health-api.test.ts 4 tes; src/contract/health.ts ada. Terbuka: milestone/revisi/backlog melar kosong (kh01b); drill waitMs tanpa messageId; partial selalu false |
| kh03-ui-kesehatan | Layar Kesehatan kit (bangun dan audit dalam satu item) | screenshot docs/bukti/kh03-ui-kesehatan/{terang,gelap}/kesehatan/audit-1440.png + bukti.json ada; typecheck bersih; audit ui-craft --lang id 8 halaman 0 high 0 medium. Terbuka: --bad dipakai juga untuk lewat-ambang (konfirmasi pemilik), NavRail Kesehatan masih segera (kh04) |
| kh04-fe-kesehatan | Kesehatan kit tersambung: saringan URL dan telusur | npm test 250/250 pada 3 jalan ulang (1 jalan awal 1 gagal, tak stabil, sudah diparkir); KitHealthContainer.tsx + kitHealth.ts + test/kit-health-web.test.ts ada; typecheck dan build bersih (kata agent). Belum dicek di browser |
| qa-fase3 | Uji Fase 3 sekali: sesi desktop, Riwayat, tim sebagai data (Kesehatan kit sudah dibangun di Fase 2) | gaps_found: e2e fase3.spec 17 lulus 2 gagal (F1-E1, F9-04), npm test 392 lulus; docs/bukti/qa-fase3/bukti.json |
| cyber-fase3 | Tinjauan keamanan dan kode Fase 3 sekali: hook sesi desktop dan transkrip, API Riwayat dan Kesehatan | PASS ASVS1 tanpa temuan tinggi; 2 sedang 4 rendah; docs/bukti/cyber-fase3/bukti.json |
| audit-akhir | Audit akhir keamanan dan kualitas kode | PASS: npm test 411 lulus, typecheck lulus, npm audit 0 high/critical; 3 sedang 4 rendah; docs/bukti/audit-akhir/bukti.json |
| lp07a-keputusan-screenshot | Pemilik menilai screenshot layar proyek dengan data contoh sebelum disambung ke data | Keputusan pemilik: Setuju, sambungkan: tampilan 1440 disetujui; HP penuh di item berikutnya |
| sc01-jaringan | Keamanan jaringan: pengguna Tailscale, CSP, batas laju | npm test 111 lulus/1 gagal (A3 lama); test/security.test.ts 6 tes; tsc bersih |
| tl02-timeline | Layar proyek: tampilan timeline (batang agent paralel) dan tombol alih grafik/timeline | test/web-lib.test.ts 32 lulus 0 gagal; e2e tl02-timeline + F4-06 2 lulus (laporan agent); tsc web bersih; docs/bukti/tl02-timeline/bukti.json |
| pasang-usage-harness | Pasang recordSessionUsage di onSessionEnd Harness dan agregasi token per item | npm test 235/235 lulus; test/usage-harness.test.ts ada; tsc --noEmit bersih. Terbuka: baris items hanya diperbarui bila sudah ada di cermin backlog; jalur limit/detached tidak diuji langsung |
| bug-policy-a3-glob-absolut | Tes kebijakan A3 gagal: glob absolut mengembalikan allow, harusnya ask | npm test 350 lulus/0 gagal/1 dilewati; policy.ts sudah menolak glob absolut (tanpa perubahan kode); docs/bukti/bug-policy-a3-glob-absolut/bukti.json |
| bug-run-baru-polish | Run baru: daftar terakhir dipakai tanpa label sedang jalan; layar memuat/galat polos; tautan Run baru dari Layar proyek belum dipasang | npm test 357 lulus/0 gagal; tsc bersih; e2e bug-run-baru-polish 2 lulus; screenshot 1440+375 di docs/bukti/bug-run-baru-polish/ |
| sec-m1-tailscale-host | Daftar pengguna Tailscale dicek untuk semua Host non-loopback (temuan M1) | npm test 214 lulus 0 gagal (8 asersi baru isAllowedTailscaleUser); typecheck bersih; catatan M1 di README bagian 4 |
| sec-m2-izin-otomatis | Catat risiko izin otomatis A3 di README (temuan M2, terima risiko laptop sendiri) | README.md baris 57 bagian Risiko izin otomatis A3; npm test 214 lulus 0 gagal; kode policy.ts tidak diubah |
| sec-low-fase1 | Perbaikan low cyber: L1 batas laju serve, L3 host .ts.net, L4 replaceAll, L5 ignore agent-log | npm test 355 lulus/0 gagal; test/security-low.test.ts 5 tes; docs/bukti/sec-low-fase1/bukti.json; agent-log.txt dilepas dari git (git rm --cached, perlu commit) |
| lp13-perbaikan-kritik | Perbaiki layar proyek sesuai kritik: status, peta berrel, bar atas, tampilan HP, target sentuh | docs/bukti/lp13-perbaikan/{proyek,detail}/audit-375/1440.png+audit.json: tinggi 0 di 4 kombinasi; typecheck bersih; npm test 218/219 lulus (1 gagal: POST /api/runs symlink EPERM Windows, sudah ada sebelumnya) |
| fx-run-projectid | Perbaikan: setelah mulai run, layar pindah ke proyek yang benar (bukan /proyek/undefined) | StartRunResponse di src/contract/runs.ts + server.ts; typecheck bersih; e2e F2-01 & F2-05 lulus (2/2); server.test 17/18 (1 gagal = symlink EPERM, item fx-tes-symlink-win) |
| fx-tes-symlink-win | Perbaikan: tes server POST /api/runs portabel di Windows (symlink EPERM) | test/server.test.ts:281 pakai junction; npm test ulang: 220 lulus, 0 gagal (satu putaran sempat 2 gagal flaky, sesuai item fx-selidiki-flaky-laju); kode produksi tidak berubah |
| fx-fe-layar-proyek-model | Perbaikan: layar proyek menampilkan model run, dan Orkestrator bisa dibuka Detail-nya | e2e F2-03 lulus (playwright, dicek ulang); npm test 220/220; typecheck+build bersih; agentStates/agentDetail/ProjectContainer diubah; peran Orkestrator teks bawaan agent perlu tinjau; model run span polos butuh penataan ui-designer |
| fx-ui-pengaturan | Panel Pengaturan (bunyi dan tema): rancangan tampilan jalur cepat | web/src/ui/screens/SettingsPanel.tsx; screenshot docs/bukti/fx-ui-pengaturan/{terang,gelap}/audit-{375,1440}.png; audit terang tinggi 0 (gelap gagal = false positive token :root, temuan di a.skip lama) |
| fx-fe-pengaturan | Pengaturan tersambung: tombol Pengaturan membuka panel, bunyi dan tema bekerja | Shell.tsx tersambung; playwright F6-04 dan F13-02 lulus (2/2, dijalankan ulang orkestrator); tsc dan build bersih |
| fx-selidiki-flaky-laju | Selidiki dua uji Chat yang kadang gagal di putaran penuh (dugaan batas laju 60 permintaan/menit) | Penyebab: 429 batas laju 60 POST/menit (benar); perbaikan di tests/e2e/server.ts+helpers.ts (jatah spendPost); 3 putaran penuh 44 lulus/0 gagal; f5-chat 13/13 dicek ulang |
| fx-fe-proyek-tanpa-run | Perbaikan: proyek tanpa run menampilkan ajakan Mulai run, bukan tertahan di Memuat proyek | Bug tidak terkonfirmasi (UI sudah benar); F4-08 diaktifkan, lulus 1/1 (dicek ulang); screenshot docs/screenshots/qa-fase1-fx-fe-proyek-tanpa-run-{kosong,404}-1440.png ada |
| qa-fase1-ulang | Uji ulang penutup Fase 1: hanya kriteria yang gagal atau flaky, plus yang belum teruji | Kriteria sasaran 3x: 7/7; putaran penuh e2e 3x: 49 lulus; f1-ulang 4/4 (dicek ulang); npm test 220/220; typecheck bersih; screenshot docs/screenshots/qa-fase1-f4-{09,10,11}-*.png ada |
| kh01a-metrik-dasar | Kesehatan kit (dasar): token per item dan per agent, giliran, waktu kerja vs menunggu, item dan perintah terlama | npm test 240/240 lulus; test/kit-health.test.ts 5/5; src/kit-health.ts ada; tsc bersih. Terbuka: waktu menunggu izin dalam sesi terhitung kerja (kh01b); bentuk respons belum di kontrak bersama (kh02) |
| kh01b-metrik-batch | Kesehatan kit (lanjutan): token per milestone, waktu menunggu pemilik, revisi berulang, backlog melar | npm test 339 lulus/0 gagal/1 skip; kit-health-batch + kit-health-api 8/8 lulus (dicek ulang); docs/bukti/kh01b-metrik-batch/bukti.json; metricsBatch di src/kit-health.ts |
| kh03-konfirmasi-merah-ambang | Konfirmasi pemilik: merah (Gagal) juga dipakai untuk angka lewat ambang di Kesehatan kit | Pemilik setuju 2026-11-09: merah (Gagal) boleh menandai angka lewat ambang di layar Kesehatan kit. |
| tes-tidak-stabil-suite | Suite npm test kadang 1-2 tes gagal lalu hijau lagi: cari tes yang tidak stabil (termasuk GET /api/kit-health saat paralel) | npm test 3x berturut-turut 357 lulus/0 gagal; 2 penyebab di tes (race port, race timing free-flow); docs/bukti/tes-tidak-stabil-suite/bukti.json |
| kh-critic-kesehatan | Kritik layar Kesehatan kit yang sudah tersambung data (kh03/kh04) | Laporan kritik: verdict FIX, nilai hierarki 3 kontras 4 fokus 2 kesatuan 4 token 5 HP 2; screenshot terang/gelap 1440 dan 375 + audit.json di scratchpad sesi (terang/, gelap/); 7 temuan, blocker F9 AC3 (0 dtk). |
| bug-layar-proyek-status-agent | Perbaikan: layar proyek salah menampilkan 'Dihentikan' untuk run selesai, dan bar Agent salah hitung 'selesai' | web-lib.test.ts 31/31 lulus (tes baru done->Selesai, rounds be4+fe1=5); tsc web bersih. Cek browser belum: API minta sesi masuk. |
| qa-bug-layar-proyek-status | Kunci bug: status run done dan hitungan agent selesai di layar proyek | tests/e2e/qa-bug-status.spec.ts 2/2 lulus; mutasi hitungan selesai terbukti gagal; F2-BUG-01 (label Dihentikan) belum dimutasi; docs/bukti/qa-bug-layar-proyek-status/bukti.json |
| kh-fix-kesehatan-1 | Perbaiki layar Kesehatan kit sesuai kritik (putaran 1 dari 2) | Temuan 1-5 dan 7 selesai, 6 sebagian (basis dari jumlah per agent). kit-health-web.test 6/6; audit ui-craft terang 0 tinggi/0 sedang; screenshot docs/screenshots/kesehatan{,-gelap}/audit-{1440,375}.png ada. Terbuka: selisih tokensTotal vs jumlah per agent. |
| rv04-perbaikan-kritik-1 | Perbaiki layar Review milestone sesuai kritik putaran 1: ringkasan satu baris, judul, penanda stasiun, kartu tes gagal, teks, bukti HP | 6 butir ditutup; docs/bukti/rv04-ui-review/bukti.json + screenshot 1440/375/375x812 terang-gelap; ui-craft 0 tinggi; typecheck lulus |
| bk01-sambung-dan-ketatkan | Sambungkan port backlog ke server/Conductor dan ketatkan allowedRoots ke folder plugin | npm test 357 lulus/0 gagal; tsc bersih; allowedRoots hanya ~/.claude/skills/plugins; BacklogFlow jalankan antrean setelah sesi; docs/bukti/bk01-sambung-dan-ketatkan/bukti.json |
| sec-tailscale-daftar-kosong | Tolak atau beri peringatan keras bila akses jaringan terbuka tanpa daftar pengguna Tailscale | start ditolak bila host non-loopback + CREW_TAILSCALE_USERS kosong (exposureError di src/security.ts); test/security.test.ts + git.test.ts 17/17 lulus dicek ulang; npm test 347/348 0 gagal; docs/bukti/sec-tailscale-daftar-kosong/bukti.json |
| sec-penahan-rahasia-commit | Perkuat penahan rahasia pada commit otomatis (nama dan isi berkas) | isSecretName diperluas + pindai isi (AKIA, ghp_, PRIVATE KEY, sk-) tolak sebelum git add; test/git.test.ts lulus; docs/bukti/sec-penahan-rahasia-commit/bukti.json |
| sec-tinjau-push-klien | Tinjauan keamanan sisi klien Web Push (service worker, berlangganan, manifest) | PASS: 0 critical/high/medium, 4 rendah + 1 info; laporan docs/bukti/cyber-fase2/laporan-klien.md |
| sec-rendah-push-klien | Rapikan 4 temuan rendah push klien (kunci VAPID, berhenti berlangganan, batas path klik, versi cache offline) | 4 temuan: 3 tertutup dengan tes, berhenti-berlangganan hanya logika (tombol diparkir); npm test 350 lulus 0 gagal; docs/bukti/sec-rendah-push-klien/bukti.json |
| bug-run-detail-milestone-500 | Perbaiki error 500 pada detail run backlog (pesan milestone/keputusan ditolak skema) | npm test 351 tes, 350 lulus, 0 gagal; tes baru run-detail-api; docs/bukti/bug-run-detail-milestone-500/bukti.json |
| bukti-tunggakan-f8 | Lengkapi bukti 7 item selesai dan diagram bk02-git-commit | bukti.json ada untuk 7 item + docs/bukti/bk02-git-commit/alur.mmd; tes git 9/9, web-lib 38/38, kh-web 6/6, arsip 6/6; f10 dikecualikan |
| prd-f7-03-milestone-otomatis | Pemilik memutuskan: milestone berikutnya mulai otomatis atau diusulkan di Chat? | Keputusan pemilik: Diusulkan di Chat dan menunggu persetujuan pemilik (rekomendasi) |
| qa-ulang-runs-id | Uji ulang GET /api/runs/:id untuk run backlog | run-detail-api 5 lulus 0 gagal; server nyata GET /api/runs/rb-real 200 (data ditanam via Store), nope 404; docs/bukti/qa-ulang-runs-id/bukti.json |
| sec-symlink-allowedroots | Pengecekan path backlog tidak mengikuti symlink/junction (skill terpasang adalah junction ke repo kit) | npm test 359 lulus/0 gagal/1 skip; tsc bersih; docs/bukti/sec-symlink-allowedroots/{bukti.json,tes.json,alur.mmd} |
| ux-sinkron-lofi3 | Sinkronkan UX.md dengan lima usulan lo-fi Fase 3 yang disetujui pemilik | grep 5 frasa di docs/UX.md baris 57,315,322-325 |
| tm01-jaminan-tim-data | Jaminan tim sebagai data: tim kedua, tim rusak, agent di luar tim | test/tim-data.test.ts+teams.test.ts 10 lulus; 2 pengecualian backlog-flow.ts tercatat; docs/bukti/tm01-jaminan-tim-data/bukti.json |
| rw02-ui-riwayat-audit | Layar Riwayat dan Banding: audit dan perbaikan | typecheck+build lulus, audit ui-craft 0 tinggi; docs/bukti/rw02-ui-riwayat-audit/bukti.json |
| ui-varian-proyek | Varian Layar proyek: run lama baca saja dan sesi dari desktop | tsc server+web bersih, npm test 366 lulus, bukti docs/bukti/ui-varian-proyek/bukti.json (screenshot 1440/375 terang+gelap) |
| rw03b-fe-run-lama | Buka run lama baca saja: Chat, riwayat batch, bukti | archive-run-web.test 7 lulus, npm test lulus, tsc+vite build bersih; docs/bukti/rw03b-fe-run-lama/bukti.json |
| rw03c-fe-banding | Banding dua run tersambung | compare-web.test 4 lulus, npm test+tsc+vite build bersih; docs/bukti/rw03c-fe-banding/bukti.json |
| ui-critic-fase3 | Kritik tampilan Fase 3: Riwayat, Banding, run lama, sesi desktop dibanding lo-fi dan hi-fi | putusan FIX: 7 perbaikan berprioritas; bukti dibaca dari docs/bukti rw02/rw03*/dd04/lp05 |
| fe-hapus-rute-kesehatan-kit | Hapus rute kembar /kesehatan-kit (usulan 1 lo-fi, disetujui pemilik) | tsc web bersih, web.test 1 lulus, grep kesehatan-kit kosong |
| pf-kit-health-metrik | Layar Kesehatan kit menampilkan angka batch yang sebenarnya (token per milestone, revisi berulang, backlog melar, waktu menunggu pemilik) | kit-health-web.test 8 lulus, e2e F9-04 lulus, npm test+tsc bersih; docs/bukti/pf-kit-health-metrik/bukti.json |
| pf-tim-pesan-rusak | Pesan tim rusak (berkas dan bagian yang salah) tampil di layar Run baru dan Kesehatan kit | new-run-tim.test 4 lulus, e2e F1-E1 lulus, npm test 408 lulus, tsc bersih; docs/bukti/pf-tim-pesan-rusak/bukti.json |
| pf-tim-hardcode | Nama perintah tim tidak lagi tertulis di kode alur backlog; template dibaca dari data tim | backlog-flow.ts tanpa '/fullstack-dev:'; tim-data+backlog-flow+review-api tes lulus, npm test 399 lulus, tsc bersih; docs/bukti/pf-tim-hardcode/bukti.json |
| pf-hook-desktop-batas | Hook sesi desktop tidak bisa dibanjiri atau ditahan tanpa batas dari jaringan tailnet | desktop-guard+desktop.test 18 lulus, tsc bersih; docs/bukti/pf-hook-desktop-batas/bukti.json |
| pf-delete-run-desktop | Menghapus run desktop yang sesinya masih hidup tidak membuat server galat atau menahan izin tanpa ujung | desktop-delete+desktop.test 18 lulus, npm test 404 lulus, tsc bersih; docs/bukti/pf-delete-run-desktop/bukti.json |
| pf-fe-run-lama-status | Run lama (baca-saja) menampilkan status akhir atau Terhenti, bukan status hidup | archive-run-web.test 8 lulus, tsc web bersih, npm test 396 lulus (tanpa screenshot) |
| pf-ui-riwayat-banding | Rancang ulang tampilan Riwayat dan Banding: data kosong tampil "-", kartu run belum selesai "Masih jalan", token total di 375, tanpa catatan lo-fi | tsc web bersih, audit ui-craft 0 temuan 375/1440; docs/bukti/pf-ui-riwayat-banding/bukti.json |
| pf-ui-desktop-grafik | Sesi desktop: grafik berskala sama, tanpa cincin oranye di sesi utama, kartu izin "sesi utama" sesuai lo-fi dan tak terpotong di 375 | tsc web bersih, web-lib.test 40 lulus, audit ui-craft 0 tinggi/sedang; docs/bukti/pf-ui-desktop-grafik/bukti.json |
| pf-ui-desktop-bar | Sesi desktop: bar atas dengan token dan durasi berlabel, tanpa nama dobel; rancangan layar Riwayat, Banding, Run lama, dan Sesi desktop masuk DESIGN.md | tsc bersih, audit ui-craft 0 tinggi/sedang 375+1440; DESIGN.md rancangan layar; docs/bukti/pf-ui-desktop-bar/bukti.json |
| pf-fe-banding-data | Banding dan Riwayat menampilkan angka yang sama: item selesai dan batch dihitung benar, data tak tercatat "-" | compare-web+history-api 12 lulus, npm test 404 lulus, tsc bersih; docs/bukti/pf-fe-banding-data/bukti.json |
| pf-fe-judul-run | Judul run seragam di Riwayat, Run lama, dan Banding dari satu sumber | run-title-web+archive-run-web 10 lulus, npm test 411 lulus, tsc web bersih |
| pf-fe-desktop-data | Sesi desktop: skala grafik, token dan durasi, nama, dan format path proyek konsisten dari data | web-lib.test 41 lulus, npm test 411 lulus, tsc bersih (displayPath, token '–', 'Izin · sesi utama'; tanpa screenshot) |
| pf-qa-ulang | Uji ulang sekali setelah semua perbaikan Fase 3 | e2e penuh 90 lulus 3 gagal; F1-E1 dan F9-04 lulus; sisa: F4-08 tes usang, F8-03 dd01 tanpa bukti, F1-E2 flaky; docs/bukti/pf-qa-ulang/bukti.json |
| af-policy-path-gitbash | Perintah dengan path gaya Git Bash (/c/Users/...) kini ditanyakan ke pemilik, bukan lolos diam-diam | policy.test 56 lulus (5 kasus merah sebelumnya), tsc bersih; docs/bukti/af-policy-path-gitbash/bukti.json |
| af-replay-halaman | Layar memutar ulang semua event run per halaman, bukan hanya 5000 pertama | store-replay.test 3 lulus (2 merah sebelumnya), security.test diperbarui 8 lulus, npm test+tsc bersih (tanpa bukti.json) |

## Ide / nanti (diparkir, belum dikerjakan)

- arsitektur-7a-spike: Perbarui ARCHITECTURE 7A dan T1 sesuai hasil spike (nama alat Agent, selesai lewat task_*, tutup sesi setelah tugas latar kosong) - asal: f12-spike-asumsi; harus selesai sebelum item Harness
- hapus-web-lama-catatan: Saat hapus web lama: ganti nama web/app.html jadi index.html, base Vite ke '/', prefix static dan index di src/server.ts - asal: f04-vite-boilerplate (penyimpangan disengaja: dilayani di /app/)
- kontrak-sisa-fase1: Skema kontrak tersisa: Config baru, RunDetail/AgentDetail/Batch/Milestone, event SSE activity/batch/milestone; ganti nama skema V2 ke nama final - asal: f03-skema-kontrak
- tes-http-run-read-only: Uji lapisan HTTP untuk galat run_read_only - asal: f14
- isi-last-command-id: Isi lastCommandId di daftar folder setelah commandId disimpan di tabel runs - asal: rb02
- sc01-celah-sse: Celah event pada SSE bila >5000 event tertunda; panduan tailscale serve tetap 127.0.0.1 - asal: sc01 (cek pengguna hanya untuk Host *.ts.net)
- pasang-conductor-server: Pasang Conductor di server.ts/main.ts dan hapus cek busy/capacity bawaan Harness - asal: rb03a
- rb05-lembar-folder-hp: Lembar bawah pilih folder untuk HP - asal: rb05
- rb05-ui-critic: ui-critic untuk Run baru dan Daftar proyek (agent rb05 menyebut tidak perlu; pemilik putuskan) - asal: rb05
- seed-07-sandbox-asli: Hubungkan impor run asli 07_Sandbox (transcriptRoot) ke npm run seed bila ada - asal: lp04
- lp02-sisa-tindak-lanjut: Tindak lanjut lp02: FreeFlow tunggu background_tasks kosong; tipe AgentActivity web pakai kontrak; endpoint batas 200 langkah - asal: lp02-aktivitas-agent
- hp05-tindak-lanjut-plugin: Tulis ulang langkah pasang plugin di README setelah plugin crew-control bisa dipasang (F10) - asal: hp05-dokumen-jalankan; plugin.json dan marketplace belum ada
- hp05-tindak-lanjut-vapid: Tambah CREW_VAPID_SUBJECT di .env.example dan src/main.ts bersama fitur push - asal: hp05-dokumen-jalankan; ada di ARCHITECTURE/README tapi belum di kode
- hp05-tindak-lanjut-tailscale: Verifikasi langkah tailscale serve dan disable flow-viewer di mesin pemilik - asal: hp05-dokumen-jalankan; tidak bisa diuji di sandbox
- lp12a-tindak-lanjut-topbar: Topbar: fase untuk run Selesai, prop teks desktop, tampilan token persis; tipe Run perlu title dan teamId - asal: lp12a-fe-proyek-data; status Selesai terpetakan ke Dihentikan; cast lokal untuk RunV2
- ch02-tindak-lanjut-fe: Chat: tampilkan keputusan 'Selalu setujui' dengan benar, beri tahu UI kapan tombol boleh tampil, cegah aturan ganda - asal: ch02-izin-aturan; chatItems.ts:18 menampilkan always sebagai Ditolak; tidak ada dedupe aturan
- pb03-tindak-lanjut-kartu: Layar proyek: baca ?kartu=tertua dan gulir Chat ke kartu tertua - asal: pb03-fe-daftar; tautan Jawab hanya membuka proyek; sentuh ProjectContainer.tsx setelah lp12b/ch04
- ll02-tindak-lanjut-sesi: Tulis baris sessions (end=detached) dan tes Lanjut saat proses masih ditutup - asal: ll02-jeda-panjang; sesi terlepas hanya di memori; restart mengubah paused terlepas jadi disconnected; kasus Lanjut saat penutupan belum dites
- lp12b-tindak-lanjut-spa: Server: layani fallback SPA untuk /app/proyek/:id (buka URL langsung memberi 404 JSON) - asal: lp12b-fe-peta
- lp12b-tindak-lanjut-uji-peta: Uji peta tetap saat tab Detail dan pertanyaan masuk, setelah slot chat tersambung - asal: lp12b-fe-peta; tunggu ch04 dan lp12c
- lp12c-tindak-lanjut: Detail agent: tampilkan jenis perubahan file dan daftar MCP (butuh keputusan kontrak); uji zoom tetap di browser - asal: lp12c-fe-detail-agent; AgentDetail.files hanya path, tidak ada MCP di kontrak; tak ada screenshot
- ll03-tindak-lanjut: Limit: tambah limitResetAt di kontrak Run, blokir Lanjut manual sebelum reset, notifikasi judul tab dan bunyi (fe) - asal: ll03-limit-jadwal; limitResetAt disimpan lewat cast; resume manual melanjutkan lebih awal
- ch04-readonly-link: Banner Baca saja: tautan ke run terakhir di dalam banner - asal: ch04-fe-chat; prop readOnly hanya string, Link dirender di bawah ChatPanel
- chat-teks-agent-markdown: Chat: teks agent markdown dengan tombol Salin, pesan sistem batch/limit/bad/rule - asal: ch04-fe-chat; terbuka di laporan agent
- preview-url-docs: Betulkan URL pratinjau komponen di KOMPONEN.md dan DESIGN.md (web/preview.html) - asal: hapus-web-lama
- ch05-screenshot: Screenshot kartu izin dan tampilan Gagal/Terputus/Jeda limit di browser (T4 2 langkah, T4b 4 langkah) - asal: ch05-fe-izin; juga alwaysRule belum diisi (kontrak Message tanpa pola), alasan panjang di TopBar terpotong 80 karakter
- park-peta-drag: Peta: geser dengan drag (sekarang hanya gulir) - asal: lp13-perbaikan-kritik
- park-langkah-alat: Garis Langkah alat per agent Jalan (maks 1 baris) - asal: lp13-perbaikan-kritik
- park-bersih-xyflow: Hapus @xyflow/react dan mapView.ts yang tak terpakai - asal: lp13-perbaikan-kritik
- park-rel-lompat: Rel melompati tahap (be ke qa) berbentuk kurva; rel pembalik fork saling menimpa - asal: lp13-perbaikan-kritik
- park-prd-f2-07-path-penuh: Ambigu PRD F2-07: peringatan menampilkan path penuh atau hanya nama folder - asal: qa-fase1; sarankan agent prd
- park-prd-f5-06-sudah-dijawab: Ambigu PRD F5-06: perangkat kedua belum menampilkan teks 'sudah dijawab' - asal: qa-fase1; sarankan agent prd
- fx-ui-model-run-penataan: Tata tampilan model run di bilah atas layar proyek (span polos dari fx-fe-layar-proyek-model) - asal: fx-fe-layar-proyek-model; juga tinjau teks peran Orkestrator di Detail
- fx-fe-pengaturan-daftar-proyek: Tombol Pengaturan di Daftar proyek (onOpenSettings) belum tersambung - asal: fx-fe-pengaturan
- pasang-usage-harness-terbuka: Usage harness: buat baris items baru bila belum ada di cermin backlog; uji jalur limit/detached - asal: pasang-usage-harness
- kh01a-terbuka: Kesehatan kit: waktu menunggu izin di dalam sesi terhitung waktu kerja; respons belum di modul kontrak - asal: kh01a-metrik-dasar (kh01b/kh02)
- kh02-terbuka: API Kesehatan: drill waitMs belum memakai pertanyaan terlama (messageId); partial selalu false - asal: kh02-api-kesehatan (kh01b)
- kh04-gaya-drill: Kesehatan kit: tata daftar asal (drill) yang masih markup polos - asal: kh04-fe-kesehatan
- kh04-tautan-pesan: Kesehatan kit: halaman proyek membaca ?pesan= dan ?item= lalu menggulir ke sana - asal: kh04-fe-kesehatan
- kh04-terbuka: Kesehatan kit tersambung: tanggal milestone di API, kolom tabel bisa diurut server, median waktu menunggu, run tanpa proyek tanpa tautan - asal: kh04-fe-kesehatan (kh01b)
- bug-layar-proyek-cek-browser: Cek browser perbaikan status run selesai dan bar Agent (run 7b21dfc0) - asal: bug-layar-proyek-status-agent; buka /proyek/<id> desktop dan HP <900px
- kh-be-basis-token: Satukan basis token total Kesehatan kit dengan jumlah per agent - asal: kh-fix-kesehatan-1; tokensTotal (kit-health.ts) dijumlah dari semua sesi, token per agent dari aktivitas; selisih 1,6 jt vs 922,6 rb
- kh-critic-kesehatan-2: Kritik ulang layar Kesehatan kit (putaran 2) - asal: kh-fix-kesehatan-1; hierarki kolom Yang perlu diurus berubah; maks putaran terakhir
- qa-bug-01-mutasi: Buktikan tes label Dihentikan gagal bila bug kembali - asal: qa-bug-layar-proyek-status; F2-BUG-01 belum dimutasi
- kit-rujukan-bukti-agen: Rujukan kontrak bukti di agent fe/be/ui-designer/qa/cyber dan mode crew di run - asal: f07-kit-team-json; ARCHITECTURE 4.2 butir 3 dan 4
- flaky-kit-health-api: Tes GET /api/kit-health kadang gagal saat suite berjalan paralel - asal: rv01-bukti-scan
- skrip-next-skip-checkpoint: next --skip-checkpoint di backlog.js agar mode crew tidak bergantung instruksi - asal: f10-kit-run-crew
- rv04-uji-klik-review: Uji klik layar Review (Lightbox, catatan, Setujui) dan cek gelap/375 dengan mata - asal: rv04-ui-review; belum diuji klik; verdict gelap 2 temuan token-warna perlu dipastikan false positive
- seed-tulis-bukti-json: Seed menulis bukti.json agar baris bukti seed tidak 403; uji symlink di OS yang mengizinkan - asal: rv02-bukti-sajikan
- rv05-gaya-rv-md: Gaya .rv-md untuk daftar dan tabel markdown di kartu bukti - asal: rv05-fe-render-bukti
- rv05-aset-mockup-relatif: Arahkan aset relatif mockup HTML ke /api/evidence/:id/asset - asal: rv05-fe-render-bukti
- rv-container-review: Container yang memanggil loadBody dan mengisi ReviewView - asal: rv05-fe-render-bukti; belum ada container pemakai ReviewView
- bk03-follow-team-json: Template Ubah backlog dan konfigurasi backlog dibaca dari team.json (bukan di kode) - asal: bk03-flow-usulan (jalan pintas ditandai di kode; pemulihan khusus bila sesi Ubah gagal juga belum ada)
- hp01-kritik: ui-critic: nilai tampilan HP (FolderSheet dan MobileProjectView) - asal: hp01-ui-mobile (komponen baru belum dinilai kritikus)
- tl02-ui-gaya: ui-designer: bentuk akhir timeline dan tombol alih Grafik/Timeline (gaya sementara; perbarui DESIGN.md baris 'dihapus' dan KOMPONEN.md) - asal: tl02-timeline (MapPane memakai token yang ada tanpa desain)
- nt04-tindak-lanjut: Ukur kontras WCAG AA panel Pengaturan terang/gelap dan tes hook notifikasi - asal: nt04-fe-pengaturan
- nt04-ui-pintu-hp: ui-designer: pintu Pengaturan di tab bar HP - asal: nt04-fe-pengaturan
- bk05-tindak-lanjut: Batch yang sesinya gagal/dihentikan ditutup (endedAt), run jeda karena commit gagal tidak memakai kapasitas, tes rute HTTP decision, tes kit-health tidak stabil - asal: bk05-flow-henti dan bk04-flow-batch
- bk06-tindak-lanjut: Pesan 'Batch N selesai' membawa ref.batchId; id ganda DecisionCard; fokus otomatis kotak ketik setelah Ubah (ui-designer); uji e2e alur backlog dengan fake-claude - asal: bk06-fe-milestone
- rv03-tindak-lanjut: Setelah Setujui: milestone berikutnya mulai otomatis atau diusulkan dulu (selaraskan kriteria F7 dan ARCHITECTURE 7.C); tes review-api tidak bergantung skrip backlog di home - asal: rv03-api-review; butuh keputusan pemilik
- rv06a-bukti-multi: Review: tampilkan semua entri bukti per item, bukan hanya yang pertama - asal: rv06-fe-review (shortcut di ReviewItem)
- rv06b-jumlah-berkas: Review: jumlah berkas commit asli di kepala batch (field baru di kontrak Batch) - asal: rv06-fe-review (sementara memakai jumlah item berbukti)
- rv06c-catatan-tersimpan: Review: catatan perbaikan tidak hilang saat halaman dimuat ulang; status Disetujui dari server - asal: rv06-fe-review (catatan hanya di state, jam klien)
- rv06d-uji-milestone-asli: Review: uji dengan milestone asli (seed demo tanpa folder proyek, kini 404) - asal: rv06-fe-review (diuji lewat mock API saja)
- dk02a-arsip-volume: Uji arsip pada volume besar (run panjang, ribuan event) - asal: dk02-qa-data-lengkap (volume besar dan tes mutasi belum diuji)
- nt02a-vapid-subjek: Pemberitahuan: isi CREW_VAPID_SUBJECT asli (bawaan mailto:admin@localhost.invalid) dan uji kirim ke HP sungguhan - asal: nt02-webpush (belum dicoba ke layanan push asli; baris langganan mati tetap di DB)
- hp02a-cek-stop-375: HP: periksa konfirmasi Stop dan layar Review di 375 px dengan data nyata - asal: hp02-fe-mobile (screenshot Stop tidak diperiksa; Review 375 memakai screenshot rv06)
- sec-low-laju-sse: Batas laju per pengguna Tailscale, batas koneksi SSE, sapu kunci kedaluwarsa - RENDAH cyber-fase2 (security.ts:73). Asal: cyber-fase2.
- sec-low-langganan-push: Batasi jumlah langganan push dan kirim notifikasi paralel terbatas - RENDAH cyber-fase2 (server.ts:195, notifier/index.ts:26). Asal: cyber-fase2.
- sec-low-akses-berkas: Sempitkan allowedRoots CLI backlog dan tolak symlink ke berkas rahasia pada bukti - RENDAH cyber-fase2 (backlog/index.ts:51, evidence/files.ts:50). Asal: cyber-fase2.
- sec-low-vapid-mermaid: Catat vapid.json di Windows dan naikkan mermaid bila perbaikan tersedia - RENDAH cyber-fase2 (webpush.ts:31, package.json). CSP unsafe-inline dibiarkan. Asal: cyber-fase2.
- kh01b-fe-tampil: Kesehatan kit: tampilkan 5 angka baru (token per milestone, waktu menunggu pemilik total/median, revisi berulang, backlog melar) di layar - asal: kh01b-metrik-batch (buildMetrics di web/src/app/lib/kitHealth.ts masih value null; pertanyaan dari run tanpa sesi/milestone tidak dihitung)
- sec-db-ditolak: Commit otomatis: berkas *.db kini selalu ditolak; proyek yang sengaja menyimpan .db di git perlu pengecualian, dan sambungan exit(1) di main.ts belum diuji sebagai proses - asal: sec-penahan-rahasia-commit dan sec-tailscale-daftar-kosong
- ui-tombol-berhenti-push: Tombol berhenti langganan notifikasi di panel Pengaturan - asal: sec-rendah-push-klien; hook unsubscribe() sudah ada, tombol belum
- be-skema-sse-message-v2: Skema event SSE message masih Message v1 (milestone/decision berisiko gagal validasi) - asal: bug-run-detail-milestone-500; src/contract/messages.ts baris 92
- sdb-skema-lama-messages-source: DB lokal lama (crew.db, demo.db, real-test.db) tanpa kolom source di tabel messages; tidak ada run backlog nyata untuk diuji - asal: qa-ulang-runs-id
- tes-a3-glob-posix: Tambah tes A3 untuk Glob absolut gaya POSIX (/etc/*) - asal: bug-policy-a3-glob-absolut; tes A3 hanya punya kasus Glob gaya Windows

## Ditolak

- tl01-timeline: Layar proyek: tampilan timeline (batang agent paralel) dan tombol alih grafik/timeline (Salah status saat impor (harus diparkir); diganti tl02-timeline)
- bug-a3-glob-absolut: Perbaiki tes kebijakan A3: Glob absolut harus ask, kini allow (Duplikat bug-policy-a3-glob-absolut)
- keputusan-rute-kesehatan: Hapus rute kembar /kesehatan-kit (usulan 1 lo-fi, disetujui pemilik) (id diganti fe-hapus-rute-kesehatan-kit)
- nt01-tombol-bunyi: Tombol bunyi mati/hidup di Pengaturan atau NavRail, tersambung ke useNotify (Diganti fx-ui-pengaturan dan fx-fe-pengaturan)
- park-tes-symlink-win: Tes server POST /api/runs gagal di Windows (symlink EPERM) (Diganti fx-tes-symlink-win)
- fx-selidiki-e2e-f5-03b: Selidiki e2e F5-03b yang gagal sekali di putaran penuh (duplikat fx-selidiki-flaky-laju (F5-03b))
- kh-tes-waktu-rapuh: Tes kit-health-api bawaan 30 hari rapuh (selisih 1 ms) (diperbaiki di kh01b-metrik-batch (satu NOW bersama di test/kit-health-api.test.ts))
- nt01a-langganan-mati: Pemberitahuan: langganan HP mati (404/410) ditandai, bukan dihapus; selaraskan ARCHITECTURE H.2 dan kriteria nt02 dengan aturan arsip tanpa DELETE (dikerjakan di nt02-webpush: 404/410 dan DELETE menandai DEAD, ARCHITECTURE diperbarui)
- nt01b-pasang-notifier: Pemberitahuan: pasang startNotifier saat server mulai (main.ts) (dikerjakan di nt02-webpush: startNotifier dipasang di main.ts)
- sec-batas-laju-sse: Batas laju per pengguna Tailscale, batas koneksi SSE, sapu kunci kedaluwarsa (diganti versi diparkir)
- sec-batas-langganan-push: Batasi jumlah langganan push dan kirim notifikasi paralel terbatas (diganti versi diparkir)
- sec-sempit-akses-berkas: Sempitkan allowedRoots CLI backlog dan tolak symlink ke berkas rahasia pada bukti (diganti versi diparkir)
- sec-catatan-vapid-mermaid: Catat vapid.json di Windows dan naikkan mermaid bila perbaikan tersedia (diganti versi diparkir)
- qa-ulang-f8-02-03: Uji ulang F8-02 (rasio bukti) dan F8-03 (diagram be) (Pemilik 18 Nov: Fase 2 ditutup; F8-02/F8-03 dihitung dari item asli (PRD 1.3), uji ulang ke-2 tidak dijalankan (rem rantai perbaikan))
- f8-diagram-f10-kit-run-crew: Tambah diagram bukti untuk f10-kit-run-crew (F8-03) (Pemilik 18 Nov: Fase 2 ditutup; F8-03 kini tidak menghitung item dokumen kit (PRD 1.3))

