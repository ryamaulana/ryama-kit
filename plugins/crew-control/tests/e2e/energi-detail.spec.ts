// E2E kriteria PRD F5 (meter energi dan laporan fase) dan F8 (detail gedung). Judul = ID kriteria (urutan butir di PRD).
// Spec ini menyalakan server uji sendiri (tests/e2e/server.ts) dengan HOME dan TEMP sementara: transkrip fixture ditulis ke
// <home sementara>/.claude/projects dan backlog.js dipakai dari salinan repo, jadi ~/.claude asli tidak disentuh.
// Data masuk lewat antarmuka publik plugin (POST /hook/desktop + transkrip + docs/backlog.json); nilai harapan dari berkas itu.
import { expect, test as base, type APIRequestContext, type Page } from '@playwright/test';
import { execFileSync, spawn, type ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { SHOTS } from './helpers.js';

const PORT = 4795;
const URL_ = `http://127.0.0.1:${PORT}`;
const test = base.extend({ baseURL: async ({}, use) => { await use(URL_); } });
const APP = path.resolve(import.meta.dirname, '..', '..');
const BACKLOG_JS = path.resolve(APP, '..', '..', 'skills', 'backlog', 'backlog.js');
const BASE = path.join(os.tmpdir(), 'crew-energi-e2e');
const HOME = path.join(BASE, 'home'), TMP = path.join(BASE, 'tmp'), WORK = path.join(TMP, 'work');
const HP = { width: 375, height: 812 };
let server: ChildProcess;

test.beforeAll(async () => {
  fs.rmSync(BASE, { recursive: true, force: true });
  for (const d of [HOME, TMP, WORK, path.join(HOME, '.claude', 'skills', 'backlog'), path.join(HOME, '.claude', 'projects')]) fs.mkdirSync(d, { recursive: true });
  fs.copyFileSync(BACKLOG_JS, path.join(HOME, '.claude', 'skills', 'backlog', 'backlog.js'));
  server = spawn(process.execPath, ['--import', 'tsx', 'tests/e2e/server.ts'], {
    cwd: APP, stdio: 'ignore', env: { ...process.env, E2E_PORT: String(PORT), E2E_ROOT: WORK, E2E_TRANSKRIP_HOME: '1', USERPROFILE: HOME, HOME, TEMP: TMP, TMP, TMPDIR: TMP },
  });
  await expect.poll(async () => fetch(`${URL_}/api/health`).then((r) => r.status).catch(() => 0), { timeout: 30_000 }).toBe(200);
});
test.afterAll(() => { server?.kill(); });

// ---------- penyiapan data ----------
type Pakai = { in: number; out: number; cw: number; cr: number };
const U = (i: number, o: number, cw: number, cr: number): Pakai => ({ in: i, out: o, cw, cr });
/** "token" kontrak = input + output + cache write (cache read dihitung terpisah). */
const tok = (p: Pakai) => p.in + p.out + p.cw;
const usage = (p: Pakai) => ({ input_tokens: p.in, output_tokens: p.out, cache_creation_input_tokens: p.cw, cache_read_input_tokens: p.cr });

type Agen = { agent: string; item: string; pakai: Pakai; alat?: number; model?: string };
let urut = 0;

/** Satu sesi Claude Code penuh: transkrip JSONL (utama + subagent) ditulis, lalu kejadian hook dikirim sampai Stop. */
async function sesi(request: APIRequestContext, cwd: string, utama: Pakai, agen: Agen[] = []) {
  const sid = crypto.randomUUID();
  const dir = path.join(HOME, '.claude', 'projects', 'fixture');
  fs.mkdirSync(path.join(dir, sid, 'subagents'), { recursive: true });
  const file = path.join(dir, `${sid}.jsonl`);
  const at = new Date().toISOString();
  const ids = agen.map(() => `ag${++urut}x${sid.slice(0, 8)}`);
  const baris: unknown[] = [{ type: 'assistant', timestamp: at, message: { id: `main-${sid}`, model: 'claude-opus-4-1', usage: usage(utama),
    content: agen.map((a, i) => ({ type: 'tool_use', id: `tu-${ids[i]}`, name: 'Agent', input: { subagent_type: `fullstack-dev:${a.agent}`, prompt: `ITEM ${a.item} kerjakan` } })) } }];
  agen.forEach((a, i) => baris.push({ type: 'user', timestamp: at, message: { content: [{ type: 'tool_result', tool_use_id: `tu-${ids[i]}`, content: `agentId: ${ids[i]}` }] } }));
  fs.writeFileSync(file, baris.map((b) => JSON.stringify(b)).join('\n') + '\n');
  agen.forEach((a, i) => {
    const alat = Array.from({ length: a.alat ?? 0 }, (_, k) => ({ type: 'tool_use', id: `r-${ids[i]}-${k}`, name: 'Read', input: {} }));
    fs.writeFileSync(path.join(dir, sid, 'subagents', `agent-${ids[i]}.jsonl`), [
      { type: 'user', timestamp: at, message: { content: `ITEM ${a.item} kerjakan` } },
      { type: 'assistant', timestamp: at, message: { id: `s-${ids[i]}`, model: a.model ?? 'claude-sonnet-4-5', usage: usage(a.pakai), content: alat } },
    ].map((b) => JSON.stringify(b)).join('\n') + '\n');
  });
  const kirim = async (event: string, data: Record<string, unknown> = {}) => {
    const r = await request.post('/hook/desktop', { headers: { 'x-crew-hook': '1' }, data: { session_id: sid, hook_event_name: event, cwd, transcript_path: file, ...data } });
    expect(r.status(), await r.text()).toBe(200);
  };
  await kirim('SessionStart', { source: 'startup' });
  for (let i = 0; i < agen.length; i++) {
    const d = { agent_id: ids[i], agent_type: `fullstack-dev:${agen[i].agent}` };
    await kirim('SubagentStart', { ...d, prompt: `ITEM ${agen[i].item} kerjakan` });
    await kirim('SubagentStop', d);
  }
  await kirim('Stop');
  await kirim('SessionEnd');
  return sid;
}

type Item = Record<string, unknown> & { id: string; milestone: string; status: string };
const T = (hhmmss: string) => `2026-11-20T${hhmmss}.000Z`;
const item = (id: string, milestone: string, status: string, mulai?: string, selesai?: string, lain: Record<string, unknown> = {}): Item =>
  ({ id, title: `Item ${id}`, milestone, agent: 'be', type: 'be', status, origin: 'asli', needs: [], ...(mulai ? { startedAt: T(mulai) } : {}), ...(selesai ? { finishedAt: T(selesai) } : {}), ...lain });

const FASE = [{ id: 'm1', name: 'Backend', kind: 'Backend' }, { id: 'm2', name: 'Perbaikan', kind: 'Perbaikan' }, { id: 'm3', name: 'Fondasi', kind: 'Fondasi' }];
const ITEMS: Item[] = [
  item('a-1', 'm1', 'done', '10:00:00', '10:10:00'),
  item('a-2', 'm1', 'done', '10:05:00', '10:15:00', { attempts: 2 }),
  item('f-1', 'm2', 'done', '11:00:00', '11:06:40', { origin: 'perbaikan', fixOf: 'a-1' }),
  item('t-1', 'm2', 'todo', undefined, undefined, { origin: 'perbaikan', fixOf: 'a-2' }),
  // fase yang dikerjakan sebelum Crew Control mencatat: ada di `backlog.js laporan`, tanpa pemanggilan di run ini
  item('p-1', 'm3', 'done', '09:00:00', '09:30:00'),
];
function proyek(nama: string, items: Item[] | null = ITEMS) {
  const dir = path.join(WORK, nama);
  fs.mkdirSync(path.join(dir, 'docs'), { recursive: true });
  if (items) fs.writeFileSync(path.join(dir, 'docs', 'backlog.json'), JSON.stringify({ project: nama, milestones: FASE, items }, null, 2));
  return dir;
}

const idGedung = async (request: APIRequestContext, nama: string) => {
  const b = (await (await request.get('/api/city')).json()).buildings.find((x: { name: string }) => x.name === nama);
  expect(b, `gedung ${nama} ada di kota`).toBeTruthy();
  return b.id as string;
};
const bawaanAmbang = async (request: APIRequestContext) => {
  const r = await request.put('/api/settings/energy', { data: { cacheReadPerItem: 2_040_000, orchestratorShare: 20 } });
  expect(r.status()).toBe(200);
};

// Dua item selesai dikerjakan agent; `crUtama` mengatur cache read per item: (1 jt + 1 jt + crUtama) / 2.
const AG = (): Agen[] => [
  { agent: 'be', item: 'a-1', pakai: U(1000, 2000, 3000, 1_000_000), alat: 3, model: 'claude-sonnet-4-5' },
  { agent: 'fe', item: 'a-2', pakai: U(500, 500, 1000, 1_000_000), alat: 5, model: 'claude-haiku-4-5' },
];
const UTAMA = (crUtama: number) => U(100, 400, 500, crUtama); // 1.000 dari 9.000 token = porsi orkestrator 11%

const angkaGedung = (page: Page) => page.getByRole('region', { name: 'Angka fase dan energi' });
const angkaRun = (page: Page) => page.getByRole('region', { name: 'Angka run' });
const meterDi = (kata: string) => new RegExp(`Meter energi\\s*${kata}`);
const tanpaGeser = async (page: Page) => expect.poll(() => page.evaluate(() => {
  const w = window.innerWidth;
  const dalam = [...document.querySelectorAll('body *')].filter((e) => e.scrollWidth - e.clientWidth > 1 && ['auto', 'scroll'].includes(getComputedStyle(e).overflowX))
    .map((e) => `${e.tagName} geser-dalam ${e.scrollWidth}>${e.clientWidth}`);
  return [...(document.documentElement.scrollWidth > w ? [`halaman ${document.documentElement.scrollWidth}>${w}`] : []), ...dalam];
})).toEqual([]);

/** Tabel `backlog.js laporan` (sumber kebenaran F5-2): fase -> sel. */
function laporanCli(dir: string) {
  const out = execFileSync(process.execPath, [BACKLOG_JS, 'laporan', '--file', path.join(dir, 'docs', 'backlog.json')], { cwd: dir, encoding: 'utf8' });
  return out.split('\n').filter((l) => /^\| m\d /.test(l)).map((l) => {
    const [fase, , nItem, total, rata, , paralel, , tambahan, ulang] = l.split('|').slice(1, -1).map((s) => s.trim());
    return { fase, nama: FASE.find((f) => f.id === fase)!.name, item: nItem, total, rata, paralel, tambahan, ulang };
  });
}
const tabelFase = (page: Page) => page.getByRole('region', { name: 'Per fase' }).getByRole('table');
const barisFase = (page: Page, nama: string) => tabelFase(page).getByRole('row').filter({ has: page.getByRole('rowheader', { name: new RegExp(`^${nama}`) }) });
async function selFase(page: Page, nama: string, kolom: string) {
  const judul = await tabelFase(page).getByRole('columnheader').allInnerTexts();
  const i = judul.findIndex((j) => j.trim().toLowerCase() === kolom.toLowerCase());
  expect(i, `kolom ${kolom} ada`).toBeGreaterThan(0);
  const sel = (await barisFase(page, nama).getByRole('cell').allInnerTexts()).map((s) => s.trim());
  return sel[i - 1]; // kolom pertama = rowheader
}

// ---------- F5-1 meter ----------
for (const [kasus, crUtama, perItem, warna] of [
  ['hemat (1,5 jt/item)', 1_000_000, '1,5 jt', 'hemat'],
  ['normal (2,3 jt/item)', 2_600_000, '2,3 jt', 'normal'],
  ['boros (2,6 jt/item)', 3_200_000, '2,6 jt', 'boros'],
] as const) {
  test(`F5-1 meter ${kasus} pada ambang bawaan, sesi dan backlog nyata`, async ({ page, request }) => {
    await bawaanAmbang(request);
    const nama = `f51-${warna}`;
    await sesi(request, proyek(nama), UTAMA(crUtama), AG());
    const id = await idGedung(request, nama);
    await page.goto(`/gedung/${id}/energi`);
    await expect(page.getByRole('region', { name: 'Angka run' })).toContainText(/Porsi orkestrator\s*11%/);
    await expect.soft(angkaRun(page)).toContainText(new RegExp(`Cache read per item\\s*${perItem}`));
    await expect.soft(page.getByRole('main')).toContainText(meterDi(warna));
    await page.goto(`/gedung/${id}`);
    await expect(angkaGedung(page)).toContainText(meterDi(warna));
  });
}

test('F5-1 ambang yang diubah di Pengaturan mengubah warna meter', async ({ page, request }) => {
  await bawaanAmbang(request);
  await sesi(request, proyek('f51-ubah'), UTAMA(1_000_000), AG()); // 1,5 jt per item
  const id = await idGedung(request, 'f51-ubah');
  await page.goto('/pengaturan');
  await page.getByRole('textbox', { name: 'Cache read per item' }).fill('1');
  await page.getByRole('button', { name: 'Simpan' }).click();
  await expect(page.getByText('Tersimpan. Meter semua gedung dihitung ulang.')).toBeVisible();
  await page.reload();
  await expect(page.getByRole('textbox', { name: 'Cache read per item' })).toHaveValue('1 jt');
  try {
    await page.goto(`/gedung/${id}`);
    await expect(angkaGedung(page)).toContainText(meterDi('boros')); // 1,5 jt > 1,2 x 1 jt
  } finally { await bawaanAmbang(request); }
});

// Diagnosis, BUKAN bukti kriteria: baris `items` disisipkan langsung ke DB uji (jalur nyata tidak mengisinya),
// untuk memisahkan "rumus/ambang salah" dari "daftar item selesai tidak pernah sampai ke meter".
test('F5-1 diagnosis rumus: dengan baris items di DB, batas 2,04 jt dan 1,2x serta porsi orkestrator berwarna benar', async ({ page, request }) => {
  await bawaanAmbang(request);
  const { Store } = await import('../../src/store/index.js');
  const kasus = [
    ['pas-ambang', UTAMA(2_080_000), 'hemat'], // 2,04 jt/item
    ['pas-12x', UTAMA(2_896_000), 'normal'], // 2,448 jt/item
    ['lewat-12x', UTAMA(2_898_000), 'boros'],
    ['orkestrator', U(1000, 1000, 1000, 1_000_000), 'boros'], // 3.000 / 11.000 = 27% > 24%
  ] as const;
  for (const [k, utama, warna] of kasus) {
    const nama = `f51d-${k}`;
    await sesi(request, proyek(nama), utama, AG());
    const id = await idGedung(request, nama);
    const s = new Store(path.join(TMP, 'crew-e2e.db'));
    for (const key of ['a-1', 'a-2']) s.saveItem({ projectId: id, itemKey: key, milestoneId: null, title: key, agent: 'be', type: 'be', status: 'done', attempts: 1, origin: 'asli', fixOf: null, firstSeenAt: T('10:00:00'), doneAt: T('10:15:00'), doneBatchId: null, tokens: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 } });
    s.close();
    await page.goto(`/gedung/${id}`);
    await expect.soft(angkaGedung(page), k).toContainText(meterDi(warna));
  }
  // ambang diubah: pas-ambang (2,04 jt) jadi boros saat ambang 1 jt
  expect((await request.put('/api/settings/energy', { data: { cacheReadPerItem: 1_000_000, orchestratorShare: 20 } })).status()).toBe(200);
  try {
    await page.goto(`/gedung/${await idGedung(request, 'f51d-pas-ambang')}`);
    await expect.soft(angkaGedung(page)).toContainText(meterDi('boros'));
  } finally { await bawaanAmbang(request); }
});

