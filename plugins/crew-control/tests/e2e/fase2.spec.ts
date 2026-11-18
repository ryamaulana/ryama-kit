// qa-fase2: tes penerimaan Fase 2 (F3 batch+milestone, F4 milestone di bar atas, F6 push, F7 Review, F8 kontrak bukti, F11 HP).
// Claude tiruan (test/fake-claude.mjs, skenario `batch`) mengerjakan backlog.json sementara di repo git sementara; semua aksi pemilik lewat UI.
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { cleanup, mkdir, start } from './helpers.js';

const REPO = path.resolve(import.meta.dirname, '..', '..');
const OUT = path.join(REPO, 'docs', 'bukti', 'qa-fase2');
fs.mkdirSync(OUT, { recursive: true });
const git = (dir: string, ...a: string[]) => execFileSync('git', a, { cwd: dir, encoding: 'utf8', stdio: 'pipe' }).trim();
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const MS = [{ id: 'ui', name: 'UI', kind: 'UI' }, { id: 'api', name: 'API', kind: 'API' }];
const ui = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `i${i + 1}`, title: `Layar ${i + 1}`, status: 'todo', milestone: 'ui', agent: 'fe' }));
const wr = (dir: string, rel: string, data: string | Buffer) => { fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true }); fs.writeFileSync(path.join(dir, rel), data); };

/** Proyek git dengan backlog; `plan` = langkah per sesi batch (fake-plan.json). Tanpa `nogit` = repo git sah. */
function seed(name: string, items: unknown[], o: { plan?: unknown[]; nogit?: boolean; milestones?: unknown[] } = {}) {
  const dir = mkdir(name);
  wr(dir, 'docs/backlog.json', JSON.stringify({ milestones: o.milestones ?? MS, items }, null, 2));
  if (o.plan) wr(dir, 'docs/fake-plan.json', JSON.stringify(o.plan));
  if (!o.nogit) { git(dir, 'init', '-q'); git(dir, 'config', 'user.email', 'qa@contoh.id'); git(dir, 'config', 'user.name', 'QA'); git(dir, 'add', '-A'); git(dir, 'commit', '-qm', 'awal'); }
  return dir;
}
async function begin(request: APIRequestContext, dir: string) {
  await cleanup(request);
  const res = await request.post('/api/runs', { data: { project: dir, teamId: 'fullstack', commandId: 'backlog', prompt: '', model: 'sonnet' } });
  expect(res.status(), await res.text()).toBe(201);
  const run = await res.json();
  return { run, pid: run.projectId as string };
}
const runStatus = async (request: APIRequestContext, id: string) => ((await (await request.get('/api/runs')).json()).runs as { id: string; status: string }[]).find((r) => r.id === id)?.status as string; // GET /api/runs/:id memberi 500 untuk run backlog (lihat laporan)
const commits = (dir: string) => Number(git(dir, 'rev-list', '--count', 'HEAD')) - 1;
const waitFor = (request: APIRequestContext, id: string, want: string) => expect.poll(() => runStatus(request, id), { timeout: 40_000, intervals: [500] }).toBe(want);

/** Seluruh jalur sampai Siap review: usulan di Chat, Setujui lewat UI, tunggu batch. */
async function toReview(page: Page, request: APIRequestContext, dir: string) {
  const { run, pid } = await begin(request, dir);
  await page.goto('/proyek/' + pid);
  await page.getByRole('button', { name: 'Setujui', exact: true }).click();
  await waitFor(request, run.id, 'ready_review');
  return { run, pid };
}


