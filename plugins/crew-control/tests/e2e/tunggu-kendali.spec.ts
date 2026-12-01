// E2E kriteria PRD F6, F7, F11. Judul = ID kriteria (urutan butir di PRD; -E = edge case).
// Sesi terminal/desktop ditiru lewat antarmuka yang sama dengan hook plugin (POST /hook/desktop);
// run Crew Control memakai `claude` tiruan (test/fake-claude.mjs). Cek `claude --resume` dengan CLI asli dilakukan manual.
import { expect, test, type APIRequestContext, type Locator, type Page } from '@playwright/test';
import { execFileSync, spawn, spawnSync, type ChildProcess } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { SHOTS, mkdir, session, building, waitStatus, getRun, statusOf, cleanup } from './helpers.js';

const PORT = Number(process.env.E2E_PORT ?? 4791);
const HP = { width: 375, height: 812 };
const PLUGIN = path.resolve(import.meta.dirname, '..', '..');
const foto = (page: Page, n: string) => page.screenshot({ path: path.join(SHOTS, `qa-tunggu-kendali-${n}-${page.viewportSize()!.width}.png`) });
const tanpaGeser = (page: Page) => expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);

type Putusan = { behavior: string; message?: string; updatedInput?: { answers?: Record<string, string> } };
const tahanan: AbortController[] = [];

/** PermissionRequest yang ditahan server; `jawab` selesai saat sesi menerima keputusan. batal() = dijawab di terminal (koneksi ditutup). */
function tahan(cwd: string, sid: string, tool: string, input: Record<string, unknown>) {
  const c = new AbortController();
  tahanan.push(c);
  const hasil: { putusan?: Putusan; pada?: number } = {};
  const jawab = fetch(`http://127.0.0.1:${PORT}/hook/desktop`, {
    method: 'POST', signal: c.signal, headers: { 'content-type': 'application/json', 'x-crew-hook': '1' },
    body: JSON.stringify({ session_id: sid, hook_event_name: 'PermissionRequest', cwd, tool_name: tool, tool_input: input }),
  }).then(async (r) => { hasil.putusan = (await r.json()).hookSpecificOutput?.decision; hasil.pada = Date.now(); }).catch(() => {});
  return { hasil, jawab, batal: () => c.abort() };
}

/** Sesi terminal tiruan yang sudah mulai di folder `nama`. */
async function sesiTerminal(request: APIRequestContext, nama: string) {
  const dir = mkdir(nama);
  let sid = '';
  const s = session(request, dir);
  // session() membuat session_id sendiri; tangkap lewat badan permintaan supaya tahan() memakai sesi yang sama.
  const asli = request.post.bind(request);
  (request as { post: unknown }).post = (u: string, o: { data?: { session_id?: string } }) => { sid ||= o?.data?.session_id ?? ''; return asli(u, o as never); };
  await s.mulai();
  (request as { post: unknown }).post = asli;
  const { id } = await building(request, nama);
  return { s, dir, id, sid };
}

/** Run Crew Control di gedung baru, lewat API publik yang dipakai tombol Mulai (penyiapan data). helpers.start memakai /api/projects yang sudah dihapus. */
async function start(request: APIRequestContext, nama: string, prompt: string) {
  const t = await sesiTerminal(request, nama);
  await t.s.selesai();
  const res = await request.post(`/api/buildings/${t.id}/runs`, { data: { prompt } });
  expect(res.status(), await res.text()).toBe(201);
  return { run: (await res.json()).run as { id: string; sessionId: string }, pid: t.id, dir: t.dir };
}

const tunggu = async (request: APIRequestContext) => (await (await request.get('/api/waiting')).json()) as { items: { id: string; buildingName: string; kind: string }[]; expired: { id: string; buildingName: string }[] };
const itemApi = async (request: APIRequestContext, nama: string) => {
  await expect.poll(async () => (await tunggu(request)).items.filter((x) => x.buildingName === nama).length).toBeGreaterThan(0);
  return (await tunggu(request)).items.find((x) => x.buildingName === nama)!;
};
const butuhGedung = (page: Page) => page.getByRole('region', { name: /^Butuh kamu di gedung ini/ });
const layarTunggu = (page: Page) => page.getByRole('complementary', { name: 'Butuh kamu' });
const kartu = (wadah: Locator, teks: string | RegExp) => wadah.getByRole('article').filter({ hasText: teks });
const kotak = (page: Page) => page.getByRole('combobox', { name: 'Perintah' });
const tombolMulai = (page: Page) => page.getByRole('button', { name: 'Mulai', exact: true });

/** Batas laju server 60 permintaan pengubah/menit: sebelum klik UI yang mengubah, tunggu jatah (server uji di port+1). */
async function jatah() {
  await expect.poll(async () => ((await (await fetch(`http://127.0.0.1:${PORT + 1}/`)).json()) as { used: number }).used, { timeout: 61_000, intervals: [1000] }).toBeLessThan(40);
}

test.beforeEach(async () => { test.setTimeout(100_000); await jatah(); });
test.afterEach(async ({ request }) => {
  for (const c of tahanan.splice(0)) c.abort();
  const { buildings } = await (await request.get('/api/city')).json();
  for (const b of buildings as { id: string }[]) {
    const q = (await (await request.get(`/api/buildings/${b.id}`)).json()).queued;
    if (q) await request.delete(`/api/queue/${q.id}`, { data: {} });
  }
  await cleanup(request);
});

