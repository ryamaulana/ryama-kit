# Review kode seluruh diff build (82e336d sampai HEAD), ponytail-review

Perubahan: server mendapat modul kota, butuh kamu, energi, skill, perintah, antre run, dan rute baru; klien lama diganti React dan kanvas isometrik. Beban yang diasumsikan: satu pemilik, satu laptop, ratusan run.

Bukti: typecheck lulus; npm test 507 lulus 0 gagal; npm audit --omit=dev 0 temuan; temuan 1 dan 2 direproduksi lewat createApp penuh (guestRows 0, residentRows 0; stop 202 stopping; run setelah stop: running). Temuan lain dari pembacaan kode.

## Harus diperbaiki

1. **Hentikan tidak menghentikan sesi desktop** (src/server.ts:77-88) | tinggi
   - Apa ini: Conductor.stop menanyai daftar pemilik run sebelum Harness.
   - Masalah: DesktopSessions dibuat tanpa stops: conductor.stops. Server menjawab 202 stopping, run tetap running. Tes stop-run memasang pemilik tiruan, jadi lolos.
   - Perbaikan: beri stops: conductor.stops, plus tes lewat createApp penuh.
   - Bila dilewati: pemilik mengira agent berhenti padahal masih jalan.

2. **Penghuni dan tamu skill tidak pernah muncul** (src/server.ts:77-88, src/skills/ledger.ts) | tinggi
   - Apa ini: F3, skill yang termuat dan sedang dipanggil.
   - Masalah: createSkills hanya dipakai tes dan tidak dipasang di server. Ledger hanya di memori, layar membaca tabel residents dan guest_visits; addResidentLoad dan startGuestVisit tanpa pemanggil. Catatan be-perakitan di TEMUAN belum dikerjakan.
   - Perbaikan: ledger menulis lewat Store, pasang di createApp, tes dari hook sampai GET gedung.
   - Bila dilewati: penghuni dan tamu selalu kosong.

3. **Meter energi selalu tanpa data pada pemakaian nyata** (src/energy/meter.ts:20, src/energy/report.ts:49-53) | tinggi
   - Apa ini: cache read dibagi jumlah item selesai dari tabel items.
   - Masalah: tabel hanya diisi BacklogFlow.mirror (conductor/backlog-flow.ts:448), jalur POST /api/runs lama. Sesi desktop dan Mulai baru tidak mengisinya, jadi itemsDone = 0; token fase tampil kosong. Tes mengisi items dengan tangan.
   - Perbaikan: ambil status item dari docs/backlog.json, cocokkan dengan itemKey aktivitas run.
   - Bila dilewati: hemat atau boros tidak pernah bekerja.

4. **Memilih fase lain di Laporan energi tidak menampilkan lantai** (src/energy/report.ts:72-85, client/src/app/hooks/useEnergy.ts:36) | sedang
   - Apa ini: layar menyuruh memilih fase untuk melihat lantainya.
   - Masalah: server hanya mengirim lantai satu fase. Fase bawaan klien (urut cache) bisa beda dari server (urut token), jadi bawaan pun bisa kosong.
   - Perbaikan: kirim lantai per phaseId (ubah kontrak, perlu keputusan).
   - Bila dilewati: data yang ada tampak tidak ada.

5. **Lebih dari satu pertanyaan tidak bisa dijawab** (client/src/app/lib/jawab.ts:12) | sedang, sudah di TEMUAN
   - Apa ini: jawaban keputusan.
   - Masalah: klien mengirim hanya pertanyaan pertama; server mewajibkan semua (400). multiSelect tidak didukung.
   - Perbaikan: tampilkan semua, Kirim aktif bila semua terisi.
   - Bila dilewati: dari HP selalu Belum terkirim.

6. **Lanjut backlog mengirim {batchSize} mentah** (src/commands/index.ts:18, ../fullstack-dev/crew/team.json:87) | sedang, sudah di TEMUAN
   - Apa ini: draf perintah Kendali run.
   - Masalah: hanya {milestone} dan {note} yang diganti.
   - Perbaikan: ganti juga {batchSize}; tes dengan template asli.
   - Bila dilewati: Mulai mengirim perintah rusak.

7. **Aturan selalu setujui tidak bisa dibatalkan** (src/harness/index.ts:218-231) | sedang keamanan, item be-tutup-selalu-setujui masih todo
   - Apa ini: aturan izin otomatis.
   - Masalah: API menerima always, rute hapus aturan sudah dibuang.
   - Perbaikan: kerjakan item tersebut.
   - Bila dilewati: izin permanen tanpa cara mencabut.

## Sebaiknya diperbaiki

8. **Antrean run tertahan setelah server dimulai ulang** (src/conductor/index.ts:25-82, src/server.ts:77) | sedang
   - Apa ini: antre FIFO di DB.
   - Masalah: drain() hanya jalan saat proses sesi berakhir atau ada submit baru, tidak saat start. Conductor juga dibuat tanpa workRoot, jadi folder antre tidak divalidasi ulang (kontrol Threat model).
   - Perbaikan: beri workRoot, panggil conductor.drain() saat start; satu tes.
   - Bila dilewati: perintah diam di antrean; folder yang pindah ke luar folder kerja tetap dijalankan.

9. **Kota dan Detail membaca arsip run penuh berulang** (src/store/index.ts:157, src/city/detail.ts:80, src/city/summary.ts:30, src/waiting/list.ts:27) | sedang, beban tidak diukur
   - Apa ini: runEnergy memuat semua event dan pesan run.
   - Masalah: Detail melakukannya untuk sampai 1000 run per permintaan, diambil ulang tiap perubahan live (sampai 4 kali per detik); Kota tiap 5 detik plus pindaian 500 run. SQLite sinkron, hook izin (batas 2 detik) ikut menunggu.
   - Perbaikan: hitung token hanya dari sessions dan activities.
   - Bila dilewati: makin lambat seiring riwayat.

