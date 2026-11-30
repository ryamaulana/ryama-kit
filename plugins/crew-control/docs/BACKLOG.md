# Backlog - crew-control

Diperbarui otomatis oleh backlog.js. Jangan edit tangan; ubah lewat perintah atau agent backlog.

**Progres: 71/94 selesai** · berjalan 0 · siap 14 · menunggu 7 · gagal 2

## Siap dikerjakan

| ID | Jenis | Judul | Agent | Nilai/Usaha |
|---|---|---|---|---|
| be-tutup-selalu-setujui | be | Pilihan selalu setujui dimatikan karena aturannya tidak bisa dibatalkan | be | urgent/s |
| be-akses-lewat-proksi | be | Orang di jaringan Tailscale tidak bisa masuk tanpa terdaftar dengan menyamar sebagai laptop sendiri | be | urgent/s |
| be-git-opsi-global | be | Perintah git berbahaya tetap ditanyakan walau ditulis dengan opsi tambahan | be | urgent/s |
| be-e2e-folder-aman | be | Server uji hanya bisa menghapus folder uji di direktori temp komputer | be | urgent/s |
| qa-energi-detail | qa | Uji ujung ke ujung: meter energi, laporan fase, detail gedung, angka sama dengan sumbernya | qa | high/m |
| be-tes-tahanan-goyah | be | Tes batas permintaan izin yang kadang gagal dibuat stabil agar hasil uji bisa dipercaya | be | high/s |
| be-hentikan-sesi-terminal | be | Tombol Hentikan benar-benar menghentikan sesi yang berjalan di terminal; antrean run berjalan lagi setelah server dimulai ulang | be | high/m |
| be-skill-penghuni-tamu | be | Penghuni tetap dan tamu skill muncul di gedung pada pemakaian nyata | be | high/m |
| be-item-agent-langsung | be | Nomor item agent tampil selagi agent masih bekerja | be | high/s |
| be-meter-dari-backlog | be | Meter hemat atau boros dihitung dari item yang benar-benar selesai | be (opus) | high/m |
| be-saran-perintah | be | Saran perintah saat mengetik garis miring muncul lagi termasuk dari plugin yang terpasang; tombol Lanjut backlog mengisi perintah yang lengkap | be | high/m |
| be-notifikasi-tautan | be | Ketuk notifikasi di HP membuka halaman Butuh kamu dan bukan alamat yang tidak ada | be | high/s |
| fe-ruangan-gedung | fe | Ruangan di dalam gedung tergambar sesuai desain dan angka bendera meja benar | fe | high/m |
| fe-kota-kamera-peta | fe | Semua gedung bisa dijangkau di Kota dan peta kecil berisi serta memindahkan pandangan | fe | high/m |

## Menunggu dependensi

| ID | Judul | Menunggu |
|---|---|---|
| qa-ulang | Uji ulang satu kali setelah semua perbaikan dari temuan Pengujian | be-tutup-selalu-setujui, be-tes-tahanan-goyah, be-akses-lewat-proksi, be-izin-tampil-utuh, be-git-opsi-global, be-e2e-folder-aman, be-hentikan-sesi-terminal, be-skill-penghuni-tamu, be-item-agent-langsung, be-meter-dari-backlog, be-laporan-energi-benar, be-pemanggilan-lengkap, be-saran-perintah, be-notifikasi-tautan, fe-jawab-butuh-kamu, fe-ruangan-gedung, fe-kota-kamera-peta, fe-laporan-energi-angka, fe-detail-pemanggilan |
| be-izin-tampil-utuh | Perintah yang minta izin terkirim utuh sehingga ekornya tidak tersembunyi saat disetujui | be-tutup-selalu-setujui |
| be-laporan-energi-benar | Laporan energi memuat semua fase beserta lantainya dan pembanding run sebelumnya | be-meter-dari-backlog |
| be-pemanggilan-lengkap | Data tiap pemanggilan di Detail gedung memuat item dan model dan token dan alat serta status gagal | be-meter-dari-backlog |
| fe-jawab-butuh-kamu | Semua pertanyaan dan pilihan ganda dan semua gambar desain bisa dijawab dari layar | be-izin-tampil-utuh |
| fe-laporan-energi-angka | Angka Laporan energi tampil benar dan mudah dibaca | be-laporan-energi-benar |
| fe-detail-pemanggilan | Tabel pemanggilan Detail gedung lengkap dan kegagalan agent terlihat | be-pemanggilan-lengkap, fe-jawab-butuh-kamu |

