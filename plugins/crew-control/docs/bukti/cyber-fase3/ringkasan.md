# Tinjauan keamanan Fase 3 (ASVS 1, blokir di tinggi): PASS

Cakupan: hook desktop (`src/desktop.ts`, `server.ts` /hook/desktop, `hooks/`), transkrip (`src/transcripts.ts`), API Riwayat (`GET /api/runs`, `/api/compare`, `DELETE /api/runs/:id`, `src/compare.ts`, `store/queries3.ts`).

Tinggi/kritis: tidak ada.

Sedang
- V13/V4 | server.ts:427 | /hook/desktop menerima peer loopback dari `tailscale serve` dan tidak dibatasi laju; anggota tailnet bisa memalsukan kejadian hook (banjir run/proyek, PermissionRequest tertahan) bila CREW_TAILSCALE_USERS kosong | tolak Host non-loopback di /hook/desktop dan beri batas laju/jumlah tahanan
- V7 | desktop.ts:184-194 | DELETE run `done` milik sesi desktop yang masih hidup: peta sesi masih menunjuk run terhapus, kejadian hook berikutnya TypeError (500), hold bocor | di handle() buang sesi bila store.getRun kosong (buat run baru), atau `forget(runId)` saat delete

Rendah
- V5 | compare.ts:30 | RunV2.parse melempar bila satu baris rusak; satu run buruk membuat seluruh Riwayat 500
- V8 | desktop.ts:208-225 | tool_input/tool_response utuh disimpan dan disiarkan lewat SSE (dapat memuat rahasia dari Read .env); sesuai aset 4 threat model, catat
- V14 | transcripts.ts:26 | cache berkas transkrip tanpa batas
- V14 | npm audit --omit=dev: 2 kerentanan rendah

Kontrol Threat model: hook palsu = terpasang sebagian (loopback + X-Crew-Hook + zod, test desktop.test.ts:70-84); traversal transkrip = terpasang (transcripts.ts:93 realpath + isInside + .jsonl, test desktop.test.ts:171); SQL = terpasang (parameter, LIKE di-escape queries3.ts:96); DELETE run = terpasang (409 run_active, 400 badan bukan {}, 404); compare id asing = terpasang (404, a==b 400, parameter).
