## Performance Metrics (format STATE.md GSD)

**Velocity:**
- Total item selesai (GSD: plans completed): 68
- Rata-rata durasi per item (GSD: average duration): 173 menit
- Total waktu eksekusi (GSD: total execution time, jam aktif): 65.8 jam
- Rentang mulai-selesai build: 73.8 jam
- Jumlah waktu agent: 196.4 jam; paralel efektif 2.98x, maks 3 bersamaan

**By Phase:**

| Fase | Jenis | Item | Total | Rata/item | Rentang | Paralel | Maks | Tambahan | Ulang | Parkir |
|---|---|---|---|---|---|---|---|---|---|---|
| fondasi | Fondasi | 8 | 11 mnt | 3 mnt | 11 mnt | 2.18x | 3 | 0 | 0 | 0 |
| backend | Backend | 25 | 965 mnt | 77 mnt | 1027 mnt | 2.00x | 3 | 8 | 1 | 0 |
| ui | UI | 13 | 943 mnt | 75 mnt | 958 mnt | 1.04x | 3 | 0 | 1 | 0 |
| frontend | Frontend | 19 | 2949 mnt | 464 mnt | 2989 mnt | 2.99x | 3 | 7 | 5 | 0 |
| pengujian | Pengujian | 3 | 12 mnt | 7 mnt | 12 mnt | 1.76x | 2 | 0 | 2 | 0 |

**Mutu rencana (tidak ada padanan di STATE.md GSD; GSD memeriksanya di plan-checker):**
- origin terisi: 99/99; be/fe dengan verify: 69/73; item dengan files: 87/99
- item diulang: 9; gagal terbuka: 2; diparkir: 6; ditolak: 0
- rantai perbaikan terdalam: 1

_Dihitung dari docs/backlog.json (startedAt/finishedAt), 2026-11-30. Token tidak tercatat di backlog: ambil dari crew-control per proyek._
