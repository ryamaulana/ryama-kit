---
name: security-checklists
description: Pakai saat kode menyentuh auth/sesi, upload file, input pengguna ke DB atau shell, API, pembayaran, rahasia/konfigurasi, atau panggilan pihak ketiga. Pilih hanya bagian yang relevan.
---

# Daftar periksa keamanan (pakai hanya bagian yang cocok dengan perubahan)

## Auth dan sesi
- Kata sandi di-hash (argon2/bcrypt), tidak pernah di-log. Rate limit login/reset. Pesan galat umum.
- Token: berumur pendek, cookie httpOnly+secure+sameSite; rotasi/batalkan saat logout dan ganti kata sandi.
- Otorisasi dicek di server pada SETIAP endpoint dan objek (cek IDOR: bisakah pengguna A membaca id pengguna B?).

## Input dan DB
- Validasi tipe/panjang/format di batas sistem. Hanya query berparameter; tidak ada SQL/shell yang dirangkai dari string.
- Encode keluaran konten pengguna (XSS); sanitasi rich text; pasang CSP.

## Upload file
- Allowlist tipe berdasarkan isi, bukan ekstensi; batas ukuran; nama file acak di server; simpan di luar web root; tidak bisa dieksekusi; pindai bila memungkinkan.

## API
- Wajib auth secara bawaan; route publik eksplisit. CORS allowlist, bukan `*` dengan credentials. Paginasi dan rate limit. Tidak ada stack trace ke klien.

## Rahasia dan konfigurasi
- Rahasia di env/secret manager, tidak pernah di repo, log, atau bundle frontend. `.env.example` tanpa nilai. Rotasi apa pun yang bocor.
- Dependensi: kunci versi; jalankan `npm audit` / `pip-audit`.

## Panggilan keluar / SSRF
- Allowlist host untuk fetch di sisi server; blokir rentang IP internal; timeout.

## Pembayaran / data sensitif
- Pakai field yang di-host penyedia; verifikasi webhook lewat tanda tangan; kunci idempotensi; jangan pernah menyimpan data kartu; minimalkan dan enkripsi PII.

## Deployment
- Hanya HTTPS, header keamanan, user DB dengan hak minimum, backup yang diuji, tanpa mode debug di produksi.