## Gagal (perlu keputusan)

| ID | Judul | Alasan |
|---|---|---|
| qa-kota-gedung | Uji ujung ke ujung: kota, gedung, lantai, penghuni, tamu, aktivitas hidup, laptop dan HP | Tidak dijalankan ulang: tanpa perubahan produk hasilnya sama (gaps_found 19/26, 5 isu produk, rincian di kegagalan pertama dan docs/bukti/qa-kota-gedung/). Menunggu item fase Perbaikan, diverifikasi di qa-ulang. |
| qa-tunggu-kendali | Uji ujung ke ujung: jawab izin/keputusan/desain, notifikasi, mulai-antre-hentikan run, satu lokasi data | Tidak dijalankan ulang tanpa perbaikan produk: 20 lulus 7 gagal, 6 isu. Rincian docs/bukti/qa-tunggu-kendali/ (ringkasan.md). Diverifikasi di qa-ulang. |

## Selesai

| ID | Judul | Bukti |
|---|---|---|
| pra-gerbang-desain | Persetujuan desain dari HP: judul pertanyaan "Gerbang desain" dan path ekspor di perintah gerbang 1 dan gerbang 2 | grep verifikasi lulus; lofi.md dan ui-direction.md berjudul Gerbang desain dengan baris Ekspor: docs/desain/ekspor/<folder>/. Self-check: LULUS |
| pra-laporan-json | Laporan metrik fase bisa keluar sebagai angka mentah (backlog.js laporan --json) supaya laporan energi sama persis | laporan --json valid (velocity, fase, mutu); teks lama tidak berubah; SKILL.md diperbarui. Self-check: LULUS |
| kerangka-klien | Kerangka tampilan baru (folder client) dan cara menjalankan di laptop: satu perintah untuk dev dan build | npx tsc --noEmit -p client && npx vite build client lulus; client/dist berisi index.html + assets. Self-check: LULUS |
| kontrak-kota-energi | Kontrak data kota, gedung, energi, pengaturan, dan aliran langsung (skema bersama server dan tampilan) | node --import tsx --test test/contract-kota-energi.test.ts: 11 lulus 0 gagal; docs/bukti/kontrak-kota-energi/bukti.json. Self-check: LULUS |
| kontrak-tunggu-kendali | Kontrak data kotak tunggu, perintah, mulai run, dan kode galat baru (skema bersama) | node --import tsx --test test/contract-tunggu-kendali.test.ts test/contract.test.ts: 14 lulus 0 gagal; tsc bersih; docs/bukti/kontrak-tunggu-kendali/bukti.json. Self-check: LULUS |
| skema-db | Tempat menyimpan data baru: tipe gedung, nomor petak, penghuni, tamu, data bolong, antrean run | node --import tsx --test test/store-kota.test.ts test/store.test.ts: 19 lulus 0 gagal; arsip-lengkap.test.ts lulus; docs/bukti/skema-db/bukti.json. Self-check: LULUS |
| token-impor | Warna, huruf, dan gaya dasar dari desain yang disetujui dipasang di tampilan baru | tokens.css identik docs/design-tokens.css (verify lulus); fonts.css + base.css + font lokal di client/public/font. Self-check: LULUS |
| tracer | Jalur tipis ujung ke ujung: halaman Pengaturan di tampilan baru membaca batas run dan ambang energi dari server dan database | settings-api.test.ts 2 lulus 0 gagal; tsc client bersih; vite build berhasil; server port 47911: curl /pengaturan -> index.html #root, curl /api/settings -> Settings JSON (2040000, 20, maxRuns 1). Self-check: LULUS |
| be-lokasi-data | Satu lokasi data untuk semua cara menyalakan server, dan tes otomatis dilarang menyentuh data asli | node --import tsx --test test/paths.test.ts test/seed.test.ts = 5 lulus 0 gagal; tsc bersih; node --check hooks/start-server.cjs ok; Self-check: LULUS; docs/bukti/be-lokasi-data/bukti.json |
| be-keamanan-akses | Akses hanya dari laptop sendiri atau HP dengan login Tailscale terdaftar; situs lain tidak bisa mengirim aksi | verify 19 lulus 0 gagal; test/server.test.ts 19 lulus 0 gagal; 3 baris tes lama diperbarui dengan persetujuan pemilik (security.test.ts:47-50, security-low.test.ts:27, server.test.ts:74); Self-check: LULUS |
| be-keamanan-hook | Hook Claude Code hanya diterima dari laptop sendiri dan dibatasi per sesi | security-hook+desktop+desktop-guard tests: 21 lulus 0 gagal; tsc bersih; Self-check: LULUS |
| be-skills | Penghuni tetap dan tamu tiap lantai: hanya skill yang terbukti termuat yang tercatat | node --import tsx --test test/skills.test.ts: 4 lulus 0 gagal; tsc 0 galat; Self-check: LULUS |
| be-waiting-daftar | Daftar hal yang butuh kamu dari semua gedung: izin, keputusan, persetujuan desain, dan yang kedaluwarsa | node --import tsx --test test/waiting-daftar.test.ts: 4 lulus 0 gagal; Self-check: LULUS; docs/bukti/be-waiting-daftar/bukti.json |
| be-waiting-jawab | Menjawab izin, keputusan, dan persetujuan desain dari laptop atau HP, termasuk gambar desainnya, dengan aman | node --import tsx --test test/waiting-jawab.test.ts: 7 lulus 0 gagal; tsc bersih; Self-check: LULUS; docs/bukti/be-waiting-jawab/bukti.json |
| be-energi-meter | Meter energi hemat/normal/boros dan ambang yang bisa diubah di Pengaturan | energy-meter+settings-energi+settings-api tests: 18 lulus 0 gagal; tsc bersih; Self-check: LULUS; docs/bukti/be-energi-meter/bukti.json |
| be-energi-laporan | Laporan energi per fase dan per lantai dengan angka yang sama persis dengan laporan backlog | node --import tsx --test test/energy-laporan.test.ts: 7 lulus 0 gagal; tsc bersih; Self-check: LULUS; docs/bukti/be-energi-laporan/bukti.json |
| be-pengaturan-push | Notifikasi HP: tombol uji kirim dan penolakan alamat langganan yang tidak aman | push-test-route+notifier+push-pwa+webpush tests: 21 lulus 0 gagal; tsc bersih; Self-check: LULUS; docs/bukti/be-pengaturan-push/bukti.json |
| be-perintah | Saran perintah plugin saat mengetik "/" dan penolakan perintah khusus terminal | node --import tsx --test test/commands.test.ts test/teams.test.ts: 10 lulus 0 gagal; tsc bersih; Self-check: LULUS |
| be-run-kendali | Mulai, antre, dan hentikan run dari gedung dengan aturan izin yang sama seperti sebelumnya | node --import tsx --test test/antre-run.test.ts test/stop-run.test.ts test/conductor.test.ts: 22 lulus 0 gagal; tsc bersih; Self-check: LULUS |
| be-pencatatan-gedung | Gedung muncul sendiri untuk tiap folder sesi Claude Code, dengan tipe, nomor petak, dan pemanggilan agent yang tercatat per item | Self-check: LULUS; node --import tsx --test pencatatan-gedung+desktop+activity = 25 lulus 0 gagal; tsc bersih. SEBAGIAN: transcript_path/agent_type belum tersimpan (PERLU-FILE src/store/types.ts, queries3.ts) |
| be-pencatatan-skill-pesan | Skill yang dimuat atau dipanggil dan permintaan izin/keputusan tercatat lengkap dengan lantai peminta | Self-check: LULUS; node --import tsx --test pencatatan-skill-pesan+harness+desktop = 37 lulus 0 gagal; tsc bersih |
| be-kota-ringkas | Daftar semua gedung di kota dengan lampu, tanda masalah, meter, dan hapus dari kota | node --import tsx --test test/city-ringkas.test.ts test/gaps.test.ts: 9 lulus 0 gagal; tsc bersih; Self-check: LULUS |
| be-gedung | Isi satu gedung: lantai per agent dengan status, penghuni, tamu, fase berjalan, dan tombol Mulai/Hapus beserta alasannya | Self-check: LULUS; node --import tsx --test city-gedung = 8 lulus 0 gagal; tsc bersih; bukti.json ada |
| be-detail | Detail gedung: sesi, pemanggilan agent, item per fase, kejadian, dan angka yang sama dengan sumbernya | Self-check: LULUS; node --import tsx --test city-detail = 4 lulus 0 gagal; tsc bersih; bukti.json ada |
| be-live | Tampilan ikut berubah dalam <= 3 detik lewat satu aliran kabar global | node --import tsx --test test/live.test.ts: 5 lulus 0 gagal; tsc bersih; Self-check: LULUS |
| be-perakitan | Semua bagian server dirakit: rute baru terpasang, penanda data bolong menyala, tampilan baru disajikan | node --import tsx --test test/perakitan.test.ts test/server.test.ts: 23 lulus 0 gagal; tsc bersih; Self-check: LULUS |
| ui-sprite-kota | Gambar kota air isometrik: daratan, jalan, kanal, gedung, jendela, bendera, dan peta kecil (satu waktu tetap, pemandangan diam) | npm run sprites + cek 4 berkas: LULUS (daratan 4000x2640, petak 64, atlas 552x432 18 frame 15 peran); Self-check: LULUS |
| ui-sprite-ruangan | Gambar isi ruangan lantai dari dalam: meja, penghuni, tamu, bendera, jendela, dan fasad lantai lain | Self-check: LULUS; npm run sprites ok, atlas-5x.png 1625x780 + atlas-ruangan.json 32 frame |
| ui-parts-dasar | Komponen dasar tampilan: tombol, lencana, meter energi 3 bata, papan angka, pilihan, kotak perintah, jendela konfirmasi | Self-check: LULUS; npx tsc --noEmit -p client bersih, 7 komponen ada, 0 warna di luar token |
| ui-parts-khusus | Komponen khusus tampilan: tombol lift, item Butuh kamu, papan nama gedung, baris gedung HP, tab bawah, catatan Ubah | Self-check: LULUS; npx tsc --noEmit -p client 0 galat, 7 file ada |
| ui-kota | Layar Kota (laptop dan HP): angka ringkas, kanvas kota dengan papan nama, peta kecil, Perbesar/Perkecil, dan daftar gedung di HP | Self-check: LULUS; npx tsc --noEmit -p client 0 galat, npx vite build client lulus, screenshot 1440/375 di docs/bukti/ui-kota, 0 galat console |
| ui-kota-audit | Layar Kota: periksa dengan konteks bersih terhadap desain yang disetujui lalu perbaiki selisihnya | tsc -p client 0 galat; audit ui-craft --lang id: 375 tinggi 0 sedang 2, 1440 tinggi 0 sedang 3, 0 nilai di luar token, tanpa overflow 375; docs/bukti/ui-kota-audit/bukti.json; Self-check: LULUS |
| ui-gedung-ruang | Bagian dalam gedung: remah dan Esc, judul lantai, Lift 12 lantai, kartu penghuni/tamu, popover, dan tempat ruangan | Self-check: LULUS; npx tsc --noEmit -p client lulus; audit 375 dan 1440: 0 tinggi, 1-2 sedang, 2 rendah; Playwright lift 12 baris 44 px, tanpa scroll horizontal di 375 |
| ui-gedung-laci | Panel samping gedung: kepala, Butuh kamu gedung ini, angka dan meter, Kendali run, tautan, Hapus, dan jendela Hentikan/Hapus | tsc -p client 0 galat; run-audit 375+1440 pada 6 keadaan: VERDICT LULUS 0 tinggi 0 token luar; docs/bukti/ui-gedung-laci/bukti.json; Self-check: LULUS |
| ui-gedung-audit | Layar Gedung: susun bagian dalam dan panel samping jadi satu layar, periksa terhadap desain yang disetujui, perbaiki selisihnya | tsc -p client lulus; audit 375+1440: 0 tinggi 0 token luar VERDICT LULUS; klik-tes Playwright tanpa galat konsol; docs/bukti/ui-gedung-audit/bukti.json; Self-check: LULUS |
| ui-butuh-kamu | Layar Butuh kamu (laci dari bilah atas di laptop, tab penuh di HP): izin, keputusan, persetujuan desain, dan yang kedaluwarsa | tsc -p client bersih; audit ui-craft 375+1440: 0 tinggi 2 sedang 0 token luar VERDICT LULUS; docs/bukti/ui-butuh-kamu/bukti.json; Self-check: LULUS |
| ui-detail-gedung | Layar Detail gedung: angka run, item per fase, pemanggilan agent, kejadian, sesi lain (laptop dan HP tanpa geser) | tsc -p client bersih; run-audit 375+1440 siap/kosong/galat/memuat: 0 tinggi 0 token luar VERDICT LULUS; docs/bukti/ui-detail-gedung/bukti.json; Self-check: LULUS |
| ui-laporan-energi | Layar Laporan energi: 4 angka run, fase boros, dan token per lantai | tsc -p client bersih; audit 375+1440: 0 tinggi 1 sedang 0 token luar VERDICT LULUS; docs/bukti/ui-laporan-energi/bukti.json; Self-check: LULUS |
| ui-pengaturan-akses | Layar Pengaturan (ambang energi, batas run, notifikasi HP) dan layar Akses ditolak | tsc -p client bersih; audit 1440+375 pengaturan/galat/akses ditolak: 0 tinggi 0 token luar VERDICT LULUS; docs/bukti/ui-pengaturan-akses/bukti.json; Self-check: LULUS |
| fe-fondasi-app | Kerangka aplikasi tampilan: rute, ambil data lewat kontrak, kabar langsung, notifikasi, dan layar Akses ditolak saat 403 | Self-check: LULUS; npx tsc --noEmit -p client && node --import tsx --test test/client-lib.test.ts: 6 pass 0 fail; vite build klien sukses; docs/bukti/fe-fondasi-app/bukti.json |
| fe-render-dasar | Mesin gambar kota: proyeksi isometrik, kamera geser dan perbesar, deteksi klik, atlas gambar, dan penghenti animasi | Self-check: LULUS; npx tsc --noEmit -p client && node --import tsx --test test/render-dasar.test.ts: 12 pass 0 fail; docs/bukti/fe-render-dasar/bukti.json |
| fe-render-kota | Gambar kota di layar: daratan sekali gambar, gedung dan tanda masalahnya, peta kecil yang menandai gedung butuh kamu | Self-check: LULUS; npx tsc --noEmit -p client bersih; node --import tsx --test test/render-kota.test.ts 7 pass 0 fail; docs/bukti/fe-render-kota/bukti.json; tanpa screenshot karena kanvas belum dipasang |
| fe-render-ruangan | Gambar ruangan lantai: meja, penghuni yang sibuk, tamu yang datang, bendera, dan fasad lantai lain | Self-check: LULUS; npx tsc --noEmit -p client && node --import tsx --test test/render-ruangan.test.ts 8 pass 0 fail; docs/bukti/fe-render-ruangan/bukti.json; tanpa screenshot karena belum ada layar |
| fe-butuh-kamu | Menjawab izin, keputusan, dan persetujuan desain dari laptop dan HP, dengan notifikasi HP | Self-check: LULUS; npx tsc --noEmit -p client bersih; node --import tsx --test test/client-butuh-kamu.test.ts 5 pass 0 fail; screenshot belum ada karena rute /tunggu belum dipasang |
| fe-kendali-run | Mulai run dengan saran perintah, antre, hentikan, dan lanjutkan di terminal dari dalam gedung | Self-check: LULUS; npx tsc --noEmit -p client && node --import tsx --test test/client-kendali-run.test.ts 5 pass 0 fail; docs/bukti/fe-kendali-run/bukti.json; tanpa screenshot karena rute Gedung belum memakai container |
| fe-kota | Layar Kota hidup: kota dari data nyata, geser/perbesar yang diingat, peta kecil, daftar HP, dan masuk gedung | Self-check: LULUS; npx tsc --noEmit -p client && node --import tsx --test test/client-kota.test.ts 7 pass 0 fail; docs/bukti/fe-kota/bukti.json; tanpa screenshot karena rute / masih Menyusul |
| fe-gedung | Layar Gedung hidup: masuk ke lantai, Lift, penghuni dan tamu, jawab dan kendali run di panel, Esc berlapis kembali ke kota | Self-check LULUS: tsc client + client-gedung.test.ts 9 lulus 0 gagal; docs/bukti/fe-gedung/bukti.json. Rute belum dipasang (routes.tsx di luar File); Mulai/antre/Hentikan/jawab belum diklik di browser |
| fe-detail-energi | Layar Detail gedung dan Laporan energi hidup dengan angka dari server | Self-check: LULUS; npx tsc --noEmit -p client && node --import tsx --test test/client-detail-energi.test.ts 7 pass 0 fail; docs/bukti/fe-detail-energi/bukti.json; SEBAGIAN: screenshot 1440/375 belum ada karena rute detail dan energi masih Menyusul |
| fe-pengaturan-akses | Layar Pengaturan dan Akses ditolak yang sungguhan, menggantikan halaman jalur tipis | tsc client + client-pengaturan.test.ts 3 lulus 0 gagal (diverifikasi orkestrator 30 Nov); docs/bukti/fe-pengaturan-akses/bukti.json; agent terputus 28 Nov tanpa laporan akhir |
| cp-daftar-tailscale | Isi daftar login Tailscale milikmu di laptop supaya HP bisa membuka Crew Control | Keputusan pemilik: Isi sebelum uji HP |
| fe-pembersihan-klien-lama | Tampilan lama dan tes lamanya dihapus setelah semua layar baru berfungsi | Self-check LULUS: web/ terhapus; npm test 541 lulus 0 gagal 1 skip; typecheck, push-pwa+tim-data 9/0, vite build lulus; docs/bukti/fe-pembersihan-klien-lama |
| be-pembersihan-rute-lama | Rute server yang hanya dipakai tampilan lama dihapus dan keamanan gaya halaman diperketat | typecheck bersih; npm test 507 lulus 0 gagal; perakitan+security 12/0; CSP style-src 'self' tanpa pelanggaran di Chromium 6 alamat; docs/bukti/be-pembersihan-rute-lama/bukti.json. Self-check: LULUS |
| kritik-ui-semua | Kritik tampilan semua layar dibanding desain yang disetujui | Putusan FIX (putaran 1), 7 layar dinilai 1440 dan 375; Self-check LULUS. Batch perbaikan: (1) ruangan Gedung tergambar rusak, ikuti DESIGN Masuk ke gedung; (2) bendera meja menampilkan 0 saat 1 menunggu; (3) kamera awal Kota 2,5x, papan menutupi gedung, peta kecil kosong (F10); (4) kolom Paralel mentah, kolom Ulang hilang, judul/tautan pakai id; (5) sel dan baseline Detail/Laporan menampilkan strip, tampilkan tanpa data; (6) Kejadian terbaru mentah Inggris tanpa batas, urutan fase tidak kronologis, lencana status; (7) item desain Butuh kamu punya kotak centang ganda |
| review-kode-semua | Tinjau kualitas kode seluruh pekerjaan build | docs/bukti/review-kode-semua/bukti.json dan ringkasan.md; putusan BLOCK, 18 temuan, 3 tinggi: (1) src/server.ts:85 Hentikan sesi desktop 202 tetapi run tetap running; (2) src/server.ts:77-88 + src/skills/ledger.ts penghuni/tamu skill F3 mati; (3) src/energy/meter.ts:20 meter F5 tanpa data karena items hanya diisi jalur lama. typecheck lulus, npm test 507/0; Self-check LULUS |
| sec-keamanan | Pemeriksaan keamanan atas semua permukaan bertanda [SEC] | docs/bukti/sec-keamanan/ (bukti.json, ringkasan.md, tes.json); putusan BLOCK, 1 kritis: src/security.ts:70-72,99-105 Host localhost dari peer loopback bebas cek login termasuk lewat proksi; 14 berkas tes 126 lulus 0 gagal (belum mencakup celah); Self-check LULUS |
| perbaikan-seed-v5 | Perbaiki data contoh demo agar sesuai skema versi 5 | seed path bukti diganti ke docs/bukti/arah-b-lengkapi; test/seed.test.ts lulus 1 gagal 0; typecheck bersih; Self-check: LULUS |
| be-notifier-isi-aman | Notifikasi HP tidak membocorkan isi pesan: push hanya berisi judul, nama gedung, dan jenis | node --import tsx --test test/notifier.test.ts test/push-test-route.test.ts: 9 lulus 0 gagal; tsc bersih; Self-check: LULUS |
| keputusan-kontrak-phaseenergy | Keputusan arsitek: kolom laporan energi per fase (waktu total, rata-rata per item, paralel, tambahan, ulang, porsi orkestrator/kerja ulang) sesuai UX 6.4 | Keputusan PhaseEnergy ditulis di docs/ARCHITECTURE.md bagian 6 (baris 132); git diff --stat 1 file; Self-check: LULUS |
| contract-phaseenergy | Kontrak laporan energi per fase memuat kolom perbandingan baru | node --import tsx --test test/contract-kota-energi.test.ts: 12 lulus 0 gagal (merah dulu 2 gagal); bukti docs/bukti/contract-phaseenergy/bukti.json; Self-check: LULUS |
| be-phaseenergy-kolom | Laporan energi mengisi kolom per fase dan menghitung cache read per item dengan benar | node --import tsx --test test/energy-laporan.test.ts: 8 lulus 0 gagal; tsc tanpa galat di report.ts; bukti docs/bukti/be-phaseenergy-kolom/bukti.json; Self-check: LULUS |
| be-transkrip-unhide | Riwayat sesi menyimpan lokasi transkrip dan jenis agent; gedung tersembunyi muncul lagi saat sesi dimulai | node --import tsx --test test/pencatatan-gedung.test.ts test/desktop.test.ts: 21 lulus 0 gagal; bukti docs/bukti/be-transkrip-unhide/bukti.json; Self-check: LULUS |
| be-tes-backlog-worktree | Empat tes backlog lulus juga di folder kerja terpisah | node --import tsx --test test/backlog.test.ts test/backlog-flow.test.ts: 27 lulus 0 gagal; allowedRoots ditambah di dua tes; bukti docs/bukti/be-tes-backlog-worktree/bukti.json; Self-check: LULUS |
| fe-kolom-fase-energi | Tabel per fase di Laporan energi menampilkan kolom baru, nilai kosong tampil — | Self-check LULUS: tsc client + client-laporan-fase.test.ts 2 lulus 0 gagal; screenshot render statis 1440/375 di docs/bukti/fe-kolom-fase-energi (bukan aplikasi berjalan) |
| fe-latar-ruangan-token | Latar gambar ruangan memakai warna kanvas (token), tepi kotak tidak terlihat | Self-check LULUS; tsc client bersih dan grep e1d9bf client/src kosong (dicek ulang orkestrator); .ruang background var(--sky) di gedung.css; screenshot docs/bukti/fe-latar-ruangan-token/gedung-1440.png; tepi kotak masih tampak di pratinjau karena PNG opaque (TEMUAN sedang) |
| checkpoint-melar-backend | Backend melar 39% (batas 20%): lanjut, potong, atau geser ke fase berikutnya | Keputusan pemilik: Lanjut apa adanya |
| be-perbaiki-detail-run | Halaman detail run dan agent tidak lagi galat, tes kembali hijau | Self-check LULUS: verify 41 lulus; npm test worktree 637 lulus 0 gagal 1 skip (HOME sementara); typecheck bersih; docs/bukti/be-perbaiki-detail-run |
| be-perbaiki-live-gedung | Layar Gedung, Detail, dan Energi ikut diperbarui langsung saat ada kegiatan | Self-check LULUS: live.test.ts 6 lulus (3 gagal di kode lama); tsc bersih; docs/bukti/be-perbaiki-live-gedung; belum dicek di browser |
| fe-pasang-rute | Semua layar baru bisa dibuka dari aplikasi (Kota, Gedung, Detail, Laporan energi, Butuh kamu) | Self-check LULUS: verify exit 0; client tes 44 lulus; 10 screenshot di docs/bukti/fe-pasang-rute |
| fe-perbaiki-ukuran-kota | Peta Kota tampil penuh di laptop dan di pita HP (sekarang kosong) | Self-check LULUS: tsc + 9/9 tes + vite build; DOM canvas 1440x960 dan 375x158; docs/bukti/fe-perbaiki-ukuran-kota |
| fe-perbaiki-pasang-push | Notifikasi HP bisa diaktifkan dan aplikasi bisa dipasang di layar utama HP | sw.js terdaftar, manifest+ikon ada; verify exit 0, push-pwa.test.ts 5 lulus; typecheck bersih; Chromium 1440 dan 375 serviceWorker.ready; subscribe/push/pasang di HP asli belum diuji. docs/bukti/fe-perbaiki-pasang-push/bukti.json. Self-check: LULUS |
| cp-selalu-izinkan | Pilihan Selalu izinkan tetap dimatikan | Keputusan pemilik: Tetap dimatikan; gerbang 1 tidak dibuka ulang; be-tutup-selalu-setujui tidak berubah (2026-12-01, lewat AskUserQuestion orkestrator) |

