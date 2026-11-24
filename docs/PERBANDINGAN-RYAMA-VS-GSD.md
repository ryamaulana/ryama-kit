# ryama-kit (setelah update 24 Nov) vs GSD Core asli

Dibuat 24 Nov 2026, setelah ryama-kit mengambil pola eksekusi GSD (lihat `docs/PERBANDINGAN-GSD.md` dan CHANGELOG "Waterfall bertahap + gelombang paralel"). Data GSD dari dokumentasi publik GSD Core (`open-gsd/gsd-core` v1.7.0); **keduanya belum dibandingkan dengan run nyata**, jadi kolom "unggul" adalah penilaian desain, bukan hasil ukur.

Putusan: **Setara** · **GSD** (GSD lebih baik) · **ryama** (ryama-kit lebih baik).

## 1. Eksekusi

| Aspek | GSD Core | ryama-kit sekarang | Putusan |
|---|---|---|---|
| Gelombang paralel | Plan dikelompokkan dari dependensi; paralel dalam gelombang, berurutan antar gelombang; konflik file memaksa berurutan | `backlog.js waves` dari `needs` + `files`; item verifikasi/tanpa files/e2e sendirian | Setara |
| Batas agent bersamaan | `max_concurrent_agents: 3` | `paralel.maks_agent: 3` | Setara |
| Isolasi | `use_worktrees: true`, worktree dikelola harness Claude Code | Worktree sendiri `.wt/<id>`, node_modules ditautkan (junction), .env* disalin, diuji Linux + Windows | Setara (ryama menangani node_modules eksplisit; GSD bergantung harness) |
| Orkestrator ramping | Orkestrator ~10-15% konteks, sesi utama 30-40% (terukur menurut dokumentasi) | Aturan tertulis "hanya baca status/bukti"; belum diukur | GSD (terbukti) |
| Jalan tanpa berhenti | Per fase, plus `/gsd-autonomous` menjalankan semua fase tersisa | `run --semua` lintas fase (interaktif: berhenti sebelum Pengujian dan Perbaikan); konteks penuh -> SERAH-TERIMA + sesi baru | Setara (sejak 24 Nov) |
| Konteks penuh | Checkpoint (selesai, sekarang, berikut, bukti) -> agent segar | Blok `CHECKPOINT:` -> agent segar, maks 2 kali | Setara |
| Galat agent | Galat terstruktur + opsi pemulihan; aturan penyimpangan 1-4, batas 3 perbaikan, penjaga 5 panggilan baca | `GAGAL: penyebab | opsi`, `MACET:`, 2x gagal berhenti | Setara di aturan inti setelah A-H (24 Nov); GSD lebih rinci |
| Commit | Agent tidak commit; orkestrator commit atomic per plan | Agent tidak commit; merge per item + commit per gelombang (bukan `--crew`) | Setara |
| Serah-terima sesi | `/gsd-pause-work`, `/gsd-resume-work` | `docs/SERAH-TERIMA.md` otomatis saat berhenti | Setara |
| Tugas kecil | `/gsd-quick`, `/gsd-quick-batch --jobs` | `/fullstack-dev:quick --paralel` | Setara |

## 2. Perencanaan dan pengendalian

| Aspek | GSD Core | ryama-kit sekarang | Putusan |
|---|---|---|---|
| Riset sebelum rencana | 4 researcher paralel (stack, fitur, arsitektur, jebakan) | Tidak ada (architect langsung) | GSD |
| Kunci keputusan per fase | `/gsd-discuss-phase` (locked/discretion/deferred), `/gsd-spec-phase` | PRD + UX + gerbang lo-fi/hi-fi + KEPUTUSAN.md (di depan, bukan per fase) | Setara (gaya berbeda) |
| Pemeriksa rencana | Planner <-> plan checker, 12+ dimensi dengan ambang angka | `pemeriksa-backlog` 9 butir tanpa ambang keras | Setara di aturan inti setelah A-H (24 Nov); GSD lebih rinci |
| Ukuran pekerjaan | `granularity` coarse/standard/fine (2-10 fase) | Aturan "item per modul, muat satu konteks" | GSD (bisa diatur) |
| Rem melar backlog | Tidak terdokumentasi khusus (`/gsd-capture` untuk catatan/todo, `/gsd-phase` ubah fase) | `origin` wajib, alarm melar 20%, TEMUAN.md, verifikasi dikunci, rem rantai perbaikan | ryama |
| Profil model | `model_profile` quality/balanced/budget/adaptive + `model_overrides` per agent, diterapkan sistem | `profil_model` hemat/seimbang/mutu + `profil_model_override`, diterapkan skrip di paket item | Setara (sejak 24 Nov; GSD punya `adaptive`) |
| Saklar tahap | `workflow.research/plan_check/verifier/ui_phase/code_review/tdd_mode/auto_advance` | `tahap.periksa_rencana/review_kode/keamanan` di kit.json | GSD (lebih lengkap) |
| Mode | `interactive` / `yolo` | `interaktif` / `otomatis` | Setara |

## 3. UI dan mutu desain

| Aspek | GSD Core | ryama-kit sekarang | Putusan |
|---|---|---|---|
| Kontrak desain | `/gsd-ui-phase`: UI-SPEC.md (teks) dari ui-researcher, diperiksa ui-checker 6 dimensi | Gerbang 1 lo-fi semua layar + gerbang 2 hi-fi di FigCraft, disetujui pemilik secara visual | ryama |
| Skill per jenis layar | Tidak ada khusus | `cro`, `copywriting`, `product-marketing`, `dashboard-design`, antislop, `ux-designer` | ryama |
| Audit UI setelah build | `/gsd-ui-review` 6 pilar skor 1-4 | `ui-critic`: konsep vs hasil, uji 5 detik/pandangan pertama, LOFI/HIFI-DRIFT | ryama (lebih tajam per jenis); GSD lebih ringkas |
| Biaya waktu desain | Rendah (teks) | Tinggi (FigCraft, 3 arah, 2 gerbang) | GSD |

