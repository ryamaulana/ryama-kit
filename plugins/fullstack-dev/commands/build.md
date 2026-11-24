---
description: "Build dari PRD proyek dengan satu lingkup. Usage: /fullstack-dev:build <lingkup> [catatan]. Lingkup: all | boilerplate | ui-only | fe-only | be-only | review"
argument-hint: "<all|boilerplate|ui-only|fe-only|be-only|review> [catatan]"
---

Lingkup dan catatan dari pemilik: $ARGUMENTS

Cari PRD dulu (skill `project-context`; belum tentu di `docs/PRD.md`). Tidak ada: berhenti dan minta pemilik menjalankan agent `prd`. Kerjakan HANYA lingkup di bawah dengan mendelegasikan ke subagent (kirim lingkup dan catatan, bukan riwayat chat; mereka membaca dokumen sendiri). Jangan pernah menjalankan langkah di luar lingkup.

Aturan delegasi: ke `ui-designer`, `ux`, dan `ui-critic` kirim hanya kata-kata pemilik apa adanya (kutip), path dokumen, dan lingkup. Jangan menulis keputusan visual (gaya, warna, font, tata letak, ilustrasi, bentuk/jumlah bagian) dan jangan menyuruh mereka melewati langkah atau dokumennya (DESIGN.md, konsep, rancangan layar, audit).

Pekerjaan visual selalu ke `ui-designer` (dari plugin ui-designer-kit; bila tidak terpasang, berhenti dan sebutkan). Alurnya sendiri (arah/konsep -> rancangan layar -> token -> bangun sekali -> satu audit + satu batch perbaikan; jalur cepat untuk edit kecil setelah DESIGN.md Approved) tidak diubah. Panggil `ui-critic` hanya untuk layar baru atau perubahan tata letak/hierarki, bukan edit jalur cepat.

**Gerbang desain (proyek baru).** Gerbang 1 lo-fi `/fullstack-dev:lofi` dan gerbang 2 hi-fi `/fullstack-dev:ui-direction` (keduanya di FigCraft) harus Approved sebelum `fe-only`, `be-only`, atau `all` menulis kode aplikasi. `docs/desain/LOFI.md` tidak ada atau masih Draft di proyek baru: berhenti dan arahkan ke `/fullstack-dev:start`.

- `boilerplate`: `architect` (docs/ARCHITECTURE.md + docs/TASKS.md, minimal) -> `fe` dan `be` hanya membuat kerangka struktur. Tanpa `ui-designer`, tanpa styling. Berhenti.
- `ui-only`: butuh `docs/DESIGN.md` berstatus Approved (dari `/fullstack-dev:ui-direction`); bila tidak ada, berhenti dan minta pemilik menjalankan `/fullstack-dev:lofi` lalu `/fullstack-dev:ui-direction`. Lalu `ui-designer` membangun layar tambahan dengan sistem itu (token, audit `ui-craft` wajib lulus). `ui-critic` meninjau kelompok layar baru (bukan edit jalur cepat) sebelum berhenti. Berhenti dan minta persetujuan pemilik sebelum apa pun dibangun di aplikasi.
- `fe-only`: butuh `docs/ARCHITECTURE.md` (bila tidak ada, jalankan `architect` dulu) dan `docs/DESIGN.md` Approved. `ui-designer` lebih dulu membangun layar sebagai komponen tampilan di aplikasi (dari hi-fi/lo-fi yang disetujui, atau mockup Approved di proyek lama, dengan tabel "Kontrak komponen"), lalu `fe` menyambung data, state, dan routing tanpa mengubah markup atau gaya. Lalu `ui-critic` meninjau screenshot layar baru atau tata letak yang berubah (satu batch perbaikan), `ui-designer` menerapkannya dalam satu putaran, maks 2 putaran.
- `be-only`: butuh `docs/ARCHITECTURE.md` (bila tidak ada, `architect` dulu). `be` mengerjakan, lalu `cyber` meninjau.
- `review`: `qa` menjalankan tes penerimaan, `cyber` meninjau diff, `ui-critic` meninjau screenshot bila ada UI. Hanya laporan.
- `all`: `ux` (lewati bila `docs/UX.md` ada) -> gerbang 1 lo-fi (`/fullstack-dev:lofi`) -> gerbang 2 hi-fi (`/fullstack-dev:ui-direction`, referensi desain ditanyakan dulu) -> `architect` (juga menulis `docs/KEPUTUSAN.md`) -> `be` dan `ui-designer` (layar sisanya di aplikasi, jalur cepat dari lo-fi + pola layar kunci) -> `fe` -> fase Pengujian (`qa`, satu `ui-critic` untuk semua layar, review kode, `cyber`, masing-masing sekali) -> fase Perbaikan.

Untuk proyek dengan banyak layar, lebih baik gunakan `/fullstack-dev:start` lalu `/fullstack-dev:backlog` dan `/fullstack-dev:run` (urutan berdependensi, satu agent per item). Perintah build ini untuk satu lingkup.

Akhiri dengan: subagent yang benar-benar dipanggil, yang dilewati, masalah terbuka, perintah berikutnya yang disarankan.
