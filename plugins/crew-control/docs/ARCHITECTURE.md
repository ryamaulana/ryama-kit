# ARCHITECTURE: Crew Control 2 (kota pixel art)
Sumber: `docs/PRD.md` (Locked v1.2), `docs/UX.md` (Approved), `docs/desain/LOFI.md` (Approved, gerbang 1), `docs/DESIGN.md` (Approved, gerbang 2), peta kode `docs/peta-kode/` (2026-11-25). Tanggal: 2026-11-27.
Urutan menang bila bertentangan: PRD, UX, DESIGN, dokumen ini. Di kode, skema zod di `src/contract/` menang atas tulisan di bagian 6.

## 0. Batas MVP (catatan pemilik: "tentukan MVP-nya dengan benar")
| Masuk MVP (fase awal) | Item lanjutan (setelah MVP lulus Pengujian) |
|---|---|
| F1-F11 sesuai PRD | Siklus waktu pagi > siang > sore > senja (palet per jam, crossfade 2 dtk, DESIGN "Siklus waktu") |
| Satu waktu tetap: **siang = warna asli token** (tanpa tabel warna waktu) | Gerak pemandangan: perahu, kapal, penduduk, burung, awan, ombak (lapisan sprite bergerak, maks 40 benda, 6 fps) |
| Pemandangan digambar **diam** (pudar, tanpa garis tinta, tidak bisa diklik) | Kamera bergerak 280 ms saat masuk/keluar gedung (MVP: berganti langsung, sama dengan perilaku `prefers-reduced-motion` di UX 9) |
| Gerak yang membawa arti status: jendela kuning/merah, penghuni sibuk 2 frame, tamu muncul di pintu lift, bendera goyang 3 dtk saat item baru | F12 putar ulang run (PRD: Nanti) |
| Animasi berhenti saat tab tersembunyi dan saat `prefers-reduced-motion` | Patokan GSD di laporan energi (menunggu benchmark; MVP menampilkan "—") |

Alasan: siklus dan gerak murni hiasan (tidak menjawab satu pun dari tiga pertanyaan PRD) dan memakan 2,5-3 hari kerja menurut DESIGN; arsitektur menyiapkan tempatnya (atlas sprite menyimpan peran warna, lapisan `scenery` terpisah di renderer), jadi menambahkannya nanti tidak membongkar apa pun.

## 1. Stack
| Pilihan | Alasan (satu baris) |
|---|---|
| Node >= 22.13 (dikunci di `engines` + `.nvmrc`) | PRD 8; `node:sqlite` butuh Node baru; MASALAH.md: versi belum dikunci |
| TypeScript strict ESM, server via `tsx` tanpa build | Dipertahankan dari `src/` |
| Fastify 5 + zod 4 (kontrak di batas) | Dipertahankan; pola `parse(...)` + `ok(reply, Schema, data)` sudah teruji |
| SQLite (`node:sqlite`, WAL), satu file | Dipertahankan; satu pengguna, tanpa layanan cloud (PRD 8) |
| React 19 + Vite 6 + react-router 7 + TanStack Query 5 untuk klien baru di `client/` | PRD 8 "web React"; paket sudah ada di lockfile; klien ditulis baru, tidak mengimpor `web/` |
| Canvas 2D buatan sendiri untuk kota dan ruangan + lapisan DOM untuk teks dan interaksi | Pixel art tajam (`imageSmoothingEnabled=false`, skala bulat), tanpa pustaka game; DOM memberi fokus, Tab, pembaca layar, teks tajam (ADR 0001) |
| Atlas sprite dibuat skrip Node dari `docs/design-tokens.css` (turunan `docs/desain/aset/arah-b/buat-sprite.cjs`) | Aset milik proyek sudah disetujui di gerbang 2; paket CC0 luar tidak punya interior ruangan (ASET.md) |
| Font Tiny5 + Rubik di-host sendiri (`client/public/font/`) | OFL; tanpa CDN = CSP `font-src 'self'` dan jalan tanpa internet |
| SSE satu aliran global `/api/live` untuk tanda "berubah", data diambil ulang lewat Query | Memenuhi <= 3 dtk (F4/F6) tanpa protokol baru; SSE sudah dipakai server |
| Web Push (`web-push`, VAPID) | Dipertahankan (F6) |
| Tes: `node:test` (unit/API) + Playwright (e2e, paket `tests/`) | Dipertahankan; PENGUJIAN.md |