// ---------- F5-2 laporan per fase ----------
async function laporanSiap(page: Page, request: APIRequestContext, nama: string) {
  await bawaanAmbang(request);
  const dir = proyek(nama);
  await sesi(request, dir, UTAMA(1_000_000), [...AG(), { agent: 'qa', item: 'f-1', pakai: U(200, 300, 500, 100_000), alat: 1 }]);
  const id = await idGedung(request, nama);
  await page.goto(`/gedung/${id}/energi`);
  await expect(tabelFase(page)).toBeVisible();
  return { dir, id };
}

test('F5-2a laporan memuat semua fase yang ada di backlog.js laporan', async ({ page, request }) => {
  const { dir } = await laporanSiap(page, request, 'f52a');
  const cli = laporanCli(dir);
  expect(cli.map((r) => r.nama).sort()).toEqual(['Backend', 'Fondasi', 'Perbaikan']);
  for (const r of cli) await expect.soft(barisFase(page, r.nama), `fase ${r.nama}`).toHaveCount(1);
});

test('F5-2b item, total waktu, rata-rata, paralel, tambahan, ulang sama dengan backlog.js laporan', async ({ page, request }) => {
  const { dir } = await laporanSiap(page, request, 'f52b');
  for (const r of laporanCli(dir).filter((x) => x.nama !== 'Fondasi')) {
    const kolom = [['Item', r.item], ['Durasi', r.total], ['Rata-rata/item', r.rata], ['Paralel', r.paralel], ['Tambahan', r.tambahan], ['Ulang', r.ulang]] as const;
    for (const [k, harap] of kolom) {
      const ada = await selFase(page, r.nama, k);
      // angka yang sama, bukan format yang sama: koma desimal, akhiran x, dan nol di belakang koma diabaikan (1 = 1.00x)
      const baku = (v: string) => v.replace(/(\d),(\d)/, '$1.$2').replace(/x$/, '').replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
      expect.soft(baku(ada), `${r.nama} · ${k} (backlog.js: ${harap})`).toBe(baku(harap));
    }
  }
});

