# ARSITEKTUR (diperiksa: `client/`; bagian server ringkas)

Server Node + Fastify (TypeScript via tsx) pembungkus proses `claude` CLI, satu DB SQLite. Klien: SPA React 19 + Vite + React Query + React Router di `client/`, dilayani server dari `client/dist` (`src/main.ts:63`).

## Diagram

```
 client/src/main.tsx -> app/routes.tsx (QueryClient, useLive, Routes)
   app/containers/*  (router + gabung hook + props layar)
      |-> app/hooks/*   (React Query, mutasi, pemetaan murni API -> props) -> app/lib/* (murni)
      |      '-> app/api.ts (fetch + zod @contract) --HTTP--> /api/*
      |-> ui/screens/<Layar>/* -> ui/parts/* -> ui/styles/*   (presentasi, hanya props)
      '-> render/*  (kanvas imperatif: scene = kota, room = ruangan)
 useLive: EventSource /api/live --> invalidateQueries
 public/sw.js <-- Web Push;  server: routes/* -> store / conductor -> harness -> claude CLI
```

## Komponen klien (path relatif `client/src/`)

| Komponen | Tanggung jawab | Path |
|---|---|---|
| Entry | daftar service worker `/sw.js`, impor CSS global, `BrowserRouter` | `main.tsx` |
| Rangka + rute | QueryClient, tangkap 403, banner "Terputus" | `app/routes.tsx` |
| API | `call()` + parse zod, `ApiFailure`, kunci query `qk`, `getX`, jawab/tutup waiting | `app/api.ts` |
| Container | satu per layar; `useNavigate` dan query URL | `app/containers/*Container.tsx` |
| Hook | data per topik: `useCity`, `useCamera`, `useBuilding`, `useRun`, `useDetail`, `useEnergy`, `useWaiting`, `useSettings`, `usePush`, `useLive` | `app/hooks/` |
| Lib | logika murni: `format`, `jawab`, `saran-perintah`, `urut-hp`, `lantai-pertama`, `kamera-simpan`, `esc-berlapis` (yang terakhir menyentuh DOM) | `app/lib/` |
| Render kota | `scene.ts` (kanvas), `layout`, `camera`, `iso`, `hit`, `minimap`, `loop` (rAF), `atlas` | `render/` |
| Render ruangan | `layoutRoom`/`hitAt` murni, `createRoom` menggambar; `anim.ts` | `render/room.ts` |
| Layar | `<Nama>Screen.tsx` + anak + CSS + `contoh.ts` | `ui/screens/` |
| Part bersama | `Tombol`, `Modal`, `TabBawah`, `Lencana`, `MeterEnergi`, `ItemButuhKamu`, dll | `ui/parts/` |
| PWA | notifikasi push, ketuk -> `/tunggu#<id>` | `client/public/sw.js`, `manifest.webmanifest` |

## Rute klien (`app/routes.tsx:40-46`)

`/` Kota, `/gedung/:id` Gedung, `/gedung/:id/detail` Detail, `/gedung/:id/energi` Laporan energi, `/tunggu` Butuh kamu, `/pengaturan`; `*` -> `/`. 403 menggantikan seluruh rute dengan `AksesDitolakContainer`.

## Lapisan

- `ui/` tidak mengimpor `app/` maupun `api.ts`; hanya menerima props. Kecuali CSS, `ui/screens` mengimpor `ui/parts` dan file sefolder.
- `app/hooks` mengimpor **tipe** props dari `ui/` (`contoh.ts` atau file komponen): tipe di `ui/` adalah kontrak layar.
- `render/` bebas React; hanya memakai tipe dari `src/contract`. `app/hooks/useBuilding.ts` dan `useCamera.ts` memakai fungsi murninya.
- Klien tidak pernah mengimpor kode server selain `src/contract`.
- Impor kontrak ada dua bentuk: `@contract` (`api.ts`, `useLive`, `useRun`, `usePush`, `useSettings`, `useBuilding`) dan relatif `../../../../src/contract/index.js` (lib, `useCity`, `useDetail`, `useEnergy`, `KotaContainer`, `render/`).

## Alur data utama

1. Kota: `KotaContainer.tsx:87` `useCity(getCity, qk.city)` (interval 5 dtk) -> `urutHp` -> `placeBuildings` (`:98`) -> `createScene` (`:47`, `setBuildings`/`setCamera`) + `KotaScreen`. Aset `atlas.json` + `kota-peta.json` lewat query `['aset-kota']`. Kamera diingat via `lib/kamera-simpan.ts` (session + localStorage, kunci `cc.kamera`).
2. Gedung: `useBuilding` (`useBuilding.ts:103`, interval 2,5 dtk `:106`) -> `keLantai`/`keOrang`/`keRuang`/`keAngkaFase` -> `GedungContainer.tsx:71`; kanvas `createRoom` (`:80`) lalu `setFloor` (`:84`) -> `GedungScreen`. Lantai terpilih = `?lantai=` (`pilihLantai`). Klik ruangan lewat tombol DOM dari `hit`, bukan `room.onHit`.
3. Kendali run: `useRun.ts:40` `POST /api/buildings/:id/runs` (201 jalan / 202 antre, `bacaBalasMulai`); batal `DELETE /api/queue/:id`; henti `POST .../stop` (`:58`, batas `BATAS_HENTI_MS`). Saran dari `GET /api/commands`. Hapus gedung: `hapusGedung` (`useBuilding.ts:92`).
4. Butuh kamu: `useWaiting.ts:14` -> `bentukJawaban` -> `answerWaiting` (`api.ts:48`) atau `dismissWaiting`; 409/410 = ambil ulang, bukan galat (`useWaiting.ts:23`). Dipakai ulang oleh Gedung, Detail, Energi.
5. Detail/energi: query URL (`run`, `agent`, `phase`, `compare`) -> `useDetail`/`useEnergy` -> `keDetailProps`/`keLaporanProps` -> layar.
6. Live: `useLive.ts:19` SSE; `changed` (`:27`) membatalkan `qk.city`, `qk.waiting`, `building/detail/energy(id)`; `hello` (`:36`) dengan `serverStartedAt` baru atau sambung ulang = batalkan semua.
7. Pengaturan: `useSettings` `PUT /api/settings/energy` -> `setQueryData(qk.settings)`; tes `POST /api/push/test`. `usePush`: `POST/DELETE /api/push/subscriptions` dengan `pushPublicKey` dari settings.

