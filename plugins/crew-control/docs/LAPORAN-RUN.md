## Performance Metrics (format STATE.md GSD)

**Velocity:**
- Total item selesai (GSD: plans completed): 122
- Rata-rata durasi per item (GSD: average duration): 7 menit
- Total waktu eksekusi (GSD: total execution time, jam aktif): 7.3 jam
- Rentang mulai-selesai build: 473.7 jam
- Jumlah waktu agent: 14.1 jam; paralel efektif 1.95x, maks 5 bersamaan

**By Phase:**

| Fase | Jenis | Item | Total | Rata/item | Rentang | Paralel | Maks | Tambahan | Ulang | Parkir |
|---|---|---|---|---|---|---|---|---|---|---|
| - | - | 122 | 435 mnt | 7 mnt | 28422 mnt | 1.95x | 5 | 12 | 0 | 77 |

**Mutu rencana (tidak ada padanan di STATE.md GSD; GSD memeriksanya di plan-checker):**
- origin terisi: 31/207; be/fe dengan verify: 10/136; item dengan files: 14/207
- item diulang: 0; gagal terbuka: 0; diparkir: 77; ditolak: 15
- rantai perbaikan terdalam: 2

_Dihitung dari docs/backlog.json (startedAt/finishedAt), 2026-11-24. Token tidak tercatat di backlog: ambil dari crew-control per proyek._
