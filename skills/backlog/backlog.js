#!/usr/bin/env node
// Backlog berdependensi untuk agent. Jalankan dari root proyek.
// Pemakaian: node backlog.js <perintah> [opsi]    (--file docs/backlog.json untuk path lain)
// Perintah: init | import <file|-> | add | list | ready | next | start <id> | done <id> --evidence "..."
//           fail <id> --reason "..." | decide <id> --answer "..." | reject <id> --reason "..." | unpark <id> | retry <id>
//           set <id[,id2]> --model opus|sonnet|haiku [--size s|m|l] | validate | md | status
//           waves [--milestone <id>] [--json] | packet <id[,id2]> | melar [--milestone <id>] | laporan [--milestone a,b] | gelombang buka|tutup | config
//           worktree buat <id> | worktree gabung <id> | worktree hapus <id> | worktree daftar | fase [--json]
// Konfigurasi proyek opsional: docs/kit.json (lihat skill backlog, bagian "kit.json").
const fs = require('fs'), path = require('path');
const argv = process.argv.slice(2);
const cmd = argv[0];
const flags = {}, pos = [];
for (let i = 1; i < argv.length; i++) {
  if (argv[i].startsWith('--')) { const k = argv[i].slice(2); const nx = argv[i + 1]; if (nx === undefined || nx.startsWith('--')) flags[k] = true; else { flags[k] = nx; i++; } }
  else pos.push(argv[i]);
}
const FILE = path.resolve(flags.file || 'docs/backlog.json');
const MD = path.join(path.dirname(FILE), 'BACKLOG.md');
const STATUS = ['todo', 'running', 'done', 'failed', 'rejected', 'parked'];
const VAL = { urgent: -1, high: 0, mid: 1, low: 2 };
const MODELS = ['opus', 'sonnet', 'haiku'];
const ORIGINS = ['asli', 'perbaikan', 'ditambah'];
const die = (m) => { console.error('ERROR: ' + m); process.exit(1); };
const list = (s) => (s ? String(s).split(',').map((x) => x.trim()).filter(Boolean) : []);
// Baca teks dari berkas apa pun yang ditulis di Windows: UTF-16 (PowerShell 5.1 `>`) dan BOM UTF-8 ditangani.
const readText = (src) => {
  const b = src === 0 ? fs.readFileSync(0) : fs.readFileSync(src);
  if (b[0] === 0xff && b[1] === 0xfe) return b.slice(2).toString('utf16le');
  if (b[0] === 0xfe && b[1] === 0xff) { const sw = Buffer.from(b.slice(2)); sw.swap16(); return sw.toString('utf16le'); }
  return b.toString('utf8').replace(/^\uFEFF/, '');
};
// Konfigurasi proyek (docs/kit.json di samping backlog.json); nilai yang tidak diisi memakai bawaan.
const KIT_DEFAULT = { mode: 'interaktif', profil_model: 'seimbang', profil_model_override: {}, paralel: { aktif: true, maks_agent: 3, worktree: true }, rem_melar: { batas_tambahan_persen: 20 } };
function kitConfig() {
  const f = path.join(path.dirname(FILE), 'kit.json'); let u = {};
  if (fs.existsSync(f)) { try { u = JSON.parse(readText(f)); } catch (e) { die('kit.json rusak: ' + e.message); } }
  const merge = (a, b) => { const o = { ...a }; for (const k of Object.keys(b || {})) o[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object' ? merge(a[k], b[k]) : b[k]; return o; };
  return merge(KIT_DEFAULT, u);
}

function load() {
  if (!fs.existsSync(FILE)) die(`${FILE} belum ada. Jalankan: node backlog.js init`);
  try { return JSON.parse(readText(FILE)); } catch (e) { die('backlog.json rusak: ' + e.message); }
}
function problems(db) {
  const out = [], ids = new Set();
  for (const it of db.items) {
    if (!/^[a-z0-9][a-z0-9-]*$/.test(it.id || '')) out.push(`id tidak valid: "${it.id}" (huruf kecil, angka, tanda minus)`);
    if (ids.has(it.id)) out.push(`id ganda: ${it.id}`); ids.add(it.id);
    if (!STATUS.includes(it.status)) out.push(`${it.id}: status tidak dikenal "${it.status}"`);
    if (!it.title) out.push(`${it.id}: judul kosong`);
    if (it.model && !MODELS.includes(it.model)) out.push(`${it.id}: model tidak dikenal "${it.model}" (${MODELS.join(', ')})`);
  }
  const ms = new Set();
  for (const m of db.milestones || []) {
    if (!m || !m.id || !m.name || !m.kind) out.push(`milestone tidak lengkap (perlu id, name, kind): ${JSON.stringify(m)}`);
    else if (ms.has(m.id)) out.push(`milestone ganda: ${m.id}`); else ms.add(m.id);
  }
  for (const it of db.items) {
    if (it.milestone && !ms.has(it.milestone)) out.push(`${it.id}: milestone "${it.milestone}" tidak ada`);
    if (it.origin && !ORIGINS.includes(it.origin)) out.push(`${it.id}: origin tidak dikenal "${it.origin}" (${ORIGINS.join(', ')})`);
    if (it.fixOf && !ids.has(it.fixOf)) out.push(`${it.id}: fixOf "${it.fixOf}" tidak ada`);
  }
  for (const it of db.items) for (const n of it.needs || []) {
    if (!ids.has(n)) out.push(`${it.id}: needs "${n}" tidak ada`);
    if (n === it.id) out.push(`${it.id}: bergantung pada dirinya sendiri`);
  }
  // siklus (DFS)
  const by = Object.fromEntries(db.items.map((i) => [i.id, i])); const st = {};
  const visit = (id, trail) => {
    if (st[id] === 2) return; if (st[id] === 1) { out.push('siklus dependensi: ' + [...trail.slice(trail.indexOf(id)), id].join(' -> ')); return; }
    st[id] = 1; for (const n of (by[id] && by[id].needs) || []) if (by[n]) visit(n, [...trail, id]); st[id] = 2;
  };
  db.items.forEach((i) => visit(i.id, []));
  for (const it of db.items) for (const n of it.needs || []) if (by[n] && by[n].status === 'rejected' && it.status === 'todo') out.push(`${it.id}: menunggu ${n} yang ditolak`);
  return out;
}
function save(db) {
  const p = problems(db); if (p.length) die('backlog tidak valid:\n- ' + p.join('\n- '));
  db.updatedAt = new Date().toISOString();
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(db, null, 2) + '\n');
  fs.writeFileSync(MD, render(db));
}
const byId = (db) => Object.fromEntries(db.items.map((i) => [i.id, i]));
const isReady = (db, it) => { const m = byId(db); return it.status === 'todo' && (it.needs || []).every((n) => m[n] && (m[n].status === 'done')); };
// Urutan siap: item mendesak (value urgent: permintaan pemilik "paling awal", bug keamanan di kode yang sedang dipakai) dulu, lalu verifikasi (QA/keamanan/review tidak menumpuk di ujung), lalu irisan yang sudah dimulai (supaya selesai dan bisa di-QA), lalu nilai, lalu urutan rencana.
const VERIFY = new Set(['qa', 'sec', 'review', 'review-kode', 'audit-akhir']);
const sorter = (db) => {
  const started = new Set(db.items.filter((i) => i.slice && (i.status === 'done' || i.status === 'running')).map((i) => i.slice));
  const rank = (i) => (i.value === 'urgent' ? -1 : VERIFY.has(i.type) ? 0 : i.slice && started.has(i.slice) ? 1 : 2);
  return (a, b) => (rank(a) - rank(b)) || (VAL[a.value || 'mid'] - VAL[b.value || 'mid']) || (db.items.indexOf(a) - db.items.indexOf(b));
};
const readyList = (db, ms) => db.items.filter((i) => isReady(db, i) && (!ms || i.milestone === ms)).sort(sorter(db));
const msFlag = () => (typeof flags.milestone === 'string' ? flags.milestone : undefined);
// --milestone boleh berisi beberapa fase dipisah koma (mis. backend,ui: dua fase yang berjalan bersamaan).
const msList = () => { const m = msFlag(); return m ? m.split(',').map((x) => x.trim()).filter(Boolean) : null; };
const inMs = (i, L) => !L || L.includes(i.milestone);

function render(db) {
  const c = (s) => db.items.filter((i) => i.status === s);
  const m = byId(db), done = c('done').length, tot = db.items.filter((i) => i.status !== 'rejected' && i.status !== 'parked').length;
  const ready = readyList(db), readyIds = new Set(ready.map((i) => i.id));
  const waiting = db.items.filter((i) => i.status === 'todo' && !readyIds.has(i.id));
  const row = (i) => `| ${i.id} | ${i.type || '-'} | ${i.title}${i.checkpoint ? ' (keputusan pemilik)' : ''} | ${i.agent || '-'}${i.model ? ' (' + i.model + ')' : ''} | ${i.value || 'mid'}/${i.size || 'm'} |`;
  const head = '| ID | Jenis | Judul | Agent | Nilai/Usaha |\n|---|---|---|---|---|';
  let s = `# Backlog${db.project ? ' - ' + db.project : ''}\n\nDiperbarui otomatis oleh backlog.js. Jangan edit tangan; ubah lewat perintah atau agent backlog.\n\n**Progres: ${done}/${tot} selesai** · berjalan ${c('running').length} · siap ${ready.length} · menunggu ${waiting.length} · gagal ${c('failed').length}\n\n`;
  const sec = (t, arr, f) => { if (arr.length) s += `## ${t}\n\n${f}\n\n`; };
  sec('Berjalan', c('running'), head + '\n' + c('running').map(row).join('\n'));
  sec('Siap dikerjakan', ready, head + '\n' + ready.map(row).join('\n'));
  sec('Menunggu dependensi', waiting, '| ID | Judul | Menunggu |\n|---|---|---|\n' + waiting.map((i) => `| ${i.id} | ${i.title} | ${(i.needs || []).filter((n) => m[n].status !== 'done').join(', ')} |`).join('\n'));
  sec('Gagal (perlu keputusan)', c('failed'), '| ID | Judul | Alasan |\n|---|---|---|\n' + c('failed').map((i) => `| ${i.id} | ${i.title} | ${i.lastFailure || '-'} |`).join('\n'));
  sec('Selesai', c('done'), '| ID | Judul | Bukti |\n|---|---|---|\n' + c('done').map((i) => `| ${i.id} | ${i.title} | ${(i.evidence || '').replace(/\|/g, '/')} |`).join('\n'));
  sec('Ide / nanti (diparkir, belum dikerjakan)', c('parked'), c('parked').map((i) => `- ${i.id}: ${i.title}${i.notes ? ' - ' + i.notes : ''}`).join('\n'));
  sec('Ditolak', c('rejected'), c('rejected').map((i) => `- ${i.id}: ${i.title} (${i.reason || '-'})`).join('\n'));
  return s;
}
// Aturan hemat token untuk setiap agent. Biaya terbesar = jumlah giliran x ukuran konteks: tiap giliran membaca ulang seluruh konteks.
const HEMAT = [
  'Hemat token (wajib): setiap giliran membaca ulang seluruh konteksmu, jadi kurangi giliran dan jaga konteks kecil.',
  '- Gabungkan perintah cek dalam SATU Bash (mis. build && tes) dan potong outputnya (tail -n 30, mode ringkas/quiet). Pakai path lengkap, jangan `cd` terpisah.',
  '- File besar dibaca per bagian (Grep lalu Read offset/limit). Jangan membaca ulang file, gambar, atau dokumen yang sudah dibaca kecuali isinya berubah.',
  '- Jangan menunggu dengan polling (sleep, until, cek berkala berulang). Perintah lama (build, e2e) dijalankan sekali di depan dengan timeout cukup, atau di latar lalu tunggu notifikasi selesainya (tanpa cek berkala); bila masih melewati batas Bash, perkecil lingkupnya, jangan menunggu berulang.',
  '- Saat menyelidiki atau memperbaiki, jalankan ulang hanya tes/spec yang terkait. Suite penuh hanya untuk bukti akhir yang diminta kriteria.',
  '- Macet (bukan batas giliran keras): kemajuan = tes baru lulus, galat berubah atau berkurang, atau bagian kriteria selesai. Bila sudah sekitar 15 giliran tanpa kemajuan, tulis 2 baris (yang sudah dicoba, hipotesis berikutnya) lalu coba hipotesis itu. Bila putaran berikutnya juga tanpa kemajuan, BERHENTI dan laporkan `MACET: <dugaan penyebab> | <yang sudah dicoba> | <yang dibutuhkan>`; jangan mencoba pendekatan ketiga. Selama ada kemajuan, lanjut.',
  '- Penyimpangan (pola GSD): (1) bug/galat logika yang muncul di item ini -> perbaiki sendiri; (2) hal kritis yang hilang di lingkup item (validasi, penanganan galat, cek izin) -> tambahkan; (3) penghalang (import salah, env hilang, konfigurasi build) -> perbaiki, KECUALI pemasangan paket: gagal pasang = jangan ganti dengan paket bernama mirip, laporkan GAGAL; (4) keputusan arsitektur (tabel baru, ganti library, ubah auth, ubah kontrak API) -> berhenti, laporkan `PERLU-KEPUTUSAN: <pilihan>`. Ragu antara 1-3 dan 4 = anggap 4. Masalah yang bukan disebabkan item ini: catat di TEMUAN.md, jangan diperbaiki.',
  '- Batas perbaikan: paling banyak 3 percobaan untuk masalah yang sama; setelah itu berhenti mencoba, catat, dan laporkan.',
  '- Penjaga macet: 5 panggilan baca/cari berturut-turut tanpa menulis kode atau menjalankan perintah = tulis sekarang, atau laporkan MACET. Analisis tanpa tindakan adalah tanda macet.',
  '- Self-check sebelum melapor: pastikan setiap file yang kamu klaim dibuat/diubah memang ada (ls), dan jalankan perintah "Verifikasi otomatis" paket sekali lagi. Tulis `Self-check: LULUS` atau `Self-check: GAGAL (<apa>)`. Jangan melapor selesai bila GAGAL.',
  '- Konteks hampir penuh atau harus berhenti sebelum selesai: jangan memaksa. Akhiri dengan blok `CHECKPOINT: selesai=<bagian yang sudah> | sedang=<yang sedang dikerjakan> | berikut=<langkah berikutnya> | bukti=<file/tes>`; orkestrator memulai agent segar dari situ.',
  '- Gagal: akhiri dengan `GAGAL: <penyebab> | opsi: <1-3 opsi pemulihan>` supaya orkestrator bisa memilih (ulang, agent lain, atau tanya pemilik).',
  '- Temuan di luar item ini (bug kecil, ide, rapikan nanti) jangan dikerjakan dan jangan jadi item: tulis di laporanmu satu baris per temuan dengan awalan `TEMUAN: <temuan> | berat: rendah/sedang/tinggi`. Orkestrator yang menulisnya ke docs/TEMUAN.md (agent paralel tidak menulis berkas bersama).',
  '- Ubah hanya file dalam daftar "File" paket ini (agent lain mungkin sedang mengerjakan file lain secara paralel). Perlu file lain: sebut di laporan, jangan diubah.',
  '- Laporan akhir maks 15 baris: hasil, bukti (perintah yang dijalankan + angka lulus/gagal, atau path), masalah terbuka. Tanpa salinan kode, log panjang, atau ringkasan ulang dokumen.',
].join('\n');
// ---- Profil model (pola model_profile GSD): field `model` item selalu menang; tanpa itu, profil di kit.json menentukan. ----
// seimbang = model bawaan agent (frontmatter). hemat = pekerja ke sonnet, penilai (ui-critic, architect, audit-akhir) tetap opus.
// mutu = pekerja inti (be, fe, ui-designer, qa) ke opus. `profil_model_override` di kit.json: { "<agent>": "opus|sonnet|haiku" }.
const PROFIL = {
  seimbang: {},
  hemat: { 'ui-designer': 'sonnet', be: 'sonnet', fe: 'sonnet', qa: 'sonnet', cyber: 'sonnet', backlog: 'sonnet', 'pemeriksa-backlog': 'sonnet' },
  mutu: { 'ui-designer': 'opus', be: 'opus', fe: 'opus', qa: 'opus' },
};
function effModel(it, cfg) {
  if (it.model) return it.model;
  if (it.type === 'audit-akhir') return 'opus';
  const ov = (cfg.profil_model_override || {})[it.agent]; if (ov) return ov;
  return (PROFIL[cfg.profil_model] || {})[it.agent] || null;
}

// ---- Worktree: folder kerja terpisah per item paralel (pola GSD), di <repo>/.wt/<id> pada branch wt/<id>. ----
const { execFileSync } = require('child_process');
const git = (args, cwd) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
// Folder terdekat yang benar-benar ada (docs/ bisa belum dibuat).
const nearestDir = (d) => { let x = d; while (!fs.existsSync(x) && path.dirname(x) !== x) x = path.dirname(x); return x; };
const repoRoot = () => { try { return git(['rev-parse', '--show-toplevel'], nearestDir(path.dirname(FILE))); } catch { die('bukan repo git (worktree butuh git): ' + nearestDir(path.dirname(FILE))); } };
const wtPath = (root, id) => path.join(root, '.wt', id);
// Proyek bisa berada di subfolder repo (mis. plugins/crew-control di repo ryama-kit): folder kerja agent = worktree + subfolder itu.
const projRel = (root) => { const p = path.relative(root, path.dirname(path.dirname(path.resolve(FILE)))); return p && !p.startsWith('..') ? p : ''; };
const LINKS = '.wt-links.json';
// node_modules dan .env* tidak ikut git: tautkan node_modules (junction di Windows, tanpa hak admin) dan salin .env* dari folder utama.
function scanIgnored(root) {
  const mods = [], envs = [];
  const walk = (dir, depth) => {
    let ents = []; try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const e of ents) {
      if (e.name === '.git' || e.name === '.wt') continue;
      const full = path.join(dir, e.name);
      if (e.isDirectory() && e.name === 'node_modules') { mods.push(path.relative(root, full)); continue; }
      if (e.isFile() && /^\.env(\..+)?$/.test(e.name) && !/example|sample/i.test(e.name)) envs.push(path.relative(root, full));
      if (e.isDirectory() && depth < 3 && !e.name.startsWith('.')) walk(full, depth + 1);
    }
  };
  walk(root, 0); return { mods, envs };
}
// Hapus tautan dulu (hanya tautannya, bukan isi target), baru folder worktree. Tanpa ini penghapusan bisa menembus junction dan menghapus node_modules utama.
function unlinkAll(wt) {
  const f = path.join(wt, LINKS); if (!fs.existsSync(f)) return;
  for (const rel of JSON.parse(fs.readFileSync(f, 'utf8'))) {
    const l = path.join(wt, rel);
    try { const st = fs.lstatSync(l); if (st.isSymbolicLink() || process.platform === 'win32') { try { fs.unlinkSync(l); } catch { fs.rmdirSync(l); } } } catch { /* sudah hilang */ }
  }
  fs.unlinkSync(f);
}
function wtRemove(root, id) {
  const wt = wtPath(root, id);
  if (fs.existsSync(wt)) { unlinkAll(wt); try { git(['worktree', 'remove', '--force', wt], root); } catch (e) { die('gagal menghapus worktree ' + wt + ': ' + e.message); } }
  try { git(['branch', '-D', 'wt/' + id], root); } catch { /* branch tidak ada */ }
}

