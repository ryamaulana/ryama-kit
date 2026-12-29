# Tempat mencari referensi

## Basis rasa (pilihan pemilik, 26 Des 2026)
Selalu dibuka lebih dulu untuk **halaman depan, papan merek, dan layar momen**. Ambil hanya yang MENANG, bukan nominasi.
| Tempat | Cara menyaring | Status |
|---|---|---|
| https://www.awwwards.com/websites/ | `/websites/ui-design/`, `/e-commerce/`, `/single-page/`, `/typography/`; cari lencana Site of the Day. Nilainya desain 40%, kemudahan pakai 30%, kreativitas 20%, isi 10% | [dilihat daftarnya] |
| https://www.cssdesignawards.com/wotd-award-winners | Pemenang harian. `/website-gallery` berisi nominasi juga; bisa disaring `?feature=minimal`, `?industry=app`, `?color=Green` | [dilihat daftarnya] |
| https://thefwa.com | Pemenang harian; condong ke 3D, permainan, dan percobaan | [dilihat daftarnya] |

**Yang diambil:** pasangan warna, mutu foto, ritme bagian, gambar utama, gerak yang punya arti, dan kerapian detail.
**Pola dari 19 situs yang terkumpul:** gambar utamanya foto, render 3D, atau huruf yang sangat besar. Hanya satu (Loopsii) memakai bidang geometris datar, itu pun sebagai pola, bukan gambar benda.
**Yang tidak diambil:** navigasi aneh, kursor khusus, gulir yang dibajak, animasi pembuka, teks yang sulit dibaca. Isinya hampir semua situs promosi dan portofolio, jadi **tata letak layar kerja tetap dari produk sungguhan** (bagian berikut); untuk layar kerja ketiganya hanya patokan mutu huruf, warna, dan jarak.

Tanda: **[dilihat]** dibuka langsung; **[ditemukan]** muncul di hasil pencarian 25 Des 2026 tetapi belum dibuka; **[belum]** dari pengetahuan umum, periksa dulu.

## Aset jadi (boleh masuk ke produk, juga yang dijual)
**Aturan pemilik (26 Des 2026): apa pun yang ditaruh di layar, foto, ilustrasi, atau ikon, harus karya yang sudah ada, bukan buatan AI.**
| Tempat | Isi | Lisensi |
|---|---|---|
| https://unsplash.com | Foto. Tambahkan `?license=free`; yang bertanda Unsplash+ berbayar | Unsplash License: komersial boleh, kredit tidak wajib |
| https://www.pexels.com | Foto dan video | Pexels License: komersial boleh, tidak untuk logo |
| `ikon.js` di kit (Phosphor) | 1.512 ikon, 4 bobot, termasuk belasan jam | MIT |
| https://tabler.io/icons | Ikon garis dan isi | MIT |
| https://www.openpeeps.com | Ilustrasi orang, bisa dirakit | CC0 |
| https://www.opendoodles.com | Ilustrasi suasana, gambar tangan | CC0 |
| https://undraw.co | Ilustrasi umum. Sudah terlalu sering dipakai, jadi pilihan terakhir | Bebas komersial |
| https://3dicons.co | Ikon 3D | CC0 |
| https://polyhaven.com | Model 3D, tekstur, pencahayaan | CC0 |