// ---------- F6 ----------
test('F6-1a izin sesi terminal muncul di gedungnya, Izinkan dari laptop sampai ke sesi <= 3 dtk', async ({ page, request }) => {
  const t = await sesiTerminal(request, 'f61-laptop');
  await page.goto(`/gedung/${t.id}`);
  await expect(butuhGedung(page)).toBeVisible();
  const h = tahan(t.dir, t.sid, 'Bash', { command: 'npm run lint' });
  const k = kartu(butuhGedung(page), 'npm run lint');
  await expect(k).toBeVisible({ timeout: 5000 });
  await foto(page, 'f6-izin');
  const t0 = Date.now();
  await k.getByRole('button', { name: 'Izinkan' }).click();
  await h.jawab;
  expect(h.hasil.putusan?.behavior).toBe('allow');
  expect(h.hasil.pada! - t0).toBeLessThanOrEqual(3000);
  await expect(k).toHaveCount(0);
});

test('F6-1b izin ditolak dari HP (375) di layar Butuh kamu, sampai ke sesi <= 3 dtk', async ({ page, request }) => {
  const t = await sesiTerminal(request, 'f61-hp');
  const h = tahan(t.dir, t.sid, 'Bash', { command: 'npm run build:hp' });
  await itemApi(request, 'f61-hp');
  await page.setViewportSize(HP);
  await page.goto('/tunggu');
  const k = kartu(layarTunggu(page), 'npm run build:hp');
  await expect(k).toBeVisible();
  await tanpaGeser(page);
  await foto(page, 'f6-tunggu');
  const t0 = Date.now();
  await k.getByRole('button', { name: 'Tolak' }).click();
  await h.jawab;
  expect(h.hasil.putusan?.behavior).toBe('deny');
  expect(h.hasil.pada! - t0).toBeLessThanOrEqual(3000);
});

test('F6-1c izin dari run Crew Control muncul di gedungnya dan bisa disetujui dari HP', async ({ page, request }) => {
  const { run, pid } = await start(request, 'f61-crew', '[izin]');
  await page.setViewportSize(HP);
  await page.goto(`/gedung/${pid}`);
  const k = kartu(butuhGedung(page), 'luar.txt');
  await expect(k).toBeVisible({ timeout: 8000 });
  const t0 = Date.now();
  await k.getByRole('button', { name: 'Izinkan' }).click();
  await expect.poll(async () => JSON.stringify(await getRun(request, run.id)), { timeout: 3000, intervals: [100] }).toContain('izin:allow');
  expect(Date.now() - t0).toBeLessThanOrEqual(3000);
});

test('F6-2a keputusan AskUserQuestion dijawab dari gedung dengan opsi yang sama', async ({ page, request }) => {
  const t = await sesiTerminal(request, 'f62-satu');
  const soal = 'Lanjut ke fase berikutnya?';
  const h = tahan(t.dir, t.sid, 'AskUserQuestion', { questions: [{ question: soal, header: 'Fase', multiSelect: false, options: [{ label: 'Lanjut fase' }, { label: 'Berhenti dulu' }, { label: 'Ubah rencana' }] }] });
  await page.goto(`/gedung/${t.id}`);
  const k = kartu(butuhGedung(page), soal);
  await expect(k.getByRole('radio')).toHaveCount(3);
  for (const o of ['Lanjut fase', 'Berhenti dulu', 'Ubah rencana']) await expect(k.getByRole('radio', { name: o })).toBeVisible();
  await k.getByText('Berhenti dulu', { exact: true }).click();
  await k.getByRole('button', { name: 'Kirim' }).click();
  await h.jawab;
  expect(h.hasil.putusan?.updatedInput?.answers).toEqual({ [soal]: 'Berhenti dulu' });
});

test('F6-2b dua pertanyaan dalam satu AskUserQuestion tampil dan bisa dijawab dari gedung', async ({ page, request }) => {
  const t = await sesiTerminal(request, 'f62-dua');
  const q = (question: string, a: string, b: string) => ({ question, header: 'Q', multiSelect: false, options: [{ label: a }, { label: b }] });
  const h = tahan(t.dir, t.sid, 'AskUserQuestion', { questions: [q('Basis data apa?', 'SQLite', 'Postgres'), q('Bahasa antarmuka?', 'Indonesia', 'Inggris')] });
  await page.goto(`/gedung/${t.id}`);
  const wadah = butuhGedung(page);
  await expect(wadah.getByRole('radio', { name: 'SQLite' })).toBeVisible();
  await expect(wadah.getByRole('radio', { name: 'Indonesia' }), 'opsi pertanyaan kedua tampil').toBeVisible({ timeout: 4000 });
  await wadah.getByText('SQLite', { exact: true }).click();
  await wadah.getByText('Indonesia', { exact: true }).click();
  await wadah.getByRole('button', { name: 'Kirim' }).click();
  await expect.poll(() => h.hasil.putusan?.updatedInput?.answers, { timeout: 3000 }).toEqual({ 'Basis data apa?': 'SQLite', 'Bahasa antarmuka?': 'Indonesia' });
});

