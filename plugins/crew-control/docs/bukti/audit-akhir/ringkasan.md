# Audit akhir (ponytail-audit + security-checklists, ASVS L1)

**What this repo does:** Crew Control adalah dashboard lokal (Fastify + node:sqlite + React) yang menjalankan dan mengendalikan tim agent `claude` di laptop pemilik, diakses dari laptop atau HP lewat `tailscale serve`. Server bisa menjalankan agent yang mengubah berkas, jadi permukaan utamanya adalah kendali jarak jauh, izin alat, path, dan berkas bukti.
**Beban yang diasumsikan:** satu pemilik, maks 3 run serentak (`CREW_MAX_RUNS`), beberapa tab/HP terbuka; satu run panjang bisa berisi ribuan event alat.

## Must fix

1. **Layar run kehilangan event setelah event ke-5000** (`src/store/index.ts:147-148`, `src/store/queries.ts:52-56`, `src/server.ts:430`) | sedang
   - **What this is:** Saat layar proyek dibuka, server memutar ulang semua event run lewat SSE (aliran data langsung), dan layar dibangun HANYA dari event itu (`web/src/app/hooks/useRunStream.ts:9`).
   - **Problem:** `replayAndSubscribe` memanggil `eventsAfter(runId, after)` dengan batas bawaan 5000. Run dengan 7000 event (tiap langkah alat = 1 event, sesi desktop = 2 per alat) hanya mengirim event 1..5000, lalu event baru mulai dari 7001. Event 5001..7000 hilang: status, pesan, pertanyaan izin di rentang itu tidak tampil, dan menyambung ulang tidak memperbaikinya.
   - **Fix:** Putar ulang berhalaman sampai habis, tetap sinkron: ambil 5000, kirim, ulangi dari `seq` terakhir selama hasilnya penuh. Tambah satu tes dengan 5001 event.
   - **If we skip it:** Run panjang tampil macet atau salah status di layar proyek, dan pemilik bisa tidak melihat pertanyaan yang menunggu.

2. **Izin A3 menyetujui otomatis perintah shell dengan path gaya Git Bash di luar proyek** (`src/policy.ts:36-45`) | sedang | ASVS V4.1 / V12.3
   - **What this is:** Policy A3 menyetujui perintah shell di dalam proyek dan bertanya bila perintah menyentuh path di luar proyek.
   - **Problem:** Hanya path `C:\...` dan `~` yang dikenali. Di Windows, alat Bash berjalan di Git Bash yang memakai `/c/...`. Dicoba langsung: `cat /c/Users/x/.ssh/id_rsa` dan `cp -r /d/other/secret .` (proyek `D:\proj`) menghasilkan action allow, sedangkan `cat C:\Users\x\id_rsa` ditanya. Agent yang terkena prompt injection bisa membaca kunci SSH tanpa ditanya.
   - **Fix:** Di `shellReason`, cocokkan juga token berbentuk `/<huruf>/...` (drive Git Bash), ubah ke `X:\...` lalu cek `isInside` seperti path Windows; path absolut POSIX lain (`/etc`, `/tmp`) -> tanya. Tambah dua kasus di tes policy.
   - **If we skip it:** Kontrol "path di luar folder proyek -> ditanya" di threat model hanya berlaku untuk satu dari dua gaya penulisan path.

## Should fix

3. **Review milestone hanya menampilkan bukti pertama tiap item** (`web/src/app/lib/review.ts:10`) | sedang
   - **What this is:** Layar Review membuat satu kartu bukti per item.
   - **Problem:** Item backend menyimpan dua bukti (diagram mermaid + hasil tes), item UI dua screenshot (1440 dan 375). Hanya entri pertama yang tampil, jadi hasil tes atau tampilan 375 tidak terlihat. PRD F7 meminta "galeri bukti per item", jadi batas komentar `shortcut:` ini sudah terlewati.
   - **Fix:** Render semua entri item di kartu yang sama (daftar kartu kecil); datanya sudah ada di respons Review.
   - **If we skip it:** Pemilik menyetujui milestone tanpa melihat separuh bukti.

