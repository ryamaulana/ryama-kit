import { expect, test } from '@playwright/test';
import path from 'node:path';
import { start } from './helpers.js';

const OUT = path.resolve(import.meta.dirname, '..', '..', 'docs', 'bukti', 'tl02-timeline');

// Event SSE disuntikkan lewat route: dua agent berjalan bersamaan (fe dan be) dan satu yang selesai lebih dulu.
test('TL02 Timeline: agent paralel tampil sebagai batang tumpang tindih; pilihan diingat; zoom grafik tetap', async ({ page, request }) => {
  const { run, pid } = await start(request, 'tl02', '[stop] x');
  const detail = await (await request.get(`/api/runs/${run.id}`)).json();
  const t = (s: number) => new Date(Date.now() - s * 1000).toISOString();
  const act = (id: string, agent: string, s: number, e: number | null) => ({ id, runId: run.id, sessionId: 's', agent, inTeam: true, itemKey: null, round: 1, status: e === null ? 'running' : 'done', startedAt: t(s), endedAt: e === null ? null : t(e), modelUsed: null, toolCount: 0, files: [], tokens: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 } });
  const ev = (n: number, type: string, data: unknown) => `id: ${n}\nevent: ${type}\ndata: ${JSON.stringify(data)}\n\n`;
  const body = ev(1, 'run', { ...detail.run, status: 'running' }) + ev(2, 'activity', act('a1', 'prd', 300, 200)) + ev(3, 'activity', act('a2', 'fe', 200, null)) + ev(4, 'activity', act('a3', 'be', 150, null));
  await page.route('**/api/runs/*/events*', (r) => r.fulfill({ status: 200, headers: { 'content-type': 'text/event-stream' }, body }));
  await page.goto('/proyek/' + pid);
  await expect(page.getByRole('radio', { name: 'Grafik' })).toHaveAttribute('aria-checked', 'true');
  await page.getByRole('button', { name: 'Perbesar peta' }).click();
  const before = await page.locator('.flowmap__scroll > .railmap').evaluate((e) => getComputedStyle(e).width);
  await page.screenshot({ path: path.join(OUT, 'grafik-1440.png') });
  await page.getByRole('radio', { name: 'Timeline' }).click();
  const bars = page.locator('.tl__bar');
  await expect(bars).toHaveCount(3);
  const box = async (n: string) => (await bars.filter({ hasText: n }).boundingBox())!;
  const fe = await box('fe'), be = await box('be');
  expect(fe.x < be.x + be.width && be.x < fe.x + fe.width, 'fe dan be tumpang tindih di sumbu waktu').toBe(true);
  expect(fe.y).not.toBe(be.y);
  await page.screenshot({ path: path.join(OUT, 'timeline-1440.png') });
  await page.setViewportSize({ width: 375, height: 812 });
  await page.screenshot({ path: path.join(OUT, 'timeline-375.png') });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.reload();
  await expect(page.getByRole('radio', { name: 'Timeline' })).toHaveAttribute('aria-checked', 'true');
  await page.getByRole('radio', { name: 'Grafik' }).click();
  await page.getByRole('button', { name: 'Perbesar peta' }).click();
  expect(await page.locator('.flowmap__scroll > .railmap').evaluate((e) => getComputedStyle(e).width)).toBe(before);
});