## 2. Di atas peta kode: dipertahankan, diubah, alasan
- **Dipertahankan**: `Harness` (spawn `claude`, izin stdio, stop), `Conductor` (admisi), `FreeFlow`, `DesktopSessions` (hook desktop), `Store` + migrasi aditif, `src/contract/` sebagai kontrak, `security.ts`/`policy.ts`, `notifier/`, `teams/catalog.ts`, `backlog/` port, `transcripts.ts`. Semua tes `test/*.test.ts` untuk modul ini tetap hijau.
- **Ditambah**: modul baca-model kota (`src/city/`), ledger skill (`src/skills/`), kotak tunggu (`src/waiting/`), energi (`src/energy/`), katalog perintah (`src/commands/`), lokasi data (`src/paths.ts`), detak server + data bolong (`src/gaps.ts`), antre run di `Conductor`. Rute baru di `src/routes/*.ts` (plugin Fastify per domain), bukan di `server.ts` (MASALAH.md: `server.ts` 465 baris).
- **Diubah**: (a) lokasi DB bawaan jadi satu (F11, bagian 11); (b) `/hook/*` hanya dari loopback murni dan batas laju per sesi (MASALAH.md keamanan); (c) `*.ts.net` tanpa daftar login tidak lagi diterima; (d) server menyajikan `client/dist` (bukan `web/dist`); (e) `typecheck` mencakup `client`.
- **Dipensiunkan** (item pembersihan di akhir fase Frontend, setelah semua layar baru lulus): `web/`, `tests/e2e/*.spec.ts` lama, `test/*-web.test.ts` yang mengimpor `web/src`, rute API yang hanya dipakai `web/` (`/api/folders`, `/api/projects*`, `/api/runs*` kecuali yang dipakai Harness/tes, `/api/kit-health*`, `/api/compare`, `/api/milestones*`, `/api/evidence*`). Setelah itu CSP `style-src` tanpa `'unsafe-inline'` (Mermaid dan kanvas lama pergi).
- **Tidak disentuh**: pemecahan `harness/index.ts` dan penamaan `queries2/3.ts` (utang, tidak menghalangi kriteria PRD).

## 3. Struktur folder
```
plugins/crew-control/
  src/                         server (dipertahankan; tambahan bertanda +)
    main.ts server.ts          entry, perakitan app (rute lama sampai dipensiunkan)
    paths.ts +                 satu lokasi data (DB, vapid, log, spool) untuk npm start, hook, Task Scheduler
    gaps.ts +                  detak server + rentang data bolong
    contract/                  KONTRAK BERSAMA (zod). + city.ts, waiting.ts, energy.ts, commands.ts, settings.ts, live.ts
    routes/ +                  plugin Fastify per domain: city.ts, waiting.ts, energy.ts, control.ts, settings.ts, live.ts
    city/ +                    baca-model Kota dan Gedung (lantai, status, lampu, petak, lantai pertama)
    skills/ +                  ledger penghuni (termuat) dan tamu (dipanggil)
    waiting/ +                 Butuh kamu: daftar lintas gedung, jenis izin/keputusan/desain, jawab, gambar desain
    energy/ +                  meter dan laporan fase (memakai `backlog.js laporan --json`)
    commands/ +                katalog perintah plugin untuk saran `/`, tolak perintah khusus terminal, saran berikutnya
    harness/ conductor/ store/ teams/ notifier/ backlog/ evidence/   dipertahankan
    desktop.ts transcripts.ts security.ts policy.ts projects.ts git.ts seed.ts
  client/ +                    klien baru (Vite root)
    index.html vite.config.ts tsconfig.json
    public/                    sw.js, manifest.webmanifest, ikon, font/, sprites/ (atlas hasil skrip)
    src/
      main.tsx
      app/                     MILIK fe: routes.tsx, api.ts, hooks/, containers/, lib/ (logika murni)
      render/                  MILIK fe: renderer kanvas (proyeksi iso, kamera, lapisan, atlas, peta kecil, hit-test)
      ui/                      MILIK ui-designer: screens/, parts/, styles/ (tokens.css = salinan docs/design-tokens.css)
  scripts/sprites/ +           MILIK ui-designer: generator atlas + peta kota (`npm run sprites`)
  test/                        tes unit/API (+ city, skills, waiting, energy, commands, gaps, paths)
  tests/e2e/                   Playwright (spec baru per layar; lama dipensiunkan)
  hooks/                       hooks.json, start-server.cjs (memakai src/paths.ts lewat env yang sama)
  web/                         LAMA, tidak dijadikan acuan, dihapus di item pembersihan
```

## 4. Modul dan seam
Prinsip: antarmuka kecil, perilaku banyak di dalam; rute hanya `parse` -> panggil modul -> `ok`. Semua modul menerima `Store`, katalog, dan jam (`now`) sebagai dependensi supaya bisa dites dengan `new Store(':memory:')`.