test('F6-2c pertanyaan multi-pilih: dua opsi bisa dipilih sekaligus dari gedung', async ({ page, request }) => {
  const t = await sesiTerminal(request, 'f62-multi');
  const soal = 'Fitur mana yang dikerjakan?';
  const h = tahan(t.dir, t.sid, 'AskUserQuestion', { questions: [{ question: soal, header: 'Fitur', multiSelect: true, options: [{ label: 'Ekspor' }, { label: 'Impor' }, { label: 'Cari' }] }] });
  await page.goto(`/gedung/${t.id}`);
  const k = kartu(butuhGedung(page), soal);
  await expect(k.getByText('Ekspor', { exact: true })).toBeVisible();
  await k.getByText('Ekspor', { exact: true }).click();
  await k.getByText('Impor', { exact: true }).click();
  await foto(page, 'f6-multipilih');
  await k.getByRole('button', { name: 'Kirim' }).click();
  await expect.poll(() => h.hasil.putusan?.updatedInput?.answers?.[soal] ?? '', { timeout: 3000 }).toBe('Ekspor, Impor');
});

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==', 'base64');
async function gerbang(request: APIRequestContext, nama: string, jenis: 'lofi' | 'hifi') {
  const t = await sesiTerminal(request, nama);
  const dir = path.join(t.dir, 'docs', 'desain', 'ekspor', jenis);
  fs.mkdirSync(dir, { recursive: true });
  for (const f of ['01-kota.png', '02-gedung.png']) fs.writeFileSync(path.join(dir, f), PNG);
  const soal = `Gerbang desain ${jenis === 'lofi' ? 'lo-fi' : 'hi-fi'}: setujui layar ini?\nEkspor: docs/desain/ekspor/${jenis}/`;
  const h = tahan(t.dir, t.sid, 'AskUserQuestion', { questions: [{ question: soal, header: 'Gerbang desain', multiSelect: false, options: [{ label: 'Setuju' }, { label: 'Ubah' }] }] });
  return { ...t, h, soal };
}
const gambarTermuat = (img: Locator) => expect.poll(() => img.evaluate((e: HTMLImageElement) => (e.complete ? e.naturalWidth : 0))).toBeGreaterThan(0);

test('F6-3a gerbang desain: PNG ekspor tampil, Setuju diteruskan ke sesi', async ({ page, request }) => {
  const g = await gerbang(request, 'f63-setuju', 'lofi');
  await page.goto(`/gedung/${g.id}`);
  const k = kartu(butuhGedung(page), 'Gerbang desain lo-fi');
  await gambarTermuat(k.getByRole('img', { name: /01-kota\.png/ }));
  await foto(page, 'f6-desain');
  await k.getByRole('button', { name: 'Setuju' }).click();
  await g.h.jawab;
  expect(g.h.hasil.putusan?.updatedInput?.answers).toEqual({ [g.soal]: 'Setuju' });
});

test('F6-3b gerbang desain dari HP: Ubah wajib catatan, "Ubah: <catatan>" diteruskan ke sesi', async ({ page, request }) => {
  const g = await gerbang(request, 'f63-ubah', 'hifi');
  await itemApi(request, 'f63-ubah');
  await page.setViewportSize(HP);
  await page.goto('/tunggu');
  const k = kartu(layarTunggu(page), 'Gerbang desain hi-fi');
  await gambarTermuat(k.getByRole('img', { name: /01-kota\.png/ }));
  await k.getByRole('button', { name: 'Ubah' }).click();
  await k.getByRole('button', { name: 'Kirim' }).click();
  await expect(k.getByText('Tulis apa yang perlu diubah.')).toBeVisible();
  expect(g.h.hasil.putusan).toBeUndefined();
  await k.getByRole('textbox', { name: /^Catatan untuk/ }).fill('Perbesar papan nama gedung');
  await tanpaGeser(page);
  await foto(page, 'f6-desain-ubah');
  await k.getByRole('button', { name: 'Kirim' }).click();
  await g.h.jawab;
  expect(g.h.hasil.putusan?.updatedInput?.answers).toEqual({ [g.soal]: 'Ubah: Perbesar papan nama gedung' });
});

test('F6-3c gerbang desain dengan dua layar: semua PNG ekspor bisa dilihat', async ({ page, request }) => {
  const g = await gerbang(request, 'f63-semua', 'lofi');
  await page.goto(`/gedung/${g.id}`);
  const k = kartu(butuhGedung(page), 'Gerbang desain lo-fi');
  await expect(k.getByRole('img', { name: /01-kota\.png/ })).toBeVisible();
  await expect(k.getByRole('img', { name: /02-gedung\.png/ }), 'layar kedua tampil').toBeVisible({ timeout: 4000 });
});

test('F6-4b kota menampilkan jumlah total yang menunggu (laptop dan HP)', async ({ page, request }) => {
  const awal = (await tunggu(request)).items.length;
  for (const n of ['f64-satu', 'f64-dua']) {
    const t = await sesiTerminal(request, n);
    tahan(t.dir, t.sid, 'Bash', { command: 'npm test' });
    await itemApi(request, n);
  }
  const total = awal + 2;
  await page.goto('/');
  await expect(page.getByRole('button', { name: `Butuh kamu, ${total} menunggu` })).toBeVisible();
  await expect(page.getByRole('main').getByText('Menunggu kamu', { exact: true }).locator('..')).toContainText(String(total));
  await foto(page, 'f6-kota-total');
  await page.setViewportSize(HP);
  await expect(page.getByRole('button', { name: `Butuh kamu · ${total}`, exact: true })).toBeVisible();
});