test('F3-01 milestone 12 item, batch 5: 3 batch, 3 commit lokal, berhenti di Siap review dengan satu persetujuan', async ({ page, request }) => {
  const dir = seed('f3-01', ui(12), { milestones: [MS[0]] });
  const { pid } = await toReview(page, request, dir);
  expect(commits(dir)).toBe(3);
  expect(git(dir, 'log', '--format=%s', '-n', '3').split('\n')).toHaveLength(3);
  const done = JSON.parse(fs.readFileSync(path.join(dir, 'docs/backlog.json'), 'utf8')).items.filter((i: { status: string }) => i.status === 'done').length;
  expect(done).toBe(12);
  await page.goto('/proyek/' + pid);
  await expect(page.getByText('Siap review').first()).toBeVisible();
  await page.screenshot({ path: path.join(OUT, 'batch-siap-review-1440.png') });
});

test('F4-M milestone aktif: bar atas menampilkan nama dan progres ("UI · n/12 item")', async ({ page, request }) => {
  const dir = seed('f4-m', ui(12), { milestones: [MS[0]] });
  const { pid } = await toReview(page, request, dir);
  await page.goto('/proyek/' + pid);
  await expect(page.getByText(/UI\W+12\/12 item/).first()).toBeVisible(); // nama + progres dipisah pemisah titik tengah
});

test('F3-02 usulan milestone tampil di Chat (nama + item) dan belum ada batch/commit sebelum disetujui', async ({ page, request }) => {
  const dir = seed('f3-02', ui(3));
  const { run, pid } = await begin(request, dir);
  await page.goto('/proyek/' + pid);
  const card = page.getByRole('region', { name: 'Usulan milestone UI' });
  await expect(card).toBeVisible();
  await expect(card.getByText('Layar 1')).toBeVisible();
  await expect(card.getByRole('button', { name: 'Setujui' })).toBeVisible();
  await expect(card.getByRole('button', { name: 'Ubah' })).toBeVisible();
  expect(commits(dir)).toBe(0);
  expect(await runStatus(request, run.id)).toBe('needs_owner');
  await page.screenshot({ path: path.join(OUT, 'usulan-milestone-1440.png') });
});

test('F3-03 item gagal 2 kali menghentikan run dengan pesan di Chat (item, agent, alasan)', async ({ page, request }) => {
  const dir = seed('f3-03', ui(4), { milestones: [MS[0]], plan: [{ fail: ['i2'], reason: 'tes e2e merah 2x' }] });
  const { run, pid } = await begin(request, dir);
  await page.goto('/proyek/' + pid);
  await page.getByRole('button', { name: 'Setujui', exact: true }).click();
  await waitFor(request, run.id, 'failed');
  const chat = page.getByRole('complementary').or(page.locator('body'));
  await expect(chat.getByText(/Run gagal\./).first()).toBeVisible();
  await expect(chat.getByText(/i2/).first()).toBeVisible();
  await expect(chat.getByText(/tes e2e merah 2x/).first()).toBeVisible();
  await expect(chat.getByText(/fe/).first()).toBeVisible();
});

test('F3-04 item menunggu keputusan tampil di Chat; item lain yang tidak bergantung tetap dikerjakan', async ({ page, request }) => {
  const items = [
    { id: 'i1', title: 'Layar 1', status: 'todo', milestone: 'ui' },
    { id: 'k1', title: 'Pilih warna', status: 'todo', milestone: 'ui', checkpoint: 'Pakai warna biru?' },
    { id: 'i2', title: 'Layar 2', status: 'todo', milestone: 'ui', needs: ['k1'] },
    { id: 'i3', title: 'Layar 3', status: 'todo', milestone: 'ui' },
  ];
  const dir = seed('f3-04', items, { milestones: [MS[0]] });
  const { run, pid } = await begin(request, dir);
  await page.goto('/proyek/' + pid);
  await page.getByRole('button', { name: 'Setujui', exact: true }).click();
  await expect(page.getByText('Pakai warna biru?').first()).toBeVisible({ timeout: 30_000 });
  const st = () => Object.fromEntries(JSON.parse(fs.readFileSync(path.join(dir, 'docs/backlog.json'), 'utf8')).items.map((i: { id: string; status: string }) => [i.id, i.status]));
  await expect.poll(() => st().i1 + st().i3, { timeout: 30_000 }).toBe('donedone');
  expect(st().i2).not.toBe('done');
  await expect.poll(() => runStatus(request, run.id), { timeout: 30_000 }).toBe('needs_owner');
});

