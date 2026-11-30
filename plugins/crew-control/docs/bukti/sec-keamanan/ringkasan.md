# sec-keamanan: BLOCK (ASVS 1, blokir_di tinggi)

Temuan: 1 kritis, 0 tinggi, 3 sedang, 4 rendah. `npm audit --omit=dev`: 0 kerentanan. Tes keamanan terkait: 126 lulus, 0 gagal.

| Derajat | ASVS | Lokasi | Masalah | Perbaikan |
|---|---|---|---|---|
| kritis | V4.1 | src/security.ts:70-72, 99-105 | Permintaan berheader proksi dengan Host localhost dibebaskan dari cek login Tailscale | Bila ada X-Forwarded-For/X-Forwarded-Host/Forwarded/Tailscale-User-*, wajib login terdaftar apa pun Host-nya; daftar kosong = tolak; tambah tes |
| sedang | V4 | src/harness/stream.ts:18-22, src/waiting/classify.ts:31-33 | Ringkasan izin dipotong 300 karakter; ekor perintah tak terlihat saat Izinkan; canAlways dihitung dari teks terpotong | Kirim perintah utuh (batas besar, bisa digulir), hitung canAlways dari input utuh, tandai bila terpotong |
| sedang | V4 | src/policy.ts:25-26 | `git -C . push` dan `git -c a=b reset --hard` disetujui otomatis | Pola yang melewati opsi global git; tambah tes |
| sedang | V12 | tests/e2e/server.ts:19,24; src/paths.ts:20 | E2E_ROOT dihapus rekursif tanpa penjaga | Tolak bila E2E_ROOT di luar os.tmpdir() atau sama dengannya |
| rendah | V14 | src/security.ts:60 | frame-ancestors 'self', Threat model meminta 'none'; font-src hanya lewat default-src | Ubah ke 'none', tambah font-src 'self' |
| rendah | V9 | src/server.ts:90 | Tanpa HSTS | Kirim Strict-Transport-Security untuk Host non-loopback |
| rendah | V7 | src/backlog/index.ts:155 | Log memuat isi op (termasuk teks jawaban pemilik) | Log hanya nama op dan id |
| rendah | V13 | src/server.ts:166-190 | Rute lama /api/runs menerima path folder dari klien dan prompt 20000 (tetap dibatasi CREW_WORK_ROOT) | Hapus bila klien tidak memakainya |

## Reproduksi temuan kritis (app.inject)
Header proksi + `Host: localhost` + login `asing@x.com`, atau tanpa login: GET /api/waiting dan /api/config = 200; POST /api/waiting/:id/answer mencapai logika (404 item tidak ada). Berlaku dengan daftar login terisi maupun kosong. Host ts.net dengan login asing = 403. Asumsi yang belum diuji pada tailnet nyata: `tailscale serve` memilih layanan HTTPS dari SNI, meneruskan Host kiriman klien, dan menambah X-Forwarded-For.