test('F6-5 dijawab di terminal: hilang dari gedung dan tidak bisa dijawab lagi', async ({ page, request }) => {
  const t = await sesiTerminal(request, 'f65-terminal');
  const h = tahan(t.dir, t.sid, 'Bash', { command: 'npm run dijawab-terminal' });
  await page.goto(`/gedung/${t.id}`);
  const k = kartu(butuhGedung(page), 'npm run dijawab-terminal');
  await expect(k).toBeVisible({ timeout: 5000 });
  const { id } = await itemApi(request, 'f65-terminal');
  h.batal(); // Claude Code menutup koneksi hook = pemilik menjawab di terminal
  await expect(k).toHaveCount(0, { timeout: 5000 });
  const r = await request.post(`/api/waiting/${id}/answer`, { data: { kind: 'izin', decision: 'allow' } });
  expect(r.status()).toBe(409);
  expect((await r.json()).error.code).toBe('already_answered');
  const sisa = await tunggu(request);
  expect([...sisa.items, ...sisa.expired].filter((x) => x.id === id)).toEqual([]);
});

test('F6-E1 sesi berakhir sebelum dijawab: item ditandai Kedaluwarsa, tidak hilang', async ({ page, request }) => {
  const t = await sesiTerminal(request, 'f6e-selesai');
  tahan(t.dir, t.sid, 'Bash', { command: 'npm run keburu-mati' });
  const { id } = await itemApi(request, 'f6e-selesai');
  await page.goto(`/gedung/${t.id}`);
  await expect(kartu(butuhGedung(page), 'f6e-selesai')).toBeVisible();
  await t.s.selesai();
  await expect(kartu(butuhGedung(page), 'f6e-selesai').getByText('Kedaluwarsa')).toBeVisible({ timeout: 5000 });
  await page.goto('/tunggu');
  const k = kartu(layarTunggu(page), 'f6e-selesai');
  await expect(k.getByText('Kedaluwarsa')).toBeVisible();
  await expect(k.getByRole('button', { name: 'Izinkan' })).toHaveCount(0);
  await foto(page, 'f6-kedaluwarsa');
  const r = await request.post(`/api/waiting/${id}/answer`, { data: { kind: 'izin', decision: 'allow' } });
  expect(r.status()).toBe(410);
  await k.getByRole('button', { name: 'Tutup' }).click();
  await expect(k).toHaveCount(0);
});

test('F6-E2 proses run Crew Control mati sebelum dijawab: item ditandai Kedaluwarsa', async ({ page, request }) => {
  const { run } = await start(request, 'f6e-crash', '[izin-bahaya]');
  await itemApi(request, 'f6e-crash');
  await page.goto('/tunggu');
  const k = kartu(layarTunggu(page), 'f6e-crash');
  await expect(k.getByRole('button', { name: 'Izinkan' })).toBeVisible();
  // Matikan proses claude (tiruan) dari luar, seperti proses yang crash.
  execFileSync('powershell', ['-NoProfile', '-Command', `Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object { $_.CommandLine -like '*fake-claude.mjs*--session-id*${run.sessionId}*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }`]);
  await waitStatus(request, run.id, 'failed');
  await expect(k.getByText('Kedaluwarsa')).toBeVisible({ timeout: 8000 });
});

// ---------- F7 ----------
const CMD_DIR = path.resolve(PLUGIN, '..', 'fullstack-dev', 'commands');

