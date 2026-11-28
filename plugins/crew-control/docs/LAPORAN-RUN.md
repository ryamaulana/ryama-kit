## Performance Metrics (format STATE.md GSD)

**Velocity:**
- Total item selesai (GSD: plans completed): 46
- Rata-rata durasi per item (GSD: average duration): 64 menit
- Total waktu eksekusi (GSD: total execution time, jam aktif): 16.5 jam
- Rentang mulai-selesai build: 17.4 jam
- Jumlah waktu agent: 49.0 jam; paralel efektif 2.98x, maks 3 bersamaan

**By Phase:**

| Fase | Jenis | Item | Total | Rata/item | Rentang | Paralel | Maks | Tambahan | Ulang | Parkir |
|---|---|---|---|---|---|---|---|---|---|---|
| fondasi | Fondasi | 8 | 11 mnt | 3 mnt | 11 mnt | 2.18x | 3 | 0 | 0 | 0 |
| backend | Backend | 25 | 965 mnt | 77 mnt | 1027 mnt | 2.00x | 3 | 8 | 1 | 0 |
| ui | UI | 13 | 943 mnt | 75 mnt | 958 mnt | 1.04x | 3 | 0 | 1 | 0 |
| frontend | Frontend | 0 | 0 mnt | 0 mnt | 0 mnt | - | 0 | 2 | 0 | 0 |

**Mutu rencana (tidak ada padanan di STATE.md GSD; GSD memeriksanya di plan-checker):**
- origin terisi: 75/75; be/fe dengan verify: 45/49; item dengan files: 63/75
- item diulang: 2; gagal terbuka: 0; diparkir: 6; ditolak: 0
- rantai perbaikan terdalam: 1

_Dihitung dari docs/backlog.json (startedAt/finishedAt), 2026-11-28. Token tidak tercatat di backlog: ambil dari crew-control per proyek._
