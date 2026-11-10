import { expect, test } from '@playwright/test';
import { cleanup, start, waitStatus } from './helpers.js';
test.afterEach(async ({ request }) => { await cleanup(request); });

// Kunci bug pemilik 2026-11-09 (F2): run berstatus done tampil "Dihentikan", dan bar Agent (HP) menghitung "selesai" kurang dari agent berstatus done.

test('F2-BUG-01 Run done tampil Selesai (bukan Dihentikan) di layar proyek desktop dan di daftar proyek', async ({ page, request }) => {
  const { run, pid } = await start(request, 'qabug01', '[agen-ulang] x');
  await waitStatus(request, run.id, 'done');
  await page.goto('/proyek/' + pid);
  const bar = page.locator('main header');
  await expect(bar.getByText('Selesai', { exact: true })).toBeVisible();
  await expect(bar.getByText('Dihentikan')).toHaveCount(0);
  await page.goto('/');
  await expect(page.getByText('Dihentikan')).toHaveCount(0);
});

test('F2-BUG-02 HP: bar Agent menulis jumlah selesai sama dengan pemanggilan agent berstatus done (3 pemanggilan fe = 3 selesai)', async ({ page, request }) => {
  const { run, pid } = await start(request, 'qabug02', '[agen-ulang] x');
  await waitStatus(request, run.id, 'done');
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/proyek/' + pid);
  await expect(page.locator('.agent-strip__text')).toHaveText(/3 selesai/);
  await expect(page.locator('main header').getByText('Dihentikan')).toHaveCount(0);
});