test('F7-1a "/" di kotak perintah menyarankan perintah ryama-kit (nama, deskripsi, contoh argumen) dari berkas perintah', async ({ page, request }) => {
  const t = await sesiTerminal(request, 'f71-saran');
  await t.s.selesai();
  await page.goto(`/gedung/${t.id}`);
  await kotak(page).fill('/fullstack-dev:');
  const daftar = page.getByRole('listbox', { name: 'Saran perintah' });
  const berkas = fs.readdirSync(CMD_DIR).filter((f) => f.endsWith('.md'));
  await expect(daftar.getByRole('option')).toHaveCount(berkas.length);
  const kepala = fs.readFileSync(path.join(CMD_DIR, 'run.md'), 'utf8').split('---')[1];
  const nilai = (k: string) => new RegExp(`^${k}:\\s*(.*)$`, 'm').exec(kepala)![1].trim().replace(/^(["'])(.*)\1$/, '$2');
  const opsi = daftar.getByRole('option').filter({ hasText: '/fullstack-dev:run' });
  await expect(opsi).toContainText(nilai('description'));
  await expect(opsi).toContainText(nilai('argument-hint'));
  await foto(page, 'f7-saran');
});

test('F7-1c run baru dimulai dari kotak perintah gedung dan berjalan di folder itu', async ({ page, request }) => {
  const t = await sesiTerminal(request, 'f71-mulai');
  await t.s.selesai();
  await page.goto(`/gedung/${t.id}`);
  await kotak(page).fill('/fullstack-dev:quick [tanya]');
  await tombolMulai(page).click();
  const k = kartu(butuhGedung(page), 'Warna favorit?');
  await expect(k).toBeVisible({ timeout: 8000 });
  await k.getByText('Biru', { exact: true }).click();
  await k.getByRole('button', { name: 'Kirim' }).click();
  // claude tiruan menulis jawaban ke cwd prosesnya: bukti run berjalan di folder gedung itu
  await expect.poll(() => (fs.existsSync(path.join(t.dir, 'jawaban.txt')) ? fs.readFileSync(path.join(t.dir, 'jawaban.txt'), 'utf8') : '')).toBe('Biru');
});

test('F7-2 run dari Crew Control menampilkan "claude --resume <id sesi>" yang bisa disalin', async ({ page, request, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const t = await sesiTerminal(request, 'f72-resume');
  await t.s.selesai();
  await page.goto(`/gedung/${t.id}`);
  await kotak(page).fill('[stop]');
  const balas = page.waitForResponse((r) => r.url().endsWith(`/api/buildings/${t.id}/runs`));
  await tombolMulai(page).click();
  const { run } = await (await balas).json();
  const perintah = `claude --resume ${run.sessionId}`;
  await expect(page.getByText(perintah, { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Salin' }).click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(perintah);
});

test('F7-3a run Crew Control dihentikan dari gedung (HP): status dihentikan <= 5 dtk', async ({ page, request }) => {
  const { run, pid } = await start(request, 'f73-crew', '[stop]');
  await page.setViewportSize(HP);
  await page.goto(`/gedung/${pid}`);
  await page.getByRole('button', { name: 'Hentikan', exact: true }).click();
  const t0 = Date.now();
  await page.getByRole('button', { name: 'Hentikan run' }).click();
  await expect.poll(() => statusOf(request, run.id), { timeout: 5000, intervals: [100] }).toBe('stopped');
  await expect(page.getByRole('button', { name: 'Hentikan', exact: true })).toHaveCount(0, { timeout: Math.max(1, 5000 - (Date.now() - t0)) });
  expect(Date.now() - t0).toBeLessThanOrEqual(5000);
  await foto(page, 'f7-dihentikan');
});

test('F7-3b sesi terminal dihentikan dari gedung: dihentikan <= 5 dtk dan hook berikutnya menyuruh sesi berhenti', async ({ page, request }) => {
  const t = await sesiTerminal(request, 'f73-terminal');
  await t.s.kirim('UserPromptSubmit', { prompt: 'kerja panjang' });
  await t.s.agenMulai('b1', 'fullstack-dev:be');
  await page.goto(`/gedung/${t.id}`);
  await page.getByRole('button', { name: 'Hentikan', exact: true }).click();
  const t0 = Date.now();
  await page.getByRole('button', { name: 'Hentikan run' }).click();
  await expect(page.getByRole('button', { name: 'Hentikan', exact: true })).toHaveCount(0, { timeout: 5000 });
  expect(Date.now() - t0).toBeLessThanOrEqual(5000);
  const r = await request.post('/hook/desktop', { headers: { 'x-crew-hook': '1' }, data: { session_id: t.sid, hook_event_name: 'PreToolUse', cwd: t.dir, tool_name: 'Read', tool_input: {} } });
  expect((await r.json()).continue).toBe(false);
});

test('F7-3c setelah dihentikan, gedung/detail menyebut run itu "dihentikan"', async ({ page, request }) => {
  const { run, pid } = await start(request, 'f73-label', '[stop]');
  await page.goto(`/gedung/${pid}`);
  await page.getByRole('button', { name: 'Hentikan', exact: true }).click();
  await page.getByRole('button', { name: 'Hentikan run' }).click();
  await waitStatus(request, run.id, 'stopped', 5000);
  await page.goto(`/gedung/${pid}/detail`);
  await expect(page.getByRole('main').getByText(/dihentikan/i).first()).toBeVisible({ timeout: 5000 });
});

test('F7-4a perintah khusus terminal tidak muncul di saran', async ({ page, request }) => {
  const t = await sesiTerminal(request, 'f74-terminal-only');
  await t.s.selesai();
  await page.goto(`/gedung/${t.id}`);
  await kotak(page).fill('/');
  await expect(page.getByRole('option').first()).toBeVisible();
  for (const n of ['clear', 'mcp', 'resume', 'compact']) await expect(page.getByRole('option', { name: new RegExp(`^/([\\w-]+:)?${n}(?![\\w-])`) })).toHaveCount(0);
});

test('F7-4b perintah khusus terminal ditolak dengan pesan yang menjelaskan', async ({ page, request }) => {
  const t = await sesiTerminal(request, 'f74-ditolak');
  await t.s.selesai();
  await page.goto(`/gedung/${t.id}`);
  for (const n of ['clear', 'mcp', 'resume', 'compact']) {
    await kotak(page).fill(`/${n} `);
    await tombolMulai(page).click();
    await expect(page.getByText(`/${n} hanya bisa dipakai di terminal.`)).toBeVisible();
  }
  await foto(page, 'f7-ditolak');
  expect((await (await request.get(`/api/buildings/${t.id}`)).json()).run?.origin).not.toBe('dashboard');
});

test('F7-5 batas CREW_MAX_RUNS: run berlebih antre dengan pesan lalu mulai saat ada slot; sesi terminal tidak dibatasi', async ({ page, request }) => {
  const penuh = [];
  for (const i of [1, 2, 3]) penuh.push(await start(request, `f75-penuh-${i}`, '[stop]')); // batas server uji = 3
  const t = await sesiTerminal(request, 'f75-antre');
  await t.s.selesai();
  await page.goto(`/gedung/${t.id}`);
  await kotak(page).fill('[stop]');
  await tombolMulai(page).click();
  await expect(page.getByRole('status').filter({ hasText: 'Antre: 3 dari 3 run berjalan. Mulai otomatis saat ada slot.' })).toBeVisible();
  await foto(page, 'f7-antre');
  const luar = await sesiTerminal(request, 'f75-sesi-terminal');
  await luar.s.kirim('UserPromptSubmit', { prompt: 'dari terminal' });
  const b = await (await request.get(`/api/buildings/${luar.id}`)).json();
  expect(b.run?.status).toBe('running');
  expect(b.queued).toBeNull();
  await jatah();
  await request.post(`/api/buildings/${penuh[0].pid}/stop`, { data: {} });
  await expect(page.getByRole('button', { name: 'Hentikan', exact: true })).toBeVisible({ timeout: 10_000 });
  await expect(page.getByText(/^Antre: /)).toHaveCount(0);
});

test('F7-6 run yang dimulai dari HP tetap meminta persetujuan untuk perintah berisiko', async ({ page, request }) => {
  const t = await sesiTerminal(request, 'f76-hp');
  await t.s.selesai();
  await page.setViewportSize(HP);
  await page.goto(`/gedung/${t.id}`);
  await kotak(page).fill('[izin-bahaya]');
  const balas = page.waitForResponse((r) => r.url().endsWith(`/api/buildings/${t.id}/runs`));
  await tombolMulai(page).click();
  const { run } = await (await balas).json();
  const k = kartu(butuhGedung(page), 'rm -rf build');
  await expect(k).toBeVisible({ timeout: 8000 });
  expect(await statusOf(request, run.id)).toBe('needs_owner');
  expect(JSON.stringify(await getRun(request, run.id))).not.toContain('bahaya:allow');
  await expect(k.getByRole('button', { name: /selalu/i })).toHaveCount(0);
  const item = await itemApi(request, 'f76-hp');
  const r = await request.post(`/api/waiting/${item.id}/answer`, { data: { kind: 'izin', decision: 'always' } });
  expect((await r.json()).error.code).toBe('rule_not_allowed');
  await tanpaGeser(page);
  await foto(page, 'f7-izin-hp');
  await k.getByRole('button', { name: 'Tolak' }).click();
  await expect.poll(async () => JSON.stringify(await getRun(request, run.id))).toContain('bahaya:deny');
});

// ---------- server terisolasi: salinan plugin di folder sementara (tanpa .env dan tanpa data/ milik pemilik) ----------
const bersih: (() => void)[] = [];
const tautan: string[] = [];
test.afterEach(() => { for (const f of bersih.splice(0).reverse()) f(); });

function salinPlugin(tujuan: string) {
  fs.mkdirSync(tujuan, { recursive: true });
  for (const f of ['src', 'hooks', 'package.json', 'tsconfig.json']) fs.cpSync(path.join(PLUGIN, f), path.join(tujuan, f), { recursive: true });
  const nm = path.join(tujuan, 'node_modules');
  fs.symlinkSync(path.join(PLUGIN, 'node_modules'), nm, 'junction');
  tautan.push(nm);
  bersih.push(() => { try { fs.rmdirSync(nm); } catch { fs.unlinkSync(nm); } });
}
function folderSementara(awalan: string) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), awalan));
  // tautan node_modules dilepas dulu (LIFO); bila masih ada, folder dibiarkan supaya node_modules asli tidak ikut terhapus
  bersih.push(() => { if (!tautan.some((t) => t.startsWith(d) && fs.existsSync(t))) fs.rmSync(d, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); });
  return d;
}
const portBebas = () => new Promise<number>((ok) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = (s.address() as net.AddressInfo).port; s.close(() => ok(p)); }); });
/** Env bersih: tanpa CREW_* dari luar; folder rumah diganti supaya lokasi bawaan jatuh di folder sementara. */
function envUji(rumah: string, port: number, extra: Record<string, string> = {}) {
  const e: Record<string, string> = {};
  for (const [k, v] of Object.entries(process.env)) if (v !== undefined && !/^(CREW_|E2E_)/.test(k)) e[k] = v;
  return { ...e, USERPROFILE: rumah, HOME: rumah, CREW_PORT: String(port), CREW_WORK_ROOT: path.join(rumah, 'kerja'), CREW_CLAUDE_BIN: 'claude-tidak-ada', ...extra };
}
const sehat = (port: number) => expect.poll(() => fetch(`http://127.0.0.1:${port}/api/health`).then((r) => r.status, () => 0), { timeout: 30_000 }).toBe(200);
const matikanPohon = (pid: number) => { spawnSync('taskkill', ['/pid', String(pid), '/T', '/F']); };
function matikanPort(port: number) {
  const baris = spawnSync('netstat', ['-ano'], { encoding: 'utf8' }).stdout.split('\n').find((l) => l.includes(`127.0.0.1:${port} `) && l.includes('LISTENING'));
  if (baris) matikanPohon(Number(baris.trim().split(/\s+/).at(-1)));
}
const portMati = (port: number) => expect.poll(() => fetch(`http://127.0.0.1:${port}/api/health`).then(() => 'hidup', () => 'mati'), { timeout: 10_000 }).toBe('mati');
const hook = (port: number, data: Record<string, unknown>, signal?: AbortSignal) =>
  fetch(`http://127.0.0.1:${port}/hook/desktop`, { method: 'POST', signal, headers: { 'content-type': 'application/json', 'x-crew-hook': '1' }, body: JSON.stringify(data) });
