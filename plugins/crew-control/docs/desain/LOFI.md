# Lo-fi Crew Control: layar Fase 3 yang belum punya kode
Status: Approved 2026-11-24 (gerbang 1, pemilik setuju semua termasuk 5 usulan ubah UX)
Tanggal: 2026-11-24 · Sumber: `docs/UX.md` (bagian 3, 4, 8, 9), `docs/PRD.md` F10, F12, F5 · File: `docs/desain/lofi.figcraft` · Ekspor: `docs/desain/ekspor/lofi/`
Lingkup: hanya layar di peta layar UX.md yang belum ada kodenya. Layar yang sudah punya kode (Daftar proyek, Run baru, Layar proyek + Detail agent, Review, Kesehatan kit, Pengaturan, navigasi) tidak digambar ulang.

## Hasil pemeriksaan lingkup (koreksi dugaan orkestrator)
- Belum ada kode (`web/src/app/routes.tsx` memakai stub `Soon`): `/riwayat`, `/riwayat/:runId`, `/riwayat/banding`. Ketiganya digambar.
- Keadaan sesi dari desktop: bukan rute sendiri. Ini varian Layar proyek (UX 6.2, PRD F10). Komponennya sudah ada sebagian (`Composer` mode `desktop`, `TopBar`, kartu izin tanpa "Selalu setujui"), tetapi layar utuhnya belum pernah digambar atau disetujui, jadi digambar sebagai `proyek-desktop`.
- `/kesehatan-kit` di routes.tsx adalah stub kembar yang tidak ada di peta layar (peta hanya `/kesehatan`, yang sudah berkode). Bukan layar; lihat Usulan 1.
- Tidak ada layar lain di peta UX yang belum berkode.

## Tabel layar
| id layar | jenis | frame | ekspor PNG | field data | aksi |
|---|---|---|---|---|---|
| riwayat | tugas | `riwayat 1440`, `riwayat 375` | `riwayat-1440.png`, `riwayat-375.png` | judul run (dari prompt/perintah), proyek (path relatif), status (teks), model, milestone (nama + n/N), token (rb), durasi, tanggal mulai; saringan proyek, status, q | centang 2 baris lalu **Banding** (utama); klik baris membuka run; menu baris: Buka, Hapus dari riwayat; Run baru |
| riwayat (state) | tugas | `riwayat 1440 memuat`, `... kosong`, `... tanpa-hasil`, `... galat`, `... hapus` | `riwayat-1440-memuat/kosong/tanpa-hasil/galat/hapus.png` | kerangka baris; "Belum ada run."; "Tidak ada run yang cocok."; galat satu baris; modal "Hapus dari riwayat?" | Run baru; Hapus saringan; Coba lagi; Batal / Hapus dari riwayat (toast "Run dihapus dari riwayat" 5 dtk setelah hapus) |
| riwayat-run | tugas (tata letak Layar proyek, tanpa kendali) | `riwayat-run 1440`, `riwayat-run 375`, `riwayat-run 1440 tidak-ditemukan` | `riwayat-run-1440.png`, `riwayat-run-375.png`, `riwayat-run-1440-tidak-ditemukan.png` | judul, proyek, status akhir, milestone n/N, batch, token, durasi, model, mulai; agent (status akhir); riwayat batch (batch, item, commit, token, durasi); galeri bukti; Chat baca saja | tautan nama proyek (kembali); **Buka run terakhir proyek** (bila bukan run terakhir); klik baris batch (rincian); tab Peta akhir / Riwayat batch / Bukti. Tanpa Jeda, Stop, kotak ketik, tombol jawab |
| riwayat-banding | tugas | `riwayat-banding 1440`, `riwayat-banding 375`, `... 1440 tidak-setara`, `... 1440 galat` | `riwayat-banding-1440.png`, `-375.png`, `-1440-tidak-setara.png`, `-1440-galat.png` | Run A dan Run B (judul, proyek, tim, perintah, model, tanggal); token masuk, keluar, cache tulis, cache baca (keterangan), token total, durasi, item selesai, token per item, menunggu kamu, jumlah batch; selisih B - A | kembali ke Riwayat; baris peringatan "Tidak setara: tim atau perintah berbeda."; galat "Pilih tepat 2 run." + Ke Riwayat |
| proyek-desktop (varian Layar proyek, PRD F10) | dashboard + tugas | `proyek-desktop 1440`, `proyek-desktop 375` | `proyek-desktop-1440.png`, `proyek-desktop-375.png` | label "dari desktop", status, token, durasi, menunggu kamu; agent (sesi utama + subagent); grafik; Chat: kartu izin, pesan terjawab "Dijawab dari desktop" | **Setujui** (utama), Tolak (alasan opsional), **Stop**. Tanpa Jeda, tanpa "Selalu setujui", tanpa kotak ketik ("Sesi dari aplikasi desktop tidak bisa dikirimi pesan dari sini."), tanpa milestone/batch/timeline |

