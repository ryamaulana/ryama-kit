// qa-fase3: tes penerimaan Fase 3 (F1 tim sebagai data, F9 Kesehatan kit regresi, F10 sesi desktop, F12 Riwayat).
// Claude tiruan (test/fake-claude.mjs); sesi desktop ditiru dengan POST /hook/desktop (header X-Crew-Hook); semua aksi pemilik lewat UI.
// Server uji: port E2E_PORT (4791), DB dan folder kerja sementara (tests/e2e/server.ts). Server asli (4780) tidak disentuh.
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { cleanup, getRun, mkdir, start, statusOf, waitStatus } from './helpers.js';

const REPO = path.resolve(import.meta.dirname, '..', '..');
const SHOTS = path.join(REPO, 'docs', 'screenshots');
const BUKTI = path.join(REPO, 'docs', 'bukti', 'qa-fase3');
fs.mkdirSync(BUKTI, { recursive: true });
const TEAMS = path.join(os.tmpdir(), 'crew-e2e-teams'); // dipindai server uji tiap permintaan (server.ts)
const PORT = Number(process.env.E2E_PORT ?? 4791);
const shot = (page: Page, name: string) => page.screenshot({ path: path.join(SHOTS, `qa-fase3-${name}-${page.viewportSize()!.width}.png`) });
let uniq = 0;
const tag = (p: string) => `${p}${Date.now().toString(36)}${++uniq}`;

test.afterEach(async ({ request }) => { await cleanup(request); });

// ---------- tim sebagai data (F1) ----------
const wr = (dir: string, rel: string, data: string) => { fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true }); fs.writeFileSync(path.join(dir, rel), data); };
const agentMd = (n: string) => `---\nname: ${n}\ndescription: "Agent uji."\ntools: Read\nmodel: haiku\n---\nIsi.\n`;
/** Tulis plugin tim ke folder tim server uji (tanpa menyentuh kode dashboard). */
function writeTeam(id: string, name: string, agents: string[], commands: unknown[]) {
  const dir = path.join(TEAMS, id);
  fs.rmSync(dir, { recursive: true, force: true });
  for (const a of agents) wr(dir, `agents/${a}.md`, agentMd(a));
  wr(dir, 'crew/team.json', JSON.stringify({
    schema: 1, id, name, agentDirs: ['agents'], orchestrator: { id: 'orkestrator', label: 'Orkestrator' },
    flow: { nodes: agents, edges: agents.slice(1).map((n, i) => [agents[i], n]) }, commands,
    backlog: { file: 'docs/backlog.json', cli: ['node', '{home}/x.js'] }, milestoneKinds: ['Akhir'], evidence: { contract: 'SKILL.md', dir: 'docs/bukti' },
  }));
  return dir;
}
const BEBAS = { id: 'bebas', label: 'Prompt bebas', kind: 'session', template: '{prompt}', needsText: true, placeholder: 'Apa?' };

