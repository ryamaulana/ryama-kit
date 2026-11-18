# Tinjauan keamanan Fase 2 (cyber-fase2)

Verdict: PASS (tidak ada kritis/tinggi). Dua temuan medium jadi item urgent.

## Temuan
- MEDIUM | src/security.ts:62 (isAllowedTailscaleUser) + src/main.ts:29 | Bila CREW_TAILSCALE_USERS kosong, semua peer tailnet (termasuk perangkat yang dibagikan) bisa memakai kendali penuh (jalankan agent, ubah berkas) | Peringatan keras saat CREW_HOST bukan loopback dan daftar kosong; atau wajib diisi (tolak start) untuk host non-loopback.
- MEDIUM | src/git.ts:19 (isSecretName) | Penahan rahasia commit otomatis hanya cek nama (.env*, .pem, .key, id_rsa*, .pfx). Lolos: .npmrc, .pgpass, id_ed25519, *.p12, credentials*.json, service-account*.json, secrets.*, *.sqlite/*.db, serta rahasia di dalam isi berkas kode | Perluas daftar nama + pindai isi berkas baru/berubah dengan pola kunci (AKIA, ghp_, BEGIN PRIVATE KEY, sk-); tolak commit bila cocok.
- RENDAH | src/security.ts:73 | Batas laju per alamat peer: di belakang `tailscale serve` semua peer = loopback sehingga satu ember 60/menit untuk semua; GET/SSE/evidence tanpa batas; Map hits tumbuh tanpa pembersihan kunci lama | Kunci pakai Tailscale-User-Login bila ada; batasi koneksi SSE bersamaan; sapu kunci kedaluwarsa berkala.
- RENDAH | src/server.ts:195 + src/notifier/index.ts:26 | Jumlah langganan push tak dibatasi; pengiriman berurutan dengan timeout 10 dtk per langganan, sehingga banyak langganan lambat menahan notifikasi | Batasi maks ~20 langganan (409), kirim paralel terbatas (Promise.allSettled).
- RENDAH | src/backlog/index.ts:51 | allowedRoots bawaan memuat seluruh folder home, bukan hanya ~/.claude; skrip CLI di mana pun di bawah home lolos | Sempitkan ke ~/.claude saja (plus path plugin tim yang terdaftar).
- RENDAH | src/evidence/files.ts:50 | Symlink di dalam proyek ke berkas rahasia di proyek yang sama (mis. docs/x.md -> .env) lolos cek "di dalam root" dan terbaca | Tolak target realpath yang bernama rahasia (pakai daftar yang sama dengan git.ts) atau tolak symlink.
- RENDAH | src/notifier/webpush.ts:31 | vapid.json mode 0o600 tak berlaku di Windows; hanya terlindung data/ di .gitignore | Catat di dokumen; pastikan data/ tidak pernah di-commit/sinkron cloud.
- RENDAH | package.json (mermaid, via katex) | npm audit --omit=dev: 2 low | Naikkan mermaid saat tersedia; render sudah securityLevel strict + stripActive.
- RENDAH | src/security.ts:41 (CSP) | style-src 'unsafe-inline' (alasan terdokumentasi: peta dan Mermaid); script-src 'self' sudah ketat | Biarkan; tinjau ulang bila Mermaid tak perlu.

## Diperiksa dan lolos
- Lapisan jaringan: peer (loopback/Tailscale), Host (anti DNS-rebinding), Origin + Content-Type JSON pada mutasi, tolak sec-fetch-site cross-site, host 0.0.0.0 ditolak saat start; hook hanya loopback + token dan bebas batas laju.
- Penyajian bukti: id -> baris DB -> proyek sah; hanya path di bukti.json; ekstensi allowlist; magic bytes gambar; realpath di dalam root; path aset bebas "..", "\", absolut; header nosniff, CSP sandbox (mockup tanpa allow-same-origin), no-store; iframe sandbox="allow-scripts" saja; Mermaid strict + stripActive; Markdown tidak merender tautan aktif.
- Web Push SSRF: allowlist host (FCM, Apple, Mozilla, WNS), https, tanpa port/kredensial, dicek ulang saat kirim, timeout 10 dtk, tanpa redirect; isi < 120 karakter, terenkripsi web-push.
- Commit otomatis: execFileSync argv tanpa shell, akar repo harus sama dengan folder proyek, konflik/berkas > 50 MB ditolak.
- CLI backlog: node saja, skrip harus di bawah akar tepercaya, shell:false, cwd proyek, teks diawali "--" ditolak, berkas backlog harus di dalam proyek, timeout 30 dtk.
- Galat: tanpa stack trace ke klien.

## Bagian daftar periksa
Dicek: API, Input dan DB, Panggilan keluar/SSRF, Rahasia dan konfigurasi, Deployment (header, CSP, batas laju), Auth (dalam bentuk peer/pengguna Tailscale). Dilewati: Upload file (tidak ada unggahan; penyajian berkas dicek di bagian API), Pembayaran (tidak ada).
Catatan: tak ada service worker/subscribe klien di web/src saat ini; sisi klien Web Push belum bisa ditinjau.
