import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { getRun, shot, start, statusOf, waitStatus } from './helpers.js';
test.afterEach(async ({ request }) => { await (await import('./helpers.js')).cleanup(request); });

const topbar = (page: import('@playwright/test').Page) => page.locator('main header');
const composer = (page: import('@playwright/test').Page) => page.getByRole('textbox', { name: 'Pesan ke orkestrator' });

test('F5-01 Run Selesai dilanjutkan dengan mengetik: sesi sama, run sama kembali Jalan, model sama, tidak ada run baru', async ({ page, request }) => {
  const { run, pid } = await start(request, 'f501', '[ok] x', 'haiku');
  await waitStatus(request, run.id, 'done');
  await page.goto('/proyek/' + pid);
  await composer(page).fill('lanjutkan ya');
  await composer(page).press('Enter');
  await expect(page.getByRole('log').getByText(/lanjut:/).first()).toBeVisible({ timeout: 10_000 });
  const after = await getRun(request, run.id);
  expect(after.run.id).toBe(run.id);
  expect(after.run.model).toBe('haiku');
  expect(JSON.stringify(after.messages)).toContain(`lanjut:${run.sessionId}:lanjutkan ya:haiku`); // agent menerima sesi sebelumnya (resume) dan model sama
  const all = await (await request.get('/api/runs')).json();
  const list = (Array.isArray(all) ? all : all.runs).filter((r: { project: string }) => r.project.endsWith('f501'));
  expect(list).toHaveLength(1);
  await waitStatus(request, run.id, 'done'); // selesai lagi -> tetap satu run
  expect((await getRun(request, run.id)).messages.length).toBeGreaterThan(after.messages.length - 1);
});

test('F5-02 Run Selesai tetapi folder dihapus: pesan ditolak dengan alasan dan run tetap Selesai', async ({ page, request }) => {
  const { run, pid, dir } = await start(request, 'f502', '[ok] x');
  await waitStatus(request, run.id, 'done');
  fs.rmSync(dir, { recursive: true, force: true });
  await page.goto('/proyek/' + pid);
  await composer(page).fill('halo?');
  await composer(page).press('Enter');
  await expect(page.getByRole('alert').first()).toBeVisible({ timeout: 5000 });
  expect(await statusOf(request, run.id)).toBe('done');
});

test('F5-03 Pertanyaan berpilihan: pilihan sebagai tombol; memilih meneruskan jawaban dan agent lanjut', async ({ page, request }) => {
  const { run, pid, dir } = await start(request, 'f503', '[tanya] x');
  await page.goto('/proyek/' + pid);
  const card = page.getByRole('region', { name: /^Pertanyaan dari/ });
  await expect(card.getByRole('button', { name: /^Merah/ })).toBeVisible();
  await shot(page, 'f5-03-pertanyaan');
  await page.setViewportSize({ width: 375, height: 812 });
  await shot(page, 'f5-03-pertanyaan');
  await card.getByRole('button', { name: /^Merah/ }).click();
  await expect(page.getByRole('log').getByText('jawaban diterima: Merah')).toBeVisible({ timeout: 5000 });
  expect(fs.readFileSync(path.join(dir, 'jawaban.txt'), 'utf8')).toBe('Merah');
  await waitStatus(request, run.id, 'done');
});

test('F5-03b Pertanyaan dijawab dengan ketikan sendiri', async ({ page, request }) => {
  const { pid, dir } = await start(request, 'f503b', '[tanya] x');
  await page.goto('/proyek/' + pid);
  const card = page.getByRole('region', { name: /^Pertanyaan dari/ });
  await card.getByRole('button', { name: /^Lainnya/ }).click();
  await card.getByPlaceholder('Ketik jawabanmu sendiri').fill('Ungu muda');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('log').getByText('jawaban diterima: Ungu muda')).toBeVisible({ timeout: 5000 });
  expect(fs.readFileSync(path.join(dir, 'jawaban.txt'), 'utf8')).toBe('Ungu muda');
});

