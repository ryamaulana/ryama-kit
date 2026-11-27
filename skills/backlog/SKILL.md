---
name: backlog
description: Cara menyusun dan menjalankan backlog berdependensi untuk proyek (docs/backlog.json) lewat skrip backlog.js - fase waterfall bertahap, item per modul, gelombang paralel, rem melar, bukti wajib. Dipakai agent backlog, pemeriksa-backlog, dan orkestrator saat run.
---

# Backlog berdependensi

Tujuan: urutan kerja ditetapkan sekali di awal per **fase** (waterfall bertahap), item dalam satu fase dijalankan per **gelombang paralel** (pola GSD), tiap agent mengerjakan **satu item dengan konteks sekecil mungkin**, dan status tersimpan di repo agar sesi baru langsung bisa lanjut. Perubahan scope hanya menambah atau menggeser item; yang sudah selesai tidak dirombak. Dasar keputusan: `docs/RENCANA-ALUR-BERTAHAP.md` dan `docs/PERBANDINGAN-GSD.md` di repo kit (crew-control: rencana 112 item melar jadi 214).

Skrip: `node "$HOME/.claude/skills/backlog/backlog.js" <perintah>` dari root proyek. Data di `docs/backlog.json`; `docs/BACKLOG.md` dibuat otomatis. **Jangan mengedit kedua file dengan tangan**; semua lewat skrip (cegah salah format dan siklus).

## Perintah
`init --project <nama>` · `import <file|->` (rencana JSON; item yang sudah jalan atau selesai tidak disentuh) · `add --id --title ...` · `next` (paket konteks item siap teratas) · `ready` · `start <id>` · `done <id> --evidence "<bukti>"` · `fail <id> --reason` · `decide <id> --answer` · `retry <id>` · `reject <id> --reason` · `set <id[,id2]> --model opus|sonnet|haiku|bawaan [--size]` (hanya item yang belum jalan) · `waves [--milestone <id>[,id2]] [--json]` (gelombang paralel; Backend dan UI bisa digabung: `--milestone backend,ui`) · `packet <id[,id2]>` (paket konteks item tertentu) · `melar [--milestone <id>]` (rem melar; keluar kode 3 bila lewat batas) · `fase [--json]` (urutan fase dan fase berikutnya; Backend+UI bersebelahan keluar bersama) · `gelombang buka [--milestone a,b]` / `gelombang tutup <hasil.json|-> [--gerbang "<cmd>"]` (satu gelombang dalam dua panggilan orkestrator: start + worktree + paket; lalu gabung + verify + done/gagal + TEMUAN + gerbang + md + melar + satu commit; keluar 3 melar, 4 konflik, 5 gerbang, 6 verify) · `laporan [--milestone a,b] [--json]` (metrik format STATE.md GSD: Velocity + By Phase, plus paralel efektif, tambahan, ulang; --json = satu objek angka mentah {velocity, fase, mutu}, durasi dalam milidetik) · `config` (isi `docs/kit.json` efektif) · `worktree buat|gabung|hapus <id>` / `worktree daftar` (folder kerja terpisah per item paralel di `.wt/<id>`, branch `wt/<id>`; node_modules ditautkan, .env* disalin, `.wt/` diabaikan lewat `.git/info/exclude`; `gabung` keluar kode 4 bila konflik) · `validate` · `md` · `status`.

