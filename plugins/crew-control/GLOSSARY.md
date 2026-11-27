# Crew Control 2

Kota pixel art pribadi untuk memantau dan mengendalikan run ryama-kit dari laptop dan HP: siapa sedang bekerja, apa yang menunggu pemilik, dan apakah run boros atau hemat.

## Kota

**Kota**:
Tampilan semua gedung pemilik di satu daratan; tempat melihat gedung mana yang butuh pemilik, bekerja, atau boros.
_Avoid_: dashboard, beranda

**Gedung**:
Satu folder yang pernah dijalankan Claude Code, muncul sendiri tanpa didaftarkan.
_Avoid_: proyek, repo, workspace

**Gedung bertingkat**:
Gedung untuk folder yang sesinya pernah memanggil agent tim fullstack; punya satu lantai per agent tim.

**Gedung lobi**:
Gedung untuk folder tanpa tim fullstack; hanya lobi berisi pemilik dan Claude.

**Petak**:
Tempat tetap sebuah gedung di kota, diberikan menurut urutan kemunculan dan tidak pernah pindah.

**Lampu mati**:
Keadaan gedung yang tidak punya aktivitas tujuh hari atau lebih; gedung tetap di kota.
_Avoid_: arsip, nonaktif

**Hapus dari kota**:
Menyembunyikan gedung dari kota tanpa menyentuh folder di disk; sesi baru di folder itu memunculkannya lagi.

**Data bolong**:
Rentang waktu tanpa kejadian tercatat karena server Crew Control mati saat sesi berjalan.

**Pemandangan**:
Semua benda kota selain gedung; pudar dan tidak bisa diklik.

**Peta kecil**:
Gambaran seluruh kota yang menandai gedung yang butuh pemilik, termasuk yang di luar layar.
_Avoid_: minimap (di layar)

## Di dalam gedung

**Lantai**:
Tempat satu agent tim di dalam gedung bertingkat; urutannya sama di semua gedung.
_Avoid_: node, worker

**Lobi**:
Lantai dasar: orkestrator di gedung bertingkat, atau pemilik dan Claude di gedung lobi.

**Lift**:
Daftar semua lantai di dalam gedung beserta statusnya; dipakai untuk pindah lantai.

**Penghuni**:
Skill bawaan agent sebuah lantai yang terbukti pernah termuat di gedung itu.
_Avoid_: plugin, skill terdaftar

**Tamu**:
Skill yang dipanggil di tengah kerja sebuah agent dan ada di lantainya selama pemanggilan itu.

**Status lantai**:
Salah satu dari diam, bekerja, menunggu kamu, gagal, atau belum bekerja.

**Belum bekerja**:
Lantai yang agent-nya belum pernah dipanggil di gedung ini.

## Kerja

**Run**:
Satu sesi kerja Claude Code di sebuah gedung, dimulai dari terminal, aplikasi desktop, atau Crew Control.
_Avoid_: job, eksekusi

**Sesi**:
Satu percakapan Claude Code; run yang dimulai Crew Control adalah sesi biasa yang bisa dilanjutkan di terminal.
_Avoid_: thread

**Pemanggilan agent**:
Satu kali orkestrator menjalankan seorang agent, beserta item, model, token, alat, dan durasinya.
_Avoid_: task, subagent call

**Fase**:
Satu milestone backlog (mis. Fondasi, Backend, UI, Frontend, Pengujian, Perbaikan).
_Avoid_: sprint, tahap

**Gelombang**:
Sekelompok item satu fase yang dikerjakan agent secara paralel.

**Item**:
Satu pekerjaan di backlog yang dikerjakan satu agent; pemanggilan tanpa item ditandai "tanpa item".
_Avoid_: task, tiket

**Item perbaikan**:
Item yang lahir untuk memperbaiki hasil item lain; tokennya dihitung sebagai kerja ulang.

**Antre**:
Run dari Crew Control yang menunggu slot karena batas run bersamaan tercapai.

**Dihentikan**:
Run yang diakhiri pemilik dari gedung atau terminal.

## Butuh kamu

**Butuh kamu**:
Semua hal yang menunggu jawaban pemilik: izin, keputusan, dan persetujuan desain.
_Avoid_: inbox, notifikasi, pending

**Izin**:
Permintaan sesi untuk memakai alat, dijawab Izinkan atau Tolak.
_Avoid_: approval, allow

**Selalu izinkan**:
Jawaban izin yang menyimpan aturan untuk gedung itu; tidak pernah tersedia untuk perintah berisiko.

**Keputusan**:
Pertanyaan orkestrator dengan opsi yang sama seperti di terminal, dijawab dengan Kirim.

**Persetujuan desain**:
Gerbang lo-fi atau hi-fi yang menampilkan gambar layar dan dijawab Setuju atau Ubah dengan catatan.

**Kedaluwarsa**:
Hal menunggu yang sesinya sudah berakhir sebelum dijawab.
_Avoid_: gagal, expired

## Energi

**Meter energi**:
Status token run berjalan atau terakhir sebuah gedung: hemat, normal, boros, atau tanpa data.
_Avoid_: skor, efisiensi

**Cache read per item**:
Token cache read sebuah run dibagi jumlah item selesai; salah satu dasar meter energi.

**Porsi orkestrator**:
Bagian token run yang dipakai lobi, bukan lantai.

**Kerja ulang**:
Bagian token yang dipakai item perbaikan.

**Ambang**:
Batas hemat yang ditetapkan pemilik untuk cache read per item dan porsi orkestrator; di atas 1,2 kali ambang berarti boros.

**Laporan fase**:
Angka per fase (item, waktu, paralel, tambahan, ulang, token per lantai) dibanding run sebelumnya dan patokan GSD.

**Total token gedung**:
Jumlah token semua sesi di folder itu, terpisah dari angka satu run.
