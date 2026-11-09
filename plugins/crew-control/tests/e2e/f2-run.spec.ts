import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { projectId } from '../../src/projects.js';
import { getRun, mkdir, ROOT, shot, start, statusOf, uiStart, waitStatus } from './helpers.js';
test.afterEach(async ({ request }) => { await (await import('./helpers.js')).cleanup(request); });

const topbar = (page: import('@playwright/test').Page) => page.locator('main header');

test('F2-01 Run baru: Enter -> dalam 5 detik berstatus Jalan dan event pertama muncul', async ({ page, request }) => {
  await uiStart(page, 'f201', '[stop] kerjakan sesuatu');
  const q = () => request.get('/api/runs?project=' + encodeURIComponent(mkdir('f201')));
  await expect.poll(async () => (await (await q()).json()).runs[0]?.status, { timeout: 5000 }).toBe('running');
  await page.waitForTimeout(500);
  const urlAfterEnter = page.url();
  await page.goto('/proyek/' + projectId(mkdir('f201'))); // buka layar proyek lewat id benar; navigasi otomatis dicek di akhir
  await expect(topbar(page).getByText('Jalan', { exact: true })).toBeVisible({ timeout: 5000 });
  // event pertama: langkah alat tampil di Chat
  await expect(page.getByRole('log').getByText(/langkah/)).toBeVisible({ timeout: 5000 });
  await shot(page, 'f2-01-jalan');
  await page.setViewportSize({ width: 375, height: 812 });
  await shot(page, 'f2-01-jalan');
  expect(urlAfterEnter, 'setelah Enter, UI harus pindah ke /proyek/<id> proyek itu').toMatch(/\/proyek\/[0-9a-f]{12}$/);
});

test('F2-02 Model tampil sebagai daftar pilihan (nama + keterangan), tanpa kolom ketik nama model', async ({ page }) => {
  await page.goto('/baru');
  await page.getByRole('button', { name: /^Model:/ }).click();
  const list = page.getByRole('listbox', { name: 'Model' });
  await expect(list.getByRole('option')).toHaveCount(3);
  await expect(list.getByRole('option', { name: 'Opus Paling mampu, paling boros kuota' })).toBeVisible();
  await expect(list.getByRole('option', { name: 'Haiku Tercepat dan paling hemat' })).toBeVisible();
  await expect(page.getByRole('textbox')).toHaveCount(1); // hanya kotak isi; tidak ada kolom nama model
  await expect(page.getByRole('textbox', { name: /model/i })).toHaveCount(0);
  await page.screenshot({ path: path.join(path.resolve(import.meta.dirname, '..', '..', 'docs', 'screenshots'), 'qa-fase1-f2-02-model-1440.png') });
});

