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
  const { buildings } = await (await request.get('/api/city')).json();
  for (const b of buildings as { id: string; runStatus: string | null }[]) {
    if (['running', 'paused', 'needs_owner', 'limit_paused'].includes(b.runStatus ?? '')) { await spendPost(); await request.post(`/api/buildings/${b.id}/stop`, { data: {} }); }
  }
}

/** Sesi Claude Code tiruan: kirim kejadian lewat endpoint hook yang dipakai plugin (hooks/hooks.json). */
export function session(request: APIRequestContext, cwd: string, extra: Record<string, unknown> = {}) {
  const sid = crypto.randomUUID();
  // agent_id Claude asli acak dan unik; id pendek dari uji diberi akhiran sesi supaya tidak bertabrakan antar sesi.
  const idAgen = (id: string) => `${id}-${sid.slice(0, 8)}`;
  const kirim = async (event: string, data: Record<string, unknown> = {}) => {
    if (typeof data.agent_id === 'string') data = { ...data, agent_id: idAgen(data.agent_id) };
    const res = await request.post('/hook/desktop', { headers: { 'x-crew-hook': '1' }, data: { session_id: sid, hook_event_name: event, cwd, ...extra, ...data } });
    expect(res.status(), await res.text()).toBe(200);
  };
  return {
    kirim, idAgen,
    mulai: () => kirim('SessionStart', { source: 'startup' }),
    selesai: () => kirim('SessionEnd'),
    agenMulai: (id: string, type: string, data: Record<string, unknown> = {}) => kirim('SubagentStart', { agent_id: id, agent_type: type, ...data }),
    agenSelesai: (id: string, type: string) => kirim('SubagentStop', { agent_id: id, agent_type: type }),
    skill: (skill: string, useId: string, agentId?: string, agentType?: string) =>
      kirim('PreToolUse', { tool_name: 'Skill', tool_use_id: idAgen(useId), tool_input: { skill }, ...(agentId ? { agent_id: agentId, agent_type: agentType } : {}) }),
    /** PermissionRequest ditahan server sampai dijawab; batal() = Claude Code menutup koneksi. */
    izin: (agentId?: string) => {
      const c = new AbortController();
      void fetch(`http://127.0.0.1:${Number(process.env.E2E_PORT ?? 4791)}/hook/desktop`, {
        method: 'POST', signal: c.signal, headers: { 'content-type': 'application/json', 'x-crew-hook': '1' },
        body: JSON.stringify({ session_id: sid, hook_event_name: 'PermissionRequest', cwd, ...extra, tool_name: 'Bash', tool_input: { command: 'npm test' }, ...(agentId ? { agent_id: idAgen(agentId) } : {}) }),
      }).catch(() => {});
      return { batal: () => c.abort() };
    },
  };
}

/** Gedung menurut nama folder dari GET /api/city. */
export async function building(request: APIRequestContext, name: string, wajib = true) {
  const b = (await (await request.get('/api/city')).json()).buildings.find((x: { name: string }) => x.name === name);
  if (wajib) expect(b, `gedung ${name} ada di kota`).toBeTruthy();
  return b as { id: string; waiting: number };
}
