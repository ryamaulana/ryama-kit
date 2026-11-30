# Serah terima run

## Riwayat fase
- 2026-11-28 Fondasi selesai 8/8 dalam 4 gelombang; bukti fase 452 tes.
- 2026-11-28 Backend+UI selesai (backend 26/26, ui 13/13), gerbang tsc server+client dan npm test lulus tiap gelombang; backend melar 44% (batas 20%) diputuskan pemilik "Lanjut apa adanya".
- 2026-11-30 Frontend selesai 20/20, gerbang gelombang terakhir lulus (859bf4c). Cek akhir fase: build dan typecheck lulus, npm test 506 lulus 1 gagal (diduga flaky, item be-tes-tahanan-goyah); peta-kode client/ diperbarui. Melar 54% disetujui pemilik.
- 2026-12-01 Pengujian: semua item sudah dicoba, 3/6 selesai; tiga uji qa belum lulus. sec BLOCK (1 kritis), review-kode BLOCK (3 tinggi), kritik UI FIX. Fase Perbaikan disusun (19 perbaikan + qa-ulang).

## Lanjut dari sini (ditulis 2026-12-01, setelah gelombang 5 Perbaikan)
- Progres Perbaikan 15/24. Selesai di sesi kedua (7): be-e2e-folder-aman (73152b8), be-pengaman-lanjutan, be-izin-isi-lengkap, be-item-agent-langsung (8b3f7c9 + c067dce, gerbang 589/589), be-hentikan-sesi-terminal, be-laporan-energi-benar, be-notifikasi-tautan (6fe76b2, gerbang lulus).
- Berikutnya: `/fullstack-dev:run --semua --milestone perbaikan`. Sisa 5 gelombang, mulai fe-jawab-butuh-kamu, be-skill-penghuni-tamu, be-pemanggilan-lengkap; terakhir qa-ulang.
- Temuan tinggi (kartu izin tanpa pre-wrap) digabung ke fe-jawab-butuh-kamu; sebelum item itu selesai, pemisahan label belum terlihat di layar.
- Item fe berikutnya perlu tahu: /tunggu#<id> belum dibaca ButuhKamuContainer (TEMUAN, sedang, belum jadi item). `floors` di kontrak energi kini array per fase; docs/ARCHITECTURE.md baris 113 belum diperbarui.
- tests/e2e/energi-detail.spec.ts: 12 lulus, 6 gagal (F5-2a..d, F5-3, F8-1b) sebelum be-laporan-energi-benar; belum dijalankan ulang dan baseline belum pernah dicek.
- Keputusan pemilik (cp-celah-izin-lanjutan): akses Tailscale tetap tertutup (bawaan; saklar CREW_TAILSCALE_OPEN) sampai diuji di jaringan asli bersama pemilik. Uji itu bukan item dan tidak menahan qa-ulang. Jangan menjalankan `tailscale serve`.
- Melar perbaikan 20% dari batas 20%: tambahan berikutnya memicu alarm.
- Sebelum qa-ulang: pemilik menjalankan `claude /login` (cek `claude --resume`, F7).
- Gerbang: `--gerbang "npm run typecheck && npm test"` (jangan pakai PIPESTATUS atau `;`).
- Commit per gelombang disetujui pemilik untuk run ini (tanya lagi di sesi baru). Worktree tidak dipakai: CHANGELOG.md, plugins/fullstack-dev/commands/run.md, skills/backlog/backlog.js, dan folder jejak Playwright belum di-commit.
- Perintah e2e: `cd tests && npx playwright test <spec> --reporter=line`; run e2e menghapus tests/test-results (sebagian terlacak git), pulihkan sesudahnya.
- Jangan menjalankan ulang qa-kota-gedung, qa-tunggu-kendali, qa-energi-detail; ditutup qa-ulang.