| Modul | Antarmuka (yang dipanggil luar) | Yang disembunyikan |
|---|---|---|
| `city/` | `cityView(now): City`; `buildingView(id, now): Building` | jenis gedung (fullstack/lobi, lengket sekali terdeteksi), lantai dari `team.json`, status lantai (diam/bekerja/menunggu/gagal/belum bekerja), lampu (aktif/diam/mati >= 7 hari), nama tampil (tambah induk bila kembar), nomor petak tetap, lantai pertama (UX 6.2), saran perintah, alasan Mulai/Hapus nonaktif |
| `skills/` | `observe(event: SkillEvent)`; `residentsOf(buildingId)`; `guestsNow(buildingId)` | membaca `skills:` file agent, mencari SKILL.md (plugin lalu `~/.claude/skills`), bukti termuat = teks pembuka SKILL.md ada di transkrip pemanggilan, kunjungan tamu dari alat `Skill`, tamu pergi saat pemanggilan agent berakhir |
| `waiting/` | `list(filter): WaitingList`; `answer(id, body)`; `dismiss(id)`; `image(id, n): {path, size}` | gabungan pesan Harness + DesktopSessions, klasifikasi izin/keputusan/desain, deteksi gerbang desain (ADR 0002), "Selalu izinkan" hanya bila `policy.ts` membolehkan, kedaluwarsa, sudah dijawab di terminal, penyaluran jawaban ke `Harness.answer` atau `DesktopSessions.answer` |
| `energy/` | `meterOf(runId, thresholds): Meter`; `report(buildingId, runId?, compareId?): EnergyReport` | rumus cache read per item, porsi orkestrator, porsi kerja ulang, status hemat/normal/boros (1,2x), angka `backlog.js laporan --json`, token per lantai, cache per mtime `backlog.json` |
| `commands/` | `catalog(): CommandSuggestion[]`; `check(prompt): {ok} \| {ok:false, code, message}`; `nextFor(project): string` | membaca `commands/*.md` (frontmatter `description`, `argument-hint`) dari `CREW_TEAM_DIRS`, daftar perintah khusus terminal, template "Lanjut backlog" dari `team.json` + milestone pertama yang belum selesai |
| `gaps.ts` | `startHeartbeat(store, now)`; `recordStartupGap(store, now)` | detak 30 dtk di `settings`, run desktop yang masih terbuka saat detak terakhir mendapat rentang data bolong |
| `paths.ts` | `dataHome(env)`; `dbPath(env)` | `~/.claude/crew-control/` sebagai bawaan untuk semua jalur start; `CREW_DB` tetap bisa menimpa; tes wajib menimpa |
| `Conductor` (diperluas) | `start(spec)` -> `Run \| Queued`; `cancelQueued(id)` | antre FIFO saat kapasitas penuh, mulai otomatis saat slot kosong (UX 11 asumsi) |
| `client/src/render/` | `createScene(canvas, {atlas, map}) -> {setBuildings(views), setCamera(c), onHit(cb), destroy()}`; `createRoom(canvas, atlas) -> {setFloor(floorView), onHit(cb)}` | proyeksi 2:1, pra-render daratan ke kanvas luar layar sekali, gambar ulang hanya lapisan dinamis, rAF berhenti saat `document.hidden`/reduced-motion, peta kecil dari kanvas daratan diperkecil |

Seam nyata (dua adapter): sumber sesi (`Harness` untuk run dari Crew Control, `DesktopSessions` untuk terminal/desktop) di belakang `waiting/` dan `city/`; pengirim push (`web-push` vs tiruan tes). Seam lain hipotetis, tidak diberi antarmuka tambahan.

## 5. Model data
Tabel lama dipertahankan: `projects` (= Gedung), `runs`, `sessions`, `messages`, `events`, `agent_activity` (= satu pemanggilan agent = lantai bekerja), `items`, `milestones` (= Fase), `batches`, `evidence`, `permission_rules`, `push_subscriptions`, `notifications`, `settings`. Migrasi baru (aditif, langkah baru di `src/store/migrations.ts`):

| Perubahan | Kolom | Batasan / catatan |
|---|---|---|
| `projects` + | `kind TEXT NOT NULL DEFAULT 'lobi'` (`fullstack`/`lobi`), `plot INTEGER UNIQUE`, `hidden_at TEXT` | `kind` jadi `fullstack` saat sesi memanggil agent `fullstack-dev:*` atau `ui-designer-kit:ui-designer` dan tidak pernah turun lagi. `plot` diberikan sekali (nomor petak bebas terkecil, urut kemunculan) dan tetap walau gedung disembunyikan. `hidden_at` diisi Hapus dari kota, dikosongkan oleh SessionStart berikutnya di folder itu. Unik per path nyata (sudah: `path UNIQUE`) = dua sesi satu folder satu gedung |
| `messages` + | `agent TEXT` (agent peminta; null = orkestrator/lobi), `design TEXT` (JSON `{dir, gate}` bila gerbang desain) | dipakai menandai lantai "menunggu kamu" dan membedakan jenis desain |
| `agent_activity` + | `transcript_path TEXT`, `agent_type TEXT` (nama lengkap `plugin:agent`) | dibaca ledger skill saat SubagentStop |
| `residents` (baru) | `project_id, agent, skill, load_count INT, last_loaded_at TEXT`, PK `(project_id, agent, skill)` | hanya baris yang terbukti termuat (F3) |
| `guest_visits` (baru) | `id PK, project_id, activity_id NULL, agent, skill, started_at, ended_at NULL` | `activity_id` null = orkestrator (lobi); `ended_at` diisi saat pemanggilan berakhir |
| `run_gaps` (baru) | `id PK, project_id, run_id NULL, from_at, to_at` | rentang data bolong (F1) |
| `run_queue` (baru) | `id PK, project_id, prompt, model NULL, created_at, started_run_id NULL, cancelled_at NULL` | antre run dari Crew Control saat `CREW_MAX_RUNS` penuh (F7) |
| `settings` (kunci baru) | `energy.cache_read_per_item` (bawaan 2040000), `energy.orchestrator_share` (bawaan 20), `server.heartbeat_at` | ambang bisa diubah di Pengaturan (F5) |

Turunan (tidak disimpan): Lantai = `team.json` `flow.nodes` + lobi `orkestrator` (PRD 7). Laporan fase dihitung dari `docs/backlog.json` + `items`/`agent_activity`/`sessions`, cache di memori per (proyek, mtime backlog.json). Status gedung lampu mati = `last_activity_at` lebih dari 7 hari. Total token gedung = jumlah token semua `sessions` run proyek itu (F5).

Rumus energi (satu tempat: `src/energy/`): cache read per item = jumlah `cacheRead` semua sesi run / item selesai run itu; porsi orkestrator = token sesi dikurangi token semua `agent_activity` / token sesi; porsi kerja ulang = token item `origin=perbaikan` / token item run; status per rasio: <= ambang hemat, <= 1,2x normal, di atasnya boros; status meter = terburuk; tanpa item selesai = `tanpa_data`.

