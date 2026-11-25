## Performance Metrics (format STATE.md GSD)

**Velocity:**
- Total item selesai (GSD: plans completed): 141
- Rata-rata durasi per item (GSD: average duration): 7 menit
- Total waktu eksekusi (GSD: total execution time, jam aktif): 8.3 jam
- Rentang mulai-selesai build: 486.7 jam
- Jumlah waktu agent: 15.7 jam; paralel efektif 1.90x, maks 5 bersamaan

**By Phase:**

| Fase | Jenis | Item | Total | Rata/item | Rentang | Paralel | Maks | Tambahan | Ulang | Parkir |
|---|---|---|---|---|---|---|---|---|---|---|
| perbaikan | Perbaikan | 15 | 42 mnt | 5 mnt | 51 mnt | 1.76x | 3 | 0 | 0 | 0 |

**Mutu rencana (tidak ada padanan di STATE.md GSD; GSD memeriksanya di plan-checker):**
- origin terisi: 46/222; be/fe dengan verify: 21/147; item dengan files: 28/222
- item diulang: 0; gagal terbuka: 0; diparkir: 77; ditolak: 15
- rantai perbaikan terdalam: 2

_Dihitung dari docs/backlog.json (startedAt/finishedAt), 2026-11-25. Token tidak tercatat di backlog: ambil dari crew-control per proyek._