test('F3-05 riwayat batch (item, commit, token, durasi) terlihat di Review run', async ({ page, request }) => {
  const dir = seed('f3-05', ui(12), { milestones: [MS[0]] });
  const { pid } = await toReview(page, request, dir);
  await page.goto(`/proyek/${pid}/review`);
  await expect(page.getByRole('heading', { name: /^Batch 1/ })).toBeVisible();
  await expect(page.getByRole('heading', { name: /^Batch 2/ })).toBeVisible();
  await expect(page.getByRole('heading', { name: /^Batch 3/ })).toBeVisible();
  await expect(page.getByText(/token/i).first()).toBeVisible();
  await expect(page.getByText(/commit/i).first()).toBeVisible();
});

test('F3-E1 prompt bebas (tanpa backlog): tanpa batch/milestone, run berakhir saat sesi berhenti', async ({ page, request }) => {
  await cleanup(request);
  const { run, pid } = await start(request, 'f3-e1', 'halo');
  await expect.poll(() => runStatus(request, run.id), { timeout: 20_000 }).toBe('done');
  await page.goto('/proyek/' + pid);
  await expect(page.getByText(/ item/).filter({ hasText: /·\s*\d+\/\d+ item/ })).toHaveCount(0);
});

test('F3-E2 commit gagal (bukan repo git): run dijeda dengan alasan di Chat, batch berikutnya tidak jalan', async ({ page, request }) => {
  const dir = seed('f3-e2', ui(8), { milestones: [MS[0]], nogit: true });
  const { run, pid } = await begin(request, dir);
  await page.goto('/proyek/' + pid);
  await page.getByRole('button', { name: 'Setujui', exact: true }).click();
  await waitFor(request, run.id, 'paused');
  const items = JSON.parse(fs.readFileSync(path.join(dir, 'docs/backlog.json'), 'utf8')).items;
  expect(items.filter((i: { status: string }) => i.status === 'done')).toHaveLength(5); // hanya batch pertama
  await expect(page.getByText(/commit/i).first()).toBeVisible();
});

// ---------- F7 Review ----------
function seedEvidence(dir: string) {
  wr(dir, 'docs/bukti/i1/a.png', PNG);
  wr(dir, 'docs/bukti/i1/bukti.json', JSON.stringify({ item: 'i1', entries: [{ kind: 'image', path: 'docs/bukti/i1/a.png', caption: 'Layar 1 di 1440.' }] }));
  wr(dir, 'docs/bukti/i2/alur.mmd', 'graph TD\n  A[Mulai] --> B[Selesai]');
  wr(dir, 'docs/bukti/i2/grafik.json', JSON.stringify({ type: 'line', x: ['1', '2', '3'], series: [{ name: 'Latensi', values: [10, 20, 15] }], unit: 'ms' }));
  wr(dir, 'docs/bukti/i2/bukti.json', JSON.stringify({ item: 'i2', entries: [
    { kind: 'mermaid', path: 'docs/bukti/i2/alur.mmd', caption: 'Alur dua langkah.' },
    { kind: 'chart', path: 'docs/bukti/i2/grafik.json', caption: 'Latensi terhadap beban.' }] }));
  wr(dir, 'docs/bukti/i3/bukti.json', JSON.stringify({ item: 'i3', entries: [{ kind: 'image', path: 'docs/bukti/i3/hilang.png', caption: 'Berkas ini hilang.' }] }));
  // i4 tanpa bukti sama sekali
  git(dir, 'add', '-A'); git(dir, 'commit', '-qm', 'bukti');
}
const seedReview = (name: string, ms: unknown[] = [MS[0]], n = 4) => { const dir = seed(name, [...ui(n), ...(ms.length > 1 ? [{ id: 'e1', title: 'Endpoint 1', status: 'todo', milestone: 'api', agent: 'be' }] : [])], { milestones: ms }); seedEvidence(dir); return dir; };