## 6. Kontrak API
Semua rute: dijaga lapisan keamanan bagian 9 [SEC]. Tanpa login (PRD 2). Galat selalu `{error:{code,message,details?}}`; kode dari `ERROR_STATUS` di `src/contract/errors.ts`. Body non-GET wajib `application/json` (kirim `{}` bila kosong). Skema penuh di `src/contract/<file>.ts`; nama skema dalam kurung.

| Method + path | Request | Response | Galat | Layar |
|---|---|---|---|---|
| GET `/api/city` | - | 200 `City` = `{totals:{waiting, oldestWaitingAt, working, wasteful, queued, expired}, buildings: BuildingSummary[], plotCount, generatedAt}` | - | Kota |
| GET `/api/buildings/:id` | - | 200 `Building` = `BuildingSummary` + `{floors: Floor[], run: RunBrief\|null, phase:{name,kind,done,total,wave}\|null, queued: Queued\|null, commandDraft, canStart:{ok,reason}, canDelete:{ok,reason}, firstFloor}` | 404 `not_found`, 410 `building_hidden` | Gedung |
| DELETE `/api/buildings/:id` | `{}` | 204 (sembunyikan; folder tidak disentuh) | 404, 409 `run_active` | Gedung (Hapus) |
| GET `/api/buildings/:id/detail?run=&agent=&phase=` | query opsional | 200 `BuildingDetail` = `{building, runs: RunBrief[] (maks 50), run, numbers:{runTokens, cacheReadPerItem, itemsDone, itemsTotal, durationMs, reworkItems, buildingTokens, prevRunTokens}, waiting: WaitingItem[], phases: PhaseProgress[]\|null, backlogError: 'tidak_ada'\|'rusak'\|null, invocations: Invocation[], events: EventLine[] (maks 50), otherSessions: RunBrief[], gaps: Gap[]}` | 404, 400 `invalid_request` | Detail gedung |
| GET `/api/buildings/:id/energy?run=&compare=` | query opsional | 200 `EnergyReport` = `{run, compareRun, runs, hasBacklog, meter: Meter, numbers:{cacheReadPerItem, orchestratorShare, reworkShare, totalTokens} (tiap: value, prev, threshold\|null, gsd:null), phases: PhaseEnergy[] (lihat keputusan di bawah tabel), floors:{phaseId, rows:{agent,tokens,share,top}[]}\|null, sessions:{id,tokens}[]}` | 404, 422 `report_unavailable` (backlog CLI gagal) | Laporan energi |
| GET `/api/waiting?building=` | query opsional | 200 `WaitingList` = `{items: WaitingItem[], expired: WaitingItem[]}`; `WaitingItem` = `{id, buildingId, buildingName, runId, floor (agent\|'orkestrator'), kind:'izin'\|'keputusan'\|'desain', createdAt, state:'menunggu'\|'kedaluwarsa', permission?:{tool, summary, why, canAlways}, questions?: Question[], design?:{gate:'lofi'\|'hifi'\|null, question, images:{n, name}[]}}` | - | Butuh kamu, Gedung |
| POST `/api/waiting/:id/answer` | `AnswerWaiting` = `{kind:'izin', decision:'allow'\|'deny'\|'always', reason?<=1000}` \| `{kind:'keputusan', answers: Record<question, string\|string[]>}` \| `{kind:'desain', verdict:'setuju'}` \| `{kind:'desain', verdict:'ubah', note:1..2000}` (strict) | 200 `{sent:true, buildingName}` | 404, 409 `already_answered` (dijawab di terminal), 410 `expired`, 400 `rule_not_allowed` (always untuk perintah berisiko), 400 `invalid_request` | Butuh kamu |
| POST `/api/waiting/:id/dismiss` | `{}` | 204 | 404, 409 `not_expired` | Butuh kamu (Tutup) |
| GET `/api/waiting/:id/images/:n` [SEC] | - | 200 `image/png` | 404, 413 `file_too_large`, 415 `not_png` | Butuh kamu (desain) |
| GET `/api/commands` | - | 200 `{commands: {name, plugin, description, argumentHint, example}[]}` (tanpa perintah khusus terminal) | - | Kendali run |
| POST `/api/buildings/:id/runs` [SEC] | `StartRun` = `{prompt: trim 1..8000, model?: 'opus'\|'sonnet'\|'haiku'}` strict | 201 `{run: RunBrief}` (berisi `resumeCommand: "claude --resume <sessionId>"`) atau 202 `{queued:{id, position, running, max}}` | 400 `terminal_only_command` (pesan "/clear hanya bisa dipakai di terminal."), 404, 409 `project_busy`, 410 `building_hidden` | Kendali run |
| DELETE `/api/queue/:id` | `{}` | 204 | 404, 409 `already_started` | Kendali run (Batalkan antre) |
| POST `/api/buildings/:id/stop` [SEC] | `{}` | 202 `{run: RunBrief}` (status `stopping` lalu `stopped`, lewat `/api/live`) | 404, 409 `no_active_run` | Gedung (Hentikan) |
| GET `/api/settings` | - | 200 `Settings` = `{energy:{cacheReadPerItem, orchestratorShare}, defaults:{2040000, 20}, maxRuns:{value, editable:false, source:'CREW_MAX_RUNS'}, pushPublicKey}` | - | Pengaturan |
| PUT `/api/settings/energy` | `{cacheReadPerItem: int 1..1e9, orchestratorShare: 1..100}` strict | 200 `Settings` | 400 `invalid_request` | Pengaturan |
| POST `/api/push/subscriptions` (ada) | `PushSubscribeRequest` | 201 | 400 | Pengaturan, Butuh kamu HP |
| DELETE `/api/push/subscriptions` (ada) | `{endpoint}` | 204 | - | Pengaturan |
| POST `/api/push/test` | `{}` | 202 | 409 `no_subscription` | Pengaturan |
| GET `/api/live` (SSE) | - | `event: changed` data `LiveEvent` = `{type:'changed', buildingIds: string[], waiting: boolean, city: boolean}` (digabung tiap 250 ms); `{type:'hello', serverStartedAt}`; komentar detak 25 dtk | 429 `too_many_streams` | semua layar |
| GET `/api/health` (ada) | - | 200 `{ok:true}` | - | start-server.cjs, e2e |
| POST `/hook/desktop` (ada) [SEC] | `DesktopHookBody` (+ `agent_transcript_path`) | `DesktopHookResponse` | 403 bukan loopback murni, 429 per sesi | hook Claude Code |
| POST `/hook/:token` (ada) [SEC] | kontrak `hooks.ts` | sesuai kontrak | 403/404 | Harness |

