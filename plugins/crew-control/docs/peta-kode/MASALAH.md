# MASALAH

Bagian 1: `client/` (dianalisis 2026-11-30, pengganti `web/` yang sudah dihapus). Bagian 2 dan 3 dibawa dari analisis lama dan hanya diperiksa sebagian. Tidak ada `TODO/FIXME/HACK/@ts-ignore` di `client/src`; utang yang disengaja ditandai komentar `shortcut:`.

## 1. Client

### Bug dan celah fungsional

- `client/public/sw.js` membuka `/tunggu#<id>`, tetapi tidak ada kode di `client/src` yang membaca `location.hash` (`ui/screens/ButuhKamu/ButuhKamuScreen.tsx`, `app/containers/ButuhKamuContainer.tsx`). Dampak: ketuk notifikasi tidak menggulir/menyorot item. Arah: baca hash di container, beri `id` pada `<li>` kartu, lalu gulir dan fokus.
- `client/src/ui/screens/Pengaturan/PengaturanScreen.tsx:126-127` + `app/hooks/useSettings.ts:34`: "Tes terkirim" tampil begitu tombol diklik, padahal `kirimTes` fire-and-forget; 409 `no_subscription` (`src/routes/push.ts`) hilang. Arah: pakai `mutateAsync`, tampilkan hasil sebenarnya.
- `client/src/app/containers/PengaturanContainer.tsx:27`, `ButuhKamuContainer.tsx`: hasil `false` dari `nyalakan()/matikan()` dibuang; `app/hooks/usePush.ts:37` menelan semua galat. Dampak: sakelar gagal tanpa pesan.
- `client/src/app/hooks/usePush.ts:43`: `unsubscribe()` jalan sebelum DELETE server. Bila DELETE gagal, `aktif` tetap true padahal langganan browser sudah hilang, dan server menyimpan langganan mati.
- `client/src/app/lib/jawab.ts:12,34,37`: hanya `questions[0]` yang ditampilkan dan dijawab; `header`, `description`, `multiSelect` (`src/contract/messages.ts:7-12`) diabaikan. Tidak ada isian bebas: tanpa opsi, tombol Kirim selalu nonaktif (`ui/parts/ItemButuhKamu.tsx:64`). `permission.canAlways`/`decision: 'always'` tidak punya UI. Arah: kirim `answers` untuk semua pertanyaan, dukung nilai array.
- `client/src/ui/parts/ItemButuhKamu.tsx:43`: grup radio `name={`opsi-${judul}`}`; dua item dengan pertanyaan sama berbagi satu grup DOM. Arah: `useId()`.
- `client/src/app/containers/DetailGedungContainer.tsx:25`: `isError` menandai SEMUA bagian galat, juga saat hanya pengambilan ulang yang gagal dan data lama masih ada. Berbeda dari pola `useCity.ts`/`useBuilding.ts` (data lama tetap tampil). `LaporanEnergiContainer.tsx` sama (`isError` mengalahkan data).
- `client/src/app/hooks/useDetail.ts:42-47`: kolom model, token, alat selalu "—" dan status "gagal" tak pernah muncul (kontrak `Invocation` belum memuatnya). Dampak: "yang gagal di atas" di layar tidak pernah berlaku.
- `client/src/render/scene.ts:82` (`ready`): bila `kota-dasar-2x.png` gagal dimuat, `app/containers/KotaContainer.tsx` tidak menangani `ready`: rejection tak tertangkap, daratan kosong tanpa keadaan galat. Arah: `s.ready.catch(...)` ke keadaan galat.
- `client/src/app/containers/LaporanEnergiContainer.tsx:18`: lencana Butuh kamu menghitung semua gedung, sedangkan `ui/screens/DetailGedung/DetailGedungScreen.tsx` hanya item gedung itu.

### Area rapuh