- Satu produk memakai satu keluarga ilustrasi dan satu keluarga ikon; jangan dicampur. Yang bergambar hanya bila cocok dengan karakternya (gambar tangan untuk yang santai, foto untuk yang serius).
- Situs bebas unggah kadang memuat gambar AI. Periksa: jari, tulisan, dan benda yang meleleh atau tidak masuk akal = buang.
- **Foto menunjukkan kejadian yang sedang dijelaskan, bukan tempatnya saja.** Layar pemindai wajah berisi wajah, layar pindai barang berisi barangnya, peta kurir berisi rute. Tempat kosong tanpa orang atau benda yang dibicarakan = ganti.
- **Cocokkan konteksnya sebelum memilih.** Tulis dulu satu baris di `GAMBAR.md`: `siapa di foto | umur dan pakaian yang wajar | tempat | arah pandang atau gerak yang diminta layar`, lalu cari foto yang memenuhi semuanya. Contoh: layar "arahkan wajah" perlu muka lurus ke kamera; aplikasi klinik di Indonesia perlu orang dan ruangan yang wajar di sini. Tokohnya siswa sekolah: pakai model yang tampak 18 tahun ke atas dengan pakaian yang wajar untuk siswa. Perannya harus langsung ketebak dari gambar tanpa membaca teks (seragam, alat kerja, tempat). Satu saja tidak cocok = cari lagi, minimal bandingkan 5 calon.
- **Fotonya sendiri harus enak dilihat**: cahaya terang dan merata, latar bersih, satu pusat perhatian. Lihat fotonya di ukuran tampil sebelum dipasang; kusam, ramai, atau miring = cari yang lain dulu.
- **Tulisan, tanda, dan benda di dalam foto** ikut konteks negara penggunanya. Huruf atau bahasa asing yang terbaca = cari yang lain.
- **Cek foto (wajib, sebelum hasil ditunjukkan).** Lihat ekspornya, lalu isi `docs/bukti/<slug>/foto.md`, satu baris per foto termasuk foto di dalam layar HP atau laptop: `foto | bagian ini bercerita tentang apa | yang terlihat di gambar | peran, tempat, dan tulisan cocok? | terang dan jelas? | lolos / ganti`. Kolom ketiga ditulis dari gambarnya, bukan dari niat. Masih ada "ganti" = belum selesai. Tidak ketemu yang lolos setelah 5 calon: susun ulang bagian itu tanpa foto, jangan memasang yang gagal.
- **Boleh diolah**: potong, buang latar, terangkan, samakan warna, perpanjang latar polos. Wajah, tubuh, dan isi kejadiannya tidak diubah.
- **Penghubung antar langkah**: satu garis tipis atau titik-titik yang mengalir melewati semua nomor langkah, dari tepi ke tepi, warna merek muda. Garisnya terlihat utuh (tidak hilang di balik kartu) dan langkahnya boleh naik turun mengikuti garis. Panah gambar tangan atau panah tebal tidak dipakai. Hanya bila urutannya memang ada; tidak bagus = tanpa penghubung.
- Data di dalam foto tidak boleh membantah data di layar: foto jam menunjuk 10.10 di sebelah tulisan 06.52 = salah.
- Orang dewasa berwajah jelas BOLEH dari pustaka berlisensi (Unsplash, Pexels), dan sering lebih hangat daripada potongan badan atau benda. Jangan membuatnya seolah pelanggan, pemberi testimoni, atau pendukung produk, dan jangan menaruhnya di konteks yang merugikan. Wajah anak dan merek lain tidak dipakai. Catat di `GAMBAR.md` sebagai contoh yang diganti sebelum tayang bila pemilik punya foto sendiri.
- Unduh berkas aslinya, simpan di proyek, jangan menautkan langsung. Catat di `docs/desain/GAMBAR.md` (saat masih memilih arah: `docs/mockups/arah-x/GAMBAR.md`): berkas | tautan | pembuat | lisensi | tanggal.
- Semua gambar satu produk diolah serupa (cahaya, warna, potongan). Kalau diwarnai ulang, ubah warnanya saja, bukan bentuknya. Maksimal satu foto per layar momen; tidak dipakai di layar kerja.

## Layar aplikasi sungguhan
| Tempat | Cocok untuk | Status |
|---|---|---|
| https://mobbin.com | Layar dan alur aplikasi HP dan web, bisa dicari per pola | [ditemukan] |
| https://refero.design | Layar web dan iOS, bisa disambungkan ke agent lewat MCP | [ditemukan] |
| https://www.saasui.design | Layar dalam aplikasi SaaS menurut jenis layar | [ditemukan] |
| https://nicelydone.club | Layar dan alur aplikasi web | [ditemukan] |
| https://pageflows.com | Rekaman alur lengkap: daftar, bayar, berhenti langganan | [ditemukan] |
| https://saasframe.io | Dashboard, email, dan halaman SaaS | [ditemukan] |

## Demo yang bisa dicoba tanpa daftar (paling berguna)
| Tempat | Bidang | Status |
|---|---|---|
| https://demo.mercury.com/dashboard | Keuangan bisnis | [dilihat] |
| https://plausible.io/plausible.io | Statistik web | [dilihat] |
| https://i.cal.com/bailey | Janji temu | [dilihat] |
| https://huggingface.co/models | AI/ML | [dilihat] |
| https://play.grafana.org | Pemantauan teknis. Lihat dashboard contohnya, bukan halaman depannya | [dilihat] |

## Halaman depan
https://land-book.com [ditemukan] · https://godly.website [ditemukan] · https://www.lapa.ninja [ditemukan] · https://onepagelove.com [ditemukan] · https://www.darkmodedesign.com [ditemukan]

## Komponen dan sistem desain
| Tempat | Cocok untuk | Status |
|---|---|---|
| https://component.gallery | Satu komponen di puluhan sistem desain | [ditemukan] |
| https://design-system.service.gov.uk | Form dan layanan yang mudah dipakai siapa pun | [belum] |
| https://m3.material.io | Aplikasi Android | [belum] |
| https://developer.apple.com/design/human-interface-guidelines | Aplikasi iPhone, iPad, dan Mac | [belum] |

## Cara berpikir desainer produk bagus
- https://linear.app/now/behind-the-latest-design-refresh [dilihat]: bagian navigasi mundur supaya area kerja menonjol; garis pemisah dikurangi.
- https://linear.app/now/how-we-redesigned-the-linear-ui [ditemukan]: proses desain ulang.
- https://github.com/vercel-labs/web-interface-guidelines [dilihat]: daftar detail antarmuka web.
- https://lawsofux.com [belum]: hukum UX beserta contohnya.

## Huruf
https://www.typewolf.com [belum] · https://fontsinuse.com [belum]