Total: 4 layar (riwayat, riwayat-run, riwayat-banding, proyek-desktop), 3 di antaranya rute baru dan 1 varian Layar proyek = **16 frame** (termasuk 8 frame state) dalam 4 page FigCraft (`Riwayat`, `Run lama`, `Banding`, `Sesi desktop`).

## Alur (prototype di FigCraft)
- Riwayat: tombol **Banding** (frame 1440 dan 375) -> `riwayat-banding`.
- Riwayat: klik judul baris "Lanjut backlog, fase 1 sampai milestone UI" -> `riwayat-run 1440`.
- Alur lain (Hapus, Hapus saringan, Coba lagi, Buka run terakhir proyek) dijelaskan di tabel, tidak disambung.
- Contoh data konsisten: baris 1 (412 rb) dan baris 6 (288 rb) yang dicentang = Run B dan Run A di Banding; token total = masuk + keluar + cache tulis (UX U2).

## Mobile 375 (disusun ulang, bukan diperkecil)
- Riwayat: tabel menjadi daftar kartu; saringan tetap tiga kontrol; bilah "2 run dipilih + Banding" menempel di atas tab bawah.
- Run lama: satu kolom; kolom agent jadi baris "Agent: 6 selesai" yang bisa dibuka; Chat, Batch, Bukti jadi tab; grafik (Peta akhir) tidak ditampilkan di HP (PRD melarang grafik lengkap di HP).
- Banding: tabel metrik menjadi kartu per metrik (A, B, selisih), kartu A/B di atas berdampingan.
- Sesi desktop: Chat penuh layar dengan baris "Agent: 2 jalan · 1 butuh kamu" (pola HP UX bagian 8); Stop di kepala.

## Usulan ubah UX (pemilik memutuskan)
1. Hapus rute stub `/kesehatan-kit` dari routes.tsx; peta layar hanya `/kesehatan`. Rekomendasi: ya.
2. Bilah pilihan di Riwayat ("N run dipilih" + Banding) muncul hanya setelah ada centangan; UX tidak menyebut kapan Banding tampil. Rekomendasi: ya (kepala tabel bersih saat tidak ada pilihan). Banding tetap menjawab "Pilih tepat 2 run." bila jumlahnya bukan 2.
3. Baris Riwayat untuk run terakhir proyek yang berstatus Selesai membuka Layar proyek (bisa dilanjut), bukan `riwayat-run` baca saja (PRD F12 pengecualian, F5). UX bagian 8 belum menyebutnya di T7. Rekomendasi: tambahkan satu baris di T7.
4. Run lama memakai tab Peta akhir / Riwayat batch / Bukti di kolom tengah, dengan Riwayat batch sebagai tab awal, karena itu yang tidak ada di Layar proyek biasa; Peta akhir bukan kereta bergerak. Rekomendasi: ya.
5. Sesi desktop memakai Layar proyek yang sama tanpa milestone/batch/timeline (satu sesi utama), karena PRD F10 hanya memberi izin, jawab, dan Stop. Rekomendasi: ya.

## Teks yang dipakai (UX Istilah)
Run, Proyek, Butuh kamu, Setujui, Tolak, Stop, Banding, Baca saja. Judul run berasal dari prompt atau perintah. Token ditulis ringkas ("78,4 rb"), tanggal "4 Nov". Tanpa ikon dekoratif; status selalu teks.

## Persetujuan
- [ ] Pemilik menyetujui (Status berubah ke Approved oleh orkestrator).