## Bentuk item
`id` (huruf kecil-minus), `title` (bahasa bisnis, bisa dibaca pemilik), `type` (ui, fe, be, qa, sec, review, review-kode, audit-akhir, keputusan), `agent` (ui-designer, fe, be, qa, cyber, ui-critic, ux, architect), `needs` (id yang harus selesai dulu), `criteria` (ID kriteria PRD yang dilayani), `context` (daftar `path#bagian`: **hanya** yang perlu untuk item ini), `done` (definisi selesai yang bisa dibuktikan), `value` (urgent, high, mid, low; `urgent` hanya untuk yang pemilik minta dikerjakan paling awal atau bug keamanan di kode yang sedang dipakai: selalu diambil sebelum item lain yang siap, termasuk irisan yang sudah dimulai; item perbaikan dari temuan `cyber` berderajat medium ke atas pada kode yang sedang dipakai juga `urgent`), `size` (s, m, l), `screen`, `model` (opus, sonnet, haiku; kosong = model bawaan agent), `checkpoint` (pertanyaan bisnis ke pemilik; item ini bukan pekerjaan agent), `verify` (satu perintah otomatis < 60 detik yang bisa gagal dan membuktikan item ini, mis. `npm test -- catat`, `npx tsc --noEmit`, `curl -sf localhost:3000/api/catat`; wajib untuk be/fe, dipakai agent untuk self-check dan orkestrator untuk bukti), `files` (daftar file/folder yang boleh diubah item ini, mis. `src/api/catat,src/db/catat.ts`; dipakai `waves` untuk menentukan paralel; item tanpa `files` berjalan sendiri), `milestone` (fase), `origin` (`asli` dari rencana, `ditambah` di tengah jalan, `perbaikan` + `fixOf`; skrip mengisi otomatis bila kosong). Ide di luar scope diparkir: `add ... --park` (status `parked`; tidak ikut persen dan tidak dipilih `next`), keluar dengan `unpark <id>`.

## Aturan menyusun
1. Sumber: PRD (kriteria), `docs/UX.md` (layar dan alur), `docs/ARCHITECTURE.md` (API, data), `docs/DESIGN.md` (status). Jangan menambah fitur di luar PRD.
2. **Fase waterfall bertahap** (urutan bawaan web; tiap fase = satu `milestone`, `kind` sama dengan nama fase). Desain sudah selesai sebelum backlog disusun (gerbang lo-fi dan hi-fi), jadi backlog hanya memuat fase berikut:
   | Fase | Isi | Pengujian di fase ini |
   |---|---|---|
   | **Fondasi** | Kerangka proyek, "Run locally", modul kontrak bersama (skema request/response), skema DB + seed, impor token desain, lalu **satu item `tracer`** (type `tracer`): jalur tipis ujung ke ujung untuk satu tugas utama (satu layar sederhana -> satu endpoint -> DB) yang benar-benar jalan, dengan `verify` nyata. Item Backend/UI/Frontend bergantung pada tracer. Ini menutup risiko waterfall: bug integrasi baru ketahuan di akhir (pola tracer GSD) | build + typecheck + verify tracer |
   | **Backend** | Item per **modul** (auth, data X, API Y), bukan per layar | unit test (tdd) saja |
   | **UI** | Komponen tampilan dari hi-fi/lo-fi (`ui-designer`), per kelompok layar; **paralel dengan Backend** (needs: Fondasi saja; data contoh, bukan API) | cek token + audit ringan ui-craft |
   | **Frontend** | Penyambungan `fe` per kelompok layar (needs: modul be + komponen ui terkait) | build + typecheck + unit |
   | **Pengujian** | Verifikasi berat SEKALI untuk seluruh produk (lihat aturan 4) | e2e, kritik, kode, keamanan |
   | **Perbaikan** | Satu item per isu dari temuan Pengujian (paralel, `diagnosing-bugs`), lalu satu uji ulang | tes terkait + satu uji ulang |
   Tidak ada e2e, `ui-critic`, atau `cyber` di tengah fase Backend/UI/Frontend. Proyek kecil boleh menggabung Backend+UI+Frontend menjadi satu fase "Build" asal urutan needs tetap. Proyek lama yang backlog-nya masih berjalan dengan irisan vertikal dibiarkan sampai selesai.