- Kopling ke DOM/teks: `app/containers/KotaContainer.tsx:136-137` mencari tombol fokus lewat `textContent.includes(displayName)` (nama yang saling memuat, mis. `toko` dan `katalog-toko`, bisa salah fokus; arah: `data-id`). `app/lib/esc-berlapis.ts:13-30` dan `app/containers/GedungContainer.tsx:57,66` mengandalkan kelas `.modal`, `.modal__aksi button:last-child`, `.laci-menu`, `.laci-bahaya`, `a[href^="/gedung/"]`. `ButuhKamuScreen.tsx:48-53` mengambil nama gambar dari teks "Perbesar ...". Ganti kelas/teks = rusak diam-diam; arah: props/callback.
- Esc ditangani di empat tempat: `ui/parts/Modal.tsx`, `ui/screens/Gedung/GedungScreen.tsx:83`, `ui/screens/ButuhKamu/ButuhKamuScreen.tsx`, `app/lib/esc-berlapis.ts`. Urutan pendengar menentukan perilaku.
- `app/hooks/useBuilding.ts` dan `useRun.ts:25` sama-sama `useQuery(qk.building(id))` dengan opsi berbeda (`retry`, `refetchInterval` hanya di satu). Arah: satu hook query bersama.
- `app/hooks/useEnergy.ts:12`: angka diformat ke teks "jt", lalu `faseTerboros` (`ui/screens/LaporanEnergi/contoh.ts`) membandingkan teks itu sebagai angka. Ubah format = pilihan fase salah. Arah: simpan angka mentah di props.
- `render/atlas.ts:22` dan `KotaContainer.tsx:47,59`: `atlas.json`/`kota-peta.json` hanya di-cast (`as AtlasMeta`, `as CityMap`, `as never`); `frame()` melempar saat render/effect bila nama hilang, dan tidak terdeteksi error boundary React di `client/src`. Dampak: layar putih. Aset berasal dari `scripts/sprites/`; ubah keduanya bersamaan.

### Utang teknis

- Pembungkus `fetch` + `ApiFailure` ditulis 5 kali: `app/api.ts:18`, `app/hooks/useRun.ts:11`, `useSettings.ts:12` (pesan server dibuang, diganti "Permintaan ditolak.", baris 17), `useBuilding.ts:92` (`hapusGedung`), `usePush.ts:11` (bukan `ApiFailure`, sehingga 403 tidak memicu layar Akses ditolak). Arah: ekspor `call` dari `api.ts` dan pakai di semua tulisan baru. Tidak ada timeout/abort.
- Komentar usang `app/hooks/useBuilding.ts:105`: `src/live.ts` sekarang mengirim id gedung (`projectId`), jadi polling 2,5 dtk bisa dilonggarkan. `useCity.ts:34` juga polling 5 dtk di samping SSE.
- `ui/screens/*/contoh.ts`: tipe produksi dan data contoh bercampur; hook di `app/` mengimpor tipe dari sana, dan logika `faseTerboros` ada di situ. Arah: tipe baru di berkas `tipe.ts`, jangan di `contoh.ts`.
- Impor kontrak dua gaya: `@contract` dan relatif `../../../../src/contract/index.js` (`useCity.ts:5` dkk). Alasan di komentar ("tsconfig root tidak punya alias") sudah tidak benar: `tsconfig.json:12` punya `paths`. Alias kini ditulis di tiga tempat (`tsconfig.json`, `client/tsconfig.json`, `client/vite.config.ts:11`). `useDetail.ts`/`useEnergy.ts:49` memuat `api.js` secara dinamis agar bisa dites di Node.
- `app/containers/KotaContainer.tsx:18`: peta kecil kanvas dimatikan dengan memalsukan `petakKecil.bagi` (jadi 1 px); arah: opsi di `createScene`. `KotaContainer.tsx:158,165` + `ui/screens/Kota/KotaScreen.tsx` memasang dua kanvas/adegan (laptop dan pita HP) sekaligus, satu disembunyikan CSS: gambar daratan dimuat dan dipra-render dua kali.
- `render/room.ts`: maksimal 5 penghuni, 3 tamu, 3 fasad; sisanya tidak digambar. `render/layout.ts:28`: ukuran lobi 2 lantai angka dugaan.
- `client/vite.config.ts:5`: proksi dev dikunci ke `127.0.0.1:4780`.
- `client/public/font/*.ttf`: font TTF penuh sekitar 790 KB; arah: woff2/subset (terasa di HP).

### Celah tes