test('F5-2c token per fase dan per lantai untuk setiap fase yang dipilih', async ({ page, request }) => {
  await laporanSiap(page, request, 'f52c');
  expect.soft(await selFase(page, 'Backend', 'Token')).toBe('8.000'); // be 6.000 + fe 2.000
  expect.soft(await selFase(page, 'Perbaikan', 'Token')).toBe('1.000'); // qa
  for (const [fase, agen, token] of [['Backend', 'be', '6.000'], ['Backend', 'fe', '2.000'], ['Perbaikan', 'qa', '1.000']] as const) {
    await tabelFase(page).getByRole('button', { name: new RegExp(`^${fase}`) }).click();
    const lantai = page.getByRole('region', { name: new RegExp(`^Per lantai · ${fase}`) });
    await expect.soft(lantai.getByRole('listitem').filter({ has: page.getByRole('button', { name: new RegExp(`^${agen},`) }) }), `lantai ${agen} di ${fase}`).toContainText(token);
  }
});

test('F5-2d porsi orkestrator dan porsi kerja ulang (item perbaikan) run', async ({ page, request }) => {
  await laporanSiap(page, request, 'f52d');
  // token sesi 10.000; orkestrator 1.000 = 10%. Token item: a-1 6.000, a-2 2.000, f-1 (perbaikan) 1.000 -> 11%.
  await expect.soft(angkaRun(page)).toContainText(/Porsi orkestrator\s*10%/);
  await expect.soft(angkaRun(page)).toContainText(/Porsi kerja ulang\s*11%/);
  expect.soft(await selFase(page, 'Perbaikan', 'Porsi perbaikan')).toBe('100%');
  await page.screenshot({ path: path.join(SHOTS, 'qa-energi-detail-laporan-1440.png'), fullPage: true });
});