test('F7-01 tiap item tampil dengan bukti; item tanpa bukti ditandai dan dihitung di ringkasan; berkas hilang menyebut path', async ({ page, request }) => {
  const { pid } = await toReview(page, request, seedReview('f7-01'));
  await page.goto(`/proyek/${pid}/review`);
  await expect(page.getByText('Layar 1 di 1440.').first()).toBeVisible();
  await expect(page.getByText('Tanpa bukti').first()).toBeVisible();
  await expect(page.locator('.rv-sum')).toContainText(/1 tanpa bukti/);
  await expect(page.getByText('Berkas tidak ditemukan')).toBeVisible();
  await expect(page.getByText('docs/bukti/i3/hilang.png')).toBeVisible();
  await page.screenshot({ path: path.join(OUT, 'review-1440.png'), fullPage: true });
});

test('F7-02 gambar bisa dibuka ukuran penuh; diagram dan grafik dirender sebagai gambar, bukan teks mentah', async ({ page, request }) => {
  const { pid } = await toReview(page, request, seedReview('f7-02'));
  await page.goto(`/proyek/${pid}/review`);
  await page.getByRole('button', { name: /^Lihat penuh: Layar 1/ }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.getByRole('dialog').getByRole('img').first()).toBeVisible();
  await page.getByRole('button', { name: 'Tutup' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
  const mer = page.getByRole('img').filter({ has: page.locator('svg') }).first();
  await expect(page.locator('[role="img"] svg, svg[role="img"]').first()).toBeVisible();
  await expect(page.getByText('graph TD')).toHaveCount(0);
  await expect(page.getByText(/"series"/)).toHaveCount(0);
  expect(await mer.count()).toBeGreaterThan(0);
});

test('F7-03 Setujui: milestone Disetujui dan milestone berikutnya diusulkan/mulai', async ({ page, request }) => {
  const { run, pid } = await toReview(page, request, seedReview('f7-03', MS));
  await page.goto(`/proyek/${pid}/review`);
  await page.getByRole('button', { name: 'Setujui', exact: true }).click();
  await expect(page.getByText(/Disetujui/).first()).toBeVisible();
  await expect(page.getByText('Milestone berikutnya diusulkan di Chat.')).toBeVisible();
  await page.goto('/proyek/' + pid);
  await expect(page.getByRole('region', { name: /Usulan milestone API/ })).toBeVisible();
  expect(['needs_owner', 'running']).toContain(await runStatus(request, run.id));
});

test('F7-04 Minta perbaikan: catatan jadi item perbaikan, run lanjut otomatis, kembali Siap review dengan item perbaikan ditandai', async ({ page, request }) => {
  const { run, pid } = await toReview(page, request, seedReview('f7-04'));
  await page.goto(`/proyek/${pid}/review`);
  await page.getByRole('button', { name: 'Minta perbaikan' }).first().click();
  await page.getByLabel(/^Catatan untuk item/).fill('Judul terlalu kecil di HP.');
  await page.getByRole('button', { name: 'Simpan catatan' }).click();
  await page.getByRole('button', { name: /^Kirim perbaikan/ }).first().click();
  await expect(page.getByText('Perbaikan sedang dikerjakan. Hasilnya kembali ke Review.')).toBeVisible();
  await expect.poll(async () => {
    const s = await runStatus(request, run.id);
    return s === 'ready_review' && JSON.parse(fs.readFileSync(path.join(mkdir('f7-04'), 'docs/backlog.json'), 'utf8')).items.some((i: { title: string; status: string }) => /terlalu kecil/.test(i.title) && i.status === 'done');
  }, { timeout: 40_000, intervals: [500] }).toBe(true);
  await page.goto(`/proyek/${pid}/review`);
  await expect(page.getByText(/perbaikan/i).first()).toBeVisible();
  await expect(page.getByText(/terlalu kecil/i).first()).toBeVisible();
});

test('F7-05 Review bisa dibuka dan diselesaikan dari HP (375, tanpa geser horizontal)', async ({ page, request }) => {
  const { pid } = await toReview(page, request, seedReview('f7-05'));
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(`/proyek/${pid}/review`);
  await expect(page.getByRole('button', { name: 'Setujui', exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  await page.screenshot({ path: path.join(OUT, 'review-375.png') });
  await page.getByRole('button', { name: 'Setujui', exact: true }).click();
  await expect(page.getByText(/Disetujui/).first()).toBeVisible();
});

// ---------- F8 kontrak bukti ----------
const backlogDb = () => JSON.parse(fs.readFileSync(path.join(REPO, 'docs', 'backlog.json'), 'utf8')) as { items: { id: string; status: string; agent?: string; milestone?: string; origin?: string; type?: string }[] };
/** Item selesai setelah kontrak bukti berlaku (f11-kit-kontrak-bukti selesai); item sebelumnya tidak terikat. */
const afterContract = () => { const all = backlogDb().items as (ReturnType<typeof backlogDb>['items'][number] & { finishedAt?: string })[]; const cut = all.find((i) => i.id === 'f11-kit-kontrak-bukti')?.finishedAt ?? ''; return all.filter((i) => i.status === 'done' && (i.finishedAt ?? '') > cut); };
const NON_ASLI_TYPES = ['qa', 'sec', 'review', 'review-kode', 'audit-akhir', 'keputusan'];
const asli = (i: { origin?: string; type?: string }) => i.origin !== 'perbaikan' && !NON_ASLI_TYPES.includes(i.type ?? '');
const buktiOf = (id: string) => { const f = path.join(REPO, 'docs', 'bukti', id, 'bukti.json'); return fs.existsSync(f) ? (JSON.parse(fs.readFileSync(f, 'utf8')) as { entries: { kind: string; path: string }[] }) : null; };

test('F8-01 kontrak tertulis (format, lokasi, jenis per pekerjaan) ada di dokumen kit dan dirujuk definisi tim', async () => {
  const kit = path.resolve(REPO, '..', 'fullstack-dev');
  const team = JSON.parse(fs.readFileSync(path.join(kit, 'crew', 'team.json'), 'utf8'));
  expect(team.evidence.contract).toMatch(/kontrak-bukti/);
  const doc = fs.readFileSync(path.join(kit, team.evidence.contract.replace(/^\.\//, '')), 'utf8');
  for (const k of ['bukti.json', 'docs/bukti', 'image', 'mermaid', 'chart', 'tests', 'summary']) expect(doc).toContain(k);
  expect(doc).toMatch(/Backend|backend/);
});

test('F8-02 satu milestone uji: >= 90% item selesai punya bukti yang berkasnya ada (data nyata proyek ini)', async () => {
  // PRD 1.3: hanya item asli; perbaikan, verifikasi, dan keputusan tidak dihitung (mencegah rantai perbaikan).
  const done = afterContract().filter((i) => (i.agent ?? '') !== '' && i.agent !== 'orchestrator' && asli(i));
  const withEv = done.filter((i) => { const b = buktiOf(i.id); return b && b.entries.length > 0 && b.entries.every((e) => fs.existsSync(path.join(REPO, e.path))); });
  const ratio = withEv.length / done.length;
  test.info().annotations.push({ type: 'rasio', description: `${withEv.length}/${done.length} = ${(ratio * 100).toFixed(1)}%` });
  expect(ratio, `${withEv.length}/${done.length}; tanpa bukti: ${done.filter((i) => !withEv.includes(i)).map((i) => i.id).join(',')}`).toBeGreaterThanOrEqual(0.9);
});

test('F8-03 item backend punya diagram (mermaid) atau struktur yang terbaca', async () => {
  // PRD 1.3: item backend asli yang mengubah kode; item dokumen kit (*-kit-*) dan perbaikan tidak dihitung.
  const be = afterContract().filter((i) => i.agent === 'be' && asli(i) && !i.id.includes('-kit-'));
  const bad = be.filter((i) => !(buktiOf(i.id)?.entries ?? []).some((e) => e.kind === 'mermaid'));
  expect(bad.map((i) => i.id), `item be tanpa diagram dari ${be.length}`).toEqual([]);
});

// ---------- F11 HP ----------
test('F11-01 aksi utama di 375 px tanpa geser horizontal: daftar proyek, Chat, Run baru, Jeda/Stop, Review', async ({ page, request }) => {
  await cleanup(request);
  const { pid } = await start(request, 'f11-01', '[tanya]');
  await page.setViewportSize({ width: 375, height: 812 });
  const noScroll = async (label: string) => expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), `geser horizontal di ${label}`).toBe(true);
  await page.goto('/'); await expect(page.getByRole('heading').first()).toBeVisible(); await noScroll('daftar proyek');
  await page.goto('/baru'); await expect(page.getByRole('radio', { name: 'Prompt bebas' })).toBeVisible(); await noScroll('run baru');
  await page.goto('/proyek/' + pid); await noScroll('layar proyek');
  await expect(page.getByRole('button', { name: /^Jeda/ }).first()).toBeVisible();
  await expect(page.getByRole('button', { name: /^Stop/ }).first()).toBeVisible();
  await page.screenshot({ path: path.join(OUT, 'proyek-375.png') });
  await page.goto('/'); await page.screenshot({ path: path.join(OUT, 'daftar-375.png') });
  await cleanup(request);
});

test('F11-02 dashboard bisa dipasang sebagai aplikasi web: manifest standalone, ikon 192/512, service worker', async ({ page, request }) => {
  await page.goto('/');
  const href = await page.locator('link[rel="manifest"]').getAttribute('href');
  expect(href).toBeTruthy();
  const m = await (await request.get(href!)).json();
  expect(m.display).toBe('standalone');
  expect(m.start_url).toBeTruthy();
  const sizes = m.icons.map((i: { sizes: string }) => i.sizes);
  expect(sizes).toEqual(expect.arrayContaining(['192x192', '512x512']));
  for (const i of m.icons) expect((await request.get(i.src)).status(), i.src).toBe(200);
  expect((await request.get('/sw.js')).status()).toBe(200);
  const reg = await page.evaluate(async () => !!(await navigator.serviceWorker.getRegistration()) || !!(await navigator.serviceWorker.ready.catch(() => null)));
  expect(reg).toBe(true);
});

// ---------- F6 push ----------
const stubNotif = (permission: string) => `(() => { window.__asked = 0; const N = function () {}; N.permission = '${permission}'; N.requestPermission = async () => { window.__asked++; return 'denied'; }; window.Notification = N; })()`;

test('F6-03 izin notifikasi baru diminta saat pemilik menekan Aktifkan, bukan saat dashboard dimuat', async ({ page }) => {
  await page.addInitScript(stubNotif('default'));
  await page.goto('/');
  expect(await page.evaluate(() => (window as unknown as { __asked: number }).__asked)).toBe(0);
  await page.getByRole('button', { name: 'Pengaturan' }).first().click();
  expect(await page.evaluate(() => (window as unknown as { __asked: number }).__asked)).toBe(0);
  await page.getByRole('button', { name: 'Aktifkan' }).click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { __asked: number }).__asked)).toBe(1);
});

test('F6-E1 izin ditolak: petunjuk cara mengaktifkan tampil; judul tab dan bunyi tetap tersedia', async ({ page }) => {
  await page.addInitScript(stubNotif('denied'));
  await page.goto('/');
  await page.getByRole('button', { name: 'Pengaturan' }).first().click();
  await expect(page.getByText(/ubah Pemberitahuan ke Izinkan/)).toBeVisible();
  await expect(page.getByRole('switch').first()).toBeVisible();
  await page.screenshot({ path: path.join(OUT, 'izin-ditolak-1440.png') });
});
