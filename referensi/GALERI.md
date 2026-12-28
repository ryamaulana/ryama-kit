# Tempat mencari referensi

## Basis rasa (pilihan pemilik, 26 Des 2026)
Selalu dibuka lebih dulu untuk **halaman depan, papan merek, dan layar momen**. Ambil hanya yang MENANG, bukan nominasi.
| Tempat | Cara menyaring | Status |
|---|---|---|
| https://www.awwwards.com/websites/ | `/websites/ui-design/`, `/e-commerce/`, `/single-page/`, `/typography/`; cari lencana Site of the Day. Nilainya desain 40%, kemudahan pakai 30%, kreativitas 20%, isi 10% | [dilihat daftarnya] |
| https://www.cssdesignawards.com/wotd-award-winners | Pemenang harian. `/website-gallery` berisi nominasi juga; bisa disaring `?feature=minimal`, `?industry=app`, `?color=Green` | [dilihat daftarnya] |
| https://thefwa.com | Pemenang harian; condong ke 3D, permainan, dan percobaan | [dilihat daftarnya] |

**Yang diambil:** keberanian ukuran huruf, pasangan warna, ritme bagian, gambar utama, gerak yang punya arti, dan kerapian detail.
**Pola dari 19 situs yang terkumpul:** gambar utamanya foto, render 3D, atau huruf yang sangat besar. Hanya satu (Loopsii) memakai bidang geometris datar, itu pun sebagai pola, bukan gambar benda.
**Yang tidak diambil:** navigasi aneh, kursor khusus, gulir yang dibajak, animasi pembuka, teks yang sulit dibaca. Isinya hampir semua situs promosi dan portofolio, jadi **tata letak layar kerja tetap dari produk sungguhan** (bagian berikut); untuk layar kerja ketiganya hanya patokan mutu huruf, warna, dan jarak.

## Pilihan pemilik
Berkasnya di `masuk/`. Diambil **caranya**, bukan warna, huruf, atau susunannya; proyek lain tetap punya wujud sendiri.
| Situs | Yang membuatnya disukai | Yang tidak ditiru |
|---|---|---|
| Tiga gambar dashboard: siswa, rekrutmen, klinik (28 Des 2026, `pemilik-dashboard-*.jpg`). **Selera, belum diuji ke pengguna**; tampak seperti gambar konsep, bukan produk berjalan | terang; warna membedakan jenis, bukan hiasan; wajah atau avatar membuat baris data terasa orang; satu bentuk data (garis atau lingkaran) memecah deretan angka; kotak putih terpisah jelas dari latar | spanduk sapaan yang mendorong tugas ke bawah, panel yang hanya mengisi ruang, menu yang diulang sebagai "akses cepat", biru sebagai bawaan |
| Situs sekolah (28 Des 2026, `pemilik-situs-sekolah.jpg`). **Selera, belum diuji** | orang di tempatnya, kartu menumpuk di batas foto, foto tempat asli | bola kabur, angka klaim tanpa sumber, wajah anak |
| masukbumn.com (28 Des 2026, `pemilik-masukbumn-*.jpg`) | orang utuh dengan ekspresi yang cocok dengan ceritanya; langkah produk mengelilingi orangnya, jadi gambar ikut menjelaskan; satu garis menyambung antar bagian; objek keluar dari bingkai dan saling menumpuk; latar terang dengan beberapa aksen; perbandingan sebelum dan sesudah digambar, bukan didaftar | titik dan bentuk kecil tanpa arti, gradasi tombol, teks kecil, terlalu banyak warna untuk layar kerja |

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
- Foto: cari suasana dan tempat penggunanya, bukan benda klise. Pilih yang punya cahaya jelas dan ruang kosong untuk teks.
- Data di dalam foto tidak boleh membantah data di layar: foto jam menunjuk 10.10 di sebelah tulisan 06.52 = salah.
- Orang dewasa berwajah jelas BOLEH dari pustaka berlisensi (Unsplash, Pexels), dan sering lebih hangat daripada potongan badan atau benda. Jangan membuatnya seolah pelanggan, pemberi testimoni, atau pendukung produk, dan jangan menaruhnya di konteks yang merugikan. Wajah anak dan merek lain tidak dipakai. Catat di `GAMBAR.md` sebagai contoh yang diganti sebelum tayang bila pemilik punya foto sendiri.
- Unduh berkas aslinya, simpan di proyek, jangan menautkan langsung. Catat di `docs/desain/GAMBAR.md`: berkas | tautan | pembuat | lisensi | tanggal.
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