3. **Item per modul, muat satu konteks.** Satu item = satu agent = satu modul/kelompok layar dengan `files` yang jelas dan tidak tumpang tindih dengan item lain di fase yang sama (ini yang membuat gelombang bisa paralel). Ukuran (ambang pola plan-checker GSD): target <= 8 entri `files` dan ~50% konteks agent; > 10 file = peringatan, >= 15 = pecah. Setiap item be/fe punya `verify`. Judul/done/notes yang berbahasa pengurangan lingkup ("sementara", "dummy", "stub", "v1", "placeholder", "for now") tanpa dasar PRD tidak boleh ada; `validate` menandainya. **Item `l` untuk `be`, `fe`, dan `qa` dipecah per seam** (mis. validasi / simpan / pembersihan; atau kelompok kriteria); `l` hanya boleh dengan alasan di `notes`; `validate` mengingatkan. Jangan memecah sampai sekecil satu endpoint atau satu komponen bila modulnya muat satu konteks: biaya tetap per pemanggilan (memuat agent, skill, dokumen) lebih besar dari pekerjaan item kecil.
4. **Item verifikasi dikunci saat penyusunan** (tidak ditambah di tengah jalan tanpa persetujuan pemilik; skrip menolak `add` item qa/sec/review baru kecuali `--disetujui-pemilik` atau `--park`). Fase Pengujian berisi tepat:
   - `qa` e2e seluruh kriteria PRD (needs: semua item Frontend), dengan cek goal-backward dan deteksi stub (lihat agent qa);
   - satu `ui-critic` untuk semua layar dibanding hi-fi/lo-fi (needs: semua item UI dan Frontend);
   - satu `review-kode` (agent `cyber`, `ponytail-review`) atas seluruh diff build;
   - satu `sec` (agent `cyber`, tingkat ASVS dari `docs/kit.json`, blokir temuan tinggi) bila arsitektur punya `[SEC]`.
   Fase Perbaikan: item perbaikan dibuat dari temuan Pengujian (satu per isu, `origin: perbaikan`, `fixOf` item verifikasinya), lalu SATU `qa-ulang` (needs: semua item perbaikan). `audit-akhir` (`ponytail-audit`) opsional di ujung, bila pemilik ingin rilis.
5. Keputusan bisnis yang tidak bisa ditebak (scope, prioritas) jadi item `checkpoint`; pertanyaan harus bisnis, bukan teknis. Layar atau fitur yang memerlukannya bergantung padanya.
6. `context` hanya bagian yang dibutuhkan (mis. `docs/UX.md#Masuk`), bukan seluruh dokumen. Ini yang menghemat token. Item `ux`, `ui-designer`, dan `ui-critic` untuk layar dashboard atau pemasaran WAJIB memuat konteks jenis layarnya: `docs/UX.md#Penggolongan`, `docs/UX.md#Dashboard` atau `docs/UX.md#Pemasaran` (bagian layar itu), `docs/DESIGN.md#Dial per jenis area`, dan untuk pemasaran `.agents/product-marketing.md`. Tanpa itu agent jatuh kembali ke aturan layar tugas.
7. **Model per item: sesuai berat kerjaannya.** Opus untuk keputusan sulit dan penilaian kualitas; sonnet untuk pekerjaan yang mengikuti pola atau kontrak yang sudah ada, dengan syarat hasilnya selalu dicek (tes, atau `ui-critic` opus). Isi `model` hanya bila berbeda dari bawaan agent.
   | Pekerjaan | Model |
   |---|---|
   | `prd`, `ux`, `architect`, `ui-critic` | opus (bawaan) |
   | `ui-designer`: arah desain, layar dengan pola atau tata letak baru, landing/halaman pemasaran, layar utama pengguna akhir yang menentukan kesan produk | opus (bawaan) |
   | `ui-designer`: layar yang mengikuti kerangka/pola yang sudah ada (daftar, form, tabel di area yang kerangkanya sudah lolos kritikus), porting mockup Approved, item perbaikan, jalur cepat | `sonnet` |
   | `be`: logika yang sulit dibuktikan benar (perhitungan yang menentukan hasil bagi pengguna seperti skor, harga, saldo, tagihan; algoritma; konkurensi dan transaksi), spike berisiko, item `l` yang menyentuh `[SEC]` | `opus` |
   | `be`: CRUD, kontrak, skema, seed, migrasi, penyambungan | sonnet (bawaan) |
   | `fe`, `qa`, `cyber`, `backlog` | sonnet (bawaan); `audit-akhir` = `opus` |
