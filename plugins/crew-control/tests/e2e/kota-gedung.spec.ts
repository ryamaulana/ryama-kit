// E2E kriteria PRD F1-F4, F9, F10 + batas kinerja (PRD bagian 8). Judul = ID kriteria (urutan butir di PRD).
// Kejadian Claude Code dikirim lewat antarmuka publik yang sama dengan hook plugin: POST /hook/desktop.
import { expect, test, type Locator, type Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import os from 'node:os';
import { SHOTS, mkdir, session, building } from './helpers.js';

const HP = { width: 375, height: 812 };
const papan = (page: Page, nama: string) => page.getByRole('button', { name: new RegExp(`^${esc(nama)}(?! \\()`) });
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const lift = (page: Page) => page.getByRole('region', { name: /^Lift ·/ });
const lantai = (page: Page, agen: string) => lift(page).getByRole('button', { name: new RegExp(`^(Lantai \\d+|Lobi): (lobi · )?${esc(agen)}, `, 'i') });
const jumlahPeta = async (page: Page) => Number((await page.getByRole('heading', { name: /^Peta kecil ·/ }).innerText()).match(/(\d+) gedung/i)![1]);
const tanpaGeser = (page: Page) => expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
const foto = (page: Page, n: string) => page.screenshot({ path: path.join(SHOTS, `qa-kota-gedung-${n}-${page.viewportSize()!.width}.png`) });


// ---------- F1 ----------
test('F1-1 sesi di folder baru memunculkan gedung di kota <= 5 detik tanpa pendaftaran', async ({ page, request }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /^Peta kecil ·/ })).toBeVisible();
  const awal = await jumlahPeta(page);
  const s = session(request, mkdir('f11-baru'));
  const t0 = Date.now();
  await s.mulai();
  await expect(papan(page, 'f11-baru')).toBeVisible({ timeout: 5000 });
  expect(Date.now() - t0).toBeLessThanOrEqual(5000);
  expect(await jumlahPeta(page)).toBe(awal + 1);
});

test('F1-2 dua sesi di folder yang sama tetap satu gedung', async ({ page, request }) => {
  const dir = mkdir('f12-kembar-sesi');
  await session(request, dir).mulai();
  await session(request, dir).mulai();
  await page.setViewportSize(HP);
  await page.goto('/');
  await expect(page.getByRole('list', { name: 'Gedung' }).getByRole('button', { name: /f12-kembar-sesi/ })).toHaveCount(1);
});

test('F1-3 tanpa aktivitas >= 7 hari lampu gedung mati, gedung tetap di kota', async ({ page, request }) => {
  const s = session(request, mkdir('f13-lama'));
  await s.mulai();
  await s.selesai();
  const { id } = await building(request, 'f13-lama');
  // Memundurkan waktu: tidak ada antarmuka publik untuk itu, jadi cap waktu di DB uji sementara diubah.
  const db = new DatabaseSync(path.join(os.tmpdir(), 'crew-e2e.db'));
  const lalu = new Date(Date.now() - 7 * 86_400_000 - 60_000).toISOString();
  db.prepare("UPDATE projects SET last_activity_at = ?, json = json_set(json, '$.lastActivityAt', ?) WHERE id = ?").run(lalu, lalu, id);
  db.close();
  await page.setViewportSize(HP);
  await page.goto('/');
  await expect(page.getByRole('list', { name: 'Gedung' }).getByRole('button', { name: /f13-lama.*lampu mati/i })).toBeVisible();
});

