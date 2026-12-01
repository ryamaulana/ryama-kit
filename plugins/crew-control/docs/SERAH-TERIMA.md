# Serah terima run

## Riwayat fase
- 2026-11-28 Fondasi selesai 8/8 dalam 4 gelombang; bukti fase 452 tes.
- 2026-11-28 Backend+UI selesai (backend 26/26, ui 13/13), gerbang tsc server+client dan npm test lulus tiap gelombang; backend melar 44% (batas 20%) diputuskan pemilik "Lanjut apa adanya".
- 2026-11-30 Frontend selesai 20/20, gerbang gelombang terakhir lulus (859bf4c). Cek akhir fase: build dan typecheck lulus, npm test 506 lulus 1 gagal (diduga flaky, item be-tes-tahanan-goyah); peta-kode client/ diperbarui. Melar 54% disetujui pemilik.
- 2026-12-01 Pengujian: semua item sudah dicoba, 3/6 selesai; tiga uji qa belum lulus. sec BLOCK (1 kritis), review-kode BLOCK (3 tinggi), kritik UI FIX. Fase Perbaikan disusun (19 perbaikan + qa-ulang).

## Lanjut dari sini (ditulis 2026-12-01, setelah gelombang 7 Perbaikan)
- Progres Perbaikan 21/24. Sesi ini: fe-jawab-butuh-kamu, be-skill-penghuni-tamu, be-pemanggilan-lengkap (28ba825); be-saran-perintah, fe-ruangan-gedung, fe-kota-kamera-peta (7487a1d). Gerbang keduanya lulus.
- Berikutnya: `/fullstack-dev:run --semua --milestone perbaikan`. Sisa 3 gelombang satu item: fe-laporan-energi-angka, fe-detail-pemanggilan, qa-ulang.
- Sebelum qa-ulang: pemilik menjalankan `claude /login` (cek `claude --resume`, F7).
- Untuk fe-detail-pemanggilan: client/src/app/hooks/useDetail.ts:42-48 belum memakai kolom baru dari be-pemanggilan-lengkap, membuang soal dan gambar, dan test/client-detail-energi.test.ts mengunci perilaku lama (TEMUAN).
- Melar perbaikan 20% dari batas 20%: tambahan berikutnya memicu alarm.
- docs/ARCHITECTURE.md baris 112, 113, 118 belum diperbarui (Invocation, floors per fase, /api/commands).
- tests/e2e/energi-detail.spec.ts: 12 lulus, 6 gagal (F5-2a..d, F5-3, F8-1b) sebelum be-laporan-energi-benar; belum dijalankan ulang dan baseline belum pernah dicek.
- tests/e2e/server.ts memakai DB dan folder tim tetap di TEMP: jangan jalankan dua server e2e bersamaan (di gelombang 7 dua agent fe sempat melakukannya, dipisah lewat port dan TEMP).
- docs/bukti/fe-ruangan-gedung: screenshot memuat path folder sementara berisi nama akun Windows dan sudah ter-commit; periksa sebelum repo dibagikan.
- Keputusan pemilik (cp-celah-izin-lanjutan): akses Tailscale tetap tertutup (bawaan; saklar CREW_TAILSCALE_OPEN) sampai diuji di jaringan asli bersama pemilik. Uji itu bukan item dan tidak menahan qa-ulang. Jangan menjalankan `tailscale serve`.
- Gerbang: `--gerbang "npm run typecheck && npm test"` (jangan pakai PIPESTATUS atau `;`).
- Commit per gelombang disetujui pemilik untuk sesi 2026-12-01 (tanya lagi di sesi baru). Worktree tidak dipakai: CHANGELOG.md, plugins/fullstack-dev/commands/run.md, skills/backlog/backlog.js, dan folder jejak Playwright belum di-commit.
- Perintah e2e: `cd tests && npx playwright test <spec> --reporter=line`; run e2e menghapus tests/test-results (sebagian terlacak git), pulihkan sesudahnya.
- Jangan menjalankan ulang qa-kota-gedung, qa-tunggu-kendali, qa-energi-detail; ditutup qa-ulang.
