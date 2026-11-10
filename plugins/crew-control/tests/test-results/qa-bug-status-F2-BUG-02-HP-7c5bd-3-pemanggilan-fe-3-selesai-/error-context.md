# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: qa-bug-status.spec.ts >> F2-BUG-02 HP: bar Agent menulis jumlah selesai sama dengan pemanggilan agent berstatus done (3 pemanggilan fe = 3 selesai)
- Location: e2e\qa-bug-status.spec.ts:18:1

# Error details

```
Error: expect(locator).toHaveText(expected) failed

Locator: locator('.agent-strip__text')
Expected pattern: /3 selesai/
Received string:  "Agent: 1 selesai"
Timeout: 5000ms

Call log:
  - Expect "toHaveText" locator('.agent-strip__text') with timeout 5000ms
  - waiting for locator('.agent-strip__text')
    13 × locator resolved to <span class="agent-strip__text">…</span>
       - unexpected value "Agent: 1 selesai"

```

```yaml
- text: "Agent: 1 selesai"
```

# Test source

```ts
  1  | import { expect, test } from '@playwright/test';
  2  | import { cleanup, start, waitStatus } from './helpers.js';
  3  | test.afterEach(async ({ request }) => { await cleanup(request); });
  4  | 
  5  | // Kunci bug pemilik 2026-11-09 (F2): run berstatus done tampil "Dihentikan", dan bar Agent (HP) menghitung "selesai" kurang dari agent berstatus done.
  6  | 
  7  | test('F2-BUG-01 Run done tampil Selesai (bukan Dihentikan) di layar proyek desktop dan di daftar proyek', async ({ page, request }) => {
  8  |   const { run, pid } = await start(request, 'qabug01', '[agen-ulang] x');
  9  |   await waitStatus(request, run.id, 'done');
  10 |   await page.goto('/proyek/' + pid);
  11 |   const bar = page.locator('main header');
  12 |   await expect(bar.getByText('Selesai', { exact: true })).toBeVisible();
  13 |   await expect(bar.getByText('Dihentikan')).toHaveCount(0);
  14 |   await page.goto('/');
  15 |   await expect(page.getByText('Dihentikan')).toHaveCount(0);
  16 | });
  17 | 
  18 | test('F2-BUG-02 HP: bar Agent menulis jumlah selesai sama dengan pemanggilan agent berstatus done (3 pemanggilan fe = 3 selesai)', async ({ page, request }) => {
  19 |   const { run, pid } = await start(request, 'qabug02', '[agen-ulang] x');
  20 |   await waitStatus(request, run.id, 'done');
  21 |   await page.setViewportSize({ width: 375, height: 812 });
  22 |   await page.goto('/proyek/' + pid);
> 23 |   await expect(page.locator('.agent-strip__text')).toHaveText(/3 selesai/);
     |                                                    ^ Error: expect(locator).toHaveText(expected) failed
  24 |   await expect(page.locator('main header').getByText('Dihentikan')).toHaveCount(0);
  25 | });
  26 | 
```