## Performance Metrics (format STATE.md GSD)

**Velocity:**
- Total item selesai (GSD: plans completed): 90
- Rata-rata durasi per item (GSD: average duration): 133 menit
- Total waktu eksekusi (GSD: total execution time, jam aktif): 67.0 jam
- Rentang mulai-selesai build: 95.5 jam
- Jumlah waktu agent: 199.0 jam; paralel efektif 2.97x, maks 3 bersamaan

**By Phase:**

| Fase | Jenis | Item | Total | Rata/item | Rentang | Paralel | Maks | Tambahan | Ulang | Parkir |
|---|---|---|---|---|---|---|---|---|---|---|
| fondasi | Fondasi | 8 | 11 mnt | 3 mnt | 11 mnt | 2.18x | 3 | 0 | 0 | 0 |
| backend | Backend | 25 | 965 mnt | 77 mnt | 1027 mnt | 2.00x | 3 | 8 | 1 | 0 |
| ui | UI | 13 | 943 mnt | 75 mnt | 958 mnt | 1.04x | 3 | 0 | 1 | 0 |
| frontend | Frontend | 19 | 2949 mnt | 464 mnt | 2989 mnt | 2.99x | 3 | 7 | 5 | 0 |
| pengujian | Pengujian | 3 | 12 mnt | 7 mnt | 12 mnt | 1.76x | 2 | 0 | 3 | 0 |
| perbaikan | Perbaikan | 22 | 70 mnt | 7 mnt | 1267 mnt | 2.25x | 3 | 2 | 0 | 0 |

**Mutu rencana (tidak ada padanan di STATE.md GSD; GSD memeriksanya di plan-checker):**
- origin terisi: 103/103; be/fe dengan verify: 71/75; item dengan files: 89/103
- item diulang: 10; gagal terbuka: 3; diparkir: 6; ditolak: 0
- rantai perbaikan terdalam: 2

_Dihitung dari docs/backlog.json (startedAt/finishedAt), 2026-12-01. Token tidak tercatat di backlog: ambil dari crew-control per proyek._