test('F5-04a Izin: Tolak dengan alasan diteruskan ke agent', async ({ page, request }) => {
  const { pid } = await start(request, 'f504a', '[izin] x');
  await page.goto('/proyek/' + pid);
  const card = page.getByRole('region', { name: /^Izin Write/ });
  await expect(card).toBeVisible();
  await card.getByRole('button', { name: 'Tolak' }).click();
  await page.getByLabel('Alasan penolakan (boleh kosong)').fill('jangan tulis di luar proyek');
  await page.getByRole('button', { name: 'Kirim penolakan' }).click();
  await expect(page.getByRole('log').getByText(/izin:deny:.*jangan tulis di luar proyek/)).toBeVisible({ timeout: 5000 });
});

test('F5-04b Izin: Setujui meneruskan izin ke agent', async ({ page, request }) => {
  const { pid } = await start(request, 'f504b', '[izin-bahaya] x');
  await page.goto('/proyek/' + pid);
  await page.getByRole('region', { name: /^Izin Bash/ }).getByRole('button', { name: 'Setujui', exact: true }).click();
  await expect(page.getByRole('log').getByText('bahaya:allow')).toBeVisible({ timeout: 5000 });
});

test('F5-04c Izin: Selalu setujui menyimpan aturan untuk proyek itu', async ({ page, request }) => {
  const { pid } = await start(request, 'f504c', '[izin] x');
  await page.goto('/proyek/' + pid);
  await page.getByRole('region', { name: /^Izin Write/ }).getByRole('button', { name: 'Selalu setujui' }).click();
  await expect(page.getByRole('log').getByText('izin:allow')).toBeVisible({ timeout: 5000 });
  const proj = await (await request.get('/api/projects/' + pid)).json();
  expect(JSON.stringify(proj)).toMatch(/Write/);
  await page.screenshot({ path: path.join(path.resolve(import.meta.dirname, '..', '..', 'docs', 'screenshots'), 'qa-fase1-f5-04-izin-1440.png') });
});

test('F5-05a Pesan ketikan masuk ke sesi run aktif', async ({ page, request }) => {
  const { run, pid } = await start(request, 'f505a', '[stop] x');
  await page.goto('/proyek/' + pid);
  await composer(page).fill('dahulukan bug login');
  await composer(page).press('Enter');
  await expect(page.getByRole('log').getByText('dahulukan bug login')).toBeVisible();
  expect(JSON.stringify((await getRun(request, run.id)).messages)).toContain('dahulukan bug login');
  await expect(page.getByText(/terkirim saat lanjut/i)).toHaveCount(0);
});

test('F5-05b Pesan saat run dijeda ditandai "terkirim saat lanjut" dan dikirim saat dilanjutkan', async ({ page, request }) => {
  const { pid } = await start(request, 'f505b', '[stop] x');
  await page.goto('/proyek/' + pid);
  await page.getByRole('button', { name: 'Jeda', exact: true }).click();
  await expect(topbar(page).getByText('Dijeda')).toBeVisible({ timeout: 10_000 });
  await composer(page).fill('tunggu dulu');
  await composer(page).press('Enter');
  await expect(page.getByText('Menunggu Lanjut')).toBeVisible();
  await page.getByRole('button', { name: 'Lanjut', exact: true }).click();
  await expect(page.getByText(/terkirim saat lanjut/i)).toBeVisible({ timeout: 10_000 });
  await expect(topbar(page).getByText('Jalan', { exact: true })).toBeVisible({ timeout: 10_000 });
});