const namaGedung = async (port: number) => ((await (await fetch(`http://127.0.0.1:${port}/api/city`)).json()) as { buildings: { name: string }[] }).buildings.map((b) => b.name);

function jalankanMain(dirPlugin: string, env: Record<string, string>): ChildProcess {
  const p = spawn(process.execPath, ['--import', 'tsx', 'src/main.ts'], { cwd: dirPlugin, env, stdio: 'ignore' });
  bersih.push(() => matikanPohon(p.pid!));
  return p;
}

test('F6-4a tiap hal yang menunggu mengirim Web Push tepat satu kali', async () => {
  const rumah = folderSementara('crew-push-');
  const plugin = path.join(rumah, 'plugin');
  salinPlugin(plugin);
  fs.mkdirSync(path.join(rumah, 'kerja', 'proyek-push'), { recursive: true });
  // Hanya batas jaringan yang ditiru: https.request ke layanan push dicatat, tidak dikirim keluar.
  const catatan = path.join(rumah, 'push.log');
  const tiruan = path.join(rumah, 'tiruan-https.mjs');
  fs.writeFileSync(tiruan, `import https from 'node:https'; import fs from 'node:fs'; import { EventEmitter } from 'node:events';
https.request = (o, cb) => { const req = new EventEmitter(); req.setTimeout = () => req; req.destroy = () => {}; req.write = () => true;
  req.end = () => { fs.appendFileSync(${JSON.stringify(catatan)}, String(o.hostname) + String(o.path) + '\\n'); const res = new EventEmitter(); res.statusCode = 201; res.headers = {}; res.setEncoding = () => {}; setImmediate(() => { cb(res); res.emit('data', ''); res.emit('end'); }); };
  return req; };`);
  const port = await portBebas();
  jalankanMain(plugin, envUji(rumah, port, { NODE_OPTIONS: `--import ${pathToFileURL(tiruan).href}` }));
  await sehat(port);
  const ecdh = crypto.createECDH('prime256v1');
  const sub = await fetch(`http://127.0.0.1:${port}/api/push/subscriptions`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ endpoint: 'https://fcm.googleapis.com/fcm/send/uji-qa', keys: { p256dh: ecdh.generateKeys('base64url'), auth: crypto.randomBytes(16).toString('base64url') } }) });
  expect(sub.ok, `langganan ${sub.status}`).toBe(true);
  const kiriman = () => (fs.existsSync(catatan) ? fs.readFileSync(catatan, 'utf8').split('\n').filter((l) => l.includes('uji-qa')).length : 0);
  const cwd = path.join(rumah, 'kerja', 'proyek-push');
  const sid = crypto.randomUUID();
  const dasar = { session_id: sid, cwd };
  await hook(port, { ...dasar, hook_event_name: 'SessionStart' });
  const batal = new AbortController();
  bersih.push(() => batal.abort());
  const izin = (command: string, c: AbortController) => void hook(port, { ...dasar, hook_event_name: 'PermissionRequest', tool_name: 'Bash', tool_input: { command } }, c.signal).catch(() => {});
  izin('npm test', batal);
  await expect.poll(kiriman).toBe(1);
  // Kejadian lain dan pembacaan ulang tidak boleh mengirim ulang untuk item yang sama.
  for (let i = 0; i < 4; i++) {
    await hook(port, { ...dasar, hook_event_name: 'PreToolUse', tool_name: 'Read', tool_use_id: `u${i}`, tool_input: {} });
    await fetch(`http://127.0.0.1:${port}/api/waiting`);
  }
  await expect(async () => expect(kiriman()).toBe(1)).toPass({ timeout: 2000 });
  const batal2 = new AbortController();
  bersih.push(() => batal2.abort());
  izin('npm run dua', batal2);
  await expect.poll(kiriman).toBe(2); // hal menunggu kedua = tepat satu kiriman tambahan
  const daftar = (await (await fetch(`http://127.0.0.1:${port}/api/waiting`)).json()) as { items: unknown[] };
  expect(daftar.items).toHaveLength(2);
});