## 4. Verifikasi dan keamanan

| Aspek | GSD Core | ryama-kit sekarang | Putusan |
|---|---|---|---|
| Verifier | Goal-backward, 3 tingkat artefak, aliran data, key links, human_needed | qa: goal-backward + grep stub + e2e per kriteria | Setara di aturan inti setelah A-H (24 Nov); GSD lebih rinci |
| UAT | `/gsd-verify-work` walkthrough dengan pengguna + diagnosis otomatis | Laporan pemilik (tabel kriteria + bukti), cek manual | GSD |
| Debug | Debugger paralel satu per isu; `/gsd-debug` sesi persisten | Fase Perbaikan satu item per isu paralel + `diagnosing-bugs`; tanpa sesi persisten | Setara (GSD sedikit unggul) |
| Review kode | `/gsd-code-review` (+ `--fix`) | `review-kode` (cyber + ponytail-review), tanpa auto-fix | Setara |
| Keamanan | `security_asvs_level`, `security_block_on`, `/gsd-secure-phase` | ASVS L1/L2 di security-checklists, ambang dari kit.json, Threat model dari architect | Setara |
| Bukti | SUMMARY.md, VERIFICATION | Kontrak bukti (bukti.json) + galeri Review crew-control | ryama |

## 5. Ekosistem

| Aspek | GSD Core | ryama-kit sekarang | Putusan |
|---|---|---|---|
| Proyek lama | `/gsd-map-codebase` (4 mapper paralel), `/gsd-onboard`, `/gsd-ingest-docs` | `project-context` (mencari PRD/dokumen) | GSD |
| Rilis | `/gsd-ship` (PR otomatis), `/gsd-complete-milestone` (tag) | Tidak ada (celah deploy/CI) | GSD |
| Dashboard | `/gsd-manager`, `/gsd-progress` | crew-control (token, waktu, Chat izin, Review bukti, HP lewat Tailscale) | ryama |
| Runtime | Claude Code + 13 runtime lain | Claude Code saja | GSD (tidak relevan untuk pemilik) |
| Kematangan | Komunitas besar, dipakai banyak orang | Alur baru, belum satu run nyata | GSD |

## 6. Ringkasan (diperbarui 24 Nov setelah `run --semua` dan profil model)
Skor dari 33 aspek: **Setara 17 · GSD unggul 10 · ryama unggul 6** setelah A-H dipasang (sebelumnya dikoreksi ke Setara 14 · GSD 13 setelah membaca prompt GSD, lihat `docs/AUDIT-PROMPT-GSD.md`). Tiga "Setara" hasil A-H masih di tingkat aturan; GSD lebih rinci dan sudah teruji.
- **Setara**: seluruh inti eksekusi (gelombang, batas agent, worktree, checkpoint, galat, commit, serah-terima, quick, jalan lintas fase), pemeriksa rencana, mode, profil model, verifier, debug, review kode, keamanan, kunci keputusan.
- **ryama unggul (6)**: kontrak desain visual, skill per jenis layar, audit UI, rem melar backlog, bukti, dashboard crew-control.
- **GSD unggul (10)**, dikelompokkan:
  - *Bisa ditutup kecil*: saklar tahap lebih lengkap, `granularity`, UAT terpandu bersama pemilik, riset jebakan paralel.
  - *Butuh fitur baru*: pemetaan codebase lama, ship/rilis (bersama agent deploy/CI).
  - *Hanya bisa ditutup dengan pemakaian*: orkestrator ramping yang terukur, kematangan.
  - *Pilihan sadar, tidak ditutup*: biaya waktu desain (harga mutu UI), banyak runtime (pemilik hanya memakai Claude Code).

## 7. Usulan menutup celah (urut dampak)
1. **Uji nyata dulu** di `07_Sandbox/uji-harness/ryama` (PRD dipangkas) dan bandingkan dengan data crew-control lama. Tanpa ini semua putusan di atas hanya di atas kertas.
2. **[dikerjakan 24 Nov]** **Jalan otomatis lintas fase**: `/fullstack-dev:run --semua` meneruskan ke fase berikutnya tanpa `/clear`, dengan orkestrator menulis SERAH-TERIMA dan memulai subagent orkestrator fase baru (konteks segar) bila perlu.
3. **[dikerjakan 24 Nov]** **Profil model diterapkan skrip**: `backlog.js packet` mengisi model dari `profil_model` + agent bila item tidak punya `model`.
4. **Pemetaan codebase lama** sebelum redesain TOconnect (mapper paralel: struktur, data, UI, tes).
5. **Ship**: masuk ke agent deploy/CI yang belum ada (PR/tag + langkah Deploy dari ARCHITECTURE).
6. Opsional: riset jebakan paralel sebelum architect untuk stack baru; `granularity` di kit.json; UAT terpandu (walkthrough kriteria satu per satu dengan pemilik) sebagai pilihan di laporan akhir.

## Sumber
- GSD Core: https://github.com/open-gsd/gsd-core (README, docs/COMMANDS.md, docs/CONFIGURATION.md)
- Agent GSD: https://www.mintlify.com/gsd-build/get-shit-done/agents/overview
- Agent UI GSD: paket @opengsd/gsd-core 1.4.4 (jsDelivr): ui-review, gsd-ui-researcher, gsd-ui-checker, gsd-ui-auditor
