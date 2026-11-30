# STRUKTUR (diperiksa: `client/`; bagian server hanya daftar file terlacak)

## Pohon klien

```
client/
  index.html             entry HTML (manifest, ikon, /src/main.tsx)
  vite.config.ts         alias @contract, proxy /api dan /hook -> 127.0.0.1:4780, port 5173, outDir dist
  tsconfig.json          extends ../tsconfig.json; lib DOM; paths @contract
  public/                disalin apa adanya
    sw.js, manifest.webmanifest, icons/
    font/                Rubik-wght.ttf, Tiny5-var.ttf
    sprites/             atlas*.{json,png}, kota-peta.json, kota-dasar-2x.png
  src/
    main.tsx
    app/                 api.ts, routes.tsx
      containers/        <Layar>Container.tsx
      hooks/             use<Topik>.ts
      lib/               logika murni (kebab-case)
    render/              kanvas tanpa React (kota: scene; ruangan: room)
    ui/
      parts/             komponen dipakai lintas layar
      screens/           ButuhKamu/ DetailGedung/ Gedung/ Kota/ LaporanEnergi/ Pengaturan/ (juga AksesDitolakScreen)
      styles/            tokens.css, fonts.css, base.css, pixel.css, parts.css, parts-khusus.css
```

Folder `web/` tidak ada; `client/` adalah satu-satunya klien.

## File kunci

- Entry `client/src/main.tsx`; rute `client/src/app/routes.tsx`; API dan kunci query `client/src/app/api.ts`; live `client/src/app/hooks/useLive.ts`.
- Logika inti: `client/src/app/hooks/useBuilding.ts`, `useRun.ts`, `client/src/render/{layout,room,scene}.ts`.
- Token visual: `client/src/ui/styles/tokens.css`.
- Skrip (paket di root plugin, `package.json`): `dev`, `build` (`vite build client`), `test`, `typecheck` (root + `-p client`), `sprites`. `client/` tidak punya `package.json` sendiri.
- Tes klien di `test/` root: `client-*.test.ts` (butuh-kamu, detail-energi, gedung, kendali-run, kota, kota-ukuran, laporan-fase, lib, pengaturan), `render-{dasar,kota,ruangan}.test.ts`, `push-pwa.test.ts`; penyajian dist `web.test.ts`. E2E: `tests/e2e/` (paket terpisah).

## Konvensi nama

- Komponen `PascalCase.tsx`; sufiks `Screen` (presentasi) dan `Container` (data). Folder layar `PascalCase`.
- Hook `useX.ts` (camelCase); `lib/` dan CSS `kebab-case`; `render/` satu kata huruf kecil.
- Identifier domain berbahasa Indonesia (`keadaan: 'memuat'|'siap'|'galat'|'kosong'`, `onCobaLagi`, `onNav`, `muatUlang`); nama kontrak/API berbahasa Inggris.
- Pemetaan murni berawalan `ke` (`keLantai`, `keDetailProps`, `keItemLaci`).
- Impor relatif berekstensi `.js`; export bernama (kecuali `vite.config.ts`).
- CSS bergaya BEM per layar (`.kota__papan`), hanya `var(--...)` dari `tokens.css`; CSS diimpor oleh komponennya.
- Komentar `// shortcut:` menandai jalan pintas yang disengaja.

## Di mana menaruh kode baru (klien)

- Layar baru: `client/src/ui/screens/<Nama>/<Nama>Screen.tsx` (+ `<nama>.css`, tipe layar/data contoh di `contoh.ts`) -> container `client/src/app/containers/<Nama>Container.tsx` -> `<Route>` di `app/routes.tsx` di dalam `Rangka`. Pola sederhana: `ButuhKamuContainer.tsx` (peta `RUTE` untuk `onNav`).
- Endpoint baca: skema di `src/contract/<topik>.ts` -> `export const getX = () => get('/api/x', X)` + kunci di `qk` (`app/api.ts`) -> hook `app/hooks/useX.ts` (pola `useEnergy.ts`: fungsi `keXProps` murni + hook) -> invalidasi di `useLive.ts` bila berubah langsung.
- Mutasi: fungsi di `app/api.ts` memakai `call()` (pola `answerWaiting`), dibungkus `useMutation` di hook (pola `useWaiting.ts`); galat berupa `ApiFailure` agar 403 tertangkap.
- Komponen khusus satu layar: folder layar itu; dipakai >= 2 layar: `ui/parts/` (impor `../styles/parts.css` atau `parts-khusus.css`).
- Util tanpa React: `app/lib/<nama-kebab>.ts` + tes `test/client-*.test.ts`.
- Gambar kanvas: `client/src/render/`; pisahkan fungsi tata letak murni (dites) dari penggambar; animasi lewat `render/loop.ts`.
- Posisi/ukuran dinamis: `useLetak` dari `ui/screens/Gedung/KanvasRuangan.tsx`, bukan atribut `style` (CSP).
- Sprite: ubah generator `scripts/sprites/*.cjs`, lalu `npm run sprites`.

## Server (daftar file terlacak; isi tidak diperiksa)

- `src/`: `main.ts`, `server.ts`, `routes/` (dirakit `routes/index.ts`), `contract/`, `store/`, `harness/`, `conductor/`, `city/`, `energy/`, `waiting/`, `commands/`, `skills/`, `teams/`, `backlog/`, `notifier/`, `live.ts`, `gaps.ts`, `desktop.ts`, `transcripts.ts`, `security.ts`, `policy.ts`, `projects.ts`, `git.ts`, `paths.ts`, `seed.ts`.
- Endpoint baru: skema di `src/contract/` (+ barrel `index.ts`), plugin `src/routes/<topik>.ts`, daftarkan di `registerRoutes` (`src/routes/index.ts`); dependensi baru masuk `RouteDeps`.
- Lain: `test/` (`helpers.ts`, `fake-claude.mjs`, `fixtures/`), `hooks/` (`hooks.json`, `start-server.cjs`), `scripts/sprites/`, `docs/`, `spike/`.

## Hasil generate (jangan edit)

`client/dist/`, `client/public/sprites/` (diduga keluaran `scripts/sprites/`; periksa skripnya sebelum menyunting), `data/`, `test-results/`, `tests/test-results/`, `node_modules/`.

_Dianalisis: 2026-11-30_