## Nice to have

4. **Commit otomatis menahan seluruh server** (`src/git.ts:33`, `src/git.ts:16`) | rendah
   - **What this is:** Sebelum commit, tiap berkas berubah dipindai untuk rahasia.
   - **Problem:** Tiap berkas memakai `Buffer.alloc(2 MB)` baru (diisi nol), dan semua git berjalan `execFileSync` di event loop. Batch dengan 2000 berkas berubah = sekitar 4 GB alokasi; selama itu SSE dan hook run lain berhenti.
   - **Fix:** Satu buffer `Buffer.allocUnsafe(SCAN_BYTES)` dibuat sekali di tingkat modul dan dipakai ulang.
   - **If we skip it:** Jeda beberapa detik di dashboard saat batch besar di-commit.

5. **Menghapus berkas rahasia yang sudah ter-commit ikut ditolak** (`src/git.ts:67`) | rendah
   - **What this is:** Cek nama berkas rahasia sebelum `git add -A`.
   - **Problem:** Agent menghapus `test.db` yang sudah ada di riwayat: status `D`, nama cocok `*.db`, commit ditolak dan run dijeda, padahal penghapusan tidak membocorkan apa pun.
   - **Fix:** Lewati cek nama dan isi bila status berkas berisi `D`.
   - **If we skip it:** Run dijeda tanpa alasan nyata dan pemilik harus commit sendiri.

6. **Oracle keberadaan path** (`src/server.ts:285`) | rendah | ASVS V4
   - **What this is:** Saringan Riwayat per proyek.
   - **Problem:** `GET /api/runs?project=<path apa pun>` membedakan `project_not_found` dan `project_outside_root`, jadi klien yang diizinkan bisa menebak folder mana yang ada di luar folder kerja. Hanya peer tepercaya, jadi dampaknya kecil.
   - **Fix:** Bila `q.project` tidak dikenal di store, kembalikan daftar kosong, tanpa `resolveProject`.
   - **If we skip it:** Kebocoran kecil informasi struktur disk ke perangkat tailnet.

7. **Dependensi: 2 kerentanan low** (mermaid -> katex) | rendah | ASVS V14.2
   - **What this is:** `npm audit --omit=dev`: 0 critical, 0 high, 2 low.
   - **Problem:** Perbaikan butuh versi mayor mermaid.
   - **Fix:** Tunda; Mermaid jalan dalam mode `strict` dan SVG dibersihkan (`web/src/app/lib/evidenceLoad.ts:9-16`). Naikkan mermaid saat ada rilis yang memperbaiki.
   - **If we skip it:** Risiko rendah, hanya diagram bukti.

Lebih kecil yang tidak ditulis: 0.

## Kontrol threat model (ARCHITECTURE #10)

| Ancaman | Status | Bukti |
|---|---|---|
| Orang di jaringan memulai run | terpasang | `src/main.ts:31`, `src/security.ts:15-24,64-71,118-122`, `src/server.ts:105-106` |
| CSRF / DNS rebinding | terpasang | `src/server.ts:106-114` (Host, Sec-Fetch-Site, Origin, wajib JSON), tanpa header CORS, tanpa cookie |
| Agent keluar folder proyek | sebagian | `src/policy.ts:21-106`; path Git Bash `/c/...` lolos (temuan 2) |
| Traversal path | terpasang | `src/projects.ts:22-36,83-88`, `src/evidence/scan.ts:33-41`, `src/evidence/files.ts:41-63` |
| XSS teks agent dan bukti | terpasang | `web/src/app/lib/Markdown.ts:11` (skipHtml), `web/src/app/lib/evidenceLoad.ts:9-21`, `src/evidence/files.ts:69`, CSP `src/security.ts:56-57,112` |
| Hook palsu | terpasang | `src/server.ts:438-456`, token 128 bit `src/harness/index.ts:87` |
| Injeksi perintah lewat argumen | terpasang | `src/harness/index.ts:99`, `src/git.ts:16`, `src/backlog/index.ts:67` (argv, shell false) |
| Rahasia masuk commit otomatis | terpasang | `src/git.ts:20-39,58-69` (heuristik, 2 MB pertama) |
| SSRF push | terpasang | `src/notifier/webpush.ts:13-19,37,40`, `src/server.ts:209` |
| Rahasia bocor | terpasang | `data/` di `.gitignore:2`, VAPID mode 0600 `src/notifier/webpush.ts:29`, galat umum `src/server.ts:119-127` |
| Validasi input | terpasang | zod di semua rute, bodyLimit 64 KB `src/server.ts:86`, SQL berparameter (`src/store/*`) |
| Penyalahgunaan sumber daya | terpasang | `src/security.ts:74-84,101-109`, replay 5000 `src/store/index.ts:142` (batas ini memicu temuan 1) |
| Definisi tim jahat | terpasang | `src/backlog/index.ts:66,118-120` |
| Dependensi disusupi | terpasang | `package-lock.json`; npm audit 0 high/critical |
| Privasi | terpasang | `data/` gitignored; transkrip dibatasi ke akar `src/transcripts.ts:96` |

