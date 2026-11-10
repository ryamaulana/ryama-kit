import { expect, test } from '@playwright/test';
import { getRun, mkdir, shot, start, waitStatus } from './helpers.js';
test.afterEach(async ({ request }) => { await (await import('./helpers.js')).cleanup(request); });

const topbar = (page: import('@playwright/test').Page) => page.locator('main header');
const nodes = (page: import('@playwright/test').Page) => page.getByRole('group', { name: /^Alur tim/ }).getByRole('button', { name: /Buka detail$/ });

test('F4-01 Status agent dibedakan dengan teks (dan ikon): Siap, Jalan, Butuh kamu, Dihentikan tampil sebagai kata', async ({ page, request }) => {
  const a = await start(request, 'f401-tanya', '[tanya] x');
  await page.goto('/proyek/' + a.pid);
  await expect(topbar(page).getByText('Butuh kamu')).toBeVisible();
  await expect(page.getByRole('button', { name: /^prd, Siap\. Buka detail$/ })).toBeVisible();
  await expect(page.getByRole('complementary', { name: 'Agent' }).getByText(/siap/i).first()).toBeVisible();
  await shot(page, 'f4-01-status');
  await page.setViewportSize({ width: 375, height: 812 });
  await shot(page, 'f4-01-status');
});

test('F4-02 Event baru memperbarui status dan Chat dalam 1 detik tanpa muat ulang', async ({ page, request }) => {
  const { run, pid } = await start(request, 'f402', '[tanya] x');
  await page.goto('/proyek/' + pid);
  const card = page.getByRole('region', { name: /^Pertanyaan dari/ });
  await expect(card).toBeVisible();
  await page.evaluate(() => { (window as unknown as { __marker: number }).__marker = 1; });
  const msg = (await getRun(request, run.id)).messages.find((m: { kind: string }) => m.kind === 'question');
  const r = await request.post(`/api/runs/${run.id}/messages/${msg.id}/answer`, { data: { kind: 'question', answers: { 'Warna favorit?': 'Biru' } } });
  expect(r.status(), await r.text()).toBeLessThan(300);
  await expect(topbar(page).getByText('Butuh kamu')).toHaveCount(0, { timeout: 1000 });
  await expect(page.getByRole('log').getByText(/Biru/).first()).toBeVisible({ timeout: 1000 });
  expect(await page.evaluate(() => (window as unknown as { __marker?: number }).__marker)).toBe(1); // tanpa muat ulang
});