async function threeColumns(page: Page) {
  await expect(page.getByRole('complementary', { name: 'Agent' })).toBeVisible();
  await expect(page.getByRole('group', { name: /^Alur tim/ })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Chat dan detail agent' })).toBeVisible();
}

test('F1-01 agent baru di plugin tim muncul di kolom kiri dan grafik pada run berikutnya tanpa ubah kode', async ({ page, request }) => {
  writeTeam('tim-baru', 'Tim Baru', ['agen-lama'], [BEBAS]);
  const a = await start(request, tag('f101a'), '[stop] x', 'sonnet', 'tim-baru');
  await page.goto('/proyek/' + a.pid);
  await expect(page.getByRole('button', { name: /^agen-lama, .*Buka detail$/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^agen-baru, / })).toHaveCount(0);
  await cleanup(request);
  fs.writeFileSync(path.join(TEAMS, 'tim-baru', 'agents', 'agen-baru.md'), agentMd('agen-baru')); // agent baru ditambahkan ke plugin tim
  const b = await start(request, tag('f101b'), '[stop] x', 'sonnet', 'tim-baru');
  await page.goto('/proyek/' + b.pid);
  const col = page.getByRole('complementary', { name: 'Agent' });
  await col.locator('summary').click(); // agent yang belum jalan dilipat di kolom kiri
  await expect(col.getByRole('button', { name: /^agen-baru, / })).toBeVisible();
  // Hanya berkas agent (.md) ditambahkan: muncul di kolom kiri, belum di grafik (grafik mengikuti flow.nodes di team.json = data plugin).
  await expect(page.getByRole('group', { name: /^Alur tim/ }).getByRole('button', { name: /^agen-baru, / })).toHaveCount(0);
  const tj = path.join(TEAMS, 'tim-baru', 'crew', 'team.json');
  const def = JSON.parse(fs.readFileSync(tj, 'utf8'));
  def.flow.nodes.push('agen-baru'); def.flow.edges.push(['agen-lama', 'agen-baru']);
  fs.writeFileSync(tj, JSON.stringify(def)); // alur tim diperbarui di plugin tim, bukan di kode dashboard
  await cleanup(request);
  const c = await start(request, tag('f101c'), '[stop] x', 'sonnet', 'tim-baru');
  await page.goto('/proyek/' + c.pid);
  await expect(page.getByRole('group', { name: /^Alur tim/ }).getByRole('button', { name: /^agen-baru, / })).toBeVisible();
});

/** Run baru lewat UI dengan memilih tim di menu Tim. */
async function uiStartTeam(page: Page, folder: string, team: string, text: string) {
  mkdir(folder);
  await page.goto('/baru');
  await page.getByRole('button', { name: /^Tim:/ }).click();
  await page.getByRole('option', { name: new RegExp(`^${team}`) }).click();
  await page.getByRole('button', { name: /^Folder:/ }).click();
  await page.getByRole('button', { name: `Pilih ${folder}` }).click();
  const box = page.getByRole('textbox', { name: /^Isi untuk/ });
  await box.fill(text);
  await box.press('Enter');
}

test('F1-02 tim kedua (satu agent tiruan) bisa dipilih di Run baru dan run-nya tampil dengan tiga kolom yang sama', async ({ page, request }) => {
  writeTeam('tim-kedua', 'Tim Kedua Uji', ['agen-tiruan'], [BEBAS]);
  const f = tag('f102');
  await uiStartTeam(page, f, 'Tim Kedua Uji', '[stop] tim kedua');
  await expect(page).toHaveURL(/\/proyek\//);
  await threeColumns(page);
  await expect(page.getByRole('button', { name: /^agen-tiruan, / })).toBeVisible();
  await shot(page, 'f1-02-tim-kedua');
  // tim Fullstack (tim pertama) memakai tiga kolom yang sama
  await cleanup(request);
  const a = await start(request, tag('f102b'), '[stop] x');
  await page.goto('/proyek/' + a.pid);
  await threeColumns(page);
  await page.setViewportSize({ width: 375, height: 812 });
  await shot(page, 'f1-02-tim-kedua');
});

test('F1-03 perintah di Run baru diambil dari definisi tim (perintah khas hanya muncul untuk timnya)', async ({ page }) => {
  writeTeam('tim-perintah', 'Tim Perintah Uji', ['agen-p'], [
    { id: 'khas', label: 'Perintah Khas Uji', kind: 'session', template: '{prompt}', needsText: true, placeholder: 'Apa?' }, BEBAS]);
  await page.goto('/baru');
  await expect(page.getByRole('radio', { name: 'Perintah Khas Uji' })).toHaveCount(0); // tim bawaan tidak punya perintah itu
  await page.getByRole('button', { name: /^Tim:/ }).click();
  await page.getByRole('option', { name: /^Tim Perintah Uji/ }).click();
  await expect(page.getByRole('radio', { name: 'Perintah Khas Uji' })).toBeVisible();
});

test('F1-E1 tim rusak: tidak bisa dipilih, pesan menyebut berkas dan bagian yang salah; tim lain tetap jalan', async ({ page, request }) => {
  const dir = path.join(TEAMS, 'tim-rusak');
  fs.rmSync(dir, { recursive: true, force: true });
  wr(dir, 'crew/team.json', JSON.stringify({ schema: 1, id: 'tim-rusak', name: 'Tim Rusak Uji', agentDirs: ['agents'], flow: { nodes: [], edges: [] }, commands: [] }));
  const cfg = await (await request.get('/api/config')).json();
  const rusak = cfg.teams.find((t: { id: string }) => t.id === 'tim-rusak');
  expect(rusak.valid).toBe(false);
  expect(rusak.error.file).toContain('team.json');
  expect(rusak.error.section.length).toBeGreaterThan(0);
  expect(cfg.teams.find((t: { id: string }) => t.id === 'fullstack').valid).toBe(true); // tim lain tetap jalan
  await page.goto('/baru');
  await page.getByRole('button', { name: /^Tim:/ }).click();
  await expect(page.getByRole('option', { name: /^Tim Rusak Uji/ })).toHaveCount(0); // tidak bisa dipilih
  await expect(page.getByRole('option', { name: /^Fullstack/ })).toBeVisible();
  await page.keyboard.press('Escape');
  // kriteria: pesan yang menyebut berkas dan bagian terlihat pemilik di dashboard
  await expect(page.getByText(/team\.json/)).toBeVisible();
});

test('F1-E2 agent yang dipanggil tetapi tidak ada di definisi tim tampil "di luar tim" dan tetap terpantau', async ({ page, request }) => {
  writeTeam('tim-kedua', 'Tim Kedua Uji', ['agen-tiruan'], [BEBAS]);
  const { pid } = await start(request, tag('f1e2'), '[agen-selesai] x', 'sonnet', 'tim-kedua'); // subagent "fe" bukan agent tim ini
  await page.goto('/proyek/' + pid);
  const col = page.getByRole('complementary', { name: 'Agent' });
  await col.locator('summary').click(); // yang selesai/dilewati dilipat di kolom kiri
  const fe = col.getByRole('button', { name: /^fe, / });
  await expect(fe).toBeVisible();
  await fe.click();
  await expect(page.getByText(/di luar tim/i).first()).toBeVisible();
});

// ---------- sesi desktop (F10) ----------
/** Hook desktop seperti Claude Code: POST /hook/desktop dengan header X-Crew-Hook, ke server uji. */
const hook = (body: Record<string, unknown>, signal?: AbortSignal) =>
  fetch(`http://127.0.0.1:${PORT}/hook/desktop`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-crew-hook': '1' }, body: JSON.stringify(body), signal });
async function desktopSession(request: APIRequestContext, name: string, prompt = 'Rapikan README') {
  const cwd = mkdir(name);
  const sid = `desk-${tag('s')}`;
  expect((await hook({ session_id: sid, hook_event_name: 'SessionStart', cwd, model: 'sonnet' })).status).toBe(200);
  expect((await hook({ session_id: sid, hook_event_name: 'UserPromptSubmit', cwd, prompt })).status).toBe(200);
  const pid = (await (await request.get('/api/projects')).json()).projects.find((p: { name: string }) => p.name === name).id as string;
  return { cwd, sid, pid };
}
const permission = (sid: string, cwd: string, signal?: AbortSignal) =>
  hook({ session_id: sid, hook_event_name: 'PermissionRequest', cwd, tool_name: 'Bash', tool_input: { command: 'npm test' } }, signal);

test('F10-01 sesi desktop meminta izin: Setujui di dashboard meneruskan sesi desktop tanpa klik di aplikasi desktop', async ({ page, request }) => {
  const { cwd, sid, pid } = await desktopSession(request, tag('f1001'));
  const held = permission(sid, cwd); // ditahan sampai dashboard menjawab
  await page.goto('/proyek/' + pid);
  await expect(page.getByText('dari desktop').first()).toBeVisible();
  const card = page.getByRole('region', { name: /^Izin Bash/ });
  await expect(card).toBeVisible();
  await shot(page, 'f10-01-izin');
  await card.getByRole('button', { name: 'Setujui', exact: true }).click();
  const res = await held; // aplikasi desktop menerima keputusan tanpa pemilik menyentuhnya
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ hookSpecificOutput: { hookEventName: 'PermissionRequest', decision: { behavior: 'allow' } } });
  await expect(page.getByText(/Dijawab dari desktop/)).toHaveCount(0);
  await page.setViewportSize({ width: 375, height: 812 });
  await shot(page, 'f10-01-izin');
});

test('F10-02 sesi yang dijalankan dashboard tidak muncul dua kali meski hook desktop ikut terkirim', async ({ page, request }) => {
  const name = tag('f1002');
  const { run, dir, pid } = await start(request, name, '[stop] x');
  await expect.poll(async () => (await getRun(request, run.id)).run.sessionId, { timeout: 10_000 }).toBeTruthy();
  const sid = (await getRun(request, run.id)).run.sessionId as string;
  for (const ev of ['SessionStart', 'UserPromptSubmit', 'PreToolUse', 'Stop']) {
    expect((await hook({ session_id: sid, hook_event_name: ev, cwd: dir, prompt: 'x', tool_name: 'Bash', tool_input: { command: 'ls' } })).status).toBe(200);
  }
  const runs = ((await (await request.get('/api/runs')).json()).runs as { id: string; projectName?: string; project?: string; origin: string }[])
    .filter((r) => (r.projectName ?? r.project ?? '').includes(name));
  expect(runs).toHaveLength(1);
  expect(runs[0]!.origin).toBe('dashboard');
  await page.goto('/riwayat');
  await expect(page.getByRole('row').filter({ hasText: name })).toHaveCount(1);
  await page.goto('/proyek/' + pid);
  await expect(page.getByText('dari desktop')).toHaveCount(0);
});

test('F10-E1 pemilik menjawab di aplikasi desktop lebih dulu: izin di dashboard berubah jadi terjawab', async ({ page, request }) => {
  const { cwd, sid, pid } = await desktopSession(request, tag('f10e1'));
  const ac = new AbortController();
  const held = permission(sid, cwd, ac.signal).catch(() => null);
  await page.goto('/proyek/' + pid);
  const card = page.getByRole('region', { name: /^Izin Bash/ });
  await expect(card.getByRole('button', { name: 'Setujui', exact: true })).toBeVisible();
  ac.abort(); // Claude Code menutup koneksi = dijawab di desktop
  await held;
  await expect(page.getByText(/Dijawab dari desktop/).first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Setujui', exact: true })).toHaveCount(0);
});

test('F10-03 sesi desktop: tanpa kotak ketik, bisa di-Stop dari dashboard, hook berikutnya diminta berhenti', async ({ page, request }) => {
  const { cwd, sid, pid } = await desktopSession(request, tag('f1003'));
  await page.goto('/proyek/' + pid);
  await expect(page.getByText('Sesi dari aplikasi desktop tidak bisa dikirimi pesan dari sini.')).toBeVisible();
  await expect(page.getByRole('textbox')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Jeda', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Stop', exact: true }).click();
  await page.getByRole('button', { name: 'Hentikan', exact: true }).click();
  await expect(page.getByText('Dihentikan').first()).toBeVisible();
  const next = await hook({ session_id: sid, hook_event_name: 'PreToolUse', cwd, tool_name: 'Bash', tool_input: { command: 'ls' } });
  expect((await next.json()).continue).toBe(false);
});

// ---------- Riwayat (F12) ----------
const row = (page: Page, text: string) => page.getByRole('row').filter({ hasText: text });

test('F12-01 run selesai tidak pernah berlabel Jalan; dilanjut dengan mengetik berlabel Jalan hanya selama sesinya berjalan', async ({ page, request }) => {
  const t1 = tag('rwdone'), t2 = tag('rwjalan');
  const a = await start(request, t1, `[ok] ${t1}`);
  await waitStatus(request, a.run.id, 'done');
  const b = await start(request, t2, `[stop] ${t2}`);
  await waitStatus(request, b.run.id, 'running');
  await page.goto('/riwayat');
  await expect(row(page, t1).getByText('Selesai')).toBeVisible();
  await expect(row(page, t1).getByText('Jalan', { exact: true })).toHaveCount(0);
  await expect(row(page, t2).getByText('Jalan', { exact: true })).toBeVisible(); // yang sungguh berjalan berlabel Jalan
  await shot(page, 'f12-01-riwayat');
  await cleanup(request);
  await waitStatus(request, b.run.id, 'stopped');
  // lanjut dengan mengetik (F5): Jalan hanya selama sesi berjalan, lalu kembali Selesai
  await page.goto('/proyek/' + a.pid);
  const box = page.getByRole('textbox');
  await box.fill('lanjutkan ya');
  await box.press('Enter');
  await expect(page.getByRole('log').getByText(/lanjut:/).first()).toBeVisible({ timeout: 10_000 });
  await waitStatus(request, a.run.id, 'done');
  await page.goto('/riwayat');
  await expect(row(page, t1).getByText('Selesai')).toBeVisible();
  await expect(row(page, t1).getByText('Jalan', { exact: true })).toHaveCount(0);
  await expect(row(page, t2).getByText('Dihentikan')).toBeVisible();
});

test('F12-02 setiap baris Riwayat menampilkan model run itu; judul berasal dari prompt', async ({ page, request }) => {
  const t1 = tag('rwmh'), t2 = tag('rwms');
  const a = await start(request, t1, `[ok] ${t1}`, 'haiku');
  const b = await start(request, t2, `[ok] ${t2}`, 'sonnet');
  await waitStatus(request, a.run.id, 'done'); await waitStatus(request, b.run.id, 'done');
  await page.goto('/riwayat');
  await expect(row(page, t1)).toContainText(/haiku/i);
  await expect(row(page, t2)).toContainText(/sonnet/i);
  for (const r of await page.getByRole('row').all()) if ((await r.getByRole('columnheader').count()) === 0) await expect(r.getByRole('cell').nth(4)).not.toHaveText(''); // kolom Model terisi tiap baris
  await expect(row(page, t1).getByRole('link', { name: new RegExp(t1) })).toBeVisible(); // judul dari prompt, bukan nama flow
});

test('F12-03 dua run berbeda tim/perintah dibanding dengan peringatan "tidak setara"; pasangan setara tanpa peringatan', async ({ page, request }) => {
  const t1 = tag('rwcmpa'), t2 = tag('rwcmpb'), t3 = tag('rwcmpc');
  const a = await start(request, t1, `[ok] ${t1}`);
  const b = await start(request, t2, `[ok] ${t2}`, 'sonnet', 'dua-belas');
  const c = await start(request, t3, `[ok] ${t3}`);
  for (const r of [a, b, c]) await waitStatus(request, r.run.id, 'done');
  await page.goto('/riwayat');
  await page.getByRole('checkbox', { name: new RegExp(`^Pilih .*${t1}`) }).check();
  await expect(page.getByText('Banding butuh tepat 2 run.')).toBeVisible();
  await page.getByRole('checkbox', { name: new RegExp(`^Pilih .*${t2}`) }).check();
  await page.getByRole('button', { name: 'Banding', exact: true }).click();
  await expect(page).toHaveURL(/\/riwayat\/banding/);
  await expect(page.getByText('Tidak setara: tim atau perintah berbeda.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Banding dua run' })).toBeVisible();
  await shot(page, 'f12-03-banding-tidak-setara');
  await page.setViewportSize({ width: 375, height: 812 });
  await shot(page, 'f12-03-banding-tidak-setara');
  await page.setViewportSize({ width: 1440, height: 900 });
  // pasangan setara (tim dan perintah sama): tanpa peringatan
  await page.goto('/riwayat');
  await page.getByRole('checkbox', { name: new RegExp(`^Pilih .*${t1}`) }).check();
  await page.getByRole('checkbox', { name: new RegExp(`^Pilih .*${t3}`) }).check();
  await page.getByRole('button', { name: 'Banding', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Banding dua run' })).toBeVisible();
  await expect(page.getByText('Tidak setara: tim atau perintah berbeda.')).toHaveCount(0);
});

test('F12-E1 Banding dengan jumlah run bukan 2 menjawab "Pilih tepat 2 run."', async ({ page }) => {
  await page.goto('/riwayat/banding');
  await expect(page.getByText('Pilih tepat 2 run.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Ke Riwayat' })).toBeVisible();
});

test('F12-04 run lama dibuka baca-saja (Chat, tab Bukti, tanpa kendali); run terakhir proyek yang Selesai membuka run yang bisa dilanjut', async ({ page, request }) => {
  const name = tag('rwold');
  const a = await start(request, name, `[ok] ${name}-lama`);
  await waitStatus(request, a.run.id, 'done');
  const b = await request.post('/api/runs', { data: { project: a.dir, teamId: 'fullstack', commandId: 'bebas', prompt: `[ok] ${name}-baru`, model: 'sonnet' } });
  expect(b.status(), await b.text()).toBe(201);
  const bRun = await b.json();
  await waitStatus(request, bRun.id, 'done');
  await page.goto('/riwayat');
  await page.getByRole('link', { name: new RegExp(`${name}-lama`) }).click();
  await expect(page).toHaveURL(/\/riwayat\//);
  await expect(page.getByText(/hanya bisa dibaca/).first()).toBeVisible();
  await expect(page.getByRole('log').getByText('halo dari fake').first()).toBeVisible(); // Chat run lama
  await expect(page.getByRole('tab', { name: 'Bukti' }).first()).toBeVisible();
  await expect(page.getByRole('textbox')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Stop', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Buka run terakhir proyek' }).first()).toBeVisible();
  await shot(page, 'f12-04-run-lama');
  await page.setViewportSize({ width: 375, height: 812 });
  await shot(page, 'f12-04-run-lama');
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/riwayat');
  await page.getByRole('link', { name: new RegExp(`${name}-baru`) }).click();
  await expect(page).toHaveURL(new RegExp(`/proyek/${a.pid}$`)); // run terakhir proyek berstatus Selesai: bisa dilanjut (F5)
  await expect(page.getByRole('textbox')).toBeVisible();
});

