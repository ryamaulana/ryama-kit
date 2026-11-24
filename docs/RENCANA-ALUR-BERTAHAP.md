# Rencana: alur fullstack-dev "waterfall bertahap" + rem backlog melar

Status: **dikerjakan 24 Nov 2026** (lihat CHANGELOG "Waterfall bertahap + gelombang paralel"), digabung dengan pola eksekusi GSD dari `docs/PERBANDINGAN-GSD.md`. Belum diuji di proyek nyata. Proyek dengan backlog yang sedang berjalan tetap memakai alur lama sampai selesai.

## Dasar (data crew-control, 18 Nov)
- Rencana awal backlog 112 item, akhirnya 214. Ada 136 id baru di tengah jalan: 42 dikerjakan, 80 diparkir, 14 ditolak.
- Jenis tambahan: fitur/lain 45 (32 diparkir), verifikasi/keamanan (qa, sec, review ulang) 38, perbaikan/bug/tindak lanjut 31 (18 diparkir), pecahan item a/b/c 12, keputusan/parkir PRD 10.
- `origin` hanya terisi di 18 dari 214 item, jadi rem rantai perbaikan (aturan 10 skill backlog) tidak mengenali sebagian besar perbaikan.
- Evaluasi 9 Nov: ~45 menit dari 88 menit habis menunggu e2e; biaya tetap per item kecil besar.
- Pemilik: "ada yang salah dari state awal backlog"; tiap step lambat; tim terasa tidak efisien; ingin cara kerja seperti SDLC waterfall: desain selesai semua, lalu backend, lalu frontend, pengujian di akhir.

## Masalah alur sekarang (irisan vertikal)
Tiap fitur dipotong jadi irisan kecil: be + ui -> fe -> ui-critic -> qa, verifikasi berkali-kali di tengah jalan. Cocok untuk tim manusia yang butuh umpan balik cepat; untuk tim agent mahal: biaya tetap per item (muat instruksi, skill, dokumen) dibayar berulang, pengujian berat (e2e) berulang, dan tiap verifikasi melahirkan item perbaikan. Umpan balik cepat sudah digantikan dua gerbang desain.

## Alur baru: waterfall bertahap
| Tahap | Isi | Pengujian |
|---|---|---|
| 1. Desain | PRD -> UX -> lo-fi (gerbang 1) -> hi-fi (gerbang 2) | Persetujuan pemilik |
| 2. Arsitektur | Kontrak API dan data dikunci di satu modul skema bersama | Persetujuan pemilik |
| 3. Backend | Item besar per modul (auth, data, API), bukan per layar | Unit test (tdd) saja |
| 4. UI | ui-designer membangun komponen dari hi-fi; paralel dengan backend | Cek token, audit ringan |
| 5. Frontend | fe menyambung per kelompok layar | Build + typecheck |
| 6. Pengujian | qa e2e penuh SEKALI, ui-critic sekali semua layar vs hi-fi, cyber sekali | Temuan dikumpulkan |
| 7. Perbaikan | SATU putaran perbaikan semua temuan, uji ulang sekali | Sisa: keputusan pemilik |

Pengaman:
1. Bug integrasi akhir diredam modul kontrak bersama (be validasi, fe impor tipe; beda ketahuan di typecheck).
2. Unit test tetap per item; yang ditunda hanya e2e, ui-critic, cyber.
3. Rem backlog melar (A-D di bawah).

## Rem backlog melar (A-D)
- **A. origin wajib**: `backlog.js add` setelah init menolak item tanpa `--origin ditambah|perbaikan`; `perbaikan` wajib `--fix-of`.
- **B. Temuan ringan tidak masuk backlog**: satu baris di `docs/TEMUAN.md`; parkiran hanya untuk ide yang disetujui pemilik.
- **C. Alarm melar**: item tambahan dalam satu fase > 20% dari rencana fase itu -> run berhenti, checkpoint pemilik (lanjut / potong / geser fase). Angka 20% usulan, bisa diubah.
- **D. Verifikasi dikunci saat penyusunan**: item qa/sec/review baru di tengah fase harus lewat persetujuan pemilik.

## Yang perlu diubah saat dikerjakan
Skill `backlog` (aturan menyusun 2, 3, 4, 8, 10 + backlog.js add/validate), perintah `start` dan `run`, agent `backlog`, `qa`, `ui-critic`, `be`, `fe`, `architect` (modul kontrak wajib dipakai typecheck), README, CHANGELOG. Ukur di proyek pertama: jumlah item, item tambahan, waktu per tahap, token.
