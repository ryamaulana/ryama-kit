# ryama-kit

> **Prinsip pertama: kalau mau karya yang bagus, cari dulu referensi karya yang bagus.** Kumpulannya ada di [`referensi/`](referensi/README.md).

Marketplace plugin pribadi untuk Claude Code. Install sekali, kepake di semua project.

```
ryama-kit/
├── .claude-plugin/marketplace.json   # daftar plugin
├── plugins/
│   ├── ui-designer-kit/              # agent ui-designer + template DESIGN.md (Playwright MCP dinonaktifkan: .mcp.json.disabled)
│   ├── solo/                         # agent mandiri per peran (solo-prd ... solo-cyber), dipanggil manual
│   ├── fullstack-dev/                # prd, architect, fe, be, ui-critic, cyber, qa + commands + hooks
│   └── crew-control/                 # dashboard kendali run agent di localhost:4780
├── referensi/                        # produk bagus yang jadi patokan mutu: tautan, catatan, gambar (gambar hanya di laptop)
├── install-global.sh                 # install semuanya secara global
└── setup-library.sh                  # pasang / update awesome-design-md
```

## Install global
1. Taruh folder ini di tempat permanen (jangan di Downloads), misal `~/ryama-kit`.
2. Jalankan:
   ```bash
   bash ~/ryama-kit/install-global.sh
   ```

Yang terpasang dan lokasinya:
| Komponen | Lokasi |
|---|---|
| design-taste-frontend, web-design-guidelines | `~/.claude/skills/` |
| awesome-design-md + INDEX.md | `~/.claude/design-library/` |
| plugin ui-designer-kit (agent + template) | user settings, scope `user` |

Cek: `claude plugin list` harus menampilkan `ui-designer-kit@ryama-kit` dengan status enabled.

## Update
- Library gaya: `bash ~/ryama-kit/setup-library.sh`
- Skill: `npx skills update -g`
- Agent/plugin: edit file di `~/ryama-kit/plugins/...`, berlaku di sesi berikutnya
  atau setelah `/reload-plugins`.

## Pakai di banyak komputer (laptop + VPS)
Push folder ini ke repo GitHub (boleh private), lalu di komputer lain:
```bash
claude plugin marketplace add <username>/ryama-kit
claude plugin install ui-designer-kit@ryama-kit
```
Skill dan library tetap dipasang dengan langkah 1-3 di install-global.sh.

## Nambah plugin baru nanti
Taruh foldernya di `plugins/`, tambahkan entry di `.claude-plugin/marketplace.json`,
lalu `claude plugin install <nama>@ryama-kit`.

## Per project
Cukup tambahkan di CLAUDE.md project:
```
## UI
Semua pekerjaan UI didelegasikan ke agent ui-designer.
docs/DESIGN.md adalah sumber kebenaran visual.
```

## fullstack-dev (crew fullstack)
Butuh ui-designer-kit terpasang: semua pekerjaan visual didelegasikan ke `ui-designer`.
Dokumen kerja per project ada di `docs/`: PRD.md, ARCHITECTURE.md, TASKS.md, DESIGN.md, mockups/, screenshots/.

| Agent | Tugas | Model |
|---|---|---|
| prd | PRD + acceptance criteria, mengikuti skill prd dan prd-review | opus |
| ux | keputusan UX otomatis per jenis layar: layar tugas (`ux-designer`, langkah paling sedikit), dashboard (`dashboard-design`: pertanyaan, angka, masalah, aksi), pemasaran (`product-marketing`, `cro`, `copywriting`); navigasi, state -> docs/UX.md | opus |
| architect | ARCHITECTURE.md (+ threat model) + KEPUTUSAN.md untuk pemilik; TASKS.md hanya bila tanpa backlog | opus |
| backlog | backlog berdependensi (docs/backlog.json), triase ide dan bug terhadap PRD | sonnet |
| ui-designer (ui-designer-kit) | konsep -> rancangan layar -> token -> bangun sekali -> cek sekali; jalur cepat untuk edit kecil | opus |
| fe | wiring, state, API, scaffold; menyambung ke komponen tampilan buatan ui-designer (bukan visual) | sonnet |
| be | API, DB, auth, logic | opus |
| ui-critic | menilai hasil terhadap konsep dan rancangan layar (bukan hanya token), satu batch perbaikan; hanya untuk layar baru/ubah tata letak | opus |
| cyber | review keamanan read-only | sonnet |
| qa | acceptance criteria -> tes Playwright | sonnet |