// ---------- F5-3 pembanding, F5-4 total gedung, edge ----------
test('F5-3 pembanding bawaan = run sebelumnya di gedung yang sama; patokan GSD "tanpa data" tanpa data benchmark', async ({ page, request }) => {
  const dir = proyek('f53');
  await sesi(request, dir, U(1000, 2000, 1000, 10_000)); // run sebelumnya: 4.000 token
  await sesi(request, dir, UTAMA(1_000_000), AG()); // run terakhir: 9.000 token
  await page.goto(`/gedung/${await idGedung(request, 'f53')}/energi`);
  await expect(angkaRun(page)).toContainText(/Total token run\s*9\.000/);
  await expect(angkaRun(page)).toContainText('patokan GSD tanpa data');
  await expect(angkaRun(page)).toContainText('sebelumnya 4.000');
});

test('F5-3b pembanding run lain bisa dipilih dan angkanya tampil', async ({ page, request }) => {
  const dir = proyek('f53b');
  await sesi(request, dir, U(1000, 2000, 1000, 10_000));
  await sesi(request, dir, UTAMA(1_000_000), AG());
  await page.goto(`/gedung/${await idGedung(request, 'f53b')}/energi`);
  const pilih = page.getByRole('combobox', { name: 'Run pembanding' });
  await expect(pilih.getByRole('option')).toHaveCount(2);
  await pilih.selectOption({ index: 1 });
  await expect(angkaRun(page)).toContainText('sebelumnya 4.000');
});