**Keputusan `PhaseEnergy` (2026-11-28, item keputusan-kontrak-phaseenergy; menutup TEMUAN be-energi-laporan "kontrak PhaseEnergy tanpa kolom ...")**: kontrak ditambah, UX 6.4 tetap. Alasan: semua angka `backlog.js laporan` sudah dibaca `src/energy/backlog-laporan.ts` (`LaporanFase`), jadi menambah kolom murah; memangkas UX berarti F5 kehilangan perbandingan dengan GSD.
`PhaseEnergy` (strict, urut kronologis = urutan `laporan.fase`) = `{phaseId, name, status: MeterStatus, tokens, cacheReadPerItem: number|null, orchestratorShare: null, reworkShare: number|null, items: int, durationMs: number, avgPerItemMs: number, parallel: number|null, added: int, retried: int}`.
- `items`, `durationMs`, `avgPerItemMs`, `parallel`, `added`, `retried` = `item`, `total`, `rata`, `par`, `tambahan`, `ulang` dari `LaporanFase` apa adanya (ms; `parallel` = `null` bila `par` 0). `parkir`, `rentang`, `maks` tidak dikirim (UX tidak memintanya).
- `reworkShare` = token aktivitas item fase itu yang ber-`origin=perbaikan` / `tokens` fase; `null` bila `tokens` 0. Peta asal item dibaca dari `backlog.json` yang sama (cache per mtime bersama `laporan`). Tanpa warna (UX 6.4).
- `orchestratorShare` per fase = selalu `null` di v1, tampil "—" (pola sama dengan `gsd: null`). Token orkestrator dihitung per sesi (sesi dikurangi `agent_activity`), tidak terikat ke item atau fase; membaginya per jendela waktu fase akan menebak. Kolom tetap ada di kontrak supaya mengisinya kelak tidak mengubah kontrak. Porsi orkestrator tetap tampil penuh di angka run.
- `status` fase tetap dari cache read per item saja (orkestrator per fase tidak ada).
Turunan: item `contract` (ubah `PhaseEnergy` di `src/contract/energy.ts` + tes skema) lalu `be` (isi kolom di `src/energy/report.ts` + tes) dan `fe` (kolom di tabel per fase, "—" untuk `null`).

Tipe pendukung: `BuildingSummary = {id, name, displayName, path, kind, plot, light:'aktif'\|'diam'\|'mati', waiting, oldestWaitingAt, failed, gap, workingFloors, meter: Meter, runStatus, lastActivityAt}`; `Floor = {agent, label, order, status:'diam'\|'bekerja'\|'menunggu'\|'gagal'\|'belum_bekerja', items: string[] ('tanpa item' = null di daftar), since, residents:{skill, loadCount, lastLoadedAt}[], guests:{skill, since, callCount}[]}`; `Meter = {status:'hemat'\|'normal'\|'boros'\|'tanpa_data', cacheReadPerItem, orchestratorShare, totalTokens}`; `RunBrief = {id, status, origin:'dashboard'\|'desktop', sessionId, startedAt, endedAt, tokens, resumeCommand}`. Klien menyaring/mengurutkan daftar HP (UX 6.1) di `client/src/app/lib/`, server tidak.

## 7. Kontrak bersama
- **Satu modul**: `src/contract/` (barrel `src/contract/index.ts`). Skema zod per endpoint di bagian 6; tipe = `z.infer`. Konstanta bersama ikut di sini: `TERMINAL_ONLY_COMMANDS`, `ENERGY_DEFAULTS`, `WASTE_FACTOR = 1.2`, `INACTIVE_DAYS = 7`, `FLOOR_STATUS_LABEL`.
- **be**: validasi request dengan `parse(Schema, ...)`, respons dengan `ok(reply, Schema, data)` (respons tak sesuai = 500 di tes, bukan di produksi diam-diam).
- **fe**: `client/src/app/api.ts` mengimpor skema dari alias `@contract` (-> `src/contract/index.ts`) dan mem-`parse` setiap respons; komponen memakai tipe yang sama. Dilarang menyalin tipe tangan.
- **typecheck**: `npm run typecheck` = `tsc --noEmit && tsc --noEmit -p client` (+ `-p web` sampai `web/` dihapus). Beda kontrak ketahuan saat build walau Backend dan Frontend dikerjakan paralel.

