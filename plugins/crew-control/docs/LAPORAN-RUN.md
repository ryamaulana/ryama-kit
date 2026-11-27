## Performance Metrics (format STATE.md GSD)

**Velocity:**
- Total item selesai (GSD: plans completed): 8
- Rata-rata durasi per item (GSD: average duration): 3 menit
- Total waktu eksekusi (GSD: total execution time, jam aktif): 0.2 jam
- Rentang mulai-selesai build: 0.2 jam
- Jumlah waktu agent: 0.4 jam; paralel efektif 2.18x, maks 3 bersamaan

**By Phase:**

| Fase | Jenis | Item | Total | Rata/item | Rentang | Paralel | Maks | Tambahan | Ulang | Parkir |
|---|---|---|---|---|---|---|---|---|---|---|
| fondasi | Fondasi | 8 | 11 mnt | 3 mnt | 11 mnt | 2.18x | 3 | 0 | 0 | 0 |

**Mutu rencana (tidak ada padanan di STATE.md GSD; GSD memeriksanya di plan-checker):**
- origin terisi: 65/65; be/fe dengan verify: 37/41; item dengan files: 55/65
- item diulang: 0; gagal terbuka: 0; diparkir: 6; ditolak: 0
- rantai perbaikan terdalam: 0

_Dihitung dari docs/backlog.json (startedAt/finishedAt), 2026-11-27. Token tidak tercatat di backlog: ambil dari crew-control per proyek._