test('F5-06 Jawaban dari dua perangkat: yang pertama dipakai, perangkat kedua melihat "sudah dijawab" dalam 2 detik', async ({ page, browser, request }) => {
  const { run, pid } = await start(request, 'f506', '[tanya] x');
  const other = await browser.newPage();
  let release!: () => void;
  const held = new Promise<void>((r) => { release = r; });
  await other.route(new RegExp("/answer$"), async (route) => { await held; await route.continue(); }); // jawaban perangkat kedua tiba belakangan
  await page.goto('/proyek/' + pid);
  await other.goto('/proyek/' + pid);
  await expect(page.getByRole('region', { name: /^Pertanyaan dari/ })).toBeVisible();
  await expect(other.getByRole('region', { name: /^Pertanyaan dari/ })).toBeVisible();
  await other.getByRole('region', { name: /^Pertanyaan dari/ }).getByRole('button', { name: /^Biru/ }).click(); // tertahan di jaringan
  await page.getByRole('region', { name: /^Pertanyaan dari/ }).getByRole('button', { name: /^Merah/ }).click();
  await expect(page.getByRole('log').getByText(/Merah/).first()).toBeVisible();
  release();
  await expect(other.getByRole('log').getByText('Warna favorit? → Merah')).toBeVisible({ timeout: 2000 }); // perangkat kedua melihat jawaban pemenang (Merah), bukan Biru
  await expect(other.getByRole('region', { name: /^Pertanyaan dari/ })).toHaveCount(0);
  const msg = (await getRun(request, run.id)).messages.find((m: { kind: string }) => m.kind === 'question');
  const late = await request.post(`/api/runs/${run.id}/messages/${msg.id}/answer`, { data: { kind: 'question', answers: { 'Warna favorit?': 'Biru' } } });
  expect(late.status()).toBe(409);
  await other.close();
});

test('F5-07 Pertanyaan > 4 pilihan dan multi-pilih tetap bisa dijawab sesuai format aslinya', async ({ page, request }) => {
  const { pid, dir } = await start(request, 'f507', '[tanya6] x');
  await page.goto('/proyek/' + pid);
  const card = page.getByRole('region', { name: /^Pertanyaan dari/ });
  await expect(card.getByText('Pilih satu atau lebih.')).toBeVisible();
  await card.getByText('Merah', { exact: true }).click();
  await card.getByText('Oranye', { exact: true }).click();
  await card.getByRole('button', { name: 'Kirim jawaban' }).click();
  await expect(page.getByRole('log').getByText(/jawaban diterima:.*Merah.*Oranye/)).toBeVisible({ timeout: 5000 });
  expect(fs.readFileSync(path.join(dir, 'jawaban.txt'), 'utf8')).toMatch(/Merah.*Oranye/);
});

test('F5-08 Teks agent berisi HTML/markdown berbahaya ditampilkan sebagai teks aman', async ({ page, request }) => {
  const { pid } = await start(request, 'f508', '[html] x');
  let dialog = false;
  page.on('dialog', (d) => { dialog = true; void d.dismiss(); });
  await page.goto('/proyek/' + pid);
  await expect(page.getByRole('log').getByText('<img src=x onerror=alert(1)>', { exact: false })).toBeVisible();
  await expect(page.getByRole('log').locator('img')).toHaveCount(0);
  await page.waitForLoadState('networkidle');
  expect(dialog).toBe(false);
});

test('F5-09 Melanjutkan run Selesai saat proyek punya run aktif lain ditolak dengan alasan', async ({ request }) => {
  const a = await start(request, 'f509', '[ok] x');
  await waitStatus(request, a.run.id, 'done');
  const b = await request.post('/api/runs', { data: { project: a.dir, teamId: 'fullstack', commandId: 'bebas', prompt: '[stop] y', model: 'sonnet' } });
  expect(b.status()).toBe(201);
  const res = await request.post(`/api/runs/${a.run.id}/messages`, { data: { text: 'lanjut dong' } });
  expect(res.status()).toBeGreaterThanOrEqual(400);
  expect((await res.json()).error?.message).toBeTruthy();
  expect(await statusOf(request, a.run.id)).toBe('done');
});
