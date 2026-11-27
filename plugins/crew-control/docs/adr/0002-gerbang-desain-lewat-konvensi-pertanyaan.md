# Persetujuan desain dikenali dari konvensi teks AskUserQuestion, bukan protokol baru

Claude Code hanya mengirim pertanyaan orkestrator sebagai AskUserQuestion biasa, jadi Crew Control tidak punya sinyal khusus "ini gerbang desain". Kami memilih konvensi: orkestrator `fullstack-dev` (perintah `lofi` dan `ui-direction`) memberi judul pertanyaan "Gerbang desain" dan satu baris `Ekspor: docs/desain/ekspor/<folder>/`; `src/waiting/` menandai pertanyaan itu `desain`, menampilkan PNG dari folder tersebut (hanya di dalam proyek), dan menerjemahkan Setuju / Ubah + catatan menjadi jawaban pertanyaan yang sama.

## Considered Options
- Hook atau berkas sinyal terpisah dari kit (mis. `docs/desain/GERBANG.json`): lebih tegas, tetapi butuh siklus tulis/hapus berkas dan bisa basi bila sesi mati.
- Menebak dari isi pertanyaan tanpa konvensi: rapuh; salah tebak menampilkan tombol Setuju pada pertanyaan biasa.

## Consequences
Perubahan dua perintah di plugin `fullstack-dev` adalah prasyarat F6 desain. Pertanyaan yang tidak mengikuti konvensi tetap tampil sebagai "keputusan" biasa (tidak pernah hilang).