test('F1-4 hapus dari kota (konfirmasi), folder utuh, sesi baru memunculkan lagi', async ({ page, request }) => {
  const dir = mkdir('f14-hapus');
  fs.writeFileSync(path.join(dir, 'penting.txt'), 'jangan disentuh');
  const s = session(request, dir);
  await s.mulai();
  await s.selesai();
  const { id } = await building(request, 'f14-hapus');
  await page.goto(`/gedung/${id}`);
  await page.getByRole('button', { name: /^Lainnya/ }).click();
  await page.getByRole('button', { name: 'Hapus dari kota' }).click();
  const modal = page.getByRole('dialog', { name: 'Hapus f14-hapus dari kota?' });
  await expect(modal).toBeVisible();
  await modal.getByRole('button', { name: 'Hapus dari kota' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect.poll(async () => (await building(request, 'f14-hapus', false))?.id ?? null).toBeNull();
  expect(fs.readFileSync(path.join(dir, 'penting.txt'), 'utf8')).toBe('jangan disentuh');
  await session(request, dir).mulai();
  await expect.poll(async () => (await building(request, 'f14-hapus', false))?.id ?? null, { timeout: 5000 }).toBe(id);
});

test('F1-E1/E3 subfolder jadi gedung sendiri; nama kembar ditambah folder induk', async ({ page, request }) => {
  for (const p of [['f1e-induk-a'], ['f1e-induk-a', 'plugins', 'f1e-anak'], ['f1e-satu', 'f1e-sama'], ['f1e-dua', 'f1e-sama']]) {
    await session(request, mkdir(...p)).mulai();
  }
  await page.setViewportSize(HP);
  await page.goto('/');
  const daftar = page.getByRole('list', { name: 'Gedung' });
  for (const n of [/f1e-induk-a/, /f1e-anak/, /f1e-sama \(f1e-satu\)/, /f1e-sama \(f1e-dua\)/]) await expect(daftar.getByRole('button', { name: n })).toHaveCount(1);
});

// ---------- F2 ----------
const KIT = path.resolve(import.meta.dirname, '..', '..', '..', 'fullstack-dev');
const TEAM = JSON.parse(fs.readFileSync(path.join(KIT, 'crew', 'team.json'), 'utf8'));
const ALUR: string[] = TEAM.flow.nodes;
const AGEN = new Set<string>([...ALUR, ...(TEAM.agentDirs as string[]).flatMap((d) => fs.readdirSync(path.join(KIT, d))).filter((f) => f.endsWith('.md')).map((f) => f.slice(0, -3))]);
const JUMLAH_LANTAI = AGEN.size + 1; // + lobi
const namaLift = async (page: Page) => (await lift(page).getByRole('listitem').getByRole('button').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')!))).map((l) => l.split(', ')[0]);

test('F2-1/2 gedung fullstack bertingkat: satu lantai per agent tim + lobi, urutan sama di semua gedung', async ({ page, request }) => {
  const urutan: string[][] = [];
  for (const [nama, agen] of [['f21-a', 'fullstack-dev:be'], ['f21-b', 'ui-designer-kit:ui-designer']]) {
    const s = session(request, mkdir(nama));
    await s.mulai();
    await s.agenMulai('a1', agen);
    await page.goto(`/gedung/${(await building(request, nama)).id}`);
    await expect(lift(page).getByRole('listitem')).toHaveCount(JUMLAH_LANTAI);
    urutan.push(await namaLift(page));
  }
  expect(urutan[1]).toEqual(urutan[0]);
  // Lift digambar atas ke bawah, lobi paling bawah: dibaca dari bawah, urutannya mengikuti alur tim lalu agent tambahan.
  expect([...urutan[0]].reverse().slice(1, ALUR.length + 1).map((l) => l.split(': ')[1])).toEqual(ALUR);
  expect(urutan[0].at(-1)).toMatch(/^Lobi:/);
});

test('F2-3 lantai menampilkan nama dan status diam/bekerja/menunggu/gagal; belum dipanggil = "belum bekerja"', async ({ page, request }) => {
  const s = session(request, mkdir('f23-status'));
  await s.mulai();
  await s.agenMulai('d1', 'fullstack-dev:prd');
  await s.agenSelesai('d1', 'fullstack-dev:prd');
  await s.agenMulai('w1', 'fullstack-dev:be');
  await s.agenMulai('t1', 'fullstack-dev:fe');
  const tahan = s.izin('t1');
  await page.goto(`/gedung/${(await building(request, 'f23-status')).id}`);
  await expect(lantai(page, 'prd')).toHaveAccessibleName(/, diam/);
  await expect(lantai(page, 'be')).toHaveAccessibleName(/, bekerja/);
  await expect(lantai(page, 'fe')).toHaveAccessibleName(/, menunggu kamu/);
  await expect(lantai(page, 'qa')).toHaveAccessibleName(/, belum bekerja/);
  // Sesi berakhir saat agent masih jalan = gagal.
  tahan.batal();
  await s.kirim('SessionEnd');
  await expect(lantai(page, 'be')).toHaveAccessibleName(/, gagal/);
});

// ---------- F3 ----------
/** Folder dengan agent qa (skills: playwright-review, kontrak-bukti) dan transkrip yang hanya memuat teks pembuka playwright-review. */
function siapSkill(nama: string) {
  const dir = mkdir(nama);
  fs.mkdirSync(path.join(dir, '.claude', 'agents'), { recursive: true });
  const plugin = path.resolve(import.meta.dirname, '..', '..', '..', 'fullstack-dev');
  fs.copyFileSync(path.join(plugin, 'agents', 'qa.md'), path.join(dir, '.claude', 'agents', 'qa.md'));
  const buka = fs.readFileSync(path.join(plugin, 'skills', 'playwright-review', 'SKILL.md'), 'utf8').replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, '').split(/\r?\n/).find((l) => l.trim())!.trim();
  const tr = path.join(mkdir(`${nama}-tr`), 'sesi.jsonl');
  fs.writeFileSync(tr, '');
  fs.mkdirSync(path.join(path.dirname(tr), 'sesi', 'subagents'), { recursive: true });
  fs.writeFileSync(path.join(path.dirname(tr), 'sesi', 'subagents', 'agent-IDQ.jsonl'), JSON.stringify({ type: 'user', message: { role: 'user', content: buka } }) + '\n');
  /** Nama transkrip subagent mengikuti agent_id yang dikirim hook. */
  const pasang = (idAgen: string) => fs.renameSync(path.join(path.dirname(tr), 'sesi', 'subagents', 'agent-IDQ.jsonl'), path.join(path.dirname(tr), 'sesi', 'subagents', `agent-${idAgen}.jsonl`));
  return { dir, tr, pasang };
}
const ruangan = (page: Page) => page.getByRole('region', { name: /^Penghuni \(/ });

test('F3-1 penghuni tetap = hanya skill agent yang terbukti termuat di transkrip', async ({ page, request }) => {
  const { dir, tr, pasang } = siapSkill('f31-penghuni');
  const s = session(request, dir, { transcript_path: tr });
  pasang(s.idAgen('q1'));
  await s.mulai();
  await s.agenMulai('q1', 'fullstack-dev:qa');
  await s.agenSelesai('q1', 'fullstack-dev:qa');
  await page.goto(`/gedung/${(await building(request, 'f31-penghuni')).id}?lantai=qa`);
  await expect(ruangan(page)).toContainText(/Penghuni: .*playwright-review/);
  await expect(ruangan(page)).not.toContainText('kontrak-bukti');
});

test('F3-3 skill lewat alat Skill = tamu di lantai pemanggil selama pemanggilan, lalu pergi', async ({ page, request }) => {
  const s = session(request, mkdir('f33-tamu'));
  await s.mulai();
  await s.agenMulai('b1', 'fullstack-dev:be');
  await s.skill('tdd', 'u1', 'b1', 'fullstack-dev:be');
  await page.goto(`/gedung/${(await building(request, 'f33-tamu')).id}?lantai=be`);
  await expect(ruangan(page)).toContainText(/Tamu: tdd/);
  await s.agenSelesai('b1', 'fullstack-dev:be');
  await expect(ruangan(page)).toContainText('Tidak ada tamu saat ini.');
});

test('F3-4 klik tamu menampilkan nama skill dan jumlah dipanggil di gedung ini', async ({ page, request }) => {
  const s = session(request, mkdir('f34-klik'));
  await s.mulai();
  await s.agenMulai('b1', 'fullstack-dev:be');
  await s.skill('tdd', 'u1', 'b1', 'fullstack-dev:be');
  await page.goto(`/gedung/${(await building(request, 'f34-klik')).id}?lantai=be`);
  await page.getByRole('button', { name: 'tdd, tamu' }).click({ timeout: 5000 });
  await expect(page.getByRole('dialog', { name: 'Skill tdd' })).toContainText('dipanggil 1 kali di gedung ini');
});

test('F3-E skill yang dipanggil orkestrator = tamu di lobi', async ({ page, request }) => {
  const s = session(request, mkdir('f3e-lobi'));
  await s.mulai();
  await s.agenMulai('b1', 'fullstack-dev:be');
  await s.skill('tdd', 'u9');
  await page.goto(`/gedung/${(await building(request, 'f3e-lobi')).id}?lantai=orkestrator`);
  await expect(ruangan(page)).toContainText(/Tamu: tdd/);
});

// ---------- F4 ----------
test('F4-1 agent mulai: lantai menyala <= 3 detik; selesai: kembali diam', async ({ page, request }) => {
  const s = session(request, mkdir('f41-nyala'));
  await s.mulai();
  await s.agenMulai('x0', 'fullstack-dev:prd');
  await s.agenSelesai('x0', 'fullstack-dev:prd');
  await page.goto(`/gedung/${(await building(request, 'f41-nyala')).id}`);
  await expect(lantai(page, 'be')).toHaveAccessibleName(/, belum bekerja/);
  let t0 = Date.now();
  await s.agenMulai('b1', 'fullstack-dev:be');
  await expect(lantai(page, 'be')).toHaveAccessibleName(/, bekerja/, { timeout: 3000 });
  expect(Date.now() - t0).toBeLessThanOrEqual(3000);
  t0 = Date.now();
  await s.agenSelesai('b1', 'fullstack-dev:be');
  await expect(lantai(page, 'be')).toHaveAccessibleName(/, diam/, { timeout: 3000 });
});

const TIGA = [['b1', 'be', 'item-satu'], ['f1', 'fe', 'item-dua'], ['q1', 'qa', 'item-tiga']];

test('F4-2a tiga agent paralel = tiga lantai menyala bersamaan dengan id item (dari baris ITEM)', async ({ page, request }) => {
  const s = session(request, mkdir('f42-paralel'));
  await s.mulai();
  for (const [id, a, item] of TIGA) await s.agenMulai(id, `fullstack-dev:${a}`, { prompt: `ITEM ${item}\nKerjakan.` });
  await page.goto(`/gedung/${(await building(request, 'f42-paralel')).id}`);
  for (const [, a, item] of TIGA) await expect(lantai(page, a)).toHaveAccessibleName(new RegExp(`, bekerja · ${item}`));
  await foto(page, 'gedung');
});

test('F4-2b id item dari path worktree .wt/<id>/ tampil saat agent masih bekerja', async ({ page, request }) => {
  const dir = mkdir('f42-wt');
  const s = session(request, dir);
  await s.mulai();
  await s.agenMulai('b1', 'fullstack-dev:be'); // hook SubagentStart tanpa prompt
  await s.kirim('PreToolUse', { agent_id: 'b1', agent_type: 'fullstack-dev:be', tool_name: 'Write', tool_use_id: 'w1', tool_input: { file_path: path.join(dir, '.wt', 'item-wt', 'a.ts'), content: 'x' } });
  await page.goto(`/gedung/${(await building(request, 'f42-wt')).id}`);
  await expect(lantai(page, 'be')).toHaveAccessibleName(/, bekerja · item-wt/, { timeout: 5000 });
});

test('F4-3 gedung menampilkan fase berjalan, gelombang, dan progres item (selesai/total)', async ({ page, request }) => {
  const dir = mkdir('f43-fase');
  fs.mkdirSync(path.join(dir, 'docs'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'docs', 'backlog.json'), JSON.stringify({
    milestones: [{ id: 'm1', name: 'Fondasi', kind: 'UI' }],
    items: [{ id: 'a', title: 'A', status: 'done', milestone: 'm1' }, { id: 'b', title: 'B', status: 'todo', milestone: 'm1' }, { id: 'c', title: 'C', status: 'todo', milestone: 'm1' }],
  }));
  // Batas laju tiruan: run berhenti sementara di tengah fase, jadi keadaan "fase berjalan" bisa diamati.
  fs.writeFileSync(path.join(dir, 'docs', 'fake-plan.json'), JSON.stringify([{ limit: Math.floor(Date.now() / 1000) + 3600 }]));
  const res = await request.post('/api/runs', { data: { project: dir, teamId: 'fullstack', commandId: 'backlog', prompt: '', model: 'sonnet' } });
  expect(res.status(), await res.text()).toBe(201);
  const run = await res.json();
  let proposal: { id: string } | undefined;
  await expect.poll(async () => (proposal = (await (await request.get(`/api/runs/${run.id}`)).json()).messages.find((m: any) => m.kind === 'milestone' && m.state === 'pending'))?.id ?? null).not.toBeNull();
  const ok = await request.post(`/api/runs/${run.id}/messages/${proposal!.id}/answer`, { data: { kind: 'milestone', decision: 'approve' } });
  expect(ok.status(), await ok.text()).toBe(200);
  await page.goto(`/gedung/${(await building(request, 'f43-fase')).id}`);
  const angka = page.getByRole('region', { name: 'Angka fase dan energi' });
  await expect(angka).toContainText('Progres Fondasi', { ignoreCase: true });
  await expect(angka).toContainText('1 / 3');
  await expect(angka).toContainText(/Gelombang\s*1/i);
});

test('F4-4 tiap pemanggilan tercatat dengan item-nya; tanpa item ditandai "tanpa item"', async ({ page, request }) => {
  const s = session(request, mkdir('f44-catat'));
  await s.mulai();
  await s.agenMulai('b1', 'fullstack-dev:be', { prompt: 'ITEM item-empat\nKerjakan.' });
  await s.agenSelesai('b1', 'fullstack-dev:be');
  await s.agenMulai('q1', 'fullstack-dev:qa');
  await s.agenSelesai('q1', 'fullstack-dev:qa');
  await page.goto(`/gedung/${(await building(request, 'f44-catat')).id}/detail`);
  await expect(page.getByRole('row', { name: /item-empat/ })).toContainText('be');
  await expect(page.getByRole('row', { name: /tanpa item/i })).toContainText('qa');
});

// ---------- F9 ----------
test('F9-1 folder tanpa tim = gedung lobi: lobi saja, meter energi, hal yang menunggu, kendali run', async ({ page, request }) => {
  const s = session(request, mkdir('f91-lobi'));
  await s.mulai();
  const tahan = s.izin();
  await expect.poll(async () => (await building(request, 'f91-lobi')).waiting).toBe(1);
  await page.goto(`/gedung/${(await building(request, 'f91-lobi')).id}`);
  await expect(page.getByRole('img', { name: /^Ruangan lobi/ })).toBeVisible();
  await expect(lift(page)).toHaveCount(0);
  await expect(page.getByRole('link', { name: /Meter energi/i })).toBeVisible();
  const panel = page.getByRole('complementary', { name: 'Panel gedung f91-lobi' });
  await expect(panel.getByRole('button', { name: /Izinkan/ })).toBeVisible();
  await expect(panel.getByRole('button', { name: 'Hentikan' })).toBeVisible();
  await foto(page, 'lobi');
  tahan.batal();
  await s.selesai();
  await expect(panel.getByRole('combobox', { name: 'Perintah' })).toBeVisible();
  await expect(panel.getByRole('button', { name: /^Mulai/ })).toBeVisible();
});

// ---------- F10 ----------
/** Posisi papan nama di layar = bukti posisi geser + perbesaran kamera. */
const posisi = async (l: Locator) => { const b = (await l.boundingBox())!; return [Math.round(b.x), Math.round(b.y)]; };
const zoomKet = (page: Page) => page.getByText(/^[\d.,]+x · maks [\d.,]+x$/i);
/** Seret kanvas dengan pointer sungguhan, mulai dari titik laut/darat yang bukan tombol. */
async function seret(page: Page, dx: number, dy: number) {
  await page.mouse.move(720, 330);
  await page.mouse.down();
  await page.mouse.move(720 + dx, 330 + dy, { steps: 8 });
  await page.mouse.up();
}
/** Pastikan papan gedung terlihat: pakai tanda peta kecil (hanya gedung yang menunggu). */
async function tampilkan(page: Page, nama: string) {
  await page.getByRole('button', { name: `Pindah ke ${nama}, butuh kamu` }).click();
  await expect(papan(page, nama)).toBeVisible();
}

test('F10-2 geser dan Perbesar/Perkecil menampilkan bagian lain; peta kecil menandai gedung butuh pemilik di luar layar', async ({ page, request }) => {
  const s = session(request, mkdir('f408'));
  await s.mulai();
  const tahan = s.izin();
  await page.goto('/');
  const tanda = page.getByRole('button', { name: 'Pindah ke f408, butuh kamu' });
  await expect(tanda).toBeVisible();
  await tampilkan(page, 'f408');
  const awal = await posisi(papan(page, 'f408'));
  await seret(page, -120, -60);
  await expect.poll(() => posisi(papan(page, 'f408'))).not.toEqual(awal);
  // Geser jauh sampai gedung keluar layar: peta kecil tetap ada dan tetap menandainya.
  const maks = page.getByRole('button', { name: 'Perbesar' });
  while (await maks.isEnabled()) await maks.click();
  for (const [dx, dy] of [[-600, -250], [600, 250], [600, -250], [-600, 250]]) {
    if (!(await papan(page, 'f408').count())) break;
    for (let i = 0; i < 6; i++) await seret(page, dx, dy);
  }
  await expect(papan(page, 'f408')).toHaveCount(0);
  await expect(tanda).toBeVisible();
  const sebelum = await zoomKet(page).innerText();
  await page.getByRole('button', { name: 'Perkecil' }).click();
  await expect(zoomKet(page)).not.toHaveText(sebelum, { ignoreCase: true });
  await page.reload();
  await expect(page.getByRole('heading', { name: /^Peta kecil ·/ })).toBeVisible();
  await tampilkan(page, 'f408');
  await foto(page, 'kota');
  tahan.batal();
});

/** Klik tanda gedung di peta kecil lalu ukur jaraknya dari tengah layar. */
async function ujiPusat(page: Page, request: Parameters<typeof session>[0], nama: string, dir = mkdir(nama)) {
  const s = session(request, dir);
  await s.mulai();
  const tahan = s.izin();
  await page.goto('/');
  const tanda = page.getByRole('button', { name: `Pindah ke ${nama}, butuh kamu` });
  await expect(tanda).toBeVisible();
  for (let i = 0; i < 4; i++) await seret(page, 600, 250);
  await tanda.click();
  const p = papan(page, nama);
  await expect(p).toBeVisible();
  const kanvas = (await page.getByRole('main').first().boundingBox())!;
  const b = (await p.boundingBox())!;
  // Papan nama tergantung di bawah gedung: pusat horizontalnya = tengah layar. Vertikal dibuktikan dengan klik pointer di tengah layar.
  console.log(`${nama} selisih px dari tengah: x=${Math.round(b.x + b.width / 2 - (kanvas.x + kanvas.width / 2))} y(tepi atas papan)=${Math.round(b.y - (kanvas.y + kanvas.height / 2))}`);
  expect(Math.abs(b.x + b.width / 2 - (kanvas.x + kanvas.width / 2))).toBeLessThanOrEqual(40);
  const tengah = { x: kanvas.x + kanvas.width / 2, y: kanvas.y + kanvas.height / 2 };
  expect(await page.evaluate((t) => document.elementFromPoint(t.x, t.y)?.tagName, tengah), 'tengah layar tidak tertutup lapisan lain').toBe('CANVAS');
  const id = (await building(request, nama)).id;
  await page.mouse.click(tengah.x, tengah.y);
  await expect(page, 'yang ada di tengah layar adalah gedung itu').toHaveURL(new RegExp(`/gedung/${id}($|[?])`));
  tahan.batal();
}

// f408 sudah terdaftar sejak server uji menyala (petak pertama, tengah daratan), jadi hasilnya tidak bergantung urutan tes.
test('F10-3 klik petak gedung di peta kecil memindahkan kamera sehingga gedung di tengah layar', async ({ page, request }) => {
  await ujiPusat(page, request, 'f408');
});

test('F10-3b gedung di petak ke-11 juga berpindah ke tengah layar lewat peta kecil', async ({ page, request }) => {
  const kota = async () => (await (await request.get('/api/city')).json()).buildings as { plot: number; path: string; displayName: string }[];
  for (let i = 1; !(await kota()).some((b) => b.plot === 11); i++) await session(request, mkdir(`f103b-isi-${i}`)).mulai();
  const target = (await kota()).find((b) => b.plot === 11)!;
  await ujiPusat(page, request, target.displayName, target.path);
});

test('F10-1/4 masuk gedung; Esc, remah Kota, dan Back mengembalikan posisi geser dan perbesaran yang sama', async ({ page, request }) => {
  const s = session(request, mkdir('f408'));
  await s.mulai();
  const tahan = s.izin();
  await page.goto('/');
  await tampilkan(page, 'f408');
  await page.getByRole('button', { name: 'Perbesar' }).click();
  await tampilkan(page, 'f408');
  await seret(page, 90, -40);
  const p = papan(page, 'f408');
  await expect(p).toBeVisible();
  const awal = { pos: await posisi(p), zoom: await zoomKet(page).innerText() };
  const kembali: [string, () => Promise<unknown>][] = [
    ['Esc', () => page.keyboard.press('Escape')],
    ['remah Kota', () => page.getByRole('navigation').getByRole('button', { name: 'Kota' }).or(page.getByRole('navigation').getByRole('link', { name: 'Kota' })).click()],
    ['Back', () => page.goBack()],
  ];
  for (const [cara, aksi] of kembali) {
    await p.click();
    await expect(page, cara).toHaveURL(/\/gedung\//);
    await expect(page.getByRole('complementary', { name: 'Panel gedung f408' })).toBeVisible();
    await aksi();
    await expect(page, cara).toHaveURL(/\/$/);
    await expect.poll(() => posisi(p), { message: cara }).toEqual(awal.pos);
    await expect(zoomKet(page), cara).toHaveText(awal.zoom, { ignoreCase: true });
  }
  tahan.batal();
});

test('F10-5 Esc menutup hanya popover / menu / modal yang terbuka; Esc berikutnya keluar ke kota', async ({ page, request }) => {
  const s = session(request, mkdir('f105-esc'));
  await s.mulai();
  await s.selesai();
  const url = `/gedung/${(await building(request, 'f105-esc')).id}`;
  const diGedung = () => expect(page).toHaveURL(/\/gedung\//);
  await page.goto(url);
  // popover meja
  await page.getByRole('button', { name: /^Meja lobi/ }).click();
  await expect(page.getByRole('dialog', { name: /^Lantai / })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await diGedung();
  // menu Lainnya
  await page.getByRole('button', { name: /^Lainnya/ }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Hapus dari kota' })).toHaveCount(0);
  await diGedung();
  // modal
  await page.getByRole('button', { name: /^Lainnya/ }).click();
  await page.getByRole('button', { name: 'Hapus dari kota' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await diGedung();
  // menu masih terbuka di belakang modal? Esc menutupnya dulu, sesudah itu keluar.
  if (await page.getByRole('button', { name: 'Hapus dari kota' }).count()) {
    await page.keyboard.press('Escape');
    await expect(page.getByRole('button', { name: 'Hapus dari kota' })).toHaveCount(0);
    await diGedung();
  }
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/\/$/);
});

test('F10-6 HP 375: gedung butuh perhatian di atas, gedung bisa dibuka, tanpa geser horizontal', async ({ page, request }) => {
  await session(request, mkdir('f106-diam')).mulai();
  const s = session(request, mkdir('f106-tunggu'));
  await s.mulai();
  const tahan = s.izin();
  await page.setViewportSize(HP);
  await page.goto('/');
  const daftar = page.getByRole('list', { name: 'Gedung' });
  await expect(daftar.getByRole('button').first()).toContainText(/menunggu \d/i);
  const nama = await daftar.getByRole('button').allInnerTexts();
  expect(nama.findIndex((t) => t.includes('f106-tunggu'))).toBeLessThan(nama.findIndex((t) => t.includes('f106-diam')));
  await tanpaGeser(page);
  await foto(page, 'kota');
  await daftar.getByRole('button', { name: /f106-tunggu/ }).click();
  await expect(page).toHaveURL(/\/gedung\//);
  await expect(page.getByRole('button', { name: /Izinkan/ }).first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Hentikan' })).toBeVisible();
  await tanpaGeser(page);
  await foto(page, 'lobi');
  for (const u of ['/tunggu', '/pengaturan']) { await page.goto(u); await expect(page.getByRole('heading').first()).toBeAttached(); await tanpaGeser(page); }
  tahan.batal();
});

test('F10-7 HP 375: Lift menampilkan semua lantai (PRD: saat ini 12) sekaligus dengan status, tanpa geser horizontal', async ({ page, request }) => {
  const s = session(request, mkdir('f107-lift'));
  await s.mulai();
  await s.agenMulai('b1', 'fullstack-dev:be', { prompt: 'ITEM item-lift' });
  await page.setViewportSize(HP);
  await page.goto(`/gedung/${(await building(request, 'f107-lift')).id}`);
  const tombol = lift(page).getByRole('listitem').getByRole('button');
  await expect(tombol).toHaveCount(JUMLAH_LANTAI);
  for (const t of await tombol.all()) {
    await expect(t).toBeVisible();
    await expect(t).toHaveText(/diam|bekerja|menunggu kamu|gagal|belum bekerja/i);
    const b = (await t.boundingBox())!;
    expect(b.x).toBeGreaterThanOrEqual(0);
    expect(b.x + b.width).toBeLessThanOrEqual(375);
  }
  // "Sekaligus": daftar tidak digulung di dalam wadahnya sendiri dan muat dalam satu tinggi layar.
  await lift(page).scrollIntoViewIfNeeded();
  const kotak = await lift(page).getByRole('list').evaluate((el) => ({ gulung: el.scrollHeight - el.clientHeight, tinggi: el.getBoundingClientRect().height }));
  expect(kotak.gulung).toBeLessThanOrEqual(1);
  expect(kotak.tinggi).toBeLessThanOrEqual(812);
  await tanpaGeser(page);
  await page.screenshot({ path: path.join(SHOTS, 'qa-kota-gedung-lift-375.png'), fullPage: true });
});

test('F10-8 akses dari luar laptop ditolak tanpa pengguna Tailscale yang diizinkan', async ({ request }) => {
  for (const host of ['crew.contoh.ts.net', '192.168.1.20:4791', 'jahat.example.com']) {
    expect((await request.get('/api/city', { headers: { host } })).status(), host).toBe(403);
  }
});

// ---------- PRD bagian 8 ----------
test('P-1 kota 20 gedung >= 30 fps; animasi berhenti saat tab tersembunyi', async ({ page, request }) => {
  test.setTimeout(90_000);
  for (let i = 1; i <= 20; i++) {
    const s = session(request, mkdir(`p1-gedung-${String(i).padStart(2, '0')}`));
    await s.mulai();
    if (i % 2) await s.agenMulai('b1', 'fullstack-dev:be');
  }
  // Hitung gambar ulang kanvas yang terlihat (satu penghapusan/isi latar seluas kanvas per frame: clearRect atau fillRect) dan frame rAF.
  await page.addInitScript(() => {
    const w = window as unknown as { gambar: number };
    w.gambar = 0;
    for (const m of ['clearRect', 'fillRect'] as const) {
      const asli = CanvasRenderingContext2D.prototype[m];
      CanvasRenderingContext2D.prototype[m] = function (x: number, y: number, l: number, t: number) {
        if (this.canvas.offsetParent !== null && x === 0 && y === 0 && l === this.canvas.width && t === this.canvas.height) w.gambar++;
        return asli.call(this, x, y, l, t);
      };
    }
  });
  await page.goto('/');
  await expect.poll(() => jumlahPeta(page)).toBeGreaterThanOrEqual(20);
  const ukur = () => page.evaluate(() => new Promise<{ fps: number; gambar: number }>((ok) => {
    const w = window as unknown as { gambar: number };
    const g0 = w.gambar, t0 = performance.now();
    let n = 0;
    const f = (t: number) => { n++; if (t - t0 < 3000) requestAnimationFrame(f); else ok({ fps: (n * 1000) / (t - t0), gambar: ((w.gambar - g0) * 1000) / (t - t0) }); };
    requestAnimationFrame(f);
  }));
  /** Ukur sambil menyeret kanvas dengan pointer sungguhan (kota digambar ulang saat kamera berubah). */
  const sambilGeser = async () => {
    const hasil = ukur();
    for (let i = 0; i < 8; i++) await seret(page, i % 2 ? 200 : -200, i % 2 ? 80 : -80);
    return hasil;
  };
  const tampak = await sambilGeser();
  // Tab tersembunyi tidak bisa dibuat sungguhan di headless: document.hidden ditiru lalu kejadian visibilitychange dikirim.
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  const sembunyi = await sambilGeser();
  fs.mkdirSync(BUKTI, { recursive: true });
  fs.writeFileSync(path.join(BUKTI, 'kinerja.json'), JSON.stringify({
    type: 'bar', x: ['fps halaman (tampak, digeser)', 'gambar kanvas/dtk (tampak)', 'gambar kanvas/dtk (tersembunyi)'],
    series: [{ name: '20+ gedung, 1440x900 headless', values: [tampak.fps, tampak.gambar, sembunyi.gambar].map((v) => Math.round(v * 10) / 10) }], unit: 'per detik',
  }));
  console.log(`P-1 fps=${tampak.fps.toFixed(1)} gambar/dtk=${tampak.gambar.toFixed(1)} tersembunyi=${sembunyi.gambar.toFixed(1)}`);
  expect(tampak.fps).toBeGreaterThanOrEqual(30);
  expect(tampak.gambar, 'penghitung gambar bekerja saat kamera digeser').toBeGreaterThan(0);
  expect(sembunyi.gambar).toBe(0);
});
const BUKTI = path.resolve(import.meta.dirname, '..', '..', 'docs', 'bukti', 'qa-kota-gedung');