## 8. Alur utama
**Auth/akses** [SEC]
1. Permintaan masuk -> cek peer (loopback atau Tailscale), Host (allowlist), Origin/`Sec-Fetch-Site`, Content-Type.
2. Lewat `tailscale serve`: peer loopback + header `Tailscale-User-Login` wajib ada di `CREW_TAILSCALE_USERS`.
3. Gagal -> 403 dan klien menampilkan layar Akses ditolak. Tidak ada sesi, cookie, atau kata sandi.

**Gedung muncul (F1)**
1. Sesi Claude Code mulai -> hook SessionStart menyalakan server bila mati (`start-server.cjs`) lalu POST `/hook/desktop`.
2. `DesktopSessions` membuat/menemukan proyek dari `cwd` (path nyata, di dalam `CREW_WORK_ROOT`) -> petak diberikan bila baru, `hidden_at` dikosongkan.
3. Store memancarkan event -> `/api/live` `changed` -> klien mengambil ulang `/api/city` -> gedung tampil (<= 5 dtk).

**Lantai menyala, penghuni, tamu (F2-F4)**
1. SubagentStart -> `agent_activity` baru (item dari `ITEM <id>` atau `.wt/<id>/`, bila tidak ada `null` = "tanpa item"); `kind` proyek jadi `fullstack` bila tipe agent tim.
2. PreToolUse alat `Skill` -> `skills.observe` membuat kunjungan tamu di lantai agent itu (atau lobi).
3. SubagentStop -> aktivitas selesai, tamu pergi, ledger membaca transkrip agent dan menambah `residents` untuk skill yang teks pembukanya ada.
4. Tiap langkah memicu `changed` -> klien mengambil ulang `/api/buildings/:id` (<= 3 dtk).

**Jawab izin dari HP (T1, F6)** [SEC]
1. Hook PermissionRequest ditahan `DesktopSessions` (atau `control_request` di Harness) -> pesan `permission` pending -> notifier kirim Web Push sekali (kunci per pesan).
2. Ketuk notifikasi -> `/tunggu#<id>` -> `GET /api/waiting`.
3. `POST /api/waiting/:id/answer {kind:'izin', decision}` -> `waiting.answer` -> `DesktopSessions.answer`/`Harness.answer` -> sesi menerima jawaban (<= 3 dtk).
4. Sudah dijawab di terminal -> 409 `already_answered`; sesi mati -> pesan jadi kedaluwarsa (410).

**Persetujuan desain (T3)**
1. Orkestrator bertanya lewat AskUserQuestion berjudul "Gerbang desain" dengan baris `Ekspor: docs/desain/ekspor/<x>/` (ADR 0002).
2. `waiting/` menandainya `desain`, mendaftar PNG di folder itu (hanya di dalam proyek).
3. Setuju -> jawaban opsi "Setuju"; Ubah + catatan -> jawaban "Ubah: <catatan>" ke pertanyaan yang sama.

**Mulai dan hentikan run (T4, T5, F7)** [SEC]
1. `GET /api/buildings/:id` berisi `commandDraft` (template "Lanjut backlog" + milestone pertama belum selesai, atau kosong).
2. `POST /api/buildings/:id/runs` -> `commands.check` (tolak perintah khusus terminal) -> `Conductor.start` (1 run/proyek, kapasitas atau antre) -> `Harness.startRun` spawn `claude -p ... --session-id <uuid>` di folder itu, aturan izin `policy.ts` sama.
3. Respons berisi `resumeCommand`; klien menampilkan "Lanjutkan di terminal: claude --resume <id>" + Salin.
4. Hentikan: `POST /stop` -> run Crew Control: Harness membunuh pohon proses (langsung); sesi terminal/desktop: ditandai berhenti, hook berikutnya dijawab `continue:false` -> `stopped`. Lewat 5 dtk tanpa hook -> klien menampilkan "Belum berhenti. Coba lagi."

**Masuk gedung dan kembali (F10)**
1. Klik gedung -> `navigate('/gedung/:id')`; posisi kamera kota disimpan di `sessionStorage` (per kunjungan) dan `localStorage` (terakhir di perangkat).
2. Lantai pertama dari `firstFloor`; ganti lantai = `replace` `?lantai=` (tanpa riwayat baru).
3. Esc (setelah lapisan teratas tertutup), remah "Kota", atau Back -> `/` dan kamera dipulihkan dari `sessionStorage`, fokus ke tombol gedung tadi.

**Verifikasi F7 `claude --resume` (diminta PRD, sudah dicek)**: Harness memberi `--session-id <uuid>` dan menjalankan `claude` dengan `cwd` = folder gedung, jadi transkrip tersimpan di `~/.claude/projects/<folder>/<uuid>.jsonl`, tempat yang sama dengan sesi terminal. Harness sendiri melanjutkan sesi yang sudah lepas lewat proses baru `--resume <id>` (`src/harness/index.ts:95`, tes `test/jeda-panjang.test.ts`), jadi mekanismenya terbukti. Klien menampilkan perintah lengkap dengan id (`claude --resume <id>`) supaya tidak bergantung pada daftar pilihan interaktif yang mungkin menyembunyikan sesi `-p`. Item qa di fase Pengujian menjalankan satu cek manual nyata; kriteria tidak perlu kembali ke pemilik.