## Ide / nanti (diparkir, belum dikerjakan)

- lanjut-siklus-waktu: Kota berganti suasana pagi, siang, sore, senja mengikuti jam - Item lanjutan setelah MVP lulus Pengujian (ARCHITECTURE bagian 0, KEPUTUSAN 'Batas MVP'). Tempatnya sudah disiapkan: atlas menyimpan peran warna, lapisan scenery terpisah di renderer. Palet per jam + crossfade 2 dtk (DESIGN: Siklus waktu). Perkiraan 1 hari kerja agent. Pemilik: tetap diinginkan.
- lanjut-gerak-pemandangan: Pemandangan kota bergerak: perahu, kapal, penduduk, burung, awan, ombak - Item lanjutan setelah MVP lulus Pengujian (ARCHITECTURE bagian 0, KEPUTUSAN 'Batas MVP'). Tempatnya sudah disiapkan: atlas menyimpan peran warna, lapisan scenery terpisah di renderer. Lapisan sprite bergerak maks 40 benda, 6 fps, berhenti saat tab tersembunyi/reduced-motion. Butuh sprite bergerak dari ui-designer.
- lanjut-kamera-masuk-gedung: Kamera bergerak halus 280 ms saat masuk dan keluar gedung - Item lanjutan setelah MVP lulus Pengujian (ARCHITECTURE bagian 0, KEPUTUSAN 'Batas MVP'). Tempatnya sudah disiapkan: atlas menyimpan peran warna, lapisan scenery terpisah di renderer. MVP: berganti langsung (sama dengan prefers-reduced-motion UX 9).
- lanjut-putar-ulang-run: Putar ulang run lama sebagai animasi (F12) - PRD F12: Nanti. Butuh PRD/UX rinci lebih dulu (agent prd) sebelum diangkat.
- lanjut-patokan-gsd: Patokan GSD di laporan energi (angka pembanding) - Menunggu benchmark gsd-kecil dijalankan (PRD Open questions). MVP menampilkan '—'.
- audit-akhir-rilis: Audit akhir sebelum rilis (opsional, bila pemilik ingin rilis) - Aturan 4 skill backlog: opsional di ujung.

