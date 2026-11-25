## Performance Metrics (format STATE.md GSD)

**Velocity:**
- Total item selesai (GSD: plans completed): 125
- Rata-rata durasi per item (GSD: average duration): 7 menit
- Total waktu eksekusi (GSD: total execution time, jam aktif): 7.5 jam
- Rentang mulai-selesai build: 485.4 jam
- Jumlah waktu agent: 14.4 jam; paralel efektif 1.93x, maks 5 bersamaan

**By Phase:**

| Fase | Jenis | Item | Total | Rata/item | Rentang | Paralel | Maks | Tambahan | Ulang | Parkir |
|---|---|---|---|---|---|---|---|---|---|---|

**Mutu rencana (tidak ada padanan di STATE.md GSD; GSD memeriksanya di plan-checker):**
- origin terisi: 44/220; be/fe dengan verify: 19/145; item dengan files: 26/220
- item diulang: 0; gagal terbuka: 0; diparkir: 77; ditolak: 15
- rantai perbaikan terdalam: 2

_Dihitung dari docs/backlog.json (startedAt/finishedAt), 2026-11-25. Token tidak tercatat di backlog: ambil dari crew-control per proyek._