test('F12-05 saringan dan hapus dari riwayat: saring status, hapus dengan konfirmasi, state kosong', async ({ page, request }) => {
  const t1 = tag('rwdel');
  const a = await start(request, t1, `[ok] ${t1}`);
  await waitStatus(request, a.run.id, 'done');
  await page.goto('/riwayat');
  await page.getByRole('searchbox', { name: /Cari judul run/ }).fill('tidak-ada-yang-cocok-xyz');
  await expect(page.getByText('Tidak ada run yang cocok.')).toBeVisible();
  await page.getByRole('button', { name: 'Hapus saringan' }).click();
  await page.getByRole('button', { name: `Menu run: [ok] ${t1}` }).click();
  await page.getByRole('menuitem', { name: 'Hapus dari riwayat' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Hapus dari riwayat' }).click();
  await expect(page.getByText('Run dihapus dari riwayat')).toBeVisible();
  await expect(row(page, t1)).toHaveCount(0);
  expect((await request.get('/api/runs/' + a.run.id)).status()).toBe(404);
});

// ---------- Kesehatan kit (F9, regresi) ----------
test('F9-01 Kesehatan kit bisa disaring per proyek, per tim, dan rentang tanggal', async ({ page, request }) => {
  const t1 = tag('khp');
  const a = await start(request, t1, `[ok] ${t1}`);
  await waitStatus(request, a.run.id, 'done');
  await page.goto('/kesehatan');
  const bar = page.getByRole('group', { name: 'Saringan' });
  await bar.getByRole('button', { name: /^Proyek/ }).click();
  await page.getByRole('option', { name: new RegExp(`^${t1}`) }).click();
  await expect(page).toHaveURL(new RegExp(`proyek=${a.pid}`));
  await bar.getByRole('button', { name: /^Tim/ }).click();
  await page.getByRole('option', { name: /^Fullstack/ }).click();
  await expect(page).toHaveURL(/tim=fullstack/);
  await bar.getByRole('button', { name: /^Rentang/ }).click();
  await page.getByRole('option', { name: /^7 hari/ }).click();
  await expect(page).toHaveURL(/rentang=7/);
  await expect(page.getByRole('heading', { name: 'Kesehatan kit' })).toBeVisible();
  const q = await (await request.get(`/api/kit-health?project=${a.pid}&team=fullstack`)).json();
  expect(q.metrics.length).toBeGreaterThan(0);
  await shot(page, 'f9-01-kesehatan');
  await page.setViewportSize({ width: 375, height: 812 });
  await shot(page, 'f9-01-kesehatan');
});

test('F9-03 angka tanpa data menampilkan "belum ada data", bukan 0', async ({ page, request }) => {
  const t1 = tag('khkosong');
  mkdir(t1);
  await page.goto('/kesehatan?proyek=tidak-ada-proyek-ini');
  await expect(page.getByRole('heading', { name: 'Kesehatan kit' })).toBeVisible();
  const kpis = page.getByRole('list', { name: 'Enam angka kesehatan kit' });
  await expect(kpis.getByText(/belum ada/i).first()).toBeVisible();
  await expect(kpis.getByText(/^0(\s|$)/)).toHaveCount(0);
  void request;
});

test('F9-02 setiap angka bisa diklik sampai ke item atau run asalnya', async ({ page, request }) => {
  const t1 = tag('khdrill');
  const a = await start(request, t1, `[agen-selesai] ${t1}`);
  await waitStatus(request, a.run.id, 'done');
  await page.goto('/kesehatan?proyek=' + a.pid);
  // angka yang punya data: tautan sampai daftar asal, lalu ke proyek/run asalnya
  const kpis = page.getByRole('list', { name: 'Enam angka kesehatan kit' });
  const links = kpis.getByRole('link');
  await expect(links).toHaveCount(6);
  for (const label of ['Token per item selesai', 'Token per milestone', 'Waktu menunggu kamu', 'Revisi berulang', 'Backlog melar', 'Agent paling boros']) {
    await expect(kpis.getByRole('link', { name: new RegExp(label) })).toBeVisible();
  }
  await kpis.getByRole('link', { name: /Agent paling boros/ }).click();
  await expect(page.getByRole('heading', { name: 'Asal angka' })).toBeVisible();
  const drill = page.locator('section.kh-drill, section[aria-labelledby="kh-drill"]');
  await expect(drill.getByRole('listitem').first().or(drill.getByText('belum ada data'))).toBeVisible();
  const first = drill.getByRole('link').filter({ hasNot: page.getByText('Tutup daftar') }).first();
  if (await drill.getByRole('listitem').count()) {
    await first.click();
    await expect(page).toHaveURL(/\/proyek\//);
  }
});

// ---------- goal-backward: angka batch Kesehatan kit tersambung ke layar ----------
function git(dir: string, ...a: string[]) { return execFileSync('git', a, { cwd: dir, encoding: 'utf8', stdio: 'pipe' }).trim(); }
test('F9-04 milestone yang disetujui mengisi angka "Token per milestone" di layar Kesehatan kit (API ke layar)', async ({ page, request }) => {
  const dir = mkdir(tag('khmile'));
  const items = Array.from({ length: 4 }, (_, i) => ({ id: `i${i + 1}`, title: `Layar ${i + 1}`, status: 'todo', milestone: 'ui', agent: 'fe' }));
  wr(dir, 'docs/backlog.json', JSON.stringify({ milestones: [{ id: 'ui', name: 'UI', kind: 'UI' }], items }, null, 2));
  git(dir, 'init', '-q'); git(dir, 'config', 'user.email', 'qa@contoh.id'); git(dir, 'config', 'user.name', 'QA'); git(dir, 'add', '-A'); git(dir, 'commit', '-qm', 'awal');
  const res = await request.post('/api/runs', { data: { project: dir, teamId: 'fullstack', commandId: 'backlog', prompt: '', model: 'sonnet' } });
  expect(res.status(), await res.text()).toBe(201);
  const run = await res.json();
  await page.goto('/proyek/' + run.projectId);
  await page.getByRole('button', { name: 'Setujui', exact: true }).click();
  await expect.poll(async () => ((await (await request.get('/api/runs')).json()).runs as { id: string; status: string }[]).find((r) => r.id === run.id)?.status, { timeout: 40_000, intervals: [500] }).toBe('ready_review');
  await page.goto(`/proyek/${run.projectId}/review`);
  await page.getByRole('button', { name: 'Setujui', exact: true }).click();
  await expect(page.getByText(/Disetujui/).first()).toBeVisible();
  const kh = await (await request.get(`/api/kit-health?project=${run.projectId}`)).json();
  const apiTok = kh.metrics.find((m: { id: string }) => m.id === 'tokensPerMilestone');
  fs.writeFileSync(path.join(BUKTI, 'api-token-per-milestone.json'), JSON.stringify({ tokensPerMilestone: apiTok, list: kh.tokensPerMilestone }, null, 2));
  expect(apiTok.value, 'API sudah menghitung token per milestone').not.toBeNull();
  await page.goto('/kesehatan?proyek=' + run.projectId);
  const card = page.getByRole('list', { name: 'Enam angka kesehatan kit' }).getByRole('listitem').filter({ hasText: 'Token per milestone' });
  await expect(card).toBeVisible();
  await expect(card.getByText(/belum ada data/i), 'angka ada di API tetapi layar masih "belum ada data"').toHaveCount(0);
});
