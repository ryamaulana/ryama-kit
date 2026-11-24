# Perbandingan GSD vs ryama-kit (fullstack-dev)

Dibuat 24 Nov 2026 dari dokumentasi publik GSD (belum dipasang/diuji di proyek kita). Tujuan: memilih bagian GSD yang diambil ke ryama-kit tanpa mengganti agent dan skill kita. Lanjutan dari `docs/RENCANA-ALUR-BERTAHAP.md`.

**Tentang GSD.** "Get Shit Done" oleh TACHES, MIT. Repo asli `gsd-build/get-shit-done` (~59K bintang) tidak aktif lagi; dilanjutkan sebagai **GSD Core** `open-gsd/gsd-core` (v1.7.0, ~11.8K bintang). Alur: discuss -> plan -> execute -> verify -> ship, per fase. Masalah yang diselesaikan: *context rot* (mutu turun saat konteks penuh).

Arti putusan: **Ambil** = masukkan polanya ke kit · **Gabung** = kit sudah punya, tambah bagian GSD yang lebih baik · **Pertahankan** = punya kita lebih cocok · **Lewati** = tidak perlu sekarang.

## 1. Arsitektur orkestrasi

| Aspek | GSD | ryama-kit sekarang | Putusan |
|---|---|---|---|
| Unit eksekusi | Plan per fase, dikelompokkan jadi **gelombang** dari dependensi; paralel di dalam gelombang, berurutan antar gelombang | Item backlog; paralel hanya bila tidak berbagi file dan bukan e2e | **Ambil**: `backlog.js waves` + kirim satu gelombang sekaligus |
| Batas paralel | `parallelization.max_concurrent_agents: 3`, `min_plans_for_parallel: 2` | Tidak ada angka; praktis 1-2 | **Ambil**: bawaan 3, bisa diatur |
| Isolasi | `workflow.use_worktrees: true` (Claude Code memakai worktree bawaan harness); konflik file memaksa berurutan | Satu folder bersama, bentrok port/proses (9 Nov) | **Ambil**: worktree per agent paralel, gabung di akhir gelombang |
| Orkestrator | Tidak pernah kerja berat; spawn, tunggu, integrasi, transisi; sesi utama ~30-40% konteks (orkestrator ~10-15%) | Sonnet, ringan, tapi "satu sesi satu batch" + `/clear` tiap 5 item | **Ambil**: orkestrator membaca status/bukti saja, jalan terus satu fase penuh |
| State | `STATE.md`, `ROADMAP.md`, `config.json` dikelola orkestrator | `docs/backlog.json` lewat backlog.js (dibaca crew-control) | **Pertahankan** backlog.json; ambil ide `config.json` per proyek (lihat 4) |
| Commit | Agent tidak pernah commit; orkestrator yang commit (atomic per plan) | Commit per batch atas persetujuan / crew-control | **Gabung**: commit per gelombang oleh orkestrator |
| Konteks penuh | Agent mengembalikan checkpoint (tugas selesai, tugas sekarang, langkah berikut, bukti); orkestrator memulai agent segar dari checkpoint | Aturan MACET (tanpa kemajuan), tidak ada serah-terima konteks | **Ambil**: format checkpoint serah-terima, lengkapi MACET |
| Galat agent | Galat terstruktur + opsi pemulihan; orkestrator retry, ganti agent, atau tanya pengguna | `fail` + retry, 2x gagal berhenti | **Gabung**: tambah "opsi pemulihan" di laporan gagal |
| Granularitas | `granularity`: coarse 2-4 fase, standard 4-6, fine 6-10 | Item kecil per layar/endpoint (bengkak 112 -> 214) | **Ambil**: ukuran fase + item per modul (rencana waterfall) |
| Mode | `mode: interactive` (konfirmasi tiap langkah) / `yolo` (otomatis) | Interaktif + `--crew` | **Gabung**: satu saklar `mode` |
| Model per agent | `model_profile`: quality/balanced/budget/adaptive/inherit + `model_overrides` | Field `model` per item + frontmatter agent | **Ambil**: profil global (hemat/seimbang/mutu) di atas field per item |
| Saklar alur | `workflow.research`, `plan_check`, `verifier`, `ui_phase`, `code_review`, `tdd_mode`, `auto_advance` | Tetap di instruksi, tidak bisa dimatikan per proyek | **Ambil**: `docs/kit.json` per proyek untuk mematikan/menyalakan tahap |

## 2. Agent