## Komentar shortcut (tidak ada komentar ponytail lama)

| Lokasi | Batas | Status |
|---|---|---|
| `src/desktop.ts:38` | peta sesi tak dibersihkan sampai restart; pangkas bila ribuan | dalam batas (1 pemilik) |
| `src/git.ts:27` | pindai rahasia 2 MB pertama | dalam batas |
| `src/kit-health.ts:191` | run bebas tanpa sesi di rentang terlewat | dalam batas |
| `src/policy.ts:3` | pola teks, bukan parser shell; symlink tak diselesaikan | batasnya belum terlewati; celah path Git Bash (temuan 2) di luar batas yang dinamai |
| `src/server.ts:91` | CLI backlog Fullstack untuk semua tim | dalam batas (PRD: tim lain belum dibangun; `bk03-follow-team-json` diparkir) |
| `src/teams/catalog.ts:20` | agent `backlog` diasumsikan ada | dalam batas (sama) |
| `web/src/app/containers/KitHealthContainer.tsx:73` | garis token per milestone kosong sampai kh01b | backend kh01b selesai, fe diparkir (`kh01b-fe-tampil`): batas tercapai, sengaja ditunda |
| `web/src/app/lib/kitHealth.ts:107` | saringan teks/asal di klien sampai kh01b | sama seperti di atas |
| `web/src/app/lib/kitHealth.ts:123` | titik token disebar rata, API belum memberi tanggal | sama seperti di atas |
| `web/src/app/lib/agentDetail.ts:14` | jenis perubahan berkas selalu "ubah" | dalam batas (kontrak belum memberi jenis) |
| `web/src/app/lib/review.ts:10` | hanya bukti pertama per item | **TERLEWATI** menurut PRD F7 (temuan 3) |

## Verdict
Sehat untuk satu pemilik; perbaiki dulu replay SSE yang terpotong (1), lalu celah path Git Bash di policy (2).
Lean: tidak ada temuan lean yang layak.

## Bagian yang diperiksa / dilewati
- Diperiksa: security-checklists API, Input dan DB, Rahasia dan konfigurasi, Panggilan keluar/SSRF, Deployment (lokal + tailscale serve), Upload berkas (berkas bukti); ASVS L1 V4, V5, V7, V8, V12, V13, V14.
- Dilewati: Auth dan sesi, V2, V3 (tanpa akun dan cookie menurut PRD; identitas = jaringan Tailscale), Pembayaran (tidak ada), V9 (HTTPS diberi tailscale serve, server hanya loopback).
- Not checked: `src/conductor/backlog-flow.ts` (selain antrean), `src/kit-health.ts`, `src/harness/stream.ts`, komponen UI `web/src/ui/`, `spike/`; `tests/e2e/` tidak dijalankan (sesuai paket). Server asli port 4780 tidak disentuh.

Putusan: **PASS** (0 kritis, 0 tinggi; ambang blokir tinggi).
