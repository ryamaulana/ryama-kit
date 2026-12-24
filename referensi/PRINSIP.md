# Prinsip dan sumbernya

25 Des 2026. Aturan desain kit dicocokkan dengan sumber luar. Versi yang dipakai agent: `skills/design-principles`. Pola dari layar nyata: `ANALISIS.md`.

**Kekuatan bukti**: A = standar resmi atau penelitian terbuka · B = temuan uji lembaga (NN/g, Baymard) atau pedoman platform · C = kebiasaan desainer, tidak ada penelitian yang ditemukan.

## Dipakai
| Prinsip | Bukti | Sumber |
|---|---|---|
| Sederhana + mirip jenisnya dinilai paling indah, terbentuk dalam 17-50 ms | A | [Tuch dkk. 2012](https://research.google/pubs/pub38315/), [ringkasan Google](https://research.google/blog/users-love-simple-and-familiar-designs-why-websites-need-to-make-a-great-first-impression/) |
| Merek mengalah pada isi; logo tidak diulang di tiap layar; warna aksen dihemat | B | [Apple HIG, Branding](https://developer.apple.com/design/human-interface-guidelines/branding) |
| 10 heuristik (keadaan terlihat, mengenali bukan mengingat, cegah salah, dan lainnya) | B | [NN/g](https://www.nngroup.com/articles/ten-usability-heuristics/) |
| Skala, hierarki, keseimbangan, kontras, Gestalt; 2-3 ukuran untuk menunjukkan tingkat | B | [NN/g](https://www.nngroup.com/articles/principles-visual-design/) |
| Batas 0,1 / 1 / 10 detik | B | [NN/g](https://www.nngroup.com/articles/website-response-times/) |
| Konfirmasi tidak untuk aksi rutin; urungkan lebih baik | B | [NN/g](https://www.nngroup.com/articles/confirmation-dialog/) |
| Ikon perlu label yang selalu terlihat | B | [NN/g](https://www.nngroup.com/articles/icon-usability/) |
| Navigasi tersembunyi lebih sulit ditemukan (179 peserta) | B | [NN/g](https://www.nngroup.com/articles/hamburger-menus/) |
| Kata pertama paling banyak dilihat | B | [NN/g pola F](https://www.nngroup.com/articles/f-shaped-pattern-reading-web-content/), [dua kata pertama](https://nngroup.com/articles/first-2-words-a-signal-for-scanning) |
| Tabel untuk membandingkan; empat tugas tabel | B | [NN/g](https://nngroup.com/articles/data-tables) |
| Keadaan kosong tidak boleh menyesatkan saat memuat | B | [NN/g](https://nngroup.com/articles/empty-state-interface-design) |
| Form satu kolom | B | [Baymard](https://baymard.com/research-articles/avoid-multi-column-forms) |
| Tandai wajib dan opsional | B | [Baymard](https://baymard.com/research-articles/required-optional-form-fields) (diuji di checkout) |
| Tombol kirim tidak dimatikan | B | [CMS](https://design.cms.gov/patterns/Forms/error-validation/), [UK Parliament](https://designsystem.parliament.uk/how-tos/designing-forms/) |
| Sasaran 24 px, fokus tidak tertutup, alternatif seret, tidak bertanya ulang, login yang mudah diakses | A | [WCAG 2.2](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/) |
| Panjang baris 50-75 karakter, maks 80 | B | [Baymard](https://baymard.com/research-articles/line-length-readability). Penelitian tidak seragam: baris panjang bisa lebih cepat dibaca, tetapi orang lebih suka yang sedang |

## Sumber saling berbeda
**Kapan isian diperiksa.** [GOV.UK](https://design-system.service.gov.uk/patterns/validation) meminta menunggu sampai dikirim; [Baymard](https://baymard.com/research-articles/inline-form-validation) menemukan pemeriksaan langsung mempercepat perbaikan. Keputusan kit: saat dikirim sebagai bawaan, saat ditinggalkan untuk isian sulit, tidak pernah selagi mengetik.

## Dihapus atau diperbaiki dari kit
| Aturan lama | Masalahnya |
|---|---|
| "Miller: kelompokkan 7±2 item" | Penelitiannya soal ingatan, bukan jumlah item yang terlihat ([Laws of UX](https://lawsofux.com/millers-law/)); perkiraan baru sekitar empat kelompok |
| "60% netral, 30% sekunder, 10% aksen" | C. Berasal dari desain interior. Batas 10% bidang warna tetap, karena didukung 52 dari 62 layar |
| "Kalimat 8 kata dipahami 100%, 14 kata 90%" (`ux-writing`) | Dikutip di mana-mana, tetapi penelitian aslinya tidak ditemukan. Batas 20 kata tetap sebagai patokan; GOV.UK memakai 25 |
| "Grid kartu seragam = kurang irama" | Bertentangan dengan Gestalt (yang sejenis tampil sama) dan dengan D3 di kit sendiri |
| "Fokus wajib 1,75x isi" | C. Angka buatan kit; sekarang patokan untuk layar ringkasan saja |
| "Tutup logo: harus terasa produk ini" untuk semua layar | Bertentangan dengan Tuch, Apple, dan `ANALISIS.md`; sekarang hanya papan, momen, dan halaman depan |
| "Tiga arah wajib beda bentuk layar", termasuk bentuk yang tidak lazim | Diganti: tata letak berbeda, tetapi semuanya bentuk lazim |
| Panjang baris 45-75, 40-60, dan maks 70 di tiga berkas | Disatukan |
| Nol kalimat di dashboard (`dashboard-design`) | Bertentangan dengan D5; peringatan boleh satu kalimat |
| 10 prinsip Dieter Rams | Daftar kata sifat tanpa uji; tidak pernah bisa dipakai menilai |

## Batasnya
Sebagian besar sumber dibaca dari ringkasan pencarian, bukan artikel penuh. Tuch menguji halaman situs, bukan aplikasi kerja. Penelitiannya kebanyakan bukan dengan pengguna Indonesia. Tidak ada yang menggantikan uji dengan pengguna asli.
