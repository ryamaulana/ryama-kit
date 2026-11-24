# Audit prompt dan kode GSD Core vs ryama-kit

Dibuat 24 Nov 2026 dari sumber paket npm `@opengsd/gsd-core@1.23.0` (dibaca lewat jsDelivr: agents/gsd-executor, gsd-planner, gsd-plan-checker, gsd-verifier, references/context-budget + daftar seluruh file). Tujuan: menilai di tingkat prompt dan kode, bukan dokumentasi. Melengkapi `docs/PERBANDINGAN-RYAMA-VS-GSD.md` (beberapa putusan di sana dikoreksi).

## 1. Temuan besar
1. **GSD tidak ringan di prompt.** Agent intinya 45-49 KB per file (executor 48,5 KB, planner 48,6 KB, plan-checker 48,3 KB, verifier 49,1 KB, phase-researcher 46,2 KB, debugger 47 KB), workflow `execute-phase.md` 93,5 KB + belasan berkas langkah (satu di antaranya 84 KB), dan ~130 berkas referensi. Agent lain punya versi `.compact.md`. ryama-kit jauh lebih kecil (be 3,7 KB, ui-designer 17,5 KB). Kesan "simpel dan cepat" GSD datang dari paralel + konteks segar + ukuran plan yang ketat, **bukan** dari prompt yang ringan.
2. **GSD lebih banyak memaksakan lewat kode.** State diperbarui lewat `gsd-tools query` (bukan model menulis bebas), jumlah commit dihitung dari ledger HEAD awal ("measured commits", bukan narasi agent), status verifikasi dibaca ulang dari berkas dan dicocokkan, fingerprint file yang diverifikasi disimpan. ryama-kit baru memaksakan lewat kode di backlog.js (waves, melar, worktree, packet, profil model).
3. **GSD memilih irisan vertikal, bukan lapisan.** Planner: utamakan irisan vertikal daripada lapisan horizontal, dan setiap fase dibuka dengan satu tugas `tracer` (jalur tipis ujung ke ujung melewati semua lapisan dengan cek yang benar-benar jalan). Ini berlawanan dengan waterfall bertahap kita. Penyebab lambat di ryama-kit (data 9 Nov) adalah verifikasi berat per irisan (e2e, kritikus) dan item yang terlalu kecil, bukan irisan itu sendiri; GSD tetap memakai irisan tetapi verifikasi per tugas = perintah otomatis < 60 detik, verifikasi berat sekali per fase.

## 2. Koreksi putusan "Setara"
| Aspek | Putusan lama | Putusan setelah membaca prompt | Alasan |
|---|---|---|---|
| Pemeriksa rencana | Setara | **GSD** | 12+ dimensi dengan ambang angka (2-3 tugas/plan, 5-8 file, konteks ~50%; peringatan 70%, blokir 80%), deteksi pengurangan lingkup ("v1", "for now", "stub") selalu blokir, key links, kelengkapan tugas (files/action/verify/done), kontrak data antar plan. pemeriksa-backlog kita 9 butir tanpa angka keras |
| Verifier | Setara | **GSD** | Tiga tingkat artefak (ada / substansial / tersambung -> VERIFIED, ORPHANED, STUB, MISSING), aliran data (FLOWING, STATIC, DISCONNECTED, HOLLOW_PROP), 4 pola key link, klaim SUMMARY bukan bukti, status `human_needed` untuk hal visual/alur, mode verifikasi ulang. qa kita: goal-backward + grep stub saja |
| Galat dan penyimpangan agent | Setara | **GSD** | Aturan penyimpangan 1-4 (perbaiki sendiri bug / fungsi kritis yang hilang / penghalang; berhenti untuk keputusan arsitektur), batas 3 percobaan perbaikan per tugas, penjaga "analysis paralysis" (5 panggilan baca berturut-turut tanpa menulis = macet), larangan mengganti paket yang gagal dipasang dengan paket mirip, self-check sebelum melapor |
| Konteks orkestrator | GSD (terbukti) | **GSD** (tetap) | Tingkat degradasi 0-30 / 30-50 / 50-70 / 70%+ dengan perilaku per tingkat, baca frontmatter saja untuk keluaran subagent, `context_guard_mode` (warn/auto/off), audit server MCP sebelum fase panjang |
Skor baru: Setara 14 · GSD 13 · ryama 6.

## 3. Yang layak diambil (murah, dampak besar)
Status 24 Nov: A-H sudah dipasang (CHANGELOG). Belum diuji di proyek nyata.

