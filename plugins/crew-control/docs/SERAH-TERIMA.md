# Serah terima run

## Riwayat fase
- 2026-11-28 Fondasi selesai 8/8 dalam 4 gelombang (paralel efektif 2.18x), gerbang typecheck lulus tiap gelombang; bukti fase: 452 tes, 450 lulus, 1 gagal (seed.test.ts), diserahkan ke agent backlog sebagai item perbaikan.

## Lanjut dari sini
- Dilanjutkan 2026-11-28, berhenti lagi 2026-11-28 karena konteks orkestrator besar (bukan karena gagal). Fase berjalan: `backend,ui`. Lanjut: `/clear` lalu `/fullstack-dev:run --semua`.
- Gelombang selesai sesi ini (verify + gerbang tsc + npm test lulus):
  - 34682e3: be-pencatatan-gedung (sebagian, lihat temuan), ui-sprite-ruangan, ui-parts-dasar
  - e3413f8: be-pencatatan-skill-pesan, be-gedung, ui-parts-khusus
  - e7cf7a9: be-detail, ui-kota, ui-gedung-ruang
- Gelombang berikutnya menurut skrip: be-perakitan, ui-kota-audit, ui-gedung-laci.
- Catatan: batas pemakaian 5 jam sempat kena sekali (be-gedung); agent dilanjutkan lewat SendMessage dan selesai.

## Untuk be-perakitan (server.ts belum menyambung)
- Daftarkan: commandsRoutes {teamDirs}, cityRoutes, liveRoutes {store}, controlRoutes {store, conductor, workRoot, defaultModel}; Conductor dibuat dengan workRoot.
- Daftarkan juga: buildingRoutes {store, catalog, maxRuns, now?}, detailRoutes {store, catalog, maxRuns, backlogFile:'docs/backlog.json', now?}.
- DesktopSessions({skills, stops: conductor.stops}); harness.skills dan harness.agentFileOf (agent plugin butuh agentFileOf dari server).
- Saat start: recordStartupGap dulu, lalu startHeartbeat.
- Tambah /api/live ke regex batas aliran di security.ts (route sudah membatasi sendiri).
- be-pencatatan-gedung: panggil conductor.stops.add(desktop).

## Keputusan menunggu
- Pemilik: tidak ada.
- Architect: keputusan-kontrak-phaseenergy (sudah item); kontrak CommandSuggestion di src/contract/commands.ts beda dari ARCHITECTURE §6; kontrak Invocation kurang item/model/token/alat (PRD F8).

## Temuan baru sedang (lihat docs/TEMUAN.md)
- transcript_path dan agent_type belum tersimpan: butuh ubah ActivityRow (src/store/types.ts) dan upsertActivity/toActivity (src/store/queries3.ts), lalu desktop.ts subagentStart mengisi. Item kecil perlu ditambah lewat agent backlog.
- SessionStart desktop.ts belum memanggil unhideProject (F1 gedung muncul lagi).
- Template kind backlog tidak ada di fullstack.fallback.json.
- Petak kota 13-64: gedung 2x2 bisa tumpang tindih / papan bertabrakan, cek di renderer.
- Page Komponen (semua varian state) belum ada, audit visual komponen belum bisa jalan.
- ui-critic diperlukan untuk layar Kota dan Gedung (popover lantai tidak punya padanan di HP).
- KotaScreen merender laptop dan HP sekaligus: fe pasang renderer hanya di slot terlihat.
