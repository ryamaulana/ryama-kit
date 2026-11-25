## Performance Metrics (format STATE.md GSD)

**Velocity:**
- Total item selesai (GSD: plans completed): 138
- Rata-rata durasi per item (GSD: average duration): 7 menit
- Total waktu eksekusi (GSD: total execution time, jam aktif): 8.1 jam
- Rentang mulai-selesai build: 486.5 jam
- Jumlah waktu agent: 15.5 jam; paralel efektif 1.91x, maks 5 bersamaan

**By Phase:**

| Fase | Jenis | Item | Total | Rata/item | Rentang | Paralel | Maks | Tambahan | Ulang | Parkir |
|---|---|---|---|---|---|---|---|---|---|---|
| perbaikan | Perbaikan | 13 | 38 mnt | 5 mnt | 38 mnt | 1.73x | 3 | 0 | 0 | 0 |

**Mutu rencana (tidak ada padanan di STATE.md GSD; GSD memeriksanya di plan-checker):**
- origin terisi: 44/220; be/fe dengan verify: 19/145; item dengan files: 26/220
- item diulang: 0; gagal terbuka: 0; diparkir: 77; ditolak: 15
- rantai perbaikan terdalam: 2

_Dihitung dari docs/backlog.json (startedAt/finishedAt), 2026-11-25. Token tidak tercatat di backlog: ambil dari crew-control per proyek._