| # | Ambil | Ke mana di ryama-kit | Biaya |
|---|---|---|---|
| A | Aturan penyimpangan 1-4 + batas 3 perbaikan per item + penjaga 5 panggilan baca + larangan substitusi paket | Paket item (HEMAT di backlog.js), berlaku semua agent kerja | Kecil |
| B | Field `verify` per item: perintah otomatis < 60 detik yang bisa gagal (tes/typecheck/curl), dipakai agent dan orkestrator untuk bukti | backlog.js (field + paket), skill backlog aturan 3, pemeriksa-backlog | Kecil |
| C | Ambang angka pemeriksa: maks ~8 file per item (peringatan 10, blokir 15), deteksi bahasa pengurangan lingkup, key links direncanakan | pemeriksa-backlog | Kecil |
| D | Verifier tiga tingkat + aliran data + key links + status `human_needed` | qa (langkah 3b) | Sedang |
| E | Tingkat konteks orkestrator (30/50/70%) dan baca ringkas keluaran agent | run.md | Kecil |
| F | **Matikan server MCP yang tidak dipakai saat run**: tiap server menambah skema tool di setiap giliran walau tidak dipakai (di PC pemilik: Canva, Miro, Eraser, Google Docs/Sheets, Claude Docs, figcraft + figcraft-live = 2x14 tool, dll.) | `.claude/settings.json` proyek (`disabledMcpjsonServers`) + saran di start/run; FigCraft hanya untuk lofi/ui-direction | Kecil, hemat token tiap giliran |
| G | Tugas `tracer` di fase Fondasi: satu jalur tipis ujung ke ujung (satu layar -> API -> DB) dengan cek yang jalan, sebelum Backend/UI/Frontend melebar | skill backlog aturan 2, pemeriksa-backlog | Kecil; menutup risiko integrasi telat dari waterfall |
| H | Self-check agent sebelum melapor (berkas yang diklaim ada, tes yang diklaim lulus dijalankan ulang satu kali) | paket item / kontrak-bukti | Kecil |

## 4. Yang tidak diambil
- Ukuran prompt GSD (45-49 KB per agent): bertentangan dengan tujuan hemat token; kita ambil aturannya, bukan teksnya.
- `.planning/` + gsd-tools: kita sudah punya backlog.json + backlog.js + crew-control.
- Irisan vertikal penuh: pemilik memilih waterfall bertahap; diambil bagian terbaiknya saja (tracer, G).
- Nyquist/VALIDATION.md, user-profiler, mempalace, eval-planner: di luar kebutuhan sekarang.

## Sumber
- https://data.jsdelivr.com/v1/packages/npm/@opengsd/gsd-core@1.23.0?structure=flat (daftar berkas dan ukuran)
- https://cdn.jsdelivr.net/npm/@opengsd/gsd-core@1.23.0/agents/gsd-executor.md, gsd-planner.md, gsd-plan-checker.md, gsd-verifier.md
- https://cdn.jsdelivr.net/npm/@opengsd/gsd-core@1.23.0/gsd-core/references/context-budget.md

## 5. Putaran audit kedua (24 Nov): orkestrator execute-phase, gates, anti-pattern, dan konsistensi kit sendiri
Sumber tambahan: `gsd-core/workflows/execute-phase.md` (93,5 KB), `references/gates.md`, `references/universal-anti-patterns.md`.

**Bug di ryama-kit yang ditemukan dan diperbaiki**
- **Paket item menyuruh agent menjalankan `backlog.js start/done/fail` sendiri**, padahal run sekarang paralel: beberapa agent menulis `docs/backlog.json` bersamaan = berkas rusak/hilang status. GSD: orkestrator satu-satunya penulis STATE.md/ROADMAP.md. Diperbaiki: paket menyatakan status dicatat orkestrator; agent dilarang menyentuh backlog.json, BACKLOG.md, SERAH-TERIMA.md.
- **Commit orkestrator memakai `git add -A`** (GSD melarang: bisa ikut meng-commit berkas yang tidak dimaksud, termasuk rahasia). Diperbaiki: staging spesifik (files item + berkas status), berkas lain disebut di laporan.
- Teks lama: `build.md` masih ui-critic per kelompok layar; laporan agent backlog masih "batch". Diselaraskan.

**Celah orkestrator yang ditutup (dari execute-phase GSD)**
- Gerbang setelah gabung: typecheck + unit seluruh proyek sekali per gelombang; gagal = gelombang berikutnya tidak jalan; timeout = belum lulus.
- Gagal karena batas pemakaian/rate limit dibedakan dari gagal item (tunggu reset, bukan ulang/fail).
- `human_needed` dari qa tidak pernah memajukan fase, juga di mode otomatis.
- Pemeriksa rencana: maks 3 putaran (revision gate GSD) dengan deteksi macet (BLOCK tidak turun = eskalasi lebih awal).
- Berkas `.git/index.lock`: tidak dihapus otomatis, disebut ke pemilik.

**Yang sudah setara dengan execute-phase**: gelombang dari dependensi + file bersama dipaksa berurutan, item tertahan bila dependensi gagal, cek item `running` sisa sesi (safe-resume), agent segar untuk lanjutan checkpoint, spot-check klaim (verify + self-check + ls), worktree dibuat berurutan (bukan paralel, mencegah kunci `.git/config.lock`).

**Belum diambil (tidak perlu sekarang)**: branch per fase dari origin, delegasi ke AI lain, ekstraksi pelajaran, penutupan todo otomatis, manifest per gelombang untuk merge (kita memakai satu branch `wt/<id>` per item dan menghapusnya setelah gabung).

**Soal ukuran prompt**: GSD 45-49 KB per agent karena menangani 14 runtime, kasus tepi dari ribuan pengguna, mode MVP/TDD/eval/iOS, dan contoh. Ukuran bukan mutu; yang menentukan adalah apakah aturan pentingnya ada. Setelah dua putaran audit, aturan inti eksekusi GSD sudah ada di ryama-kit dalam bentuk ringkas. Yang tetap lebih dalam di GSD: verifier (overrides, mode verifikasi ulang, probe), debugger (taksonomi bug, SBFL), code-reviewer (24 KB), dan rincian TDD. Itu dinilai setelah uji nyata menunjukkan kebutuhannya.