// Dokumen peta kode (agent pemeta-kode) per agent, pola gsd plan-phase memuat dokumen codebase per jenis pekerjaan.
const PETA = { be: ['ARSITEKTUR', 'KONVENSI', 'INTEGRASI'], fe: ['STRUKTUR', 'KONVENSI'], 'ui-designer': ['STRUKTUR', 'KONVENSI'], qa: ['PENGUJIAN', 'KONVENSI'], cyber: ['MASALAH', 'INTEGRASI'], architect: ['ARSITEKTUR', 'STRUKTUR', 'MASALAH'] };
function packet(db, it) {
  const model = effModel(it, kitConfig());
  const ctx = (it.context || []).join('; ') || '(tidak ada; baca PRD bagian kriteria terkait)';
  const others = readyList(db).filter((x) => x.id !== it.id).map((x) => x.id);
  return [
    `ITEM ${it.id} [${it.type || '-'}] agent=${it.agent || '-'}${model ? ' model=' + model : ''} nilai=${it.value || 'mid'} usaha=${it.size || 'm'}${it.milestone ? ' fase=' + it.milestone : ''}${it.checkpoint ? ' PEMILIK=ya' : ''}`,
    model && !it.checkpoint ? `Orkestrator: panggil agent ini dengan model=${model} (parameter model di tool Agent${it.model ? '' : '; dari profil_model kit.json'}).` : null,
    `Judul: ${it.title}`,
    it.screen ? `Layar: ${it.screen}` : null,
    it.slice ? `Irisan: ${it.slice}` : null,
    `Kriteria PRD: ${(it.criteria || []).join(', ') || '-'}`,
    `Konteks (baca HANYA ini): ${ctx}`,
    (() => { const d = PETA[it.agent]; if (!d) return null; try { const root = git(['rev-parse', '--show-toplevel'], nearestDir(path.dirname(FILE))); const ada = d.filter((n) => fs.existsSync(path.join(root, 'docs', 'peta-kode', n + '.md'))); return ada.length ? `Peta kode (buka bagian yang relevan saja, untuk lokasi file dan pola): ${ada.map((n) => 'docs/peta-kode/' + n + '.md').join(', ')}` : null; } catch { return null; } })(),
    // ui-designer tidak memuat ponytail di frontmatter (mode desain FigCraft tidak boleh "malas"); item build/perbaikan yang menulis kode memuatnya di sini.
    it.agent === 'ui-designer' && /^(ui|frontend|perbaikan)$/i.test(((db.milestones || []).find((m) => m.id === it.milestone) || {}).kind || '') && (it.files || []).some((f) => /\.(tsx?|jsx?|css|vue|svelte|html)$/.test(f)) ? 'Mode kode: sebelum menulis kode panggil skill `ponytail` (lite): perubahan lengkap terkecil, pakai komponen dan pola yang sudah ada, tanpa abstraksi/opsi yang tidak diminta. Mutu visual tetap mengikuti DESIGN.md dan hi-fi.' : null,
    it.files && it.files.length ? `File (hanya ini yang boleh diubah): ${it.files.join(', ')}` : null,
    it.verify ? `Verifikasi otomatis (harus lulus sebelum selesai; jalankan di folder kerja): ${it.verify}` : null,
    (() => { try { const wt = wtPath(git(['rev-parse', '--show-toplevel'], nearestDir(path.dirname(FILE))), it.id); const rel = projRel(git(['rev-parse', '--show-toplevel'], nearestDir(path.dirname(FILE)))); return fs.existsSync(wt) ? `Folder kerja (worktree, wajib): ${rel ? path.join(wt, rel) : wt}${rel ? ' (proyek ada di subfolder repo; path di File relatif ke folder ini)' : ''}. SEMUA baca, tulis, dan perintah (tes, typecheck, build) di folder ini dengan path absolut; jangan menyentuh folder utama proyek. Jangan commit dan jangan menjalankan backlog.js di sini (orkestrator yang mencatat status dan menggabungkan). Jangan npm install paket baru (node_modules tertaut ke folder utama): butuh paket baru = sebut di laporan.` : null; } catch { return null; } })(),
    `Selesai bila: ${it.done || '(lihat kriteria PRD di atas)'}`,
    it.notes ? `Catatan: ${it.notes}` : null,
    it.lastFailure ? `Kegagalan sebelumnya: ${it.lastFailure}` : null,
    it.checkpoint ? null : HEMAT,
    it.checkpoint ? `Tanyakan ke pemilik (AskUserQuestion): ${it.checkpoint}\nSetelah dijawab: node backlog.js decide ${it.id} --answer "<jawaban>"` : `Status item dicatat ORKESTRATOR (start/done/fail). Agent: jangan menjalankan backlog.js dan jangan mengubah docs/backlog.json, docs/BACKLOG.md, docs/SERAH-TERIMA.md (beberapa agent paralel menulis bersamaan = berkas rusak). Akhiri laporan dengan bukti; orkestrator yang menandai selesai.`,
    others.length ? `Siap juga (orkestrator yang mengatur paralel lewat: node backlog.js waves): ${others.join(', ')}` : null
  ].filter(Boolean).join('\n');
}
const find = (db, id) => { const it = db.items.find((x) => x.id === id); if (!it) die('item tidak ada: ' + id); return it; };

