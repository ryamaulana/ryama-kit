# LO-FI: Crew Control 2 (kota pixel art)
Status: Approved 2026-11-26 (semua layar; Kota dan Gedung dibuka ulang lalu disetujui ulang 2026-11-26).
Sumber: `docs/PRD.md` (v1.2, F10), `docs/UX.md` (revisi "masuk ke gedung"). Bahasa UI: id. Tanggal: 2026-11-26.
File: `docs/desain/lofi.figcraft` (4 page: 3 aktif + `Diganti (gerbang 1 dibuka ulang)` berisi frame lama Kota dan Gedung; 37 frame aktif). Ekspor PNG: `docs/desain/ekspor/lofi/<id-layar>-<lebar>[-keadaan].png` (1440 di 1x, 375 di 2x).
Yang dinilai di sini: ISI, URUTAN, ALUR. Bukan gaya: semua abu-abu, kotak bersilang = tempat gambar kota pixel art (arah visual menyusul di gerbang 2).

## Frame per page
| Page | Frame |
|---|---|
| Kota dan gedung | `kota 1440`, `kota 375`, `gedung 1440` (masuk gedung), `gedung 375`, `gedung 1440 siap` (diam, lobi terbuka, saran perintah terisi, saran `/` terbuka), `gedung 1440 kosong` (gedung baru tanpa run), `gedung 1440 laci-butuh-kamu` (laci dari bilah atas menggantikan laci gedung), `detail-gedung 1440/375`, `laporan-energi 1440/375` |
| Butuh kamu dan pengaturan | `butuh-kamu 1440/375`, `butuh-kamu 1440 ubah` (catatan Ubah terbuka), `pengaturan 1440/375`, `pengaturan 1440 galat`, `akses-ditolak 1440/375` |
| Keadaan dan modal | kosong/galat: `kota`, `gedung` (galat: Tidak bisa memuat gedung + Coba lagi), `detail-gedung`, `laporan-energi`, `butuh-kamu`; modal `gedung-hentikan 1440`, `gedung-hapus 1440` |

"Kendali run" bukan layar sendiri (UX 3): ia bagian di frame `gedung`.

## Isi per layar (urutan atas ke bawah = urutan prioritas)
- **kota** (Draft, dibuka ulang): bilah atas (nama aplikasi ke Kota, Butuh kamu + jumlah, Pengaturan) -> judul + 4 angka sebaris (Menunggu kamu + terlama, Gedung bekerja, Gedung boros, Run antre) -> kota sebagai kanvas penuh lebar, sengaja lebih luas dari layar: jalan, 8 gedung di tengah (nama, lampu, tanda menunggu/gagal/data bolong, lantai bekerja, meter energi), gedung lain terpotong di tepi (tanda menunggu tetap terbaca), tombol Perbesar/Perkecil + keterangan perbesaran, peta kecil di pojok (petak gelap = butuh kamu, termasuk di luar layar; kotak = bagian yang terlihat; klik = pindah). Klik gedung = masuk. 375: judul "Gedung", **pita kota di atas** (bisa digeser di dalam pita), 4 angka 2x2, daftar urut (menunggu, gagal, boros, bekerja, diam, lampu mati); baris pertama daftar terlihat tanpa menggulir di 375 x 667; tab bawah 3 item.
- **gedung** (Draft, dibuka ulang; masuk penuh ke dalam gedung, bukan panel di samping kota). Laptop: kanvas kiri = remah "Kota > ryama-kit" (+ Esc) -> judul gedung + subjudul lantai terpilih -> **Lift** (12 lantai, lobi paling bawah: nomor, nama, status berkata, item; masalah bergaris tebal; lantai terpilih gelap) + **ruangan lantai terpilih** besar (placeholder pixel art: meja lantai, penghuni, tamu; tanda status; popover lantai dan popover penghuni digambar sebagai contoh) + 2 fasad lantai di bawahnya. Laci kanan 420 px: kepala (nama, path, status run, Hentikan, Lainnya) -> Butuh kamu gedung ini (izin: Izinkan/Tolak; keputusan: opsi + Kirim) -> 4 angka + meter -> Kendali run (kotak Perintah, Mulai, "Lanjutkan di terminal: claude --resume" + Salin) -> Detail gedung / Laporan energi / menu Lainnya: Hapus dari kota. Lantai terbuka pertama = lantai peminta item teratas (ui-designer). Daftar "Potongan lantai" tidak ada lagi (isinya di Lift). 375: kepala -> Butuh kamu gedung ini -> ruangan lantai terpilih -> **Lift 12 lantai dalam satu kolom, semua terlihat tanpa geser** -> angka 2x2 + meter -> Kendali run -> tautan; tab bawah. Saat run berjalan Mulai dan Hapus nonaktif dengan alasan tertulis.
- **detail-gedung**: kembali -> judul + pilih run + meter -> 5 angka (token run, item, durasi, kerja ulang, total token gedung) -> Butuh kamu -> backlog per fase -> pemanggilan agent (gagal di atas; 375 jadi blok bertumpuk) -> kejadian terbaru -> sesi lain di folder ini.
- **laporan-energi**: kembali -> pilih run + run pembanding -> 4 angka (cache read per item, porsi orkestrator, porsi kerja ulang, total token; baseline ambang dan run sebelumnya, patokan GSD "—") -> per fase (status, 3 rasio, token, lalu item/waktu/rata-rata/paralel/tambahan/ulang) -> per lantai fase terboros (batang, terbesar ditandai) -> tombol ke Pengaturan.
- **butuh-kamu**: judul + jumlah + filter gedung -> (HP: baris "Nyalakan notifikasi" bisa ditutup) -> item izin -> item keputusan -> item desain (PNG, Perbesar, Setuju/Ubah; Ubah membuka satu field catatan) -> Kedaluwarsa (redup, Tutup).
- **pengaturan**: ambang cache read per item, ambang porsi orkestrator, Kembalikan bawaan; batas run bersamaan (hanya baca, "Diatur lewat CREW_MAX_RUNS"); notifikasi HP (nyala/mati, Kirim tes); Simpan.
- **akses-ditolak**: pesan sistem tanpa navigasi.