test('F7-1b server dari tata letak plugin terpasang (cache/<plugin>/<versi>) membaca perintah plugin ryama-kit', async () => {
  const rumah = folderSementara('crew-pasang-');
  const cache = path.join(rumah, '.claude', 'plugins', 'cache', 'ryama-kit');
  const terpasang = path.join(cache, 'crew-control', '9.9.9');
  salinPlugin(terpasang);
  fs.cpSync(CMD_DIR, path.join(cache, 'fullstack-dev', '9.9.9', 'commands'), { recursive: true });
  fs.mkdirSync(path.join(rumah, 'kerja'), { recursive: true });
  const port = await portBebas();
  jalankanMain(terpasang, envUji(rumah, port));
  await sehat(port);
  const { commands } = (await (await fetch(`http://127.0.0.1:${port}/api/commands`)).json()) as { commands: { name: string }[] };
  expect(commands.map((c) => c.name)).toContain('/fullstack-dev:run');
});

test('F11-1 hook sesi, npm start, dan Task Scheduler (folder kerja lain) memakai satu database bawaan yang sama', async () => {
  const rumah = folderSementara('crew-f11-');
  const plugin = path.join(rumah, 'plugin');
  salinPlugin(plugin);
  const kerja = path.join(rumah, 'kerja');
  for (const n of ['lewat-hook', 'lewat-npm', 'lewat-jadwal']) fs.mkdirSync(path.join(kerja, n), { recursive: true });
  const port = await portBebas();
  const env = envUji(rumah, port);
  bersih.push(() => matikanPort(port));
  const sesi = (n: string) => hook(port, { session_id: crypto.randomUUID(), hook_event_name: 'SessionStart', cwd: path.join(kerja, n) });
  const restart = async () => { matikanPort(port); await portMati(port); };
  const npm = (args: string[], cwd: string) => {
    const p = spawn('npm', args, { cwd, env, stdio: 'ignore', shell: true });
    bersih.push(() => matikanPohon(p.pid!));
  };
  // 1. hook SessionStart menyalakan server
  spawnSync(process.execPath, [path.join(plugin, 'hooks', 'start-server.cjs')], { env, cwd: kerja, timeout: 15_000 });
  await sehat(port);
  await sesi('lewat-hook');
  await restart();
  // 2. npm start
  npm(['start'], plugin);
  await sehat(port);
  expect(await namaGedung(port)).toContain('lewat-hook');
  await sesi('lewat-npm');
  await restart();
  // 3. Task Scheduler: perintah sama dari folder kerja lain
  npm(['--prefix', `"${plugin}"`, 'start'], os.tmpdir());
  await sehat(port);
  await sesi('lewat-jadwal');
  expect((await namaGedung(port)).sort()).toEqual(['lewat-hook', 'lewat-jadwal', 'lewat-npm']);
  const bawaan = path.join(rumah, '.claude', 'crew-control', 'crew.db');
  const db = new DatabaseSync(bawaan, { readOnly: true });
  expect((db.prepare('SELECT COUNT(*) AS n FROM projects').get() as { n: number }).n).toBe(3);
  db.close();
  expect(fs.existsSync(path.join(plugin, 'data', 'crew.db')), 'tidak ada DB kedua di folder plugin').toBe(false);
});