| Agent GSD | Peran | Padanan ryama-kit | Putusan dan alasan |
|---|---|---|---|
| Researcher x4 paralel (stack, fitur, arsitektur, jebakan) | Riset sebelum rencana, tulis RESEARCH.md | `architect` (satu agent, tanpa riset terpisah) | **Ambil sebagian**: riset "jebakan" (pitfalls) paralel sebelum architect untuk stack/fitur baru; lewati untuk proyek kecil |
| Planner | Pecah fase jadi tugas + graf dependensi, PLAN.md | Agent `backlog` | **Pertahankan** agent backlog, ubah ke per modul + gelombang |
| Plan Checker | Memeriksa rencana mencapai tujuan sebelum eksekusi; berputar dengan planner sampai lulus | Tidak ada (backlog langsung dijalankan) | **Ambil**: pemeriksa backlog sebelum run: cakupan kriteria PRD, ukuran item muat satu konteks, jumlah verifikasi terkunci, tidak ada item di luar PRD. Ini yang menangkap "state awal backlog salah" |
| Executor | Implementasi plan, SUMMARY.md, konteks segar 200K, gelombang | `be`, `fe`, `ui-designer` | **Pertahankan** agent kita (skill tdd, ponytail, ui-craft, gerbang desain); ambil aturan checkpoint + SUMMARY singkat per item |
| Verifier | Cek codebase terhadap tujuan fase, metode *goal-backward* + deteksi stub | `qa` (tes per kriteria) | **Gabung**: qa tahap 6 ditambah cek goal-backward (mulai dari kriteria, telusuri ke kode) dan deteksi stub/TODO/data palsu |
| Debugger | Diagnosis metode ilmiah; satu debugger per isu, paralel | Skill `diagnosing-bugs` di be/fe | **Ambil**: tahap 7 memecah temuan per isu dan menjalankannya paralel |
| UI researcher + UI checker | UI-SPEC.md (kontrak desain teks) diperiksa 6 dimensi, putusan BLOCK/FLAG/PASS | `ux` + gerbang lo-fi/hi-fi FigCraft + skill per jenis layar | **Pertahankan** punya kita (kontrak visual nyata, disetujui pemilik, skill cro/dashboard/antislop). Ambil format putusan BLOCK/FLAG/PASS untuk gerbang |
| UI auditor | Audit visual 6 pilar skor 1-4 setelah build, terhadap UI-SPEC | `ui-critic` (konsep vs hasil, uji 5 detik, drift lo-fi/hi-fi) | **Pertahankan** ui-critic; bandingkan 6 pilar GSD saat merapikan ui-critic |
| Code reviewer + code fixer | Review file yang berubah per fase (bug, keamanan, mutu); `--fix` | `cyber` (keamanan) + ponytail-review | **Ambil**: satu review mutu kode per fase (bukan per item), terpisah dari keamanan |
| Security auditor | Verifikasi mitigasi ancaman; `security_asvs_level: 1`, `security_block_on: high` | `cyber` + `security-checklists` (OWASP umum) | **Ambil**: tingkat OWASP ASVS + aturan blokir bila temuan tinggi. Menutup celah yang sudah lama tercatat |
| Codebase mapper x4 paralel | Memetakan codebase lama (onboard) | `project-context` (cari PRD/dokumen) | **Ambil opsional**: untuk proyek lama seperti TOconnect sebelum redesain |
| Doc writer + doc verifier | Dokumen proyek dicek terhadap kode | Tidak ada | **Lewati** sekarang |

## 3. Perintah

