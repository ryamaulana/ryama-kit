# ryama-kit versi lama vs versi baru (24 Nov 2026)

**Versi lama** = commit `491a035` (18 Nov): irisan vertikal, batch run, belum ada fase waterfall dan pola GSD.
**Versi baru** = commit `8705204` (24 Nov): waterfall bertahap, gelombang paralel + worktree, pemeriksa-backlog, rem melar, pola prompt GSD, peta-kode.

## 1. Jawaban singkat

- **Masalah utama versi lama (backlog membengkak, asal item tidak tercatat, pengujian berulang di tengah build) tidak muncul di versi baru.** Ini perbaikan paling jelas dan sudah terbukti di uji nyata.
- **Kecepatan agent per item hampir sama** (median 2,6 vs 2,9 menit). Versi baru lebih cepat selesai karena item jauh lebih sedikit, bukan karena agent lebih cepat.
- **Paralel efektif justru lebih rendah** di uji ini (1,29x vs 1,93x). Ini temuan jujur, penjelasannya di bagian 5.
- **Worktree dan commit per gelombang belum terbukti**: tidak jalan sama sekali di uji pertama (bug alur, sudah diperbaiki, uji ulang `uji-wt` disiapkan).
- **Perbandingan ini tidak setara**: proyek lama (crew-control) jauh lebih besar dan berjalan 2 minggu; proyek baru (Dompet Kecil, 3 fitur) satu hari. Angka pembengkakan baru bisa dibandingkan adil di proyek panjang berikutnya.

## 2. Sumber data dan batasannya

| | Versi lama | Versi baru |
|---|---|---|
| Proyek | crew-control (dashboard Fastify + React, Fase 1-2) | Dompet Kecil fitur 1-3 (`07_Sandbox/uji-harness/ryama`) |
| Data | `plugins/crew-control/docs/backlog.json`, `docs/EVALUASI-KIT.md` (9 Nov), `docs/RENCANA-ALUR-BERTAHAP.md` (18 Nov) | `docs/backlog.json`, `.claude/agent-log.txt`, `docs/SERAH-TERIMA.md`, crew-control API, cek browser |
| Rentang | 5-18 Nov, 4 hari kerja tercatat | 24 Nov, 1 hari |
| Token | crew-control `/api/runs`: 15 run Fase 2 (9-18 Nov), 55 item selesai: output 1,13 jt, cache read 112 jt | 2 run: start (desain) output 431K / cache read 44,7 jt; run (build) 464K / 46,7 jt; 28 item |

Token per item build: **lama 20,5K output / 2,04 jt cache read**, **baru 16,6K / 1,67 jt** (sekitar 18-19% lebih hemat per item; sesi desain versi baru tidak dihitung karena versi lama mendesain di dalam run). Yang **tidak** bisa disimpulkan: berapa kali lebih murah versi baru untuk proyek berukuran sama, karena jumlah dan jenis item berbeda.

## 3. Alur kerja

| Aspek | Versi lama | Versi baru |
|---|---|---|
| Urutan | per fitur: be + ui -> fe -> ui-critic -> qa, diulang tiap irisan | desain selesai semua (lo-fi, hi-fi) -> Fondasi (+ tracer) -> Backend dan UI -> Frontend -> Pengujian -> Perbaikan |
| Pengujian berat (e2e, kritikus, keamanan) | di tengah build, berkali-kali | sekali di fase Pengujian + satu uji ulang |
| Unit kerja | item kecil per irisan, `files` tidak diisi | item per modul, `files` wajib, `verify` wajib untuk be/fe |
| Pemeriksaan rencana | tidak ada | `pemeriksa-backlog` (BLOCK/FLAG/PASS, maks 3 putaran) |
| Jalannya run | batch (via dashboard, maks 5), satu sesi satu batch | gelombang dari `needs` + `files` (maks 3), lanjut sampai fase selesai, `--semua` lintas fase |
| Isolasi agent paralel | tidak ada (dua agent pernah berebut port e2e 22 menit) | worktree per item (belum terbukti, lihat 6) |
| Pencatat status | agent menjalankan `backlog.js start/done` sendiri | hanya orkestrator |
| Rem pembengkakan | aturan rantai perbaikan, tapi `origin` jarang terisi | `origin` otomatis, alarm melar > 20%, item verifikasi dikunci, temuan ringan ke `TEMUAN.md` |
| Proyek yang sudah ada | architect membaca package.json | `peta-kode` (7 dokumen) dipakai architect, backlog, dan paket item |

## 4. Hasil run