test('F11-2 e2e menolak port dan DB dashboard asli, dan menulis ke DB sementara', async ({ request }) => {
  const jalan = (extra: Record<string, string>) => spawnSync(process.execPath, ['--import', 'tsx', 'tests/e2e/server.ts'], {
    cwd: PLUGIN, encoding: 'utf8', timeout: 20_000, env: { ...process.env as Record<string, string>, ...extra },
  });
  const asliPort = jalan({ E2E_PORT: '4780' });
  expect(asliPort.status).toBe(1);
  expect(asliPort.stderr).toContain('e2e menolak jalan di port 4780');
  const asliDb = jalan({ E2E_PORT: String(PORT + 7), CREW_DB: path.join(os.homedir(), '.claude', 'crew-control', 'crew.db') });
  expect(asliDb.status).toBe(1);
  expect(asliDb.stderr).toContain('CREW_DB menunjuk DB bawaan');
  expect(PORT).not.toBe(4780);
  await session(request, mkdir('f112-jejak')).mulai();
  const db = new DatabaseSync(path.join(os.tmpdir(), 'crew-e2e.db'), { readOnly: true });
  expect((db.prepare("SELECT COUNT(*) AS n FROM projects WHERE name = 'f112-jejak'").get() as { n: number }).n).toBe(1);
  db.close();
});

test('SEC-3 kartu izin: tiap baris perintah tampil di baris sendiri dan ekor isi panjang bisa digulir sampai terlihat (HP dan laptop)', async ({ page, request }) => {
  const dir = path.join(process.env.E2E_ROOT!, 'f61c-baris');
  fs.mkdirSync(dir, { recursive: true });
  const command = ['echo BARIS-SATU', ...Array.from({ length: 30 }, (_, i) => `echo isi-${i}`), 'git push EKOR-AKHIR'].join('\n');
  const putus = new AbortController();
  const sid = crypto.randomUUID();
  const kirim = (data: object, signal?: AbortSignal) => fetch(`http://127.0.0.1:${Number(process.env.E2E_PORT ?? 4791)}/hook/desktop`, {
    method: 'POST', signal, headers: { 'content-type': 'application/json', 'x-crew-hook': '1' }, body: JSON.stringify({ session_id: sid, cwd: dir, ...data }),
  });
  await kirim({ hook_event_name: 'SessionStart', source: 'startup' });
  void kirim({ hook_event_name: 'PermissionRequest', tool_name: 'Bash', tool_input: { command } }, putus.signal).catch(() => {});
  for (const [w, h] of [[375, 812], [1440, 900]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.goto('/tunggu');
    const kode = page.getByText('echo BARIS-SATU').filter({ hasText: 'EKOR-AKHIR' }).last();
    await expect(kode).toBeVisible();
    await page.screenshot({ path: path.join(process.env.E2E_ROOT!, '..', `qa-ulang-izin-${w}.png`) });
    const ukur = await kode.evaluate((el) => {
      const teks = el.firstChild as Text;
      const atas = (cari: string) => { const r = document.createRange(); const i = teks.data.indexOf(cari); r.setStart(teks, i); r.setEnd(teks, i + cari.length); return r.getBoundingClientRect().top; };
      const jarak = atas('echo isi-0') - atas('echo BARIS-SATU');
      const gulung = el.scrollHeight - el.clientHeight;
      return { jarak, gulung, overflow: getComputedStyle(el).overflowY, tinggi: el.clientHeight };
    });
    expect(ukur.jarak, `baris kedua di bawah baris pertama (${w})`).toBeGreaterThan(8);
    expect(ukur.tinggi, `kartu dibatasi tingginya (${w})`).toBeLessThan(h);
    expect(ukur.gulung > 0 && ['auto', 'scroll'].includes(ukur.overflow), `isi panjang bisa digulir (${w})`).toBe(true);
    // Gulir dengan roda tetikus di atas kotak, lalu ekor perintah harus benar-benar ada di dalam kotak yang terlihat.
    await kode.hover();
    await page.mouse.wheel(0, 5000);
    await expect.poll(() => kode.evaluate((el) => el.scrollHeight - el.clientHeight - el.scrollTop)).toBeLessThanOrEqual(1);
  }
  putus.abort();
});
