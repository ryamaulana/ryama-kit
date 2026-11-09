import fs from 'node:fs';
import { expect, test } from '@playwright/test';
import { cleanup, shot, start, statusOf, waitStatus } from './helpers.js';
test.afterEach(async ({ request }) => { await cleanup(request); });

const composer = (page: import('@playwright/test').Page) => page.getByRole('textbox', { name: 'Pesan ke orkestrator' });
const nodeBtn = (page: import('@playwright/test').Page, status: string) => page.getByRole('group', { name: /^Alur tim/ }).getByRole('button', { name: new RegExp(`, ${status}\. Buka detail$`) });

test('F4-09 Run Selesai: agent yang tidak ikut jalan tampil Dilewati di node', async ({ page, request }) => {
  const { run, pid } = await start(request, 'f409', '[ok] x');
  await waitStatus(request, run.id, 'done');
  await page.goto('/proyek/' + pid);
  await expect(nodeBtn(page, 'Dilewati').first()).toBeVisible();
  await shot(page, 'f4-09-dilewati');
});

test('F4-10 Agent yang selesai bekerja tampil Selesai di node', async ({ page, request }) => {
  const { run, pid } = await start(request, 'f410', '[agen-selesai] x');
  await waitStatus(request, run.id, 'done');
  await page.goto('/proyek/' + pid);
  await expect(nodeBtn(page, 'Selesai').first()).toBeVisible();
  await shot(page, 'f4-10-selesai');
});

test('F4-11 Agent yang gagal tampil Gagal di node', async ({ page, request }) => {
  const { run, pid } = await start(request, 'f411', '[agen-gagal] x');
  await waitStatus(request, run.id, 'done');
  await page.goto('/proyek/' + pid);
  await expect(nodeBtn(page, 'Gagal').first()).toBeVisible();
  await shot(page, 'f4-11-gagal');
});

test('F5-10 Lanjut dengan mengetik ditolak: teks ketikan tetap di kotak ketik dan run tetap Selesai', async ({ page, request }) => {
  const { run, pid, dir } = await start(request, 'f510', '[ok] x');
  await waitStatus(request, run.id, 'done');
  fs.rmSync(dir, { recursive: true, force: true });
  await page.goto('/proyek/' + pid);
  await composer(page).fill('pesan penting saya');
  await composer(page).press('Enter');
  await expect(page.getByRole('alert').first()).toBeVisible({ timeout: 5000 });
  await expect(composer(page)).toHaveValue('pesan penting saya');
  expect(await statusOf(request, run.id)).toBe('done');
});