## Alur yang bisa diklik (prototype, mulai dari `kota 1440`)
Gedung `ryama-kit` -> `gedung` (masuk); meter -> `laporan-energi`; Butuh kamu / Pengaturan di bilah atas; nama aplikasi -> Kota. Di `gedung`: remah "Kota", nama aplikasi, atau tombol Esc -> Kota; Hentikan -> modal hentikan; meter dan Laporan energi -> laporan; Detail gedung, Laporan energi, Hapus dari kota (di gedung yang tidak berjalan) -> modal hapus; Batal di modal -> `gedung`. Detail/Laporan: kembali ke `gedung`; Laporan -> Pengaturan. Versi 375: tab bawah (Gedung, Butuh kamu, Pengaturan), baris gedung, meter, kembali. Gedung 375: Detail, Laporan, meter ke 375 masing-masing. `gedung 1440 siap`/`kosong`: Hapus dari kota -> modal hapus; `laci-butuh-kamu`: Tutup -> gedung.

## Keputusan bentuk (usulan, hi-fi boleh menyempurnakan)
- Kota laptop: kanvas penuh lebar yang lebih luas dari layar (geser, Perbesar/Perkecil, peta kecil); gedung berupa kartu di kanvas dalam lo-fi, bentuk gedung pixel art diputuskan di gerbang 2. Posisi tetap urut kemunculan (persetujuan UX no. 2).
- Gedung di laptop: masuk ke dalam gedung, kota tidak terlihat (diganti remah + Esc, kembali ke posisi kota yang sama). Ruangan lantai besar di kiri bersama Lift, laci data 420 px di kanan (UX 4, 5, 6.2). Gerbang 1 dibuka ulang atas permintaan pemilik ("bener bener masuk keliatan, kaya The Sims").
- Meter energi = batang pendek + kata hemat/normal/boros (tidak bergantung warna). Tanda menunggu/gagal = garis tebal + lencana berkata.
- Frame 1440 digambar setinggi isinya (Gedung 956 px); di aplikasi laci bergulir sendiri.
- Lift di laptop berupa kolom di sisi kiri ruangan; bentuk visual lift/gedung potong (cutaway) diputuskan di gerbang 2.

## Belum digambar (sengaja)
- State memuat (kerangka): dijelaskan di UX 9, dibuat di gerbang 2/build.
- Banner "Terputus" ada di `kota 1440 galat`; "Antre: 2 dari 2 run berjalan" (T4), "Belum berhenti. Coba lagi." (T5), toast Tersimpan/Terkirim, dan layar Perbesar PNG penuh layar: aturan teks di UX 8, digambar di hi-fi.
- Opsi "Selalu izinkan" tidak digambar: hanya muncul bila sesi menawarkan dan `policy.ts` mengizinkan (UX 8).
- Di 375, judul halaman tampil di kepala dan sekali lagi sebagai judul isi (Butuh kamu, Pengaturan): usulan, hi-fi memilih salah satu.

## Perlu persetujuan pemilik
Hanya untuk layar yang dibuka ulang (layar lain tetap Approved). 1. Klik gedung = masuk ke dalam gedung (ruangan lantai besar + Lift kiri + laci kanan), kota tidak terlihat dan Esc/remah kembali ke posisi yang sama? 2. Kota laptop dibuat jauh lebih luas dari layar dengan peta kecil dan Perbesar/Perkecil? 3. Di HP, 12 lantai terlihat semua dalam satu kolom tanpa geser (di bawah ruangan)? 4. PRD F10 sudah v1.2 (sesuai). Jika ya, tandai bagian Kota dan Gedung Approved; jika ada yang diubah, sebut layarnya.