| Ukuran | Versi lama (crew-control) | Versi baru (Dompet Kecil) |
|---|---|---|
| Item total | 214 (rencana awal ~112) | 28 (rencana awal 23 + 5 Perbaikan) |
| Selesai / diparkir / ditolak | 111 / 89 / 14 | 28 / 0 / 0 |
| Item baru di tengah jalan | 136 (42 dikerjakan, 80 diparkir, 14 ditolak) | 0 di luar fase Perbaikan |
| `origin` terisi | 18 dari 214 (8%) | 28 dari 28 |
| Item `done` dengan `files` | 0 dari 111 | 28 dari 28 |
| be/fe dengan `verify` | 0 dari 142 | 14 dari 14 |
| Item verifikasi (qa, ui-critic, cyber) | 27 | 5 |
| Rantai perbaikan terdalam | 3 tingkat (perbaikan dari perbaikan dari perbaikan) | 1 tingkat |
| Median durasi per item | 2,9 menit | 2,6 menit |
| Item dicoba lebih dari sekali | 0 tercatat | 1 (`fe-ringkasan`) |
| Paralel efektif (jumlah durasi item / jam aktif) | 1,93x (maks 5 bersamaan) | 1,29x (maks 3 bersamaan) |
| Fase / milestone | 0 milestone di backlog (Fase 1-2 di PRD) | 6 fase berurutan |
| Commit selama run | per batch (`crew-control: batch fase 2b..2f`) | 0 (bug, sudah diperbaiki) |
| Hasil | Fase 2 ditutup setelah beberapa putaran "fase 2 lagi" | semua 8 AC dicek: AC-01/02/03/05/06/09 cocok saat dicek; AC-04 belum dicek tangan; `npm test` 127 unit + 21 e2e (laporan run) |

Catatan: 89 item diparkir di versi lama sebagian besar bertanda `[Fase 3]`, jadi bukan pekerjaan terbuang, tetapi tetap ikut membebani backlog yang dibaca setiap run.

## 5. Per masalah lama: apa yang berubah dan apakah terbukti

| Masalah versi lama | Perubahan | Status |
|---|---|---|
| Backlog 112 -> 214, "fase 2 lagi fase 2 lagi" | waterfall, pemeriksa-backlog, rem melar, TEMUAN.md | **terbukti** di proyek kecil (0 tambahan); belum di proyek panjang |
| `origin` hanya 8% | `origin` otomatis, `perbaikan` wajib `--fix-of` | **terbukti** (100%) |
| Verifikasi berkali-kali, tiap verifikasi melahirkan perbaikan | verifikasi dikunci di fase Pengujian | **terbukti** (27 -> 5 item verifikasi, rantai 3 -> 1) |
| e2e ditunggu dengan polling, ~45 dari 88 menit menunggu (9 Nov) | aturan hemat token (sudah sejak 9 Nov) + e2e hanya di Pengujian | **terlihat**: fase build 19 item dalam 47 menit |
| Agent paralel berebut port/file | `files` tidak tumpang tindih + worktree | `files` **terbukti** (tidak ada konflik); worktree **belum** |
| Rencana tanpa batas ukuran | `validate` + pemeriksa: > 10 file peringatan, >= 15 pecah | jalan (tidak ada BLOCK tercatat) |
| Tidak ada jalur ujung ke ujung awal | item `tracer` wajib di Fondasi | **terbukti** (tracer jalan sebelum Backend) |
| Agent menulis status bersamaan | hanya orkestrator yang mencatat | tidak ada kerusakan status |

**Kenapa paralel efektif lebih rendah:** di versi baru, satu fase menunggu fase sebelumnya selesai, dan di dalam fase ada rantai ketergantungan (mis. Fondasi: kerangka -> 3 item paralel -> tracer; Frontend: dasar -> 2 item -> form). Versi lama mengirim batch 5 item lepas sekaligus. Ini harga dari urutan waterfall: lebih sedikit kerja ulang, tapi lebih sedikit yang bisa jalan bersamaan. Di proyek kecil efeknya terasa; di proyek besar satu fase berisi lebih banyak item lepas sehingga gelombang lebih lebar. Bisa dinaikkan dengan `paralel.maks_agent` 4-5 bila batas pemakaian akun mengizinkan.

## 6. Yang lebih buruk atau belum terbukti di versi baru