test('F2-03 Pilih Haiku lalu Mulai -> run menampilkan model Haiku', async ({ page, request }) => {
  await uiStart(page, 'f203', '[stop] x', 'Haiku');
  await expect(page).toHaveURL(/\/proyek\//);
  const r = (await (await request.get('/api/runs?project=' + encodeURIComponent(mkdir('f203')))).json()).runs[0];
  expect(r.model).toBe('haiku');
  await page.goto('/proyek/' + projectId(mkdir('f203')));
  await expect(page.locator('main').getByText(/haiku/i).first()).toBeVisible();
});

test('F2-04 Run baru dibuka lagi di perangkat yang sama -> folder dan model run terakhir terpilih; belum pernah -> bawaan server', async ({ page, browser }) => {
  const fresh = await browser.newPage();
  await fresh.goto('/baru');
  await expect(fresh.getByRole('button', { name: /^Model: Sonnet/ })).toBeVisible();
  await expect(fresh.getByRole('button', { name: /^Folder:.*crew-e2e-root/ })).toBeVisible();
  await fresh.close();
  await uiStart(page, 'f204', '[stop] x', 'Opus');
  await expect(page).toHaveURL(/\/proyek\//);
  await page.goto('/baru');
  await expect(page.getByRole('button', { name: /^Model: Opus/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Folder:.*f204/ })).toBeVisible();
});

test('F2-05 Tidak memilih model -> run memakai model bawaan server dan tersimpan di run', async ({ page, request }) => {
  await uiStart(page, 'f205', '[stop] x');
  await expect(page).toHaveURL(/\/proyek\/([0-9a-f]+)/);
  const r = (await (await request.get('/api/runs?project=' + encodeURIComponent(mkdir('f205')))).json()).runs[0];
  expect(r.model).toBe('sonnet');
});

test('F2-06 Pemilih folder: 3 tingkat atau lebih bisa dibuka dan dipilih; jejak mulai dari folder kerja, tanpa jalan naik', async ({ page }) => {
  mkdir('f206', 'a', 'b', 'c');
  await page.goto('/baru');
  await page.getByRole('button', { name: /^Folder:/ }).click();
  const dlg = page.getByRole('dialog', { name: 'Pilih folder' });
  for (const n of ['f206', 'a', 'b', 'c']) await dlg.getByRole('button', { name: n, exact: true }).click();
  const crumbs = dlg.getByRole('navigation', { name: 'Jejak folder' });
  await expect(crumbs.getByRole('listitem').first()).toContainText('crew-e2e-root');
  await expect(crumbs.getByRole('listitem').last()).toContainText('c');
  await expect(dlg.getByRole('button', { name: /naik|induk|\.\./i })).toHaveCount(0);
  await dlg.getByRole('button', { name: /^Pakai / }).click();
  await expect(page.getByRole('button', { name: /^Folder:.*f206.*a.*b.*c/ })).toBeVisible();
});

test('F2-07 dan F2-08 Peringatan folder kerja tampil hanya bila folder = folder kerja', async ({ page }) => {
  await page.goto('/baru');
  await expect(page.getByText(/^Agent bisa mengubah semua isi .*crew-e2e-root tanpa bertanya.$/)).toBeVisible();
  mkdir('f208');
  await page.getByRole('button', { name: /^Folder:/ }).click();
  await page.getByRole('button', { name: 'Pilih f208' }).click();
  await expect(page.getByText(/Agent bisa mengubah semua isi/)).toHaveCount(0);
});

test('F2-09 Stop menghentikan run dalam 10 detik, status Dihentikan, berkas di folder tetap ada', async ({ page, request }) => {
  const { run, pid, dir } = await start(request, 'f209', '[stop] x');
  fs.writeFileSync(path.join(dir, 'belum-commit.txt'), 'jangan dibuang');
  await page.goto('/proyek/' + pid);
  await page.getByRole('button', { name: 'Stop', exact: true }).click();
  await page.getByRole('button', { name: 'Hentikan', exact: true }).click();
  await expect(topbar(page).getByText('Dihentikan')).toBeVisible({ timeout: 10_000 });
  expect(await statusOf(request, run.id)).toBe('stopped');
  expect(fs.readFileSync(path.join(dir, 'belum-commit.txt'), 'utf8')).toBe('jangan dibuang');
});

test('F2-10 Jeda menahan run; Lanjut meneruskan di run dan sesi yang sama', async ({ page, request }) => {
  const { run, pid } = await start(request, 'f210', '[stop] x');
  await page.goto('/proyek/' + pid);
  await page.getByRole('button', { name: 'Jeda', exact: true }).click();
  await expect(topbar(page).getByText('Dijeda')).toBeVisible({ timeout: 10_000 });
  await page.getByRole('button', { name: 'Lanjut', exact: true }).click();
  await expect(topbar(page).getByText('Jalan', { exact: true })).toBeVisible({ timeout: 10_000 });
  const after = await getRun(request, run.id);
  expect(after.run.id).toBe(run.id);
  expect(after.run.sessionId).toBe(run.sessionId);
});

test('F2-11 Satu proyek hanya satu run aktif; Mulai kedua ditolak dengan pesan dan tautan ke run aktif', async ({ page, request }) => {
  const { run, dir } = await start(request, 'f211', '[stop] x');
  const second = await request.post('/api/runs', { data: { project: dir, teamId: 'fullstack', commandId: 'bebas', prompt: 'kedua', model: 'sonnet' } });
  expect(second.status()).toBe(409);
  await uiStart(page, 'f211', 'kedua lewat UI');
  const alert = page.getByRole('alert').filter({ hasText: /./ });
  await expect(alert).toBeVisible();
  await expect(alert.getByRole('link')).toHaveAttribute('href', /\/proyek\//);
  expect(await statusOf(request, run.id)).toBe('running');
});

test('F2-12 Tiga proyek berjalan bersamaan tanpa data tercampur', async ({ page, request }) => {
  const a = await start(request, 'f212-a', '[stop] isi-A');
  const b = await start(request, 'f212-b', '[stop] isi-B');
  const c = await start(request, 'f212-c', '[stop] isi-C');
  for (const [x, own, other] of [[a, 'isi-A', 'isi-B'], [b, 'isi-B', 'isi-C'], [c, 'isi-C', 'isi-A']] as const) {
    await page.goto('/proyek/' + x.pid);
    await expect(page.locator('main header').getByText(`[stop] ${own}`)).toBeVisible();
    await expect(page.locator('main').getByText(other)).toHaveCount(0);
    expect((await getRun(request, x.run.id)).run.status).toBe('running');
  }
  await page.goto('/');
  await expect(page.getByRole('link', { name: /^f212-[abc]$/ })).toHaveCount(3);
});

test('F2-13 Folder proyek baru hanya di bawah folder kerja, kedalaman berapa pun', async ({ request }) => {
  mkdir('f213', 'x');
  const ok = await request.post('/api/folders', { data: { parent: path.join(ROOT, 'f213', 'x'), name: 'baru-dalam' } });
  expect(ok.status()).toBe(201);
  expect(fs.existsSync(path.join(ROOT, 'f213', 'x', 'baru-dalam'))).toBe(true);
  const bad = await request.post('/api/folders', { data: { parent: path.dirname(ROOT), name: 'harus-ditolak' } });
  expect(bad.status()).toBeGreaterThanOrEqual(400);
  expect(fs.existsSync(path.join(path.dirname(ROOT), 'harus-ditolak'))).toBe(false);
  const dotdot = await request.post('/api/folders', { data: { parent: path.join(ROOT, 'f213', '..', '..'), name: 'harus-ditolak2' } });
  expect(dotdot.status()).toBeGreaterThanOrEqual(400);
});

test('F2-14 Run dengan folder di luar folder kerja (termasuk lewat ..) ditolak dan tidak ada sesi', async ({ request }) => {
  const before = (await (await request.get('/api/projects')).json()).projects.length;
  for (const project of [path.dirname(ROOT), path.join(ROOT, 'f213', '..', '..'), 'C:\\Windows']) {
    const res = await request.post('/api/runs', { data: { project, teamId: 'fullstack', commandId: 'bebas', prompt: '[stop] x', model: 'sonnet' } });
    expect(res.status(), project).toBeGreaterThanOrEqual(400);
  }
  expect((await (await request.get('/api/projects')).json()).projects.length).toBe(before);
});

test('F2-15 Model di luar daftar ditolak dengan pesan, tidak diganti diam-diam', async ({ request }) => {
  const dir = mkdir('f215');
  const res = await request.post('/api/runs', { data: { project: dir, teamId: 'fullstack', commandId: 'bebas', prompt: 'x', model: 'gpt-9' } });
  expect(res.status()).toBeGreaterThanOrEqual(400);
  expect((await res.json()).error?.message).toBeTruthy();
});

test('F2-16 Proses claude mati tiba-tiba -> run Gagal dengan alasan dan log terakhir; Lanjutkan membuka sesi di run yang sama', async ({ page, request }) => {
  const { run, pid } = await start(request, 'f216', '[crash] x');
  await waitStatus(request, run.id, 'failed');
  await page.goto('/proyek/' + pid);
  await expect(page.locator('main').getByText('Proses claude berhenti tanpa hasil (kode 3).').first()).toBeVisible();
  await expect(page.locator('main').getByText('boom: sesuatu rusak').first()).toBeVisible();
  const cont = await request.post(`/api/runs/${run.id}/continue`, { data: {} });
  expect(cont.status()).toBeLessThan(300);
  expect((await cont.json()).id).toBe(run.id);
});

test('F2-17 Kena batas pemakaian -> run dijeda berstatus jeda limit dan tampil di Chat', async ({ page, request }) => {
  const { run, pid } = await start(request, 'f217', '[limit] x');
  await expect.poll(() => statusOf(request, run.id), { timeout: 10_000 }).toMatch(/limit/);
  await page.goto('/proyek/' + pid);
  await expect(page.getByRole('log').getByText(/batas|limit/i).first()).toBeVisible();
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /Jeda limit/ })).toBeVisible();
  await shot(page, 'f2-17-jeda-limit');
});
