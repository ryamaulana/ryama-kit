---
name: playwright-review
description: "Konvensi Playwright untuk agent qa (tes penerimaan dari kriteria PRD) dan cek screenshot UI: locator stabil, assertion web-first, data uji, state auth, bukti. Dipakai qa dan dirujuk ui-designer/ui-critic untuk lebar screenshot."
---

# Playwright: tes penerimaan dan screenshot

## Screenshot
- Lebar 375x812 (mobile) dan 1440x900 (desktop), ke `docs/screenshots/<route>-<lebar>.png`. Hanya halaman yang berubah.
- Buka dan lihat setiap screenshot; jangan menilai dari kode saja. Periksa console untuk galat.
- Kritik dilakukan `ui-critic`, bukan pembuatnya; maks 2 putaran, lalu laporkan sisanya.

## Tes penerimaan (qa)
- Satu tes per kriteria PRD di `tests/e2e/`, judul diawali ID kriteria (mis. `AC-03 ...`). Tes saling lepas: tes mana pun bisa jalan sendiri dan dalam urutan apa pun.
- Server: `playwright.config` memakai `webServer` dengan perintah dev dari ARCHITECTURE.md "Run locally"; `baseURL` dari situ. Jangan menulis port mati di tes.
- Locator, urut: `getByRole` (dengan name), `getByLabel`, `getByText`, `getByTestId` (hanya bila UI tidak punya nama aksesibel; minta `fe` menambah `data-testid`, jangan menambahkannya sendiri). Jangan pernah kelas CSS atau nth-child; gaya milik ui-designer dan berubah.
- Assertion: hanya web-first (`await expect(locator).toBeVisible()`, `toHaveText`, `toHaveURL`). Jangan pernah `waitForTimeout` atau sleep. Nilai harapan dari teks kriteria, bukan dari membaca kode.
- Data: tiap tes membuat yang dibutuhkannya lewat UI atau helper seed/API, atau mengandalkan skrip seed; jangan bergantung pada data sisa tes lain. Reset DB uji sebelum run.
- Auth: login sekali di setup project dan pakai ulang `storageState`; uji alur login itu sendiri hanya di kriteria yang memang tentang login.
- State: tutup juga jalur gagal kriteria (galat validasi, state kosong, tanpa izin) bila kriterianya menyebutnya.
- Jangan meng-assert warna, font, atau tata letak piksel; itu tugas ui-critic.
- Konfigurasi: `retries: 0` lokal, `trace: 'retain-on-failure'`, screenshot saat gagal.

## Bukti (untuk backlog `done --evidence`)
- Tabel laporan: ID kriteria | lulus/gagal | bukti (judul tes + path trace/screenshot).
- Untuk tiap kegagalan: assertion dan baris galat persis, tanpa dipotong, dan penilaianmu: bug (untuk `fe`/`be`) atau kriteria ambigu (untuk `prd`).
- Tes flaky (lulus saat diulang) dilaporkan sebagai gagal dengan tanda "flaky", bukan lulus.