## 9. Threat model
Sumber kontrol: `security-checklists` bagian API, Input dan DB, Upload file (baca berkas), Rahasia, Panggilan keluar, Deployment; ASVS tingkat 1 (V3/V4/V5/V7/V8/V9/V12/V13/V14). `be` menerapkan, `cyber` memeriksa daftar yang sama.

**Aset**: (1) kemampuan menyetujui izin alat di sesi Claude Code = menjalankan perintah di laptop pemilik; (2) kemampuan memulai run (prompt bebas ke `claude` di folder kerja); (3) isi proyek dan transkrip (kode, rahasia yang mungkin muncul di transkrip); (4) langganan push dan kunci VAPID; (5) DB riwayat.

**Penyerang**: (a) perangkat lain di tailnet atau jaringan yang sama; (b) situs web jahat yang dibuka di browser pemilik (CSRF, DNS rebinding); (c) proses lokal lain di laptop (malware/skrip) yang memalsukan hook atau header; (d) isi tak tepercaya di transkrip, nama folder, atau teks agent (XSS lewat tampilan); (e) berkas di folder proyek yang diminta lewat jalur gambar desain (path traversal).

| Ancaman | Kontrol yang dipilih |
|---|---|
| Orang lain di tailnet membuka dashboard dan menyetujui izin | Bind hanya `127.0.0.1` (tolak `0.0.0.0`); akses HP hanya lewat `tailscale serve`; `CREW_TAILSCALE_USERS` wajib diisi bila Host bukan loopback (diubah: `*.ts.net` tanpa daftar login ditolak); `CREW_ALLOWED_HOSTS` nama tepat. V4 |
| Situs jahat memicu POST (CSRF) atau DNS rebinding | Allowlist Host; `Origin` harus sama dengan Host; tolak `Sec-Fetch-Site: cross-site`; semua aksi wajib `application/json` (form lintas situs tidak bisa); tanpa cookie sehingga tidak ada kredensial terbawa. V13 |
| Peer tailnet memalsukan `/hook/desktop` (sesi/izin palsu) lewat proksi loopback | `/hook/*` hanya diterima bila peer loopback DAN Host loopback DAN tanpa header `Tailscale-User-Login` DAN `X-Crew-Hook: 1`; batas laju per `session_id` + batas tahanan izin serentak (sudah 32). Asumsi tertulis: proses lokal lain dianggap setara pemilik (satu pengguna Windows). V4, V13 |
| Persetujuan otomatis perintah berisiko | `policy.ts` tetap satu-satunya penentu; `canAlways=false` untuk kategori berisiko; server menolak `always` dengan `rule_not_allowed`; run dari HP tidak mendapat aturan berbeda (F7). V4 |
| Injeksi lewat prompt/argumen start run | Prompt hanya diteruskan sebagai satu argumen ke `spawn` tanpa shell; panjang <= 8000; `commands.check` menolak perintah khusus terminal; folder dari id gedung (bukan path dari klien), diverifikasi di dalam `CREW_WORK_ROOT` (`resolveProject`). V5 |
| Path traversal di gambar desain | Hanya untuk pesan `desain`; `realpath` harus di dalam `<path gedung>/docs/desain/ekspor/`; hanya `.png` dengan magic bytes PNG; <= 10 MB; `n` = indeks daftar dari server, bukan nama dari klien; `Content-Type: image/png`, `nosniff`. V12 |
| XSS dari teks agent, nama folder, transkrip | React merender teks (tanpa `dangerouslySetInnerHTML`; tanpa markdown di klien baru); CSP `script-src 'self'`, `object-src 'none'`, `frame-ancestors 'none'`, `font-src 'self'`; `style-src 'self'` setelah `web/` dihapus (gaya dinamis lewat CSSOM, bukan atribut inline). V5 |
| Validasi input longgar | Semua body/query lewat skema zod `.strict()` di `src/contract/`; batas panjang pada semua string; payload hook `looseObject` dengan panjang terbatas (sudah). V5, V13 |
| Kebocoran detail galat / data sensitif | Galat 5xx = `internal_error` tanpa stack; log tanpa isi prompt/transkrip/kunci; `cache-control: no-store`; push hanya berisi judul + nama gedung + jenis (bukan isi perintah). V7, V8 |
| Banjir permintaan / SSE | Batas laju global per klien untuk non-GET (ada), per sesi untuk hook (baru), maks 10 SSE per klien (ada). V13 |
| Rahasia bocor | Tidak ada API key di server (CLI `claude` memegang auth); `vapid.json` di `dataHome` di luar repo dan di luar folder statis; `.env.example` tanpa nilai; `npm audit --omit=dev` tanpa temuan tinggi. V14 |
| Panggilan keluar | Hanya Web Push ke endpoint langganan milik pemilik (https, timeout 10 dtk, sudah); tidak ada fetch lain dari input pengguna. SSRF tidak berlaku selain endpoint push: tolak endpoint bukan `https:`. |
| Tes menulis ke data asli (F11) | `tests/e2e/server.ts` menolak jalan bila `CREW_DB` = DB bawaan atau port = 4780; tes unit memakai `:memory:` dan folder sementara. |