## Batasan dan state

- Tidak ada store global; state server di React Query (`refetchOnWindowFocus: false`, retry < 2, `routes.tsx:34`), state UI `useState`, filter di URL.
- `useLive` dipasang sekali di `Rangka` (`routes.tsx:17`). Jangan buka `EventSource` kedua.
- Komentar `useBuilding.ts` (`shortcut:`): server mengirim path folder, bukan id, di `buildingIds`, sehingga interval 2,5 dtk menjadi jaminan segar (belum diverifikasi di `src/live.ts`).
- CSP `style-src 'self'` (`src/security.ts:63`): dilarang `style={...}`; pakai CSSOM lewat `useLetak` (`ui/screens/Gedung/KanvasRuangan.tsx`).
- Renderer diikat DOM: `GedungContainer` memakai `key={id}` dan callback ref kanvas; selalu panggil `destroy()` di cleanup.
- Modul yang dites di Node memuat `api.js` secara malas (`useDetail`, `useEnergy`) atau menerima fungsi ambil sebagai argumen (`useCity`).
- Impor dua arah `KotaScreen.tsx` <-> `DaftarGedung.tsx` hanya `import type` di sisi anak.
- `contoh.ts` bukan sekadar data contoh: berisi tipe dan fungsi runtime (`ketLantai`, `KATA_STATUS`, `faseTerboros`, `KATA_PANGGIL`, `urutPanggilan`). Jangan dihapus.

## Penanganan error

- `ApiFailure(status, code, message)` (`api.ts`); jaringan = `(0,'network')`; badan galat di-parse `ApiError`.
- 403 dari QueryCache/MutationCache -> layar Akses ditolak (`routes.tsx:32-33`). `usePush` melempar `Error` biasa dan menelannya (boolean).
- 410 `building_hidden` (`gedungHilang`) -> redirect `/`. Gagal ambil ulang dengan data lama = `terputus`, data tetap tampil.
- Layar menerima `keadaan` `memuat|siap|galat|kosong` + `onCobaLagi`; pesan galat `role="alert"`. Error boundary: Tidak terdeteksi.
- Server (`useSettings.kirim`): pesan galat server diganti "Permintaan ditolak."

## Anti-pola dan lakukan ini

- `fetch` + parse galat diulang di `useRun.ts:11` (`panggil`), `useSettings.ts` (`kirim`), `useBuilding.ts` (`hapusGedung`), `usePush.ts`. Lakukan ini: tambah fungsi di `app/api.ts` yang memakai `call()`.
- Kontrol lewat DOM: `lib/esc-berlapis.ts`, `GedungContainer.tsx:57,66`, `KotaContainer.tsx:136` bergantung pada kelas CSS (`.modal__aksi`, `.laci-menu`, `.laci-bahaya`, `.kota__papan`, `.daftar__baris`). Ubah kelas = periksa file ini; kode baru: pakai props/ref.
- `app/containers/KendaliRunContainer.tsx` tidak diimpor di mana pun (`GedungContainer` memakai `useRun` langsung).
- `tanpaPetaKanvas` (`KotaContainer.tsx`) mengakali peta kecil kanvas. Lakukan ini bila disentuh: tambah opsi di `render/scene.ts`.
- `useRun` dan `useBuilding` berbagi `qk.building(id)`; jangan buat kunci lain untuk data yang sama.
- Jangan duplikasi tipe API; ambil dari kontrak. Jangan taruh data/logika di `ui/`.

## Server (dari peta sebelumnya, di luar cakupan, tidak diverifikasi ulang kecuali disebut)

- Entry `src/main.ts` -> `createApp` (`src/server.ts`). Rute plugin dirakit satu tempat di `registerRoutes` (`src/routes/index.ts`, dibaca): `hook, settings, city, buildings, detail, energy, waiting, waiting-jawab, commands, control, push, live`.
- Lapisan: `src/contract` <- `src/store` <- `src/harness` <- `src/conductor` <- `src/routes` + `src/server.ts`.
- Static `client/dist` + fallback `index.html` untuk GET selain `/api`, `/hook` (`src/server.ts:115-125`, tes `test/web.test.ts`).
- SQLite hanya lewat `src/store/` (skema baru: langkah di `migrations.ts`); spawn `claude` hanya lewat `src/harness/` dengan admisi `src/conductor/`.
- Rute memvalidasi masukan dan keluaran dengan zod; galat `{error:{code,message,details?}}`, kode di `ERROR_STATUS` (`src/contract/errors.ts`). Keamanan di `src/security.ts`; tanpa login.

_Dianalisis: 2026-11-30_
