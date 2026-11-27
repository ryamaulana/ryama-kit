# Temuan

- 2026-11-27 | pra-gerbang-desain | ui-direction langkah 4 (pilih arah) juga diberi judul Gerbang desain; hapus bila hanya gerbang akhir yang diinginkan | rendah
- 2026-11-27 | pra-laporan-json | laporan --json dan --milestone belum dicoba dengan data item done nyata | rendah
- 2026-11-27 | pra-laporan-json | agent tidak membuat docs/bukti/<id>/bukti.json karena di luar files paket; kontrak bukti vs files bertentangan | sedang
- 2026-11-27 | kerangka-klien | .gitignore belum mengabaikan client/dist/ | rendah
- 2026-11-27 | kerangka-klien | npm run sprites gagal sampai scripts/sprites/index.cjs dibuat item ui-designer | rendah
- 2026-11-27 | kerangka-klien | client/index.html belum memuat manifest/ikon PWA; client/public belum ada | rendah
- 2026-11-27 | kerangka-klien | .wt-links.json muncul untracked di akar worktree | rendah
- 2026-11-27 | kontrak-kota-energi | src/contract/index.ts belum mengekspor city, energy, settings, live, constants; @contract belum bisa memakainya | sedang
- 2026-11-27 | kontrak-kota-energi | Bentuk WaitingItem/PhaseProgress/Invocation/EventLine/Gap/PhaseEnergy tidak dirinci ARCHITECTURE bagian 6; agent menentukan bentuk minimal (WaitingRef passthrough) | sedang
- 2026-11-27 | kontrak-kota-energi | Isi TERMINAL_ONLY_COMMANDS (9 perintah) tebakan; cocokkan dengan /api/commands | sedang
- 2026-11-27 | kontrak-kota-energi | RunBrief.status juga mengizinkan stopping (dipakai rute stop) | rendah
- 2026-11-27 | skema-db | Agent mengubah satu baris test/store.test.ts di luar files (assert user_version 4 -> 5) | rendah
- 2026-11-27 | skema-db | upsertMessage dan upsertActivity belum mengisi kolom agent/design/transcript_path/agent_type | sedang
- 2026-11-27 | skema-db | migrations.ts ditandai path sensitif keamanan; SQL berparameter, dicakup item sec fase Pengujian | rendah
- 2026-11-27 | token-impor | fonts.css dan base.css belum diimpor oleh client/src/main.tsx | sedang
- 2026-11-27 | kontrak-tunggu-kendali | ARCHITECTURE bagian 6.1 belum mencantumkan 11 kode galat baru (total 44); tugas architect | rendah
- 2026-11-27 | kontrak-tunggu-kendali | Bentuk CommandSuggestion (name, description, argumentHint, terminalOnly) ditentukan agent; ARCHITECTURE tidak merinci | rendah
- 2026-11-27 | kontrak-tunggu-kendali | test/contract.test.ts diubah di luar files (hitungan kode galat 33 -> 44) atas izin orkestrator | rendah