test('F4-03 12 agent tampil di grafik tanpa saling menimpa; ada zoom, geser, dan pas layar', async ({ page, request }) => {
  const { pid } = await start(request, 'f403', '[stop] x', 'sonnet', 'dua-belas');
  await page.goto('/proyek/' + pid);
  await expect(nodes(page)).toHaveCount(12);
  const boxes = await nodes(page).evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; }));
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i]!, b = boxes[j]!;
    const overlap = a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    expect(overlap, `simpul ${i} dan ${j} saling menimpa`).toBe(false);
  }
  await expect(page.getByRole('button', { name: 'Perbesar peta' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Perkecil peta' })).toBeVisible();
  const vp = page.locator('.flowmap');
  const t0 = await vp.getAttribute('style');
  await page.getByRole('button', { name: 'Perbesar peta' }).click();
  await expect.poll(() => vp.getAttribute('style')).not.toBe(t0);
  await expect(page.getByRole('button', { name: 'Pas layar' })).toBeEnabled();
  await shot(page, 'f4-03-12-agent');
  await page.setViewportSize({ width: 375, height: 812 });
  await shot(page, 'f4-03-12-agent');
});

test('F4-04 Klik agent membuka tab Detail agent; agent yang belum jalan menampilkan definisinya', async ({ page, request }) => {
  const { pid } = await start(request, 'f404', '[stop] x');
  await page.goto('/proyek/' + pid);
  await page.getByRole('button', { name: /^prd, Siap\. Buka detail$/ }).click();
  await expect(page.getByRole('tab', { name: 'Detail' })).toHaveAttribute('aria-selected', 'true');
  const panel = page.getByRole('tabpanel', { name: 'Detail' });
  await expect(panel).toContainText('prd');
  await expect(panel).toContainText(/model/i);
  await expect(panel).toContainText(/skill/i);
  await shot(page, 'f4-04-detail');
  await page.setViewportSize({ width: 375, height: 812 });
  await shot(page, 'f4-04-detail');
});

test('F4-05 Tab Detail terbuka lalu pertanyaan baru masuk -> tab Chat diberi lencana; grafik dan zoom tidak berubah', async ({ page, request }) => {
  const { run, pid } = await start(request, 'f405', '[ok] x');
  await waitStatus(request, run.id, 'done');
  await page.goto('/proyek/' + pid);
  await page.getByRole('tab', { name: 'Detail' }).click();
  const vp = page.locator('.flowmap');
  const before = await vp.getAttribute('style');
  const res = await request.post(`/api/runs/${run.id}/messages`, { data: { text: '[tanya] lagi' } });
  expect(res.status(), await res.text()).toBeLessThan(300);
  await expect(page.getByRole('tab', { name: /^Chat.*1/ })).toBeVisible({ timeout: 5000 });
  await expect(page.getByRole('tab', { name: 'Detail' })).toHaveAttribute('aria-selected', 'true');
  expect(await vp.getAttribute('style')).toBe(before);
});

test('F4-06 Tombol alih Timeline ada; menekannya menampilkan timeline, Grafik kembali; pilihan diingat', async ({ page, request }) => {
  const { pid } = await start(request, 'f406', '[stop] x');
  await page.goto('/proyek/' + pid);
  await expect(page.getByRole('region', { name: 'Alur tim', exact: true })).toBeVisible();
  await page.getByRole('radio', { name: 'Timeline' }).click();
  await expect(page.getByRole('radio', { name: 'Timeline' })).toHaveAttribute('aria-checked', 'true');
  await page.reload();
  await expect(page.getByRole('radio', { name: 'Timeline' })).toHaveAttribute('aria-checked', 'true');
  await page.getByRole('radio', { name: 'Grafik' }).click();
  await expect(page.getByRole('radio', { name: 'Grafik' })).toHaveAttribute('aria-checked', 'true');
});

test('F4-07 Bar atas: token total, durasi, Jeda, Stop; token = jumlah token sesi run', async ({ page, request }) => {
  const { run, pid } = await start(request, 'f407', '[ok] x');
  await waitStatus(request, run.id, 'done');
  const api = (await getRun(request, run.id)).run.tokens;
  expect(api).toEqual({ input: 10, output: 5, cacheRead: 3, cacheWrite: 2 }); // satu sesi tiruan: 10+5+3+2
  await page.goto('/proyek/' + pid);
  const bar = topbar(page);
  await expect(bar.getByText(/tok|token/i).first()).toBeVisible();
  await expect(bar.getByText(/\d+\s*(dtk|mnt|jam|detik|menit)/).first()).toBeVisible();
  const live = await start(request, 'f407b', '[stop] x');
  await page.goto('/proyek/' + live.pid);
  await expect(page.getByRole('button', { name: 'Jeda', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Stop', exact: true })).toBeVisible();
});

test('F4-08 Proyek terdaftar tanpa run -> ajakan Mulai run; proyek tidak ada -> galat jelas', async ({ page }) => {
  const dir = mkdir('f408');
  const { projectId } = await import('../../src/projects.js');
  await page.goto('/proyek/' + projectId(dir));
  await expect(page.getByText('Belum ada run di proyek ini.')).toBeVisible();
  await expect(page.getByRole('link', { name: /Mulai run/ })).toHaveAttribute('href', '/baru');
  await shot(page, 'fx-fe-proyek-tanpa-run-kosong');
  await page.goto('/proyek/tidak-ada-xyz');
  await expect(page.getByRole('alert').getByText('Proyek ini tidak ditemukan.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Kembali ke daftar proyek' })).toBeVisible();
  await shot(page, 'fx-fe-proyek-tanpa-run-404');
});