test('F5-4 total token gedung = jumlah semua sesi di folder, bukan hanya run terakhir', async ({ page, request }) => {
  const dir = proyek('f54');
  const semua = [U(1000, 2000, 1000, 500), U(2000, 3000, 2000, 500)];
  for (const p of semua) await sesi(request, dir, p);
  await sesi(request, dir, UTAMA(1_000_000), AG());
  const total = tok(semua[0]) + tok(semua[1]) + 9000; // 20.000
  expect(total).toBe(20_000);
  await page.goto(`/gedung/${await idGedung(request, 'f54')}/detail`);
  await expect(angkaRun(page)).toContainText(/Total token gedung\s*20\.000/);
  await expect(angkaRun(page)).toContainText(/Token run\s*9\.000/);
  await expect(angkaRun(page)).toContainText(/Token run\s*9\.000\s*sebelumnya 7\.000/);
});

test('F5-5 tanpa backlog: meter tanpa warna dan laporan hanya token per sesi', async ({ page, request }) => {
  const dir = proyek('f55-biasa', null);
  const sid = await sesi(request, dir, U(1000, 2000, 1000, 9_000_000));
  const id = await idGedung(request, 'f55-biasa');
  await page.goto(`/gedung/${id}`);
  // gedung lobi: laci (aside) berada di luar <main>, jadi region angka dicari langsung
  await expect.soft(angkaGedung(page)).toContainText(meterDi('tanpa data'));
  await page.goto(`/gedung/${id}/energi`);
  const kosong = page.getByRole('status', { name: 'Run tanpa backlog' });
  await expect(kosong).toContainText(new RegExp(`Sesi ${sid.slice(0, 4)}\\s*4\\.000 token`));
  await expect(page.getByRole('table')).toHaveCount(0);
  await expect(page.getByRole('main')).toContainText(meterDi('tanpa data'));
});