Command (scope): `/fullstack-dev:build <all|boilerplate|ui-only|fe-only|be-only|review>`,
pintasan `/fullstack-dev:boilerplate`, `:ui-only`, `:fe-only`, `/fullstack-dev:prd-check`, dan
**`/fullstack-dev:lofi`** (gerbang 1: lo-fi SEMUA layar di FigCraft, abu-abu, isi + field + aksi + alur + state; kamu setujui sebelum apa pun lainnya). **`/fullstack-dev:ui-direction`** (gerbang 2: inventaris merek -> satu desainer menulis 3 identitas (nama, logo, ciri milik, suara, bentuk layar) -> 3 papan HTML paralel (papan, momen utama, layar kerja) -> uji tutup logo oleh ui-critic, yang generik diulang sekali -> kamu pilih satu -> arah terpilih dilengkapi di FigCraft satu layar per jenis layar (tugas, dashboard, pemasaran) dan dinilai kritikus). Orkestrator hanya kurir: kata-katamu diteruskan apa adanya, keputusan visual milik ui-designer. `ui-only` menolak jalan sebelum ada `docs/DESIGN.md` berstatus Approved.

### Alur yang disarankan (pemilik: ide, jawaban PRD, referensi, penilaian arah)
Satu pintu: **`/fullstack-dev:start <ide atau lanjut>`**. Urutannya PRD (dicari dulu di mana pun ia berada) -> UX -> **lo-fi semua layar (gerbang 1)** -> **arah hi-fi (gerbang 2, 3 opsi dari referensimu)** -> arsitektur + ringkasan keputusan -> backlog -> build. Persetujuanmu diminta di UX, lo-fi, hi-fi, keputusan arsitektur, dan rencana backlog. Tidak ada kode (be/fe) sebelum kedua gerbang Approved.

**Build: waterfall bertahap + gelombang paralel** (24 Nov; dasar: `docs/RENCANA-ALUR-BERTAHAP.md`, `docs/PERBANDINGAN-GSD.md`). Backlog disusun per fase: Fondasi -> Backend dan UI (paralel) -> Frontend -> Pengujian (qa e2e, ui-critic, review kode, keamanan ASVS, masing-masing sekali) -> Perbaikan (satu item per isu, paralel, lalu satu uji ulang). Item per modul dengan daftar `files`; `backlog.js waves` menghitung gelombang dari `needs` dan `files`, dan `/fullstack-dev:run` mengirim satu gelombang sekaligus (maks 3 agent) lalu lanjut sampai fase selesai. Agent `pemeriksa-backlog` memeriksa rencana sebelum kamu setujui (BLOCK/FLAG/PASS). Rem melar: asal item wajib jelas, temuan ringan ke `docs/TEMUAN.md` (bukan backlog), alarm bila item tambahan per fase > 20%, item verifikasi dikunci. Agent yang kehabisan konteks mengembalikan CHECKPOINT dan dilanjutkan agent segar; run yang berhenti di tengah menulis `docs/SERAH-TERIMA.md`. Saklar per proyek di `docs/kit.json` (mode, profil model, paralel, tahap, ambang melar). Tugas kecil di luar backlog: `/fullstack-dev:quick`. Proyek yang sudah punya kode: `/fullstack-dev:peta-kode` memetakan stack, struktur, konvensi, tes, dan masalah ke `docs/peta-kode/` (dijalankan otomatis oleh `start`), lalu dipakai architect, backlog, dan paket item.