| GSD | ryama-kit | Putusan |
|---|---|---|
| `/gsd-new-project`, `/gsd-discuss-phase`, `/gsd-spec-phase` | `/fullstack-dev:start`, agent `prd` | **Pertahankan**; ambil "kunci keputusan" (locked/discretion/deferred) di catatan fase |
| `/gsd-ui-phase`, `/gsd-ui-review` | `/fullstack-dev:lofi`, `:ui-direction`, `ui-critic` | **Pertahankan** |
| `/gsd-plan-phase`, `/gsd-plan-review-convergence` (maks 3 putaran) | `/fullstack-dev:backlog` | **Ambil** pemeriksa rencana, maks 2-3 putaran |
| `/gsd-execute-phase` (gelombang paralel) | `/fullstack-dev:run` | **Ambil** gelombang + worktree |
| `/gsd-verify-work` (UAT + diagnosis otomatis), `/gsd-validate-phase`, `/gsd-add-tests` | `qa`, laporan pemilik | **Gabung** ke tahap 6 |
| `/gsd-code-review`, `/gsd-secure-phase` | `cyber` | **Ambil** (lihat agent) |
| `/gsd-debug` | `diagnosing-bugs` | **Gabung** |
| `/gsd-quick`, `/gsd-quick-batch` (paralel, `--jobs`) | plugin `solo`, run gabung item kecil | **Ambil**: `/fullstack-dev:quick` untuk tugas kecil di luar backlog, tanpa seremoni penuh (sesuai benchmark: spesifikasi tidak membantu tiket 1-2 file) |
| `/gsd-pause-work`, `/gsd-resume-work` (berkas serah-terima) | Status di backlog.json | **Ambil**: berkas serah-terima singkat saat run berhenti |
| `/gsd-progress`, `/gsd-next`, `/gsd-autonomous` | `/fullstack-dev:backlog` (apa berikutnya), `--crew` | **Gabung** |
| `/gsd-health`, `/gsd-forensics` | crew-control Kesehatan kit | **Pertahankan**; ambil ide forensik run gagal |
| `/gsd-undo` | Tidak ada | **Lewati** (git cukup) |
| `/gsd-ship`, `/gsd-complete-milestone` | Tidak ada (celah deploy) | **Ambil** saat membuat agent deploy/CI |
| `/gsd-workspace`, `/gsd-workstreams` | Tidak ada | **Lewati** |

## 4. Konfigurasi per proyek (usulan `docs/kit.json`)
Meniru `config.json` GSD, isi awal:
```json
{
  "mode": "interaktif",
  "profil_model": "seimbang",
  "paralel": { "aktif": true, "maks_agent": 3, "worktree": true },
  "tahap": { "riset_jebakan": false, "periksa_rencana": true, "review_kode": true, "keamanan": { "asvs": 1, "blokir_di": "tinggi" } },
  "rem_melar": { "batas_tambahan_persen": 20 }
}
```

## 5. Yang tetap milik ryama-kit (lebih kuat dari GSD)
- Gerbang desain visual lo-fi/hi-fi di FigCraft yang disetujui pemilik (GSD hanya UI-SPEC teks).
- Skill per jenis layar: `cro`, `copywriting`, `product-marketing`, `dashboard-design`, antislop, `ux-designer`.
- Kontrak bukti + galeri Review di crew-control.
- Dokumen untuk pemilik bisnis (KEPUTUSAN.md, laporan bahasa bisnis).

## 6. Urutan pengerjaan yang diusulkan
Status 24 Nov: butir 1-8 sudah dikerjakan (CHANGELOG), butir 9 belum. Checkpoint serah-terima dan opsi pemulihan dipasang di paket item; worktree ditambahkan 24 Nov sebagai pengaman (`paralel.worktree: true`), di atas daftar `files` yang tidak tumpang tindih; tidak dipakai di mode `--crew`.

1. Rem melar A-D + waterfall bertahap (dari RENCANA-ALUR-BERTAHAP).
2. Gelombang + worktree + maks 3 agent + orkestrator jalan per fase (dari GSD).
3. Pemeriksa backlog sebelum run (Plan Checker).
4. Checkpoint serah-terima saat konteks penuh + opsi pemulihan saat gagal.
5. Tahap 6: verifier goal-backward + deteksi stub, review kode per fase, keamanan ASVS + blokir tinggi.
6. Tahap 7: debugger paralel per isu.
7. `docs/kit.json` (saklar tahap, profil model, mode).
8. `/fullstack-dev:quick` untuk tugas kecil.
9. Opsional: riset jebakan paralel, pemetaan codebase lama, ship/milestone saat agent deploy dibuat.

Ukur di PRD uji `07_Sandbox/uji-harness` (versi dipangkas) dibanding data crew-control lama.

## Sumber
- GSD Core: https://github.com/open-gsd/gsd-core (README, docs/COMMANDS.md, docs/CONFIGURATION.md)
- Ringkasan agent GSD: https://www.mintlify.com/gsd-build/get-shit-done/agents/overview
- Agent UI GSD (gsd-ui-researcher, gsd-ui-checker, gsd-ui-auditor): paket npm @opengsd/gsd-core 1.4.4 di jsDelivr
- Benchmark SDD (Spec Kit, Kiro, BMAD, OpenSpec, tanpa spesifikasi): https://uvik.net/blog/spec-driven-development-benchmark/