// ---------- F8 detail gedung ----------
async function detailSiap(page: Page, request: APIRequestContext, nama: string) {
  await bawaanAmbang(request);
  await sesi(request, proyek(nama), UTAMA(1_000_000), AG());
  const id = await idGedung(request, nama);
  await page.goto(`/gedung/${id}/detail`);
  await expect(page.getByRole('heading', { name: 'Detail gedung', level: 1 })).toBeVisible();
  return id;
}

test('F8-1a token, item, kerja ulang, dan backlog per fase sama dengan transkrip dan backlog.json', async ({ page, request }) => {
  await detailSiap(page, request, 'f81a');
  await expect(angkaRun(page)).toContainText(/Token run\s*9\.000/);
  await expect(angkaRun(page)).toContainText(/Item\s*4 \/ 5/);
  await expect(angkaRun(page)).toContainText(/Kerja ulang\s*2 item/);
  await expect(angkaRun(page)).toContainText(/Total token gedung\s*9\.000/);
  const backlog = page.getByRole('region', { name: 'Backlog per fase' });
  for (const [f, n] of [['Backend', '2 / 2'], ['Perbaikan', '1 / 2'], ['Fondasi', '1 / 1']]) {
    await expect(backlog.getByRole('row').filter({ has: page.getByRole('rowheader', { name: f }) })).toContainText(n);
  }
  await page.screenshot({ path: path.join(SHOTS, 'qa-energi-detail-detail-1440.png'), fullPage: true });
});