8. **Layar baru yang besar dipecah dua item** (`ui-designer`, jalur penuh, usaha m/l): `<id>` dengan `notes: "Bagian: bangun"` dan `<id>-audit` dengan `notes: "Bagian: audit"` (needs `<id>`, model sama). Item yang membutuhkan layar itu (`ui-critic`, `fe`) bergantung pada `<id>-audit`. Pemanggilan kedua mulai dengan konteks bersih, jadi audit dan perbaikan tidak dibaca ulang di atas ratusan ribu token pembangunan.
9. Setelah `import`, jalankan `validate` lalu `waves`. Siklus atau `needs` yang tidak ada = perbaiki sebelum lanjut. Rencana lalu diperiksa agent `pemeriksa-backlog` sebelum pemilik menyetujuinya.
10. **Rem rantai perbaikan** (crew-control 18 Nov: Fase 2 berputar karena tiap uji ulang melahirkan item perbaikan baru, dan item perbaikan itu sendiri menurunkan rasio bukti yang diuji).
   - Temuan dari item yang sendiri `origin: perbaikan` (generasi kedua: perbaikan atas perbaikan, atau uji ulang yang gagal lagi) TIDAK otomatis menjadi item baru. Buat satu item `checkpoint` untuk pemilik: "Lanjut perbaiki / Parkir ke fase berikutnya / Ubah atau kecualikan kriteria", dengan temuannya satu baris.
   - Per fase atau milestone, uji ulang (`qa-ulang-*`, `review` ulang) paling banyak SATU kali. Sisa temuan setelahnya: rendah atau sedang non-keamanan -> `add --park` ke fase berikutnya; tinggi, keamanan sedang ke atas, atau alur utama rusak -> `checkpoint` pemilik.
   - Kriteria yang mengukur kelengkapan proses (rasio bukti, semua item punya diagram, cakupan dokumen) dihitung dari item `origin: asli` saja; item perbaikan, verifikasi (`qa`, `sec`, `review*`), dan dokumen-saja dikecualikan. Bila kriteria PRD menuntut sebaliknya, itu `checkpoint` untuk `prd`, bukan item perbaikan.
   - Fase/milestone dianggap selesai bila semua item `origin: asli` selesai dan verifikasinya lulus atau sisanya sudah diparkir/diputuskan pemilik.

11. **Rem melar** (crew-control: 136 item tambahan, 80 di antaranya akhirnya diparkir).
   - Asal item wajib jelas: `add` setelah backlog berisi otomatis `origin: ditambah`; `--origin perbaikan` wajib `--fix-of`. Ini yang membuat aturan 10 bisa mengenali perbaikan.
   - **Temuan ringan tidak masuk backlog.** Bug kecil, ide, "rapikan nanti", dan temuan rendah/sedang non-keamanan ditulis satu baris di `docs/TEMUAN.md` (tanggal | item asal | temuan | berat). Parkiran (`--park`) hanya untuk ide yang pemilik minta disimpan. Agent `backlog` membaca TEMUAN.md saat fase Perbaikan atau saat pemilik bertanya "apa berikutnya", dan hanya mengangkat yang tinggi/keamanan atau yang pemilik pilih.
   - **Alarm melar**: `melar --milestone <fase>` membandingkan item tambahan dengan item asli fase itu; lewat batas `rem_melar.batas_tambahan_persen` di `docs/kit.json` (bawaan 20%) = keluar kode 3, run berhenti dan pemilik ditanya: lanjut / potong (tolak item tambahan) / geser ke fase berikutnya.

