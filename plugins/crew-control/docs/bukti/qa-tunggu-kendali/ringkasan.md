# qa-tunggu-kendali: gaps_found (20 lulus, 7 gagal)

## Gagal
| Kriteria | Assertion / galat | Berkas paling mungkin |
|---|---|---|
| F7-1a | `toHaveCount` Expected: 12, Received: 0. CommandSuggestion.parse gagal: `invalid_type terminalOnly; unrecognized_keys plugin,example` | src/routes/commands.ts, src/commands/catalog.ts, src/contract/commands.ts |
| F7-4a | `getByRole('option').first()` toBeVisible: element(s) not found (akar sama dengan F7-1a) | sama |
| F7-1b | Expected value: "/fullstack-dev:run", Received array: [] (tata letak cache/<plugin>/<versi>) | src/main.ts (default teamDirs) |
| F7-3b | `expect(continue).toBe(false)` Expected: false, Received: undefined. DesktopSessions tidak didaftarkan ke StopRegistry | src/server.ts |
| F6-2b | "opsi pertanyaan kedua tampil": radio 'Indonesia' element(s) not found | client/src/app/lib/jawab.ts, client/src/ui/parts/ItemButuhKamu.tsx |
| F6-2c | Expected: "Ekspor, Impor", Received: "Impor" | sama |
| F6-3c | "layar kedua tampil": img /02-gedung\.png/ element(s) not found | sama (hanya images[0] dipakai) |

## Cek nyata claude --resume (server asli salinan sementara, CLI claude 2.1.314): BELUM TUNTAS
```
POST /api/buildings/:id/runs -> 201; resumeCommand: claude --resume 26d7c965-6b77-4394-a7c0-0be9fcaf185f
status run Crew Control: failed
balasan agent: Failed to authenticate: OAuth session expired and could not be refreshed
transkrip: ~/.claude/projects/C--Users-ryama-AppData-Local-Temp-crew-resume-x73cLk-kerja-cek-resume/26d7c965-6b77-4394-a7c0-0be9fcaf185f.jsonl
entrypoint di transkrip: "entrypoint":"sdk-cli"
$ claude --resume 26d7c965-6b77-4394-a7c0-0be9fcaf185f -p "Apa kata kunci uji tadi? ..." --model haiku
exit 1  stdout: Failed to authenticate: OAuth session expired and could not be refreshed
kontrol, id tak dikenal: $ claude --resume 00000000-0000-4000-8000-000000000000 -p "halo"
No conversation found with session ID: 00000000-0000-4000-8000-000000000000
```
Terbukti: transkrip tersimpan di folder proyek itu dengan id yang ditampilkan, dan id itu tidak ditolak sebagai "tidak ditemukan".
Belum terbukti: percakapan berlanjut, dan sesi muncul di daftar interaktif `claude --resume`.
Ulangi setelah `claude /login`: `node docs/bukti/qa-tunggu-kendali/cek-resume.mjs`.

## Butuh dicek manusia
- Lanjutan claude --resume (di atas), termasuk daftar interaktif.
- Web Push di HP asli lewat Tailscale: tombol Nyalakan, notifikasi tiba sekali, ketuk membuka item, push "resolve" tidak memunculkan notifikasi tambahan.
- Claude Code asli: izin dan AskUserQuestion dari terminal/desktop menerima jawaban hook; perilaku saat dijawab di terminal.
- Terminal ditutup paksa tanpa SessionEnd: koneksi hook putus dibaca server sebagai "dijawab di desktop", item hilang (bertentangan dengan edge case F6 bila SessionEnd tidak menyusul).
- Hentikan sesi terminal yang sedang diam (tanpa hook berikutnya).
- Konfigurasi laptop: .env repo dan .env plugin terpasang berisi CREW_DB=data/crew.db (relatif), jadi hook dari cache dan npm start dari repo bisa memakai dua DB. Kode bawaan benar (F11-1 lulus tanpa .env).