1. **Worktree dan commit per gelombang tidak jalan** di uji pertama: dokumen dari `start` belum di-commit, folder utama kotor, orkestrator melewati worktree tanpa bilang. Diperbaiki (run langkah 0.5: satu pertanyaan commit titik awal; commit per gelombang wajib; alasan tanpa worktree wajib disebut). Uji ulang: fase `uji-wt` di folder uji.
2. **Alarm melar palsu** 400% di fase Perbaikan. Diperbaiki (perbaikan langsung dari temuan Pengujian dihitung asli fase itu).
3. **Desain makan waktu**: gerbang lo-fi + hi-fi 09:10-10:31 (±80 menit, banyak giliran ui-designer). Ini disengaja (desain dulu supaya fe/be tidak bolak-balik), tapi jadi bagian terbesar waktu menunggu pemilik.
4. **Teks instruksi lebih besar**: paket item 2,4 KB -> 4,8 KB per item (tambahan `files`, `verify`, aturan penyimpangan, checkpoint, self-check, larangan menulis status); `run.md` 7,2 -> 13,9 KB; skill backlog 10,3 -> 15,5 KB; `backlog.js` 18,8 -> 39,0 KB (skrip, tidak dibaca agent). Agent pelaksana (be, fe, ui-designer) tidak bertambah. Biaya per item naik sedikit; ditukar dengan item yang jauh lebih sedikit.
5. **Belum diuji di proyek yang sudah punya kode** (`peta-kode` baru, belum pernah dijalankan).

## 7. Kesimpulan

Versi baru menyelesaikan masalah yang membuat versi lama terasa berantakan dan lambat: rencana yang membengkak dan pengujian yang berulang. Kecepatan agent tidak berubah; yang berubah adalah jumlah pekerjaan yang dikerjakan. Dua bagian inti (worktree, commit per gelombang) masih harus dibuktikan lewat `uji-wt`. Bukti yang adil untuk pembengkakan dan biaya token hanya bisa didapat dari proyek panjang berikutnya (TOconnect lewat `peta-kode`, atau crew-control Fase 3), dengan memantau `melar` dan token per fase di crew-control.

## 8. Proyek yang sama: crew-control Fase 2 (kit lama) vs Fase 3 (kit baru), 25 Nov

Sumber: crew-control `/api/runs` + `/api/runs/:id` (token per pemanggilan agent), `docs/backlog.json`, git.

| Ukuran | Fase 2, kit lama (9-18 Nov) | Fase 3, kit baru (24-25 Nov) |
|---|---|---|
| Sesi | 15 | 2 (start, run --semua) |
| Item selesai | 55 | 33 (14 build, 3 uji, 13 perbaikan + uji ulang, audit + 2 perbaikan) |
| Pemanggilan agent | 67 | 40 |
| Token output / cache read total | 1,13 jt / 112 jt | 0,74 jt / 94,7 jt |
| Per item: output / cache read | 20,5K / 2,04 jt | 22,5K / 2,87 jt (**+41% cache read**) |
| Orkestrator (total sesi - subagent): cache read | 44,1 jt (39%) | 36,3 jt (38%); per item 0,80 -> 1,10 jt |
| be per pemanggilan (output / cache read) | 15K / 0,98 jt | 10K / 0,83 jt |
| fe per pemanggilan | 13K / 1,03 jt | 12K / 1,22 jt |
| ui-designer per pemanggilan | 25K / 2,48 jt | 33K / 3,31 jt |
| Worktree / commit per gelombang | tidak ada | 53 commit, semua gabung bersih |
| Waktu aktif agent | (sesi lama tidak bisa dipisah dari jeda) | build 45 mnt, uji 12, perbaikan 38, audit 12 |

Rincian cache read subagent Fase 3 (dari waktu mulai): build 27,3 jt (ui-designer 14,1 jt di antaranya; `rw02-ui-riwayat` sendiri 6,8 jt, 53 alat), pengujian 5,8 jt, perbaikan 16,4 jt (**31% biaya subagent = kerja ulang**), audit 5,0 jt.

**Kesimpulan jujur:** di proyek yang sama, kit baru **belum lebih hemat per item**. Penyebab terbesar, berurutan:
1. **Kerja ulang 31%**: lo-fi layar baru dikerjakan bersamaan dengan layar UI (gerbang desain dilewati), 8 dari 15 item perbaikan dari ui-critic. Sudah diperbaiki (validate + pemeriksa 8b/8c BLOCK).
2. **Orkestrator 38% dan naik per item**: satu sesi panjang `--semua` (836 menit) dengan banyak langkah kecil per gelombang (start, packet, worktree buat, gabung, done, md, melar, commit status, commit lagi). Tiap langkah membaca ulang konteks orkestrator yang terus membesar. GSD menjaga orkestrator ~10-15% konteks.
3. **ui-designer**: item UI besar (7-8 file per layar) = separuh biaya build.

Atribusi token per item: 60% pemanggilan tidak punya `itemKey` di crew-control (kit baru tidak lagi menyuruh agent menjalankan `backlog.js start`). crew-control sekarang membaca id item dari path worktree `.wt/<id>/` sebagai cadangan.
