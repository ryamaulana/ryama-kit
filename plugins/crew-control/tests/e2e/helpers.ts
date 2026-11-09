import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

export const ROOT = process.env.E2E_ROOT!;
export const SHOTS = path.resolve(import.meta.dirname, '..', '..', 'docs', 'screenshots');
export const mkdir = (...n: string[]) => { const d = path.join(ROOT, ...n); fs.mkdirSync(d, { recursive: true }); return d; };

/** Batas laju server: 60 permintaan pengubah/menit per alamat (ARCHITECTURE 6.1). Sebelum menyiapkan data, uji menunggu sampai jatah terpakai < 40 (sisa untuk klik UI), diukur server uji di port+1. */
async function spendPost() {
  const port = Number(process.env.E2E_PORT ?? 4791) + 1;
  for (;;) {
    const { used, oldest } = await (await fetch(`http://127.0.0.1:${port}/`)).json() as { used: number; oldest: number };
    if (used < 40) return;
    const ms = Math.min(2000, Math.max(500, 60_000 - (Date.now() - oldest) + 50));
    await new Promise((r) => setTimeout(r, ms));
    test.info().setTimeout(test.info().timeout + ms); // menunggu jatah bukan bagian dari waktu uji
  }
}

/** Mulai run lewat API (penyiapan data; kriteria yang diuji tetap lewat UI). */
export async function start(request: APIRequestContext, name: string, prompt: string, model = 'sonnet', teamId = 'fullstack') {
  const dir = mkdir(name);
  await spendPost();
  const res = await request.post('/api/runs', { data: { project: dir, teamId, commandId: 'bebas', prompt, model } });
  expect(res.status(), await res.text()).toBe(201);
  const run = await res.json();
  const pid = (await (await request.get('/api/projects')).json()).projects.find((p: { name: string }) => p.name === name).id as string;
  return { run, dir, pid };
}
export const getRun = async (request: APIRequestContext, id: string) => (await request.get('/api/runs/' + id)).json();
export const statusOf = async (request: APIRequestContext, id: string) => (await getRun(request, id)).run?.status as string;
export const waitStatus = (request: APIRequestContext, id: string, want: string, timeout = 10_000) =>
  expect.poll(() => statusOf(request, id), { timeout }).toBe(want);

/** Run baru lewat UI: pilih folder (anak langsung folder kerja), model opsional, ketik, Enter. */
export async function uiStart(page: Page, folder: string, text: string, model?: string) {
  await spendPost();
  mkdir(folder);
  await page.goto('/baru');
  await page.getByRole('radio', { name: 'Prompt bebas' }).click();
  await page.getByRole('button', { name: /^Folder:/ }).click();
  await page.getByRole('button', { name: `Pilih ${folder}` }).click();
  if (model) {
    await page.getByRole('button', { name: /^Model:/ }).click();
    await page.getByRole('option', { name: new RegExp(`^${model}`) }).click();
  }
  const box = page.getByRole('textbox', { name: /^Isi untuk/ });
  await box.fill(text);
  await box.press('Enter');
}
export const shot = (page: Page, name: string) => page.screenshot({ path: path.join(SHOTS, `qa-fase1-${name}-${page.viewportSize()!.width}.png`) });

/** Hentikan semua run yang masih hidup supaya kapasitas run bersamaan (3) tidak habis antar tes. */
export async function cleanup(request: APIRequestContext) {
  const all = await (await request.get('/api/runs')).json();
  for (const r of (Array.isArray(all) ? all : all.runs) as { id: string; status: string }[]) {
    if (['running', 'paused', 'needs_owner', 'limit_paused'].includes(r.status)) await request.post(`/api/runs/${r.id}/stop`, { data: {} });
  }
}
