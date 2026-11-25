# qa-fase3: ringkasan

Status: gaps_found. 17 tes e2e lulus, 2 gagal karena bug nyata (F1-E1 dan F9-04). npm test 392/393 lulus (1 dilewati).

## Gap (satu isu per baris)
- F9 angka batch tidak sampai layar | web/src/app/lib/kitHealth.ts (buildMetrics, baris Token per milestone, Revisi berulang, Backlog melar value:null tetap) dan KitHealthContainer.tsx (chart series:[]) | API /api/kit-health sudah menghitung tokensPerMilestone/revisions/backlogGrowth, layar selalu "belum ada data".
- F1 pesan tim rusak tidak tampil | web/src/app/containers/NewRunContainer.tsx baris 58 (filter valid) | tim rusak disaring diam-diam; berkas dan bagian yang salah ada di /api/config tetapi tidak ditampilkan.
- F1 tanpa nama tim di kode | src/conductor/backlog-flow.ts baris 22-24 | EDIT_TEMPLATE dan BATCH_TEMPLATE masih '/fullstack-dev:...' (sudah di TEMUAN tm01).

## Butuh dicek manusia
Sesi desktop nyata (dd07), tampilan visual layar, kelancaran alur, kejelasan pesan.