- `tests/e2e/` hanya berisi `helpers.ts` dan `server.ts`; `tests/playwright.config.ts` (`testDir: './e2e'`) tidak punya berkas spec. Tidak ada tes e2e.
- `test/client-*.test.ts` menguji fungsi murni `lib/` dan pemetaan hook. Tidak terdeteksi tes untuk `app/containers/*`, `app/routes.tsx` (403), `hooks/useLive.ts`, `usePush.ts`, isi hook `useRun`/`useWaiting`, `api.ts` `call`, dan hampir semua komponen `ui/` (hanya `BatangFase` di `test/client-laporan-fase.test.ts`). `render/scene.ts` (`createScene`) hanya bagian murninya yang diuji.
- `test/client-kota-ukuran.test.ts` bergantung pada Chrome/Edge terpasang (`CHROME_PATH` atau path tetap) dan meniru struktur DOM secara manual: bisa menyimpang dari `KotaScreen`.

## 2. Contract, store, routes (analisis 2026-11-28)

- `src/routes/settings.ts:6`: `import { ok } from '../server.js'` melingkar; aman karena dipakai saat request. Arah: pindahkan `ok`/`err` ke modul netral.
- `src/server.ts:110`: `ZodError` respons = 500 `internal_error`; `ok()` mem-parse tiap respons (biaya CPU pada daftar besar). Komentar `src/server.ts:40` masih menyebut `web/dist`; nilai nyata `client/dist` (`src/main.ts:63`), diabaikan git sehingga `npm run build` wajib sebelum `start`.
- `src/contract/errors.ts`: `ERROR_STATUS` ditulis tangan, jumlahnya dikunci `test/contract-tunggu-kendali.test.ts`.
- `src/store/queries.ts`, `queries2.ts`, `queries3.ts`: `JSON.parse` kolom tanpa validasi skema dan `as Row[]` bertipe `any`; berkas dinamai menurut fase. Arah: parse dengan skema `src/contract/*`, pecah per entitas.
- `src/store/migrations.ts`: hanya maju; sebagian blok tanpa `ROLLBACK`; tidak terdeteksi tes migrasi lintas versi.
- `src/store/index.ts`: `runArchive` memuat semua event ke memori; `replayAndSubscribe` membaca sinkron; `markDisconnected` menulis per run tanpa transaksi; tabel `events` hanya dipangkas lewat `deleteRun`.
- `src/store/queries3.ts`: `searchRuns` memakai `LIKE '%q%'` + `json_extract` (pindai penuh); `upsertPushSub` hanya cek `https://` (arah: validasi host).
- `src/store/kota.ts` `assignPlot`: baca-lalu-tulis tanpa transaksi; yang kalah melempar galat mentah.
- `node:sqlite` (`src/store/index.ts`) eksperimental; `start`/`dev` menjalankan TS lewat `--import tsx` (`package.json`).

## 3. Area `src` lain (analisis 2026-11-25, tidak diperiksa ulang; nomor baris bisa bergeser)

- Keamanan (`src/security.ts`, `src/server.ts`): rute `/hook/*` lepas dari batas laju umum; identitas Tailscale dari header loopback, `CREW_TAILSCALE_USERS` kosong = tanpa cek; semua `*.ts.net` diterima bila `CREW_ALLOWED_HOSTS` kosong; token hook `src/harness/index.ts` tanpa kedaluwarsa; `src/backlog/index.ts` memanggil `backlog.js` dengan argumen turunan item.
- Utang: `src/harness/index.ts` dan `src/conductor/backlog-flow.ts` besar; `createApp` di `src/server.ts` (rute baru ke `src/routes/<nama>.ts`); `any` di batas protokol (`src/harness/index.ts`, `src/harness/stream.ts`, `src/transcripts.ts`); `src/teams/fullstack.fallback.json` bisa menyimpang.
- Rapuh: `catch {}` menelan galat (`src/harness/index.ts`, `src/git.ts`, `src/evidence/scan.ts`, `src/transcripts.ts`); regex limit `src/harness/limits.ts`; ekstraksi teks bebas (`src/desktop.ts`); `taskkill` khusus Windows (`src/harness/index.ts`); deteksi perintah berbasis pola teks (`src/policy.ts`).
- Performa: `src/transcripts.ts` baca JSONL per baris; `src/server.ts` baca `docs/backlog.json` sinkron; limiter `src/security.ts` tak membersihkan kunci.
- Celah tes: jalur galat `src/kit-health.ts`, pembersihan limiter, CLI claude nyata (hanya `test/fake-claude.mjs`), beban SSE.

_Dianalisis: 2026-11-30_