Aturan desain: lo-fi (gerbang 1) mengunci isi, field, aksi, alur, dan state SEMUA layar; hi-fi (gerbang 2) mengunci gaya lewat page Komponen + satu layar kunci per jenis (tugas, dashboard, pemasaran), di atas lo-fi tanpa mengubah isinya. Layar sisanya (Tahap B) dibangun langsung di aplikasi dari frame lo-fi + pola layar kunci. Saat build, agent tidak merancang ulang: kebutuhan ubah isi/alur dilaporkan `PERLU-GERBANG 1` (lalu `/fullstack-dev:lofi <id layar>`), ubah gaya `PERLU-GERBANG 2`.

FigCraft (storytold/figcraft, open source, alpha) lewat MCP, skill `figcraft-desain`. Pasang sekali per komputer: `claude mcp add figcraft -- "<path>\figcraft-cli.exe" mcp` (headless) dan `claude mcp add figcraft-live -s user -- node D:\01_Workspace\ryama-kit\scripts\figcraft-live.js` (layar bergerak; pembungkus ini **membuka FigCraft sendiri** dengan `--control 47800` saat sesi mulai bila belum terbuka, lalu menempel; env `FIGCRAFT_EXE`/`FIGCRAFT_CLI` bila lokasinya bukan `C:\Program Files\ArtCraft\FigCraft\`). Matikan `figcraft-live` lewat `/mcp` setelah gerbang 2 supaya FigCraft tidak terbuka di sesi build. Pembungkus yang sama menyalin 22 font kit (OFL, `skills/ui-designer-ref/fonts/`) yang belum ada ke folder font pengguna, tempat FigCraft membacanya; tidak ada font yang perlu dipasang manual. Agent memakai `figcraft-live` bila menjawab, selain itu headless. File: `docs/desain/lofi.figcraft`, `arah-x.figcraft`, `hifi.figcraft`, ekspor PNG di `docs/desain/ekspor/`. Referensi layar (opsional, butuh akun Refero): `claude mcp add --transport http -s user refero https://api.refero.design/mcp`, lalu `/mcp` untuk masuk; nama server harus `refero` supaya cocok dengan izin agent `ui-designer`. Pekerjaan FigCraft selalu berurutan (satu sesi dokumen). Ganti arah di tengah jalan mengulang Tahap A saja. Referensi desain ditanya sebelum desainer mulai; `ui-critic` maksimal 2 putaran perbaikan per layar. Ide di luar PRD diparkir di backlog (`--park`, status `parked`, tidak ikut persen) sampai kamu setuju.

Ponytail (MIT, DietrichGebert) dipakai terbatas: skill `ponytail` (level lite) hanya di `fe` dan `be`; `ponytail-review` dan `ponytail-audit` hanya di `cyber` lewat item backlog `review-kode` dan `audit-akhir`. Hook, ledger, dan webhook plugin aslinya tidak dipasang. `ui-designer` bisa mencobanya lewat catatan `ponytail: kode-mockup` (opsional, uji). Bila kamu memasang plugin ponytail penuh, set `PONYTAIL_SUBAGENT_MATCHER` ke `fe|be` agar agent desain dan PRD tidak ikut.

Anti-slop (MIT, miqdadbadjuber): hanya `antislop` dan `antislop-ui`, dipanggil `ui-designer` sebelum membangun di Tahap A (pencegahan; Tahap A pendek) dan di tahap review pada Tahap B (agar tidak dibaca ulang tiap giliran), dengan DESIGN.md dan design-taste-frontend tetap menentukan arah. Wizard, pertanyaan mode, dan file audit milik aslinya dilewati.

Bahasa teks UI mengikuti proyek: `Bahasa UI: id|en` (dari `docs/PROJECT.md` atau PRD). Indonesia memakai `ux-writing-id`, Inggris memakai `ux-writing-en`; audit `ui-craft` punya `--lang id|en` dan membaca `<html lang>`.

Matt Pocock skills (MIT): `codebase-design` dan `domain-modeling` di `architect`; `codebase-design` dan `tdd` di `be`, tanpa wawancara ke pemilik (adaptasi di agent). Backlog meminjam ide irisan vertikal dari `to-tickets` (tracer bullet); mesin backlog kita tidak diganti.

Proyek berjalan banyak sesi: `/fullstack-dev:backlog <ide|bug|apa berikutnya>` mengatur antrean, `/fullstack-dev:run [N]` mengerjakan item siap (satu agent per item dengan paket konteks kecil; kritikus, QA, dan cyber ikut karena mereka item di backlog). Status ada di `docs/backlog.json` (jangan diedit tangan; skrip `skills/backlog/backlog.js`) dan `docs/BACKLOG.md`.

Perintah terpisah tetap ada: `/fullstack-dev:prd-check`, `:lofi`, `:ui-direction`, `:quick`, `:build <scope>`.

Dokumen proyek: `docs/PROJECT.md` (posisi PRD dan tahap), `UX.md`, `desain/LOFI.md`, `DESIGN.md`, `ARCHITECTURE.md`, `KEPUTUSAN.md`, `backlog.json`.
Pantau di http://127.0.0.1:4780 (crew-control).

Hooks: SessionStart nyuntik aturan routing; PostToolUse ngingetin ui-critic (file UI) dan cyber (path sensitif);
SubagentStart nulis `.claude/agent-log.txt` buat bukti agent beneran jalan. Hook ditulis dengan Node (tanpa bash/jq), jadi jalan di Windows.

Cek setelah install: nama field hook (`agent_type`) dan format `skills:` di agent plugin bisa beda antar versi.
Kalau skill plugin (playwright-review, security-checklists) tidak ke-load, coba nama `fullstack-dev:<skill>`.

## crew-control
Pengganti flow-viewer. Aplikasi mandiri (Fastify + React) di http://127.0.0.1:4780: mulai run, jawab izin/pertanyaan, pantau token dan waktu. Jalankan: `cd plugins/crew-control && npm install && npm run build && npm start`. Detail: `plugins/crew-control/README.md`.
Plugin `crew-control@ryama-kit` berisi hook sesi desktop: server dashboard menyala otomatis di awal sesi Claude Code, sesi desktop tampil sebagai run berlabel "dari desktop", izin/pertanyaan bisa dijawab dari Chat, dan bisa di-Stop (berlaku di langkah alat berikutnya). Sesi desktop tidak bisa dikirimi prompt dari dashboard. `npm ci` dan `npm run build` tetap harus pernah dijalankan.
Install (ikut terpasang lewat install-global):
```
claude plugin install crew-control@ryama-kit
```
Buka dari HP lewat Tailscale: lihat `plugins/crew-control/README.md` bagian 4.

## flow-viewer (ditinggalkan)
Digantikan crew-control dan dikeluarkan dari marketplace. Kode diarsipkan di `_arsip/flow-viewer` untuk rujukan (bukan plugin lagi). Masih terpasang dari versi lama: `claude plugin uninstall flow-viewer@ryama-kit`. Riwayat lama tetap di `~/.claude/flow-viewer/history.db`. Detail: `plugins/flow-viewer/README.md`.

## Skill milik kit (`skills/`)
`prd`, `prd-review`, `design-principles`, `ui-craft` (aturan + skrip audit terukur), `ux-writing`, `ux-designer`, `product-marketing`, `cro`, `copywriting`, `dashboard-design` (disalin dari repo MIT, lihat SOURCE.txt), `ux-writing-id`, `project-context`, `backlog` (aturan + skrip), `figcraft-desain`, `ui-designer-ref` dan `ux-ref` (referensi agent yang dibaca per file sesuai tugas) ada di folder `skills/` dan dipakai agent lewat `skills:`. Skrip install membuat junction/symlink dari `~/.claude/skills/<nama>` ke folder ini, jadi sumbernya satu dan ikut ter-commit ke git. Setelah menambah skill baru di `skills/`, jalankan ulang `install-global`.

## solo (agent mandiri per peran)
Tiap peran crew fullstack sebagai agent ahli mandiri, dipanggil manual dengan input apa pun (mis. `pakai agent solo-ui: lihat web ini, menurutmu gimana?`). Agent membaca konteks folder, menentukan jenis pekerjaan sendiri, dan memberi penilaian jujur atau bertanya sebelum mulai. Tanpa orkestrator dan backlog. Detail: `plugins/solo/README.md`.