switch (cmd) {
  case 'init': {
    if (fs.existsSync(FILE) && !flags.force) die(`${FILE} sudah ada (pakai --force untuk menimpa)`);
    save({ version: 1, project: flags.project || '', items: [] }); console.log('dibuat: ' + FILE); break;
  }
  case 'import': {
    const src = pos[0]; if (!src) die('import <file.json|->');
    const raw = readText(src === '-' ? 0 : src);
    let plan; try { plan = JSON.parse(raw); } catch (e) { die('JSON rencana rusak: ' + e.message); }
    const items = Array.isArray(plan) ? plan : plan.items; if (!Array.isArray(items)) die('rencana harus array item atau {items:[...]}');
    const db = fs.existsSync(FILE) ? load() : { version: 1, project: plan.project || '', items: [] };
    // Rem melar: item yang masuk setelah backlog berisi otomatis bertanda "ditambah" bila asalnya tidak disebut.
    const defaultOrigin = db.items.length ? 'ditambah' : 'asli';
    if (plan.project && !db.project) db.project = plan.project;
    if (Array.isArray(plan.milestones)) { db.milestones = db.milestones || []; for (const m of plan.milestones) { const o = db.milestones.find((x) => x.id === m.id); if (o) Object.assign(o, m); else db.milestones.push(m); } }
    const m = byId(db); let added = 0, updated = 0, kept = 0;
    for (const n of items) {
      const it = { status: 'todo', needs: [], criteria: [], context: [], ...n }; it.needs = list(it.needs); it.criteria = list(it.criteria); it.context = list(it.context); it.files = list(it.files);
      if (!it.files.length) delete it.files;
      if (!m[it.id] && !it.origin) it.origin = defaultOrigin;
      if (it.origin === 'perbaikan' && !it.fixOf) die(`${it.id}: origin perbaikan wajib fixOf (item asal)`);
      const old = m[it.id];
      if (!old) { it.status = 'todo'; db.items.push(it); added++; }
      else if (old.status === 'todo') { Object.assign(old, { ...it, status: 'todo', attempts: old.attempts }); updated++; }
      else kept++;
    }
    if (flags['replace-todo']) { const keep = new Set(items.map((x) => x.id)); db.items = db.items.filter((x) => x.status !== 'todo' || keep.has(x.id)); }
    save(db); console.log(`import: ${added} baru, ${updated} diperbarui, ${kept} dipertahankan (sudah berjalan/selesai)`); break;
  }
  case 'add': {
    const db = load(); if (!flags.id || !flags.title) die('add --id <id> --title "<judul>" [--type --agent --needs a,b --criteria AC1 --context path --files src/a,src/b --verify "<perintah < 60 dtk>" --value --size --done --checkpoint --slice --model --park --milestone <id> --origin asli|perbaikan|ditambah --fix-of <id> --disetujui-pemilik]');
    if (db.items.some((x) => x.id === flags.id)) die('id sudah ada: ' + flags.id);
    const origin = typeof flags.origin === 'string' ? flags.origin : db.items.length ? 'ditambah' : 'asli';
    if (origin === 'perbaikan' && typeof flags['fix-of'] !== 'string') die('origin perbaikan wajib --fix-of <id item asal> (rem rantai perbaikan)');
    if (db.items.length && VERIFY.has(flags.type) && origin !== 'asli' && !flags['disetujui-pemilik'] && !flags.park)
      die(`item verifikasi (${flags.type}) baru di tengah jalan butuh persetujuan pemilik: tambah --disetujui-pemilik setelah pemilik setuju, atau --park (rem melar D)`);
    db.items.push({ id: flags.id, title: flags.title, type: flags.type, agent: flags.agent, status: flags.park ? 'parked' : 'todo', needs: list(flags.needs), criteria: list(flags.criteria), context: list(flags.context), value: flags.value || 'mid', size: flags.size || 'm', done: flags.done, screen: flags.screen, slice: flags.slice, model: typeof flags.model === 'string' ? flags.model : undefined, checkpoint: flags.checkpoint, notes: flags.notes, milestone: msFlag(), origin, files: list(flags.files).length ? list(flags.files) : undefined, fixOf: typeof flags['fix-of'] === 'string' ? flags['fix-of'] : undefined, verify: typeof flags.verify === 'string' ? flags.verify : undefined });
    save(db); console.log('ditambah: ' + flags.id); break;
  }
  case 'list': { const db = load(); const rd = new Set(readyList(db).map((i) => i.id)); for (const i of db.items) { if (flags.status && i.status !== flags.status) continue; console.log(`${i.id}\t${i.status}${rd.has(i.id) ? '*siap' : ''}\t${i.type || '-'}\t${i.title}\tneeds:${(i.needs || []).join(',') || '-'}`); } break; }
  case 'ready': { const db = load(); const r = readyList(db, msFlag()); if (flags.json) console.log(JSON.stringify(r, null, 2)); else console.log(r.map((i) => `${i.id}\t${i.type || '-'}\t${i.agent || '-'}${i.model ? '/' + i.model : ''}\t${i.title}`).join('\n') || '(tidak ada item siap)'); break; }
  case 'next': {
    const db = load(); const r = readyList(db, msFlag());
    if (!r.length) { const run = db.items.filter((i) => i.status === 'running'), fl = db.items.filter((i) => i.status === 'failed'), wt = db.items.filter((i) => i.status === 'todo');
      console.log(`TIDAK ADA ITEM SIAP. berjalan:${run.length} gagal:${fl.length} menunggu:${wt.length} ${wt.length || fl.length ? '(cek: node backlog.js md; item gagal perlu keputusan pemilik)' : '(backlog selesai)'}`); process.exit(2); }
    if (flags.json) console.log(JSON.stringify(r[0], null, 2)); else console.log(packet(db, r[0])); break;
  }
  case 'start': { const db = load(), it = find(db, pos[0]); if (!isReady(db, it) && it.status !== 'running') die(`${it.id} belum siap (status ${it.status}, menunggu: ${(it.needs || []).filter((n) => byId(db)[n].status !== 'done').join(', ') || '-'})`); it.status = 'running'; it.attempts = (it.attempts || 0) + 1; it.startedAt = new Date().toISOString(); save(db); console.log('berjalan: ' + it.id); break; }
  case 'done': {
    const db = load(), it = find(db, pos[0]);
    if (!flags.evidence || flags.evidence === true) die('done wajib --evidence "<path screenshot, hasil tes, atau angka audit>". Tanpa bukti tidak boleh selesai.');
    if (it.status !== 'running' && it.status !== 'todo') die(`${it.id} berstatus ${it.status}`);
    it.status = 'done'; it.evidence = String(flags.evidence); it.finishedAt = new Date().toISOString(); save(db);
    const nxt = readyList(db).map((i) => i.id); console.log(`selesai: ${it.id}. Siap berikutnya: ${nxt.join(', ') || '(tidak ada)'}`); break;
  }
  case 'fail': {
    const db = load(), it = find(db, pos[0]); it.lastFailure = String(flags.reason || 'tanpa alasan');
    it.status = (it.attempts || 0) >= 2 ? 'failed' : 'todo'; save(db);
    console.log(it.status === 'failed' ? `gagal dua kali: ${it.id} butuh keputusan pemilik` : `dikembalikan ke antrean: ${it.id} (percobaan ${it.attempts || 0}/2)`); break;
  }
  case 'decide': { const db = load(), it = find(db, pos[0]); if (!it.checkpoint) die(it.id + ' bukan item keputusan'); if (!flags.answer || flags.answer === true) die('decide --answer "<jawaban pemilik>"'); it.status = 'done'; it.evidence = 'Keputusan pemilik: ' + flags.answer; it.finishedAt = new Date().toISOString(); save(db); console.log('diputuskan: ' + it.id); break; }
  case 'set': {
    const db = load(); const ids = list(pos[0]); if (!ids.length || (!flags.model && !flags.size)) die('set <id[,id2]> --model opus|sonnet|haiku|bawaan [--size s|m|l]');
    for (const id of ids) { const it = find(db, id); if (it.status !== 'todo' && it.status !== 'parked') die(`${id} berstatus ${it.status}; hanya item yang belum jalan yang bisa diubah`);
      if (flags.model) { if (flags.model === 'bawaan') delete it.model; else it.model = String(flags.model); } if (flags.size) it.size = String(flags.size); }
    save(db); console.log(`diubah: ${ids.join(', ')}`); break;
  }
  case 'retry': { const db = load(), it = find(db, pos[0]); it.status = 'todo'; it.attempts = 0; save(db); console.log('diulang: ' + it.id); break; }
  case 'unpark': { const db = load(), it = find(db, pos[0]); if (it.status !== 'parked') die(it.id + ' tidak sedang diparkir'); it.status = 'todo'; save(db); console.log('dikeluarkan dari parkiran: ' + it.id); break; }
  case 'reject': { const db = load(), it = find(db, pos[0]); it.status = 'rejected'; it.reason = String(flags.reason || ''); save(db); console.log('ditolak: ' + it.id); break; }
  case 'waves': {
    // Gelombang (pola GSD): item yang semua needs-nya selesai atau ada di gelombang lebih awal masuk gelombang berikutnya.
    // Dalam satu gelombang, item paralel hanya bila daftar File-nya tidak tumpang tindih, maks paralel.maks_agent sekaligus.
    // Item verifikasi, keputusan pemilik, dan item tanpa daftar File berjalan sendiri (kelompok tunggal).
    const db = load(), cfg = kitConfig(), ms = msFlag(), msL = msList(), m = byId(db);
    const maks = cfg.paralel && cfg.paralel.aktif === false ? 1 : Math.max(1, Number((cfg.paralel || {}).maks_agent) || 3);
    const open = db.items.filter((i) => ['todo', 'running', 'failed'].includes(i.status) && inMs(i, msL));
    const lvl = {}; const openIds = new Set(open.map((i) => i.id));
    const level = (it, seen = new Set()) => {
      if (lvl[it.id]) return lvl[it.id]; if (seen.has(it.id)) return 1; seen.add(it.id);
      let l = 1; for (const n of it.needs || []) { const d = m[n]; if (d && openIds.has(n)) l = Math.max(l, level(d, seen) + 1); else if (d && !openIds.has(n) && d.status !== 'done') l = Math.max(l, 1); }
      return (lvl[it.id] = l);
    };
    open.forEach((i) => level(i));
    const blocked = (i) => (i.needs || []).some((n) => m[n] && !openIds.has(n) && m[n].status !== 'done');
    const norm = (f) => String(f).replace(/\\/g, '/').replace(/\/+$/, '') + '/';
    const overlap = (a, b) => (a.files || []).some((x) => (b.files || []).some((y) => norm(x).startsWith(norm(y)) || norm(y).startsWith(norm(x))));
    // Verifikasi baca-saja (review kode, keamanan, kritik UI, audit) tidak mengubah kode dan tidak memakai port: boleh satu gelombang bersama.
    // qa/e2e tetap sendiri (server, port, database tes).
    const readOnly = (i) => !i.checkpoint && (['review', 'review-kode', 'sec', 'audit-akhir'].includes(i.type) || ['ui-critic', 'cyber'].includes(i.agent)) && !/e2e|playwright/i.test(`${i.done || ''}`);
    const solo = (i) => (VERIFY.has(i.type) && !readOnly(i)) || i.checkpoint || !(i.files && i.files.length) || /e2e|playwright/i.test(`${i.done || ''} ${(i.context || []).join(' ')}`);
    const waves = [];
    const levels = [...new Set(Object.values(lvl))].sort((a, b) => a - b);
    for (const L of levels) {
      const items = open.filter((i) => lvl[i.id] === L).sort(sorter(db));
      const groups = [];
      for (const it of items) {
        if (readOnly(it)) { const g = groups.find((gr) => gr.length < maks && readOnly(gr[0])); if (g) g.push(it); else groups.push([it]); continue; }
        if (solo(it)) { groups.push([it]); continue; }
        const g = groups.find((gr) => gr.length < maks && !solo(gr[0]) && !readOnly(gr[0]) && gr.every((x) => !overlap(x, it)));
        if (g) g.push(it); else groups.push([it]);
      }
      groups.forEach((g) => waves.push({ level: L, items: g.map((i) => ({ id: i.id, agent: i.agent, model: effModel(i, cfg), files: i.files || [], blocked: blocked(i) })) }));
    }
    if (flags.json) { console.log(JSON.stringify({ maks_agent: maks, waves }, null, 2)); break; }
    if (!waves.length) { console.log('(tidak ada item terbuka' + (ms ? ' di milestone ' + ms : '') + ')'); break; }
    waves.forEach((w, k) => console.log(`Gelombang ${k + 1} (tingkat ${w.level}${w.items.length > 1 ? ', paralel ' + w.items.length : ''}): ${w.items.map((x) => x.id + (x.blocked ? ' [tertahan]' : '')).join(', ')}`));
    const noFiles = open.filter((i) => !VERIFY.has(i.type) && !readOnly(i) && !i.checkpoint && !(i.files && i.files.length));
    if (noFiles.length) console.log(`catatan: ${noFiles.length} item tanpa daftar File berjalan sendiri (isi files agar bisa paralel): ${noFiles.map((i) => i.id).join(', ')}`);
    break;
  }
  case 'melar': {
    // Rem melar C: item tambahan (ditambah/perbaikan, tidak termasuk ditolak/diparkir) dibanding item asli per milestone.
    const db = load(), cfg = kitConfig(), batas = Number((cfg.rem_melar || {}).batas_tambahan_persen) || 20, msL = msList();
    const live = (i) => i.status !== 'rejected' && i.status !== 'parked';
    const groups = msL ? msL : [...new Set(db.items.filter(live).map((i) => i.milestone || '(tanpa milestone)'))];
    let over = false;
    for (const g of groups) {
      const xs = db.items.filter((i) => live(i) && (i.milestone || '(tanpa milestone)') === g);
      // Fase Perbaikan memang berisi item perbaikan temuan Pengujian: perbaikan tingkat pertama dihitung asli fase itu;
      // yang melar hanya rantai perbaikan (perbaikan dari item perbaikan) dan item ditambah.
      const fasePerbaikan = /perbaikan/i.test(g), byId = new Map(db.items.map((i) => [i.id, i]));
      const isAsli = (i) => !i.origin || i.origin === 'asli' || (fasePerbaikan && i.origin === 'perbaikan' && (byId.get(i.fixOf) || {}).origin !== 'perbaikan');
      const asli = xs.filter(isAsli).length, tambah = xs.length - asli;
      const pct = asli ? Math.round((tambah / asli) * 100) : tambah ? 100 : 0, lewat = pct > batas;
      if (lewat && xs.some((i) => i.status !== 'done')) over = true;
      console.log(`${g}: asli ${asli}, tambahan ${tambah} (${pct}%) batas ${batas}%${lewat ? ' -> MELAR' : ''}`);
    }
    if (over) { console.log('MELAR: hentikan run dan tanyakan pemilik (lanjut / potong / geser ke fase berikutnya).'); process.exit(3); }
    break;
  }
  case 'packet': { const db = load(); for (const id of list(pos[0])) { console.log(packet(db, find(db, id))); console.log('\n-----\n'); } break; }
  case 'worktree': {
    const sub = pos[0], id = pos[1], root = repoRoot();
    if (sub === 'daftar') { console.log(git(['worktree', 'list'], root)); break; }
    if (!id) die('worktree buat|gabung|hapus <id> | worktree daftar');
    if (sub === 'buat') {
      const wt = wtPath(root, id);
      if (fs.existsSync(wt)) { console.log(wt); break; }
      // Basis = HEAD: perubahan yang belum di-commit di folder utama tidak terlihat oleh agent. Orkestrator commit per gelombang sebelum membuat worktree.
      const rel0 = projRel(root); const dirty = git(['status', '--porcelain', '--', rel0 || '.'], root).split('\n').filter((l) => l && !/\s\.wt\//.test(l) && !/\.wt\/$/.test(l));
      if (dirty.length && !flags.paksa) die(`folder utama punya ${dirty.length} perubahan belum di-commit; commit dulu (gelombang sebelumnya) agar agent melihatnya, atau --paksa`);
      // .wt/ diabaikan lewat .git/info/exclude (lokal, tidak mengubah .gitignore proyek sehingga folder utama tetap bersih).
      let ex = git(['rev-parse', '--git-path', 'info/exclude'], root); if (!path.isAbsolute(ex)) ex = path.join(root, ex);
      const cur = fs.existsSync(ex) ? fs.readFileSync(ex, 'utf8') : '';
      if (!/^\/?\.wt\/?$/m.test(cur)) { fs.mkdirSync(path.dirname(ex), { recursive: true }); fs.writeFileSync(ex, cur + (cur && !cur.endsWith('\n') ? '\n' : '') + '.wt/\n'); }
      fs.mkdirSync(path.join(root, '.wt'), { recursive: true });
      try { git(['branch', '-D', 'wt/' + id], root); } catch { /* belum ada */ }
      git(['worktree', 'add', '-b', 'wt/' + id, wt, 'HEAD'], root);
      const { mods, envs } = scanIgnored(root), links = [];
      for (const rel of mods) { const l = path.join(wt, rel); if (fs.existsSync(l)) continue; fs.mkdirSync(path.dirname(l), { recursive: true }); fs.symlinkSync(path.join(root, rel), l, process.platform === 'win32' ? 'junction' : 'dir'); links.push(rel); }
      for (const rel of envs) { const t = path.join(wt, rel); if (!fs.existsSync(t)) { fs.mkdirSync(path.dirname(t), { recursive: true }); fs.copyFileSync(path.join(root, rel), t); } }
      fs.writeFileSync(path.join(wt, LINKS), JSON.stringify(links));
      console.log(wt); break;
    }
    if (sub === 'gabung') {
      const wt = wtPath(root, id); if (!fs.existsSync(wt)) die('worktree tidak ada: ' + wt);
      unlinkAll(wt);
      git(['add', '-A'], wt);
      const changed = git(['status', '--porcelain'], wt);
      if (changed) git(['commit', '-q', '-m', `${id}: hasil agent (worktree)`], wt);
      const ahead = git(['rev-list', '--count', 'HEAD..wt/' + id], root);
      if (ahead === '0') { wtRemove(root, id); console.log(`tanpa perubahan: ${id} (worktree dihapus)`); break; }
      try { git(['merge', '--no-ff', '-q', '-m', `gabung ${id}`, 'wt/' + id], root); }
      catch (e) { try { git(['merge', '--abort'], root); } catch { /* tidak sedang merge */ } console.log(`KONFLIK: ${id} tidak bisa digabung otomatis; worktree dibiarkan di ${wt}. Gagalkan item dan jalankan ulang tanpa paralel.`); process.exit(4); }
      wtRemove(root, id); console.log(`digabung: ${id} (${ahead} commit)`); break;
    }
    if (sub === 'hapus') { wtRemove(root, id); console.log('dihapus: ' + id); break; }
    die('worktree buat|gabung|hapus <id> | worktree daftar');
  }
  case 'gelombang': {
    // Satu gelombang dalam DUA panggilan orkestrator (bukan ~10): `buka` = pilih gelombang, start, worktree, paket;
    // `tutup` = gabung, done/fail, TEMUAN, gerbang, md, melar, satu commit. Tiap panggilan orkestrator membaca ulang
    // seluruh konteksnya, jadi langkah yang digabung = token orkestrator yang dihemat (crew-control Fase 3: orkestrator 38%).
    const { spawnSync } = require('child_process');
    const self = (args) => { const r = spawnSync(process.execPath, [process.argv[1], ...args, '--file', FILE], { encoding: 'utf8' }); return { code: r.status, out: (r.stdout || '') + (r.stderr || '') }; };
    const sub = pos[0], cfg = kitConfig(), root = (() => { try { return git(['rev-parse', '--show-toplevel'], nearestDir(path.dirname(FILE))); } catch { return null; } })();
    const rel = root ? projRel(root) : '';
    const STATUS_FILES = ['backlog.json', 'BACKLOG.md', 'TEMUAN.md', 'SERAH-TERIMA.md', 'LAPORAN-RUN.md'].map((f) => path.join(path.dirname(FILE), f));
    const toRoot = (f) => path.relative(root, path.isAbsolute(f) ? f : path.join(root, rel, f)).replace(/\\/g, '/');
    if (sub === 'buka') {
      const msArg = msFlag() ? ['--milestone', msFlag()] : [];
      const w = self(['waves', ...msArg, '--json']); if (w.code) die(w.out);
      const wave = (JSON.parse(w.out).waves || []).find((x) => x.items.every((i) => !i.blocked));
      if (!wave) { console.log('FASE SELESAI: tidak ada gelombang siap' + (msFlag() ? ' di ' + msFlag() : '') + '. Lanjut ke Akhir fase.'); break; }
      const ids = wave.items.map((i) => i.id), db = load(), its = ids.map((id) => find(db, id));
      const kerja = its.filter((i) => !i.checkpoint);
      for (const it of kerja) { const r = self(['start', it.id]); if (r.code) die(r.out); }
      let pakaiWt = false, alasan = '';
      if (flags.crew) alasan = 'mode --crew';
      else if (!(cfg.paralel && cfg.paralel.worktree)) alasan = 'paralel.worktree mati';
      else if (kerja.length < 2) alasan = 'gelombang satu item';
      else if (!root) alasan = 'bukan repo git';
      else {
        // Berkas status orkestrator sendiri di-commit otomatis supaya worktree (basis HEAD) melihat hasil gelombang sebelumnya.
        const st = STATUS_FILES.filter((f) => fs.existsSync(f)).map(toRoot);
        try { git(['add', '--', ...st], root); if (git(['diff', '--cached', '--name-only'], root)) git(['commit', '-q', '-m', 'status backlog sebelum gelombang'], root); } catch { /* tidak ada perubahan */ }
        const dirty = git(['status', '--porcelain', '--', rel || '.'], root).split('\n').filter((l) => l && !/\.wt\//.test(l));
        if (dirty.length) alasan = `${dirty.length} berkas lain belum di-commit (${dirty.slice(0, 3).map((l) => l.slice(3)).join(', ')}${dirty.length > 3 ? ', ...' : ''}); sebut ke pemilik`;
        else pakaiWt = true;
      }
      if (pakaiWt) for (const it of kerja) { const r = self(['worktree', 'buat', it.id]); if (r.code) die(r.out); }
      console.log(`GELOMBANG ${ids.join(',')} | paralel ${kerja.length} | worktree ${pakaiWt ? 'ya' : 'tidak (' + alasan + ')'}`);
      // Paket ditulis ke berkas, bukan dicetak: isi paket (~5 KB per item) cukup masuk konteks agent, tidak dua kali ke konteks
      // orkestrator (dicetak + dikirim ulang). crew-control 28 Nov: orkestrator penuh tiap 1-3 gelombang.
      const pdir = path.join(root || path.dirname(path.dirname(FILE)), '.wt', 'paket');
      fs.mkdirSync(pdir, { recursive: true });
      if (root) { let ex = git(['rev-parse', '--git-path', 'info/exclude'], root); if (!path.isAbsolute(ex)) ex = path.join(root, ex); const cur = fs.existsSync(ex) ? fs.readFileSync(ex, 'utf8') : ''; if (!/^\/?\.wt\/?$/m.test(cur)) { fs.mkdirSync(path.dirname(ex), { recursive: true }); fs.writeFileSync(ex, cur + (cur && !cur.endsWith('\n') ? '\n' : '') + '.wt/\n'); } }
      const dbp = load();
      console.log('Panggil SEMUA agent di bawah dalam SATU pesan (paralel). Prompt tiap agent persis 2 baris:');
      console.log('  ITEM <id>\n  Baca seluruh paket kerjamu di <paket> sebelum apa pun, lalu kerjakan sesuai isinya.');
      console.log('Jangan membaca berkas paket sendiri. Setelah semua kembali: gelombang tutup.\n');
      for (const id of ids) {
        const it = find(dbp, id), f = path.join(pdir, id + '.md');
        fs.writeFileSync(f, packet(dbp, it) + '\n');
        const model = effModel(it, cfg);
        console.log(`ITEM ${id} | agent=${it.agent || '-'}${model ? ' | model=' + model : ''}${it.checkpoint ? ' | PEMILIK' : ''} | paket=${f}`);
      }
      break;
    }
    if (sub === 'tutup') {
      // Masukan JSON (berkas atau stdin "-"): [{"id":"..","hasil":"selesai"|"gagal","bukti":"..","alasan":"..","temuan":["teks | berat"]}]
      const src = pos[1]; if (!src) die('gelombang tutup <berkas.json|-> [--gerbang "<perintah cek>"] [--tanpa-commit]');
      let hasil; try { hasil = JSON.parse(src === '-' ? fs.readFileSync(0, 'utf8') : readText(src)); } catch (e) { die('JSON hasil tidak valid: ' + e.message); }
      if (!Array.isArray(hasil) || !hasil.length) die('JSON hasil harus array berisi minimal satu item');
      const out = [], konflik = []; let code = 0;
      for (const h of hasil) {
        if (root && fs.existsSync(wtPath(root, h.id))) {
          if (h.hasil === 'selesai') { const r = self(['worktree', 'gabung', h.id]); out.push(r.out.trim()); if (r.code === 4) { konflik.push(h.id); h.hasil = 'gagal'; h.alasan = 'konflik gabung; ulang tanpa paralel'; code = 4; } }
          else { self(['worktree', 'hapus', h.id]); out.push('worktree dibuang: ' + h.id); }
        }
      }
      for (const h of hasil) { if (h.hasil === 'verify-gagal') continue; try { fs.unlinkSync(path.join(root || path.dirname(path.dirname(FILE)), '.wt', 'paket', h.id + '.md')); } catch { /* tidak ada */ } }
      const db = load(), today = new Date().toISOString().slice(0, 10), temuan = [];
      // verify item dijalankan di sini (folder utama, setelah gabung), bukan satu panggilan orkestrator per item.
      const projDir = path.dirname(path.dirname(FILE));
      for (const h of hasil) {
        const it = find(db, h.id);
        if (h.hasil !== 'selesai' || !it.verify || flags['tanpa-verify']) continue;
        const v = spawnSync(it.verify, { shell: true, cwd: projDir, encoding: 'utf8', timeout: 180000 });
        if (v.status !== 0) { h.hasil = 'verify-gagal'; code = code || 6; out.push(`VERIFY GAGAL ${h.id} (${it.verify}):\n` + ((v.stdout || '') + (v.stderr || '')).trim().split('\n').slice(-12).join('\n')); }
        else out.push(`verify lulus: ${h.id}`);
      }
      for (const h of hasil) {
        const it = find(db, h.id);
        if (h.hasil === 'verify-gagal') { it.lastFailure = 'verify gagal setelah gabung'; out.push(`tetap berjalan: ${h.id} (kirim balik ke agent yang sama sekali dengan output di atas, lalu tutup lagi)`); for (const t of h.temuan || []) temuan.push(`${today} | ${h.id} | ${String(t).replace(/\n/g, ' ')}`); continue; }
        if (h.hasil === 'selesai') { if (!h.bukti) die(`${h.id}: "bukti" wajib untuk hasil selesai`); it.status = 'done'; it.evidence = String(h.bukti); it.finishedAt = new Date().toISOString(); out.push('selesai: ' + h.id); }
        else { it.lastFailure = String(h.alasan || 'tanpa alasan'); it.status = (it.attempts || 0) >= 2 ? 'failed' : 'todo'; out.push(`${it.status === 'failed' ? 'GAGAL dua kali (keputusan pemilik)' : 'kembali ke antrean'}: ${h.id}`); }
        for (const t of h.temuan || []) temuan.push(`${today} | ${h.id} | ${String(t).replace(/\n/g, ' ')}`);
      }
      save(db);
      if (temuan.length) { const tf = path.join(path.dirname(FILE), 'TEMUAN.md'); const cur = fs.existsSync(tf) ? fs.readFileSync(tf, 'utf8') : '# Temuan\n\n'; fs.writeFileSync(tf, cur + (cur.endsWith('\n') ? '' : '\n') + temuan.map((l) => '- ' + l).join('\n') + '\n'); out.push(`temuan ditulis: ${temuan.length}`); }
      let gerbang = 'tidak dijalankan';
      if (typeof flags.gerbang === 'string') {
        const g = spawnSync(flags.gerbang, { shell: true, cwd: path.dirname(path.dirname(FILE)), encoding: 'utf8', timeout: Number(flags['gerbang-timeout'] || 600) * 1000 });
        const ok = g.status === 0; gerbang = ok ? 'lulus' : (g.error && g.error.code === 'ETIMEDOUT' ? 'TIMEOUT (dianggap gagal)' : 'GAGAL');
        if (!ok) { code = code || 5; out.push('gerbang setelah gabung ' + gerbang + ':\n' + ((g.stdout || '') + (g.stderr || '')).trim().split('\n').slice(-15).join('\n')); }
      }
      const msIds = [...new Set(hasil.map((h) => find(db, h.id).milestone).filter(Boolean))];
      const m = self(['melar', ...(msIds.length ? ['--milestone', msIds.join(',')] : [])]); if (m.code === 3) { code = code || 3; out.push(m.out.trim()); }
      if (!flags['tanpa-commit'] && root) {
        const files = hasil.filter((h) => h.hasil === 'selesai' && !fs.existsSync(wtPath(root, h.id))).flatMap((h) => find(db, h.id).files || []).map(toRoot);
        const bukti = path.join(path.dirname(FILE), 'bukti');
        const paths = [...STATUS_FILES.filter((f) => fs.existsSync(f)), ...(fs.existsSync(bukti) ? [bukti] : [])].map(toRoot).concat(files.filter((f) => fs.existsSync(path.join(root, f))));
        try { git(['add', '--', ...paths], root); } catch (e) { out.push('peringatan staging: ' + e.message.split('\n')[0]); }
        let lain = []; try { lain = git(['status', '--porcelain', '--', rel || '.'], root).split('\n').filter((l) => l && !l.startsWith('M ') && !l.startsWith('A ') && !/\.wt\//.test(l)); } catch { /* */ }
        try { if (git(['diff', '--cached', '--name-only'], root)) { git(['commit', '-q', '-m', `${msIds.join(',') || 'gelombang'}: ${hasil.map((h) => h.id).join(', ')} (gerbang ${gerbang})`], root); out.push('commit: ' + git(['rev-parse', '--short', 'HEAD'], root)); } else out.push('commit: tidak ada perubahan'); }
        catch (e) { out.push('COMMIT GAGAL: ' + e.message.split('\n')[0] + ' (jangan hapus .git/index.lock otomatis; sebut ke pemilik)'); }
        if (lain.length) out.push(`berkas lain tidak ikut commit (${lain.length}): ${lain.slice(0, 5).map((l) => l.slice(3)).join(', ')}`);
      }
      out.push(`gerbang: ${gerbang}${konflik.length ? ' | konflik: ' + konflik.join(',') : ''}`);
      const nx = self(['waves', ...(msFlag() ? ['--milestone', msFlag()] : []), '--json']);
      try { const wv = (JSON.parse(nx.out).waves || []).find((x) => x.items.every((i) => !i.blocked)); out.push(wv ? `berikutnya: gelombang ${wv.items.map((i) => i.id).join(',')}` : 'berikutnya: fase selesai'); } catch { /* */ }
      console.log(out.join('\n')); process.exit(code);
    }
    die('gelombang buka [--milestone a,b] [--crew] | gelombang tutup <hasil.json|-> [--milestone a,b] [--gerbang "<cmd>"] [--tanpa-commit] [--tanpa-verify]  (keluar: 3 melar, 4 konflik, 5 gerbang gagal, 6 verify gagal)');
  }
  case 'fase': {
    // Urutan fase (milestone) dan status tiap fase; dipakai `run --semua` untuk pindah ke fase berikutnya.
    const db = load(); const ms = db.milestones || [];
    const rows = ms.map((m) => { const xs = db.items.filter((i) => i.milestone === m.id && i.status !== 'rejected' && i.status !== 'parked'); const open = xs.filter((i) => i.status !== 'done');
      return { id: m.id, name: m.name, kind: m.kind, total: xs.length, terbuka: open.length, gagal: open.filter((i) => i.status === 'failed').length }; });
    // Backend dan UI (fase berurutan dalam rencana) berjalan bersamaan: fase berikutnya = rangkaian fase terbuka berjenis Backend/UI yang bersebelahan.
    const firstOpen = rows.findIndex((r) => r.terbuka > 0);
    let nextIds = firstOpen < 0 ? [] : [rows[firstOpen].id];
    const BU = /^(backend|ui)$/i;
    if (firstOpen >= 0 && BU.test(rows[firstOpen].kind || '')) for (let k = firstOpen + 1; k < rows.length && BU.test(rows[k].kind || '') && rows[k].kind.toLowerCase() !== rows[firstOpen].kind.toLowerCase(); k++) { if (rows[k].terbuka > 0) nextIds.push(rows[k].id); }
    const next = firstOpen >= 0 ? rows[firstOpen] : null;
    if (flags.json) { console.log(JSON.stringify({ fase: rows, berikutnya: nextIds.length ? nextIds.join(',') : null }, null, 2)); break; }
    rows.forEach((r) => console.log(`${r.id}\t${r.kind}\t${r.total - r.terbuka}/${r.total} selesai${r.gagal ? ', gagal ' + r.gagal : ''}`));
    console.log(next ? `berikutnya: ${nextIds.join(',')}${nextIds.length > 1 ? ' (bersamaan: --milestone ' + nextIds.join(',') + ')' : ''}` : 'semua fase selesai'); break;
  }
  case 'laporan': {
    // Metrik run dengan format STATE.md GSD (Velocity + By Phase: Plans | Total | Avg/Plan), ditambah kolom yang GSD tidak catat
    // (paralel efektif, tambahan, ulang) supaya angka ryama-kit bisa dibandingkan langsung dengan proyek GSD.
    const db = load(), ms = db.milestones || [], msL = msList();
    const T = (s) => (s ? Date.parse(s) : NaN);
    const its = db.items.filter((i) => inMs(i, msL) && i.status === 'done' && !isNaN(T(i.startedAt)) && !isNaN(T(i.finishedAt)));
    const union = (xs) => { const iv = xs.map((i) => [T(i.startedAt), T(i.finishedAt)]).sort((a, b) => a[0] - b[0]); let tot = 0, s = null, e = null;
      for (const [a, b] of iv) { if (s === null || a > e) { if (s !== null) tot += e - s; s = a; e = b; } else e = Math.max(e, b); } if (s !== null) tot += e - s; return tot; };
    const sum = (xs) => xs.reduce((n, i) => n + (T(i.finishedAt) - T(i.startedAt)), 0);
    const maxPar = (xs) => { const ev = []; xs.forEach((i) => { ev.push([T(i.startedAt), 1]); ev.push([T(i.finishedAt), -1]); }); ev.sort((a, b) => a[0] - b[0] || a[1] - b[1]); let c = 0, m = 0; ev.forEach(([, d]) => { c += d; m = Math.max(m, c); }); return m; };
    const mnt = (ms_) => Math.round(ms_ / 60000);
    const jam = (ms_) => (ms_ / 3600000).toFixed(1) + ' jam';
    const span = (xs) => (xs.length ? Math.max(...xs.map((i) => T(i.finishedAt))) - Math.min(...xs.map((i) => T(i.startedAt))) : 0);
    const rows = (ms.length ? ms : [{ id: undefined, name: '(tanpa milestone)' }]).filter((m) => !msL || msL.includes(m.id)).map((m) => {
      const all = db.items.filter((i) => (m.id ? i.milestone === m.id : !i.milestone) && i.status !== 'rejected');
      const xs = its.filter((i) => (m.id ? i.milestone === m.id : !i.milestone));
      const add = all.filter((i) => i.origin && i.origin !== 'asli' && !(/perbaikan/i.test(m.kind || m.name || '') && i.origin === 'perbaikan')).length;
      return { fase: m.id || '-', jenis: m.kind || '-', item: xs.length, total: union(xs), rata: xs.length ? sum(xs) / xs.length : 0, rentang: span(xs), par: union(xs) ? sum(xs) / union(xs) : 0, maks: maxPar(xs), tambahan: add, ulang: all.filter((i) => (i.attempts || 1) > 1).length, parkir: all.filter((i) => i.status === 'parked').length };
    }).filter((r) => r.item || r.tambahan || r.parkir);
    const tot = union(its), agen = sum(its), allLive = db.items.filter((i) => inMs(i, msL) && i.status !== 'rejected');
    const depth = (() => { const b = byId(db); const d = (i, n = 1) => { const p = b[i.fixOf]; return p && p.fixOf ? d(p, n + 1) : n; }; return Math.max(0, ...allLive.filter((i) => i.fixOf).map((i) => d(i))); })();
    if (flags.json) {
      const bf = allLive.filter((i) => ['be', 'fe'].includes(i.agent));
      console.log(JSON.stringify({
        velocity: { item: its.length, rata: its.length ? agen / its.length : 0, total: tot, rentang: span(its), paralel: tot ? agen / tot : 0, maks: maxPar(its), waktuAgent: agen },
        fase: rows,
        mutu: { originTerisi: allLive.filter((i) => i.origin).length, itemAktif: allLive.length, beFeDenganVerify: bf.filter((i) => i.verify).length, beFe: bf.length, denganFiles: allLive.filter((i) => (i.files || []).length).length,
          diulang: allLive.filter((i) => (i.attempts || 1) > 1).length, gagalTerbuka: allLive.filter((i) => i.status === 'failed').length, diparkir: allLive.filter((i) => i.status === 'parked').length,
          ditolak: db.items.filter((i) => inMs(i, msL) && i.status === 'rejected').length, rantaiPerbaikan: depth },
      }, null, 2)); break;
    }
    const out = [];
    out.push('## Performance Metrics (format STATE.md GSD)', '', '**Velocity:**',
      `- Total item selesai (GSD: plans completed): ${its.length}`,
      `- Rata-rata durasi per item (GSD: average duration): ${its.length ? mnt(agen / its.length) : '-'} menit`,
      `- Total waktu eksekusi (GSD: total execution time, jam aktif): ${jam(tot)}`,
      `- Rentang mulai-selesai build: ${jam(span(its))}`,
      `- Jumlah waktu agent: ${jam(agen)}; paralel efektif ${tot ? (agen / tot).toFixed(2) : '-'}x, maks ${maxPar(its)} bersamaan`, '',
      '**By Phase:**', '', '| Fase | Jenis | Item | Total | Rata/item | Rentang | Paralel | Maks | Tambahan | Ulang | Parkir |', '|---|---|---|---|---|---|---|---|---|---|---|');
    rows.forEach((r) => out.push(`| ${r.fase} | ${r.jenis} | ${r.item} | ${mnt(r.total)} mnt | ${mnt(r.rata)} mnt | ${mnt(r.rentang)} mnt | ${r.par ? r.par.toFixed(2) + 'x' : '-'} | ${r.maks} | ${r.tambahan} | ${r.ulang} | ${r.parkir} |`));
    const originOk = allLive.filter((i) => i.origin).length, beFe = allLive.filter((i) => ['be', 'fe'].includes(i.agent));
    out.push('', '**Mutu rencana (tidak ada padanan di STATE.md GSD; GSD memeriksanya di plan-checker):**',
      `- origin terisi: ${originOk}/${allLive.length}; be/fe dengan verify: ${beFe.filter((i) => i.verify).length}/${beFe.length}; item dengan files: ${allLive.filter((i) => (i.files || []).length).length}/${allLive.length}`,
      `- item diulang: ${allLive.filter((i) => (i.attempts || 1) > 1).length}; gagal terbuka: ${allLive.filter((i) => i.status === 'failed').length}; diparkir: ${allLive.filter((i) => i.status === 'parked').length}; ditolak: ${db.items.filter((i) => inMs(i, msL) && i.status === 'rejected').length}`,
      `- rantai perbaikan terdalam: ${(() => { const b = byId(db); const d = (i, n = 1) => { const p = b[i.fixOf]; return p && p.fixOf ? d(p, n + 1) : n; }; return Math.max(0, ...allLive.filter((i) => i.fixOf).map((i) => d(i))); })()}`,
      '', `_Dihitung dari docs/backlog.json (startedAt/finishedAt), ${new Date().toISOString().slice(0, 10)}. Token tidak tercatat di backlog: ambil dari crew-control per proyek._`);
    console.log(out.join('\n')); break;
  }
  case 'config': { console.log(JSON.stringify(kitConfig(), null, 2)); break; }
  case 'validate': { const db = load(); const p = problems(db); if (p.length) { console.log('TIDAK VALID:\n- ' + p.join('\n- ')); process.exit(1); } console.log(`valid: ${db.items.length} item`);
    const big = db.items.filter((i) => i.status === 'todo' && i.size === 'l' && ['be', 'fe', 'qa'].includes(i.agent) && !/pecah|tidak bisa dipecah|indivisible/i.test(i.notes || ''));
    if (big.length) console.log(`peringatan: ${big.length} item l (be/fe/qa) belum dipecah per seam: ${big.map((i) => i.id).join(', ')} (aturan 3 skill backlog; atau tulis alasan di notes)`);
    // Ambang ukuran (pola plan-checker GSD): target <= 8 entri files, peringatan > 10, blokir >= 15.
    const todo = db.items.filter((i) => i.status === 'todo');
    const fl = todo.filter((i) => (i.files || []).length > 10);
    if (fl.length) console.log(`peringatan: item dengan banyak file (>10 peringatan, >=15 pecah): ${fl.map((i) => `${i.id}(${i.files.length})`).join(', ')}`);
    const nov = todo.filter((i) => ['be', 'fe'].includes(i.agent) && !i.verify && !i.checkpoint);
    if (nov.length) console.log(`peringatan: ${nov.length} item be/fe tanpa verify (perintah otomatis < 60 dtk): ${nov.map((i) => i.id).join(', ')}`);
    // Bahasa pengurangan lingkup (pola GSD scope-reduction): selalu dicek pemeriksa-backlog.
    const RED = /\b(v1|mvp dulu|sementara|for now|placeholder|stub|dummy|hardcode[d]?|nanti saja|menyusul|static for now)\b/i;
    const red = todo.filter((i) => RED.test(`${i.title} ${i.done || ''} ${i.notes || ''}`));
    if (red.length) console.log(`peringatan: bahasa pengurangan lingkup di ${red.map((i) => i.id).join(', ')} (cek terhadap PRD; tanpa alasan = BLOCK di pemeriksa-backlog)`);
    const ms = db.milestones || [];
    // Backlog lama (tanpa fase) yang menerima pekerjaan baru: item baru wajib punya fase, kalau tidak `fase`/`run --semua` tidak melihatnya
    // dan urutan waterfall (desain/UI sebelum fe, pengujian terkumpul) tidak berlaku (crew-control Fase 3, 25 Nov).
    const noMs = todo.filter((i) => !i.milestone && !i.checkpoint);
    if (noMs.length) console.log(`peringatan: ${noMs.length} item todo tanpa milestone fase (${noMs.slice(0, 8).map((i) => i.id).join(', ')}${noMs.length > 8 ? ', ...' : ''}); susun ke fase Fondasi/Backend/UI/Frontend/Pengujian/Perbaikan (pemeriksa-backlog: BLOCK)`);
    // Gerbang desain per layar: item ux/lo-fi yang masih terbuka harus menjadi prasyarat item ui-designer/fe, bukan berjalan bersamaan.
    const uxOpen = todo.filter((i) => i.agent === 'ux' || /lofi|lo-fi/i.test(`${i.id} ${i.title}`));
    if (uxOpen.length) { const uxIds = new Set(uxOpen.map((i) => i.id)); const lepas = todo.filter((i) => ['ui-designer', 'fe'].includes(i.agent) && !(i.needs || []).some((n) => uxIds.has(n)));
      if (lepas.length) console.log(`peringatan: item desain/lo-fi terbuka (${[...uxIds].join(', ')}) bukan prasyarat item ui-designer/fe: ${lepas.slice(0, 8).map((i) => i.id).join(', ')} (gerbang desain dilewati; pemeriksa-backlog: BLOCK)`); }
    if (ms.some((m) => m.kind === 'Fondasi') && !db.items.some((i) => i.type === 'tracer' || /tracer/i.test(i.id)))
      console.log('peringatan: fase Fondasi tanpa item tracer (jalur tipis ujung ke ujung, aturan 2 skill backlog)');
    break; }
  case 'md': { const db = load(); save(db); console.log('diperbarui: ' + MD); break; }
  case 'status': { const db = load(); const n = (s) => db.items.filter((i) => i.status === s).length; console.log(JSON.stringify({ total: db.items.length, done: n('done'), running: n('running'), ready: readyList(db).length, failed: n('failed'), todo: n('todo') })); break; }
  default: console.log('Perintah: init | import <file|-> | add | list | ready | next | start <id> | done <id> --evidence | fail <id> --reason | decide <id> --answer | reject <id> | retry <id> | set <id> --model | waves | packet | fase | melar | laporan | gelombang | config | worktree | validate | md | status'); process.exit(cmd ? 1 : 0);
}