test('F8-1b tiap pemanggilan agent memuat item, model, token, dan jumlah alat sesuai transkrip', async ({ page, request }) => {
  await detailSiap(page, request, 'f81b');
  const tabel = page.getByRole('region', { name: 'Pemanggilan agent' });
  for (const [agen, it, model, token, alat] of [['be', 'a-1', 'sonnet-4-5', '6.000', '3'], ['fe', 'a-2', 'haiku-4-5', '2.000', '5']]) {
    const baris = tabel.getByRole('row').filter({ has: page.getByRole('rowheader', { name: agen, exact: true }) });
    await expect(baris).toHaveCount(1);
    await expect.soft(baris, `${agen} item`).toContainText(it);
    await expect.soft(baris, `${agen} model`).toContainText(model);
    await expect.soft(baris, `${agen} token`).toContainText(token);
    await expect.soft(baris.getByRole('cell', { name: alat, exact: true }), `${agen} alat`).toHaveCount(1);
  }
});

test('F8-1c laporan fase terjangkau dari detail dan memilih lantai membuka pemanggilan tersaring', async ({ page, request }) => {
  await detailSiap(page, request, 'f81c');
  await page.getByRole('button', { name: 'Buka Laporan energi' }).click();
  await expect(page).toHaveURL(/\/energi/);
  await page.getByRole('button', { name: /^be, buka pemanggilannya/ }).click();
  await expect(page).toHaveURL(/\/detail\?.*agent=be/);
  const tabel = page.getByRole('region', { name: 'Pemanggilan agent' });
  await expect(tabel.getByRole('rowheader', { name: 'be', exact: true })).toHaveCount(1);
  await expect(tabel.getByRole('rowheader', { name: 'fe', exact: true })).toHaveCount(0);
});

for (const [kode, rute, judul] of [['F8-2a', 'detail', 'Detail gedung'], ['F8-2b', 'energi', 'Laporan energi']] as const) {
  test(`${kode} ${judul} di HP 375 px tanpa geser horizontal (halaman maupun bagian di dalamnya)`, async ({ page, request }) => {
    await bawaanAmbang(request);
    const nama = `${kode.toLowerCase().replace('-', '')}-proyek-bernama-sangat-panjang-sekali-tanpa-spasi`;
    await sesi(request, proyek(nama), UTAMA(1_000_000), [...AG(),
      { agent: 'perancang-antarmuka-dengan-nama-panjang', item: 'item-dengan-id-yang-sangat-panjang-sekali-untuk-uji-lebar', pakai: U(1_000_000, 2_000_000, 3_000_000, 900_000_000), alat: 120 }]);
    await page.setViewportSize(HP);
    await page.goto(`/gedung/${await idGedung(request, nama)}/${rute}`);
    await expect(rute === 'detail' ? page.getByRole('region', { name: 'Pemanggilan agent' }).getByRole('table') : tabelFase(page)).toBeVisible();
    await page.screenshot({ path: path.join(SHOTS, `qa-energi-detail-${rute === 'energi' ? 'laporan' : 'detail'}-375.png`), fullPage: true });
    await tanpaGeser(page);
  });
}