Upload: tidak ada (aplikasi tidak menerima berkas). Pembayaran: tidak ada. Item `cyber` di fase Pengujian: tinjau semua tanda [SEC] + butir keamanan MASALAH.md (hook, Tailscale, CSP, `*.ts.net`, token hook Harness).

## 10. Letak komponen
- `client/src/ui/` milik **ui-designer**: `screens/` (Kota, Gedung, DetailGedung, LaporanEnergi, ButuhKamu, Pengaturan, AksesDitolak; komponen tampilan murni dengan props), `parts/` (komponen page Komponen DESIGN: tombol, lencana, meter 3 bata, tombol lift, item Butuh kamu, papan angka, papan nama, baris gedung HP, tab bawah, modal), `styles/` (`tokens.css`, sudut tangga 9-slice).
- `scripts/sprites/` + `client/public/sprites/` milik **ui-designer**: atlas (`atlas-2x.png`, `atlas-5x.png`, `atlas.json` nama frame -> kotak), peta kota (`kota-dasar-2x.png` daratan diam, `kota-peta.json` daftar petak berurutan + ukuran daratan).
- `client/src/app/` dan `client/src/render/` milik **fe**: rute, container (ambil data, state, navigasi, Esc berlapis), hook (`useCity`, `useBuilding`, `useLive`, `useCamera`, `usePush`), `lib/` logika murni (urutan HP, lantai pertama fallback, format angka, kamera), renderer kanvas.
- Aturan: `ui/` tidak memanggil API dan tidak mengimpor `app/`; `app/` memberi props ke `ui/screens`.

## 11. Run locally
- **Alat**: Node >= 22.13, npm 10+, CLI `claude` di PATH (atau `CREW_CLAUDE_BIN`), Windows (didukung utama), Tailscale (hanya untuk HP).
- **Env var** (semua opsional, contoh tanpa nilai di `.env.example`): `CREW_PORT`, `CREW_HOST`, `CREW_WORK_ROOT`, `CREW_DB`, `CREW_DATA_HOME` (baru), `CREW_DEFAULT_MODEL`, `CREW_MAX_RUNS`, `CREW_CLAUDE_BIN`, `CREW_TEAM_DIRS`, `CREW_ALLOWED_HOSTS`, `CREW_ALLOWED_ORIGINS`, `CREW_TAILSCALE_USERS`, `CREW_VAPID_SUBJECT`. Hanya e2e: `E2E_PORT`, `E2E_ROOT`, `E2E_NO_BUILD`.
- **Satu lokasi data (F11)**: bawaan `CREW_DATA_HOME` = `~/.claude/crew-control/` berisi `crew.db`, `vapid.json`, `server.log`; `src/paths.ts` dipakai `main.ts`, `seed.ts`, dan `start-server.cjs` membaca env yang sama. `data/crew.db` lama: satu langkah migrasi sekali jalan menyalin isinya bila DB baru masih kosong (item be).
- **Setup**: `npm ci` lalu `npm --prefix tests ci` (e2e) lalu `npm run sprites` (atlas ke `client/public/sprites/`). Migrasi DB otomatis saat server mulai. Data contoh: `npm run seed` (menulis `data/demo.db`), jalankan dengan `CREW_DB=data/demo.db npm start`.
- **Dev**: `npm run dev` = server `http://127.0.0.1:4780` (watch) + Vite `http://127.0.0.1:5173` (proxy `/api`, `/hook` ke 4780; `CREW_ALLOWED_ORIGINS=http://127.0.0.1:5173` di `.env` dev).
- **Produksi lokal**: `npm run build` (`vite build client` -> `client/dist`) lalu `npm start` (port 4780).
- **Tes**: `npm test` (unit/API), `npm run typecheck`, e2e `cd tests && npx playwright test` (port 4791, DB sementara di `E2E_ROOT`; tidak pernah menyentuh 4780 atau DB bawaan).

## 12. Deploy
Host: laptop Windows pemilik (lihat `docs/KEPUTUSAN.md`), tanpa layanan cloud dan tanpa otomasi deploy.
1. Di folder plugin: `npm ci && npm run sprites && npm run build`.
2. Server menyala otomatis lewat hook SessionStart (atau `npm start`, atau Task Scheduler "saat logon" menjalankan perintah yang sama); semua jalur memakai `~/.claude/crew-control/crew.db`.
3. HP: `tailscale serve --bg 4780` dan isi `CREW_TAILSCALE_USERS` dengan login Tailscale pemilik; buka `https://<laptop>.ts.net`.
4. Cek: `GET /api/health` = `{ok:true}`, lalu buka Kota di laptop dan HP.

## 13. Asumsi
- Batas run bersamaan hanya dibaca dari `CREW_MAX_RUNS` (1-3); Pengaturan menampilkannya tanpa bisa diubah (UX 11).
- Run antre mulai otomatis saat slot kosong dan bisa dibatalkan.
- Petak kota: daftar tetap 64 petak di peta; gedung ke-65 dan seterusnya hanya tampil di daftar (padanan aksesibel) dan peta kecil tidak menandainya. PRD menargetkan 20 gedung.
- Hentikan sesi terminal/desktop baru efektif pada kejadian hook berikutnya (Claude Code tidak menyediakan sinyal berhenti dari luar); biasanya < 5 dtk saat agent bekerja, bisa lebih saat model sedang berpikir panjang.
- `backlog.js laporan` mendapat opsi `--json` (perubahan kecil di skill backlog) supaya angka laporan sama persis dengan sumbernya (F5, F8).
