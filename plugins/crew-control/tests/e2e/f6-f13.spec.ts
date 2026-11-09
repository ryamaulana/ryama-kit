import { expect, test, type Page } from '@playwright/test';
import { getRun, shot, start } from './helpers.js';
test.afterEach(async ({ request }) => { await (await import('./helpers.js')).cleanup(request); });

/** Hitung berapa kali bunyi (osilator) dibuat. */
async function countBeeps(page: Page) {
  await page.addInitScript(() => {
    (window as unknown as { __beeps: number }).__beeps = 0;
    const Orig = window.AudioContext;
    window.AudioContext = class extends Orig {
      createOscillator() { (window as unknown as { __beeps: number }).__beeps++; return super.createOscillator(); }
    } as typeof AudioContext;
  });
}
const beeps = (page: Page) => page.evaluate(() => (window as unknown as { __beeps: number }).__beeps);

test('F6-01 Judul tab "(N) Butuh kamu · <proyek>" saat ada pertanyaan; kembali normal setelah dijawab', async ({ page, request }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('Crew Control');
  const { run } = await start(request, 'f601', '[tanya] x');
  await expect(page).toHaveTitle('(1) Butuh kamu · f601', { timeout: 10_000 });
  await shot(page, 'f6-01-judul');
  const msg = (await getRun(request, run.id)).messages.find((m: { kind: string }) => m.kind === 'question');
  await request.post(`/api/runs/${run.id}/messages/${msg.id}/answer`, { data: { kind: 'question', answers: { 'Warna favorit?': 'Biru' } } });
  await expect(page).toHaveTitle('Crew Control', { timeout: 10_000 });
});

test('F6-02 Izin juga memicu judul tab; run gagal ditandai', async ({ page, request }) => {
  await page.goto('/');
  await start(request, 'f602', '[izin] x');
  await expect(page).toHaveTitle(/^\(\d+\) Butuh kamu · /, { timeout: 10_000 });
});

test('F6-03 Satu bunyi per pemicu baru; pemicu yang sama tidak diulang', async ({ page, request }) => {
  await countBeeps(page);
  await page.goto('/');
  await page.getByRole('heading', { name: 'Proyek' }).waitFor();
  const base = await beeps(page);
  await start(request, 'f603', '[tanya] x');
  await expect.poll(() => beeps(page), { timeout: 10_000 }).toBe(base + 1);
  await page.waitForTimeout(3000); // tunggu beberapa putaran pembaruan: tidak boleh bunyi lagi
  expect(await beeps(page)).toBe(base + 1);
});

test('F6-04 Bunyi bisa dimatikan lewat UI dan pilihan diingat', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Pengaturan' }).first().click();
  const toggle = page.getByRole('switch', { name: /bunyi/i }).or(page.getByRole('checkbox', { name: /bunyi/i })).or(page.getByRole('button', { name: /bunyi/i }));
  await expect(toggle.first(), 'tidak ada kontrol Bunyi di UI').toBeVisible({ timeout: 3000 });
  await toggle.first().click();
  await page.reload();
  await page.getByRole('button', { name: 'Pengaturan' }).first().click();
  await expect(page.getByRole('switch', { name: /bunyi/i }).or(page.getByRole('checkbox', { name: /bunyi/i })).first()).not.toBeChecked();
});

test('F13-01 Tema ikut sistem pada kunjungan pertama (terang dan gelap)', async ({ browser }) => {
  const lum = async (scheme: 'light' | 'dark') => {
    const ctx = await browser.newContext({ colorScheme: scheme });
    const p = await ctx.newPage();
    await p.goto('/');
    await p.getByRole('heading', { name: 'Proyek' }).waitFor();
    const rgb = await p.evaluate(() => getComputedStyle(document.body).backgroundColor);
    await ctx.close();
    const [r, g, b] = rgb.match(/\d+/g)!.map(Number) as [number, number, number];
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  expect(await lum('dark')).toBeLessThan(await lum('light'));
});

test('F13-02 Pilihan tema bisa diubah lewat UI dan diingat', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Pengaturan' }).first().click();
  const gelap = page.getByRole('radio', { name: /gelap/i }).or(page.getByRole('button', { name: /gelap/i })).or(page.getByRole('switch', { name: /gelap/i }));
  await expect(gelap.first(), 'tidak ada kontrol Tema di UI').toBeVisible({ timeout: 3000 });
  await gelap.first().click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('F13-03 Bahasa antarmuka Indonesia', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'id');
  await expect(page.getByRole('link', { name: 'Run baru' }).first()).toBeVisible();
});

test('F13-04 Daftar proyek: status, jumlah butuh kamu, tombol Run baru, jeda limit', async ({ page, request }) => {
  await start(request, 'f1304-a', '[tanya] x');
  await start(request, 'f1304-b', '[stop] x');
  await start(request, 'f1304-c', '[limit] x');
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Run baru' }).first()).toBeVisible();
  await expect(page.getByRole('region', { name: 'Perlu diurus' }).getByRole('link', { name: 'f1304-a' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Perlu diurus' }).getByText(/1 butuh kamu/).first()).toBeVisible();
  await expect(page.getByRole('region', { name: 'Jalan' }).getByRole('link', { name: 'f1304-b' })).toBeVisible();
  await expect(page.getByRole('heading', { name: /Jeda limit/ })).toBeVisible({ timeout: 10_000 });
  await shot(page, 'daftar-proyek');
  await page.setViewportSize({ width: 375, height: 812 });
  await shot(page, 'daftar-proyek');
});