10. **Laporan energi memblokir server** (src/energy/backlog-laporan.ts:18) | rendah
    - Apa ini: menjalankan backlog.js laporan.
    - Masalah: execFileSync sampai 30 detik; cache gugur tiap backlog.json berubah, kegagalan tidak di-cache.
    - Perbaikan: execFile asinkron.
    - Bila dilewati: semua permintaan dan hook tertahan selama itu.

11. **Panggilan agent gagal tampil selesai** (client/src/app/hooks/useDetail.ts:42-46, src/contract/city.ts:57) | sedang
    - Apa ini: tabel pemanggilan Detail gedung.
    - Masalah: kontrak Invocation tanpa status; klien menebak dari endedAt dan mengurutkan ulang, membuang urutan gagal dulu dari server.
    - Perbaikan: tambah status ke kontrak, hapus sort klien.
    - Bila dilewati: kegagalan tersembunyi.

12. **Pembanding menjanjikan run sebelumnya yang tidak dihitung** (client/src/ui/screens/LaporanEnergi/LaporanEnergiScreen.tsx:90, src/energy/report.ts:27) | rendah
    - Apa ini: opsi bawaan pembanding.
    - Masalah: tanpa compare server tidak membandingkan apa pun.
    - Perbaikan: pakai run sebelumnya sebagai bawaan, atau ganti label.
    - Bila dilewati: pemilik mengira tidak ada run sebelumnya.

13. **Lencana data bolong menempel selamanya** (src/city/summary.ts:30) | rendah
    - Apa ini: penanda server mati saat sesi berjalan.
    - Masalah: dihitung dari semua gap gedung, bukan run saat ini.
    - Perbaikan: saring dengan runId run saat ini.
    - Bila dilewati: gedung yang pernah kena restart selalu bertanda.

14. **Run dari dashboard tidak memperbarui aktivitas gedung** (src/conductor/index.ts:48,74) | rendah
    - Apa ini: Mulai lewat rute baru.
    - Masalah: lastActivityAt tidak disimpan, jadi gedung bisa tampil lampu mati setelah run selesai.
    - Perbaikan: perbarui saat run mulai.
    - Bila dilewati: status lampu salah.

Masih terbuka di TEMUAN dan terkonfirmasi di kode (sedang): angka bendera ruangan memakai floor.items.length (client/src/render/room.ts:108); URL notifikasi /proyek/id tidak ada di klien dan hash /tunggu tidak dibaca; selectRunMeta memberi path sebagai projectId sehingga hapus gedung bisa lolos saat run tanpa project_id aktif; Tes terkirim tampil walau server menolak; BacklogFlow berhenti di ready_review tanpa rute approve.

## Boleh dirapikan

15. Regex Ekspor dan deteksi gate disalin di waiting/classify.ts, waiting/image.ts, harness/index.ts (withAsker): jadikan satu fungsi. | rendah
16. brief() punya tiga salinan (routes/control.ts, energy/report.ts, city/building.ts) dengan sumber origin berbeda: pakai satu. | rendah
17. client/src/app/hooks/useBuilding.ts:105: batas komentar shortcut sudah lewat (server kini mengirim id gedung): longgarkan interval. | rendah
18. useRun, useSettings, useBuilding, usePush menulis fetch sendiri: ekspor call dari app/api.ts; useSettings membuang pesan server. | rendah

Putusan: perbaiki 1, 2, 3 dulu (BLOCK; ambang tinggi). Lean: sekitar -60 baris, di luar kode mati rute lama yang sudah tercatat.

## Threat model (ARCHITECTURE 9)
| Kontrol | Status |
|---|---|
| Bind loopback, tolak 0.0.0.0, daftar user Tailscale | terpasang (security.ts:106-114,134; main.ts:40) |
| Host, Origin, cross-site, JSON | terpasang (server.ts:91-103) |
| Hook hanya lokal, header, batas laju, maks tahanan | terpasang (routes/hook.ts:19-43; desktop.ts:313) |
| Always ditolak untuk perintah berisiko | sebagian: penolakan ada (harness/index.ts:218), pencabutan tidak ada (temuan 7) |
| Start run tanpa shell, panjang dibatasi, folder divalidasi | sebagian: harness/index.ts:148, contract/runs.ts:29, routes/control.ts:46; antre tidak divalidasi ulang (temuan 8) |
| Gambar desain (path traversal) | terpasang (waiting/image.ts:19-39) |
| XSS dan CSP | sebagian: tanpa dangerouslySetInnerHTML; security.ts:62 memakai frame-ancestors self, rencana menulis none |
| Zod strict dan batas panjang | terpasang pada rute baru (tidak diaudit per field) |
| Galat, log, push tanpa isi sensitif | terpasang (server.ts:106-114; notifier/index.ts KIND_LABEL) |
| SSE maks 10 | terpasang (security.ts:98-122; routes/live.ts:22) |
| Push https, host diizinkan, timeout | terpasang (notifier/webpush.ts:13-41) |
| Rahasia dan dependensi | terpasang: .env.example tanpa nilai; npm audit 0 temuan |
| e2e tidak menyentuh data asli | terpasang (tests/e2e/server.ts:17) |

Diperiksa: modul baru di src dan diff modul lama, hooks/start-server.cjs, diff skills/backlog dalam rentang build, hook, container, lib, render klien, sebagian layar.
Dilewati: CSS, scripts/sprites (pembuat aset saat build), sebagian besar komponen presentasional, isi tes, e2e (tidak dijalankan), perubahan belum di-commit pada backlog.js dan run.md (di luar diff build), ASVS rinci (item sec-keamanan).
