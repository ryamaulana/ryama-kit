import { expect, test } from '@playwright/test';
import path from 'node:path';
import { projectId } from '../../src/projects.js';
import { cleanup, mkdir, uiStart } from './helpers.js';
test.afterEach(async ({ request }) => { await cleanup(request); });
const OUT = path.resolve(import.meta.dirname, '..', '..', 'docs', 'bukti', 'bug-run-baru-polish');
const sz = [{ w: 1440, h: 900 }, { w: 375, h: 812 }];

test('Terakhir dipakai: label sedang jalan; Layar proyek -> Run baru bawa folder', async ({ page, request }) => {
  await uiStart(page, 'rbp1', '[stop] kerjakan');
  await expect(page).toHaveURL(/\/proyek\//);
  for (const s of sz) {
    await page.setViewportSize({ width: s.w, height: s.h });
    await page.goto('/baru');
    await page.getByRole('button', { name: /^Folder:/ }).click();
    await expect(page.getByRole('button', { name: /^Pakai rbp1, sedang jalan/ })).toBeVisible();
    await page.screenshot({ path: path.join(OUT, `terakhir-${s.w}.png`) });
  }
  // hentikan run, lalu dari Layar proyek tekan Run baru
  const id = projectId(mkdir('rbp1'));
  const runs = await (await request.get('/api/runs?project=' + encodeURIComponent(mkdir('rbp1')))).json();
  await request.post(`/api/runs/${runs.runs[0].id}/stop`, { data: {} });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/proyek/' + id);
  await page.getByRole('button', { name: 'Run baru' }).click();
  await expect(page).toHaveURL(/\/baru\?folder=/);
  await expect(page.getByRole('button', { name: /^Folder:/ })).toContainText('rbp1');
});

test('Memuat dan galat bergaya', async ({ page }) => {
  for (const s of sz) {
    await page.setViewportSize({ width: s.w, height: s.h });
    await page.route('**/api/config', async (r) => {
      await new Promise((x) => setTimeout(x, 2500));
      await r.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ code: 'x', message: 'Server tidak bisa dihubungi.' }) }).catch(() => undefined);
    });
    await page.goto('/baru');
    await expect(page.getByRole('status', { name: 'Memuat Run baru' })).toBeVisible();
    await page.screenshot({ path: path.join(OUT, `memuat-${s.w}.png`) });
    await expect(page.locator('.nr-line--bad')).toBeVisible({ timeout: 15000 });
    await page.screenshot({ path: path.join(OUT, `galat-${s.w}.png`) });
    await page.unrouteAll({ behavior: 'ignoreErrors' });
  }
});
