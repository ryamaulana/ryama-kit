# Serah terima run

## Riwayat fase
- 2026-11-28 Fondasi selesai 8/8 dalam 4 gelombang; bukti fase 452 tes.
- 2026-11-28 Backend+UI selesai (backend 26/26, ui 13/13), gerbang tsc server+client dan npm test lulus tiap gelombang; backend melar 44% (batas 20%) diputuskan pemilik "Lanjut apa adanya".
- 2026-11-30 Frontend selesai 20/20, gerbang gelombang terakhir lulus (859bf4c). Cek akhir fase: build dan typecheck lulus, npm test 506 lulus 1 gagal (diduga flaky, item be-tes-tahanan-goyah); peta-kode client/ diperbarui. Melar 54% disetujui pemilik.

## Lanjut dari sini (ditulis 2026-11-30, fase Pengujian; dilanjutkan 2026-12-01)
- Pemilik sudah menyetujui "Lanjut ke fase Pengujian". Run berhenti karena agent `qa-energi-detail` dihentikan pemilik; item masih `running`, belum ada hasil. Periksa working tree sebelum `retry`.
- `qa-kota-gedung` failed: 19 lulus, 7 gagal, 5 isu produk (docs/bukti/qa-kota-gedung/ dan alasan item di backlog.json).
- `qa-tunggu-kendali` failed: 20 lulus, 7 gagal, 6 isu produk (docs/bukti/qa-tunggu-kendali/ringkasan.md). Keduanya tidak diulang tanpa perbaikan; verifikasi di qa-ulang.
- Belum jalan: kritik-ui-semua, review-kode-semua (paralel), sec-keamanan.
- Isu produk dari dua qa belum diserahkan ke agent `backlog`; lakukan sesudah Pengujian untuk menyusun fase Perbaikan.
- Perintah e2e: `cd tests && npx playwright test <spec> --reporter=line` (bentuk di paket qa salah).
- Bug skrip: `gelombang buka` memilih lagi item `failed` lalu error "belum siap". Jalan memutar: `start <id>` lalu `packet <id> > .wt/paket/<id>.md` (folder .wt di akar repo).
- Cek nyata `claude --resume` belum tuntas (OAuth kedaluwarsa): `claude /login`, lalu `node docs/bukti/qa-tunggu-kendali/cek-resume.mjs`.
- Folder jejak Playwright tak terlacak di tests/test-results/ jangan di-commit.
- Fase Perbaikan (0/3) sudah berisi be-tutup-selalu-setujui (urgent, keamanan) dan be-tes-tahanan-goyah; keduanya bisa paralel, qa-ulang menunggu Pengujian.
- Keputusan pemilik: CREW_TAILSCALE_USERS diisi sebelum uji HP.
- Pemilik sudah menyetujui commit per gelombang pada run 2026-11-30.
- Berkas di luar run ini yang berubah dan tidak ikut commit: CHANGELOG.md, plugins/fullstack-dev/commands/run.md, skills/backlog/backlog.js.
- Folder sisa lama di .wt (ui-gedung-audit, ui-gedung-laci, ui-kota-audit, ui-pengaturan-akses) bukan worktree terdaftar; belum dibersihkan.

## Keputusan menunggu
- Pemilik: tidak ada yang wajib. Catatan: be-tutup-selalu-setujui menyimpang dari docs/UX.md:176 ("Selalu izinkan"); bila fitur itu diinginkan, perlu cara membatalkan di layar (buka ulang gerbang 1).
- Architect: kontrak AgentActivity, CommandSuggestion, Invocation beda dari ARCHITECTURE.
- ui-critic belum dijalankan untuk layar Kota, Gedung, Laporan energi.

## Temuan
- Semua di docs/TEMUAN.md.