## kit.json (opsional, `docs/kit.json`)
Saklar per proyek, meniru `config.json` GSD. Yang tidak diisi memakai bawaan (`node backlog.js config` menampilkan nilai efektif):
```json
{
  "mode": "interaktif",
  "profil_model": "seimbang",
  "profil_model_override": {},
  "paralel": { "aktif": true, "maks_agent": 3, "worktree": true },
  "tahap": { "periksa_rencana": true, "review_kode": true, "keamanan": { "asvs": 1, "blokir_di": "tinggi" } },
  "rem_melar": { "batas_tambahan_persen": 20 }
}
```
`mode`: `interaktif` (tanya di titik keputusan) atau `otomatis` (pilih rekomendasi sendiri, hanya berhenti di keputusan bisnis dan alarm melar). `profil_model` (diterapkan skrip di paket item, field `model` item tetap menang): `seimbang` = model bawaan agent + tabel aturan 7 lewat field `model`; `hemat` = ui-designer, be, fe, qa, cyber, backlog ke sonnet (penilai ui-critic/architect/audit-akhir tetap opus); `mutu` = be, fe, ui-designer, qa ke opus. `profil_model_override`: model per agent, mis. `{"be": "opus"}`. `tahap.*`: mematikan tahap yang tidak perlu untuk proyek kecil. `paralel.worktree`: tiap item paralel bekerja di git worktree sendiri (tidak saling menimpa atau melihat file setengah jadi); tidak dipakai di mode `--crew` dan gelombang satu item.

## Aturan menjalankan (orkestrator)
- Ambil `next`, kirim **hanya paket itu** ke agent yang disebut (bukan riwayat chat). Paket ber-`model=` dipanggil dengan parameter `model` itu di tool Agent. Item `PEMILIK=ya`: tanya pemilik lewat AskUserQuestion lalu `decide`.
- Agent selesai → pastikan bukti nyata (path screenshot ada, tes lulus, angka audit) lalu `done --evidence`. Tanpa bukti jangan tandai selesai. Cek bukti dengan perintah ber-output pendek (`ls path`, tes paket terkait dengan `| tail -n 15`), jangan menjalankan ulang seluruh suite dengan output penuh dan jangan membuka screenshot; output itu menumpuk di konteks orkestrator.
- **Gelombang, bukan batch.** Orkestrator menjalankan satu fase per sesi: `waves --milestone <fase>`, kirim semua item satu gelombang sekaligus (paralel, maks `paralel.maks_agent`), tunggu semuanya, periksa bukti, lanjut gelombang berikutnya sampai fase selesai. Orkestrator tetap ramping: hanya membaca baris status, bukti, dan blok CHECKPOINT/GAGAL/MACET dari agent, tidak membaca kode atau output panjang. Bila konteks orkestrator sendiri mendekati ~150K, tulis `docs/SERAH-TERIMA.md` (fase, gelombang terakhir, item terbuka, keputusan menunggu) lalu berhenti; sesi berikutnya mulai dari berkas itu.
- Gagal → `fail`; dua kali gagal = berhenti dan laporkan ke pemilik. Jangan mengulang tanpa perubahan.
- Paralel ditentukan `waves` dari `needs` dan `files`; jangan memparalelkan item di luar gelombang yang sama.
- Urutan `ready`/`next`: `urgent` dulu, lalu verifikasi, lalu irisan yang sudah dimulai (backlog lama), baru item lain. Di backlog fase waterfall, verifikasi hanya ada di fase Pengujian dan Perbaikan.
- Catatan "Terbuka", "belum diuji", atau temuan baru di laporan agent tidak boleh hanya tertinggal di `evidence`: orkestrator menulisnya satu baris di `docs/TEMUAN.md` (aturan 11) dan menyebutnya di laporan. Hanya temuan tinggi atau keamanan sedang ke atas yang menjadi item, lewat agent `backlog`. Orkestrator tidak menambah item sendiri.
- Perubahan scope dari pemilik: serahkan ke agent `backlog` (dan `prd` bila PRD berubah). Jangan menambah item sendiri.
