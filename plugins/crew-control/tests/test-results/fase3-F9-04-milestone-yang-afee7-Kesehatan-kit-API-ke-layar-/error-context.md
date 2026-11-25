# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: fase3.spec.ts >> F9-04 milestone yang disetujui mengisi angka "Token per milestone" di layar Kesehatan kit (API ke layar)
- Location: e2e\fase3.spec.ts:395:1

# Error details

```
Error: angka ada di API tetapi layar masih "belum ada data"

expect(locator).toHaveCount(expected) failed

Locator:  getByRole('list', { name: 'Enam angka kesehatan kit' }).getByRole('listitem').filter({ hasText: 'Token per milestone' }).getByText(/belum ada data/i)
Expected: 0
Received: 1
Timeout:  5000ms

Call log:
  - angka ada di API tetapi layar masih "belum ada data" getByRole('list', { name: 'Enam angka kesehatan kit' }).getByRole('listitem').filter({ hasText: 'Token per milestone' }).getByText(/belum ada data/i) with timeout 5000ms
  - waiting for getByRole('list', { name: 'Enam angka kesehatan kit' }).getByRole('listitem').filter({ hasText: 'Token per milestone' }).getByText(/belum ada data/i)
    14 × locator resolved to 1 element
       - unexpected value "1"

```

# Page snapshot

```yaml
- generic [ref=f2e3]:
  - link "Langsung ke isi" [ref=f2e4] [cursor=pointer]:
    - /url: "#isi"
  - navigation "Navigasi utama" [ref=f2e5]:
    - list [ref=f2e6]:
      - listitem [ref=f2e7]:
        - link "Run baru" [ref=f2e8] [cursor=pointer]:
          - /url: /baru
      - listitem [ref=f2e11]:
        - link "Proyek" [ref=f2e12] [cursor=pointer]:
          - /url: /
      - listitem [ref=f2e15]:
        - link "Riwayat" [ref=f2e16] [cursor=pointer]:
          - /url: /riwayat
      - listitem [ref=f2e20]:
        - link "Kesehatan kit" [ref=f2e21] [cursor=pointer]:
          - /url: /kesehatan
    - button "Pengaturan" [ref=f2e24] [cursor=pointer]
  - main [ref=f2e28]:
    - generic [ref=f2e29]:
      - generic [ref=f2e30]:
        - generic [ref=f2e31]:
          - heading "Kesehatan kit" [level=1] [ref=f2e32]
          - paragraph [ref=f2e33]: 26 Okt – 25 Novdibanding 26 Sep – 26 Okt
        - group "Saringan" [ref=f2e35]:
          - 'button "Proyek: khmilemwvoject21" [ref=f2e37] [cursor=pointer]':
            - generic [ref=f2e38]: khmilemwvoject21
          - 'button "Tim: Semua tim" [ref=f2e42] [cursor=pointer]':
            - generic [ref=f2e43]: Semua tim
          - 'button "Rentang: 30 hari terakhir" [ref=f2e47] [cursor=pointer]':
            - generic [ref=f2e48]: 30 hari terakhir
      - paragraph [ref=f2e51]: Angka muncul setelah run pertama selesai.
      - list "Enam angka kesehatan kit" [ref=f2e52]:
        - listitem [ref=f2e53]:
          - 'link "Token per item selesai: belum ada data" [ref=f2e54] [cursor=pointer]':
            - /url: /kesehatan?drill=tokensPerItem
            - generic [ref=f2e55]: Token per item selesai
            - generic [ref=f2e60]: belum ada data
        - listitem [ref=f2e61]:
          - 'link "Token per milestone: belum ada data" [ref=f2e62] [cursor=pointer]':
            - /url: /kesehatan?drill=tokensPerMilestone
            - generic [ref=f2e63]: Token per milestone
            - generic [ref=f2e68]: belum ada data
        - listitem [ref=f2e69]:
          - 'link "Waktu menunggu kamu: belum ada data" [ref=f2e70] [cursor=pointer]':
            - /url: /kesehatan?drill=waitMs
            - generic [ref=f2e71]: Waktu menunggu kamu
            - generic [ref=f2e76]: belum ada data
        - listitem [ref=f2e77]:
          - 'link "Revisi berulang: belum ada data" [ref=f2e78] [cursor=pointer]':
            - /url: /kesehatan?drill=revisions
            - generic [ref=f2e79]: Revisi berulang
            - generic [ref=f2e84]: belum ada data
        - listitem [ref=f2e85]:
          - 'link "Backlog melar: belum ada data" [ref=f2e86] [cursor=pointer]':
            - /url: /kesehatan?drill=backlogGrowth
            - generic [ref=f2e87]: Backlog melar
            - generic [ref=f2e92]: belum ada data
        - listitem [ref=f2e93]:
          - 'link "Agent paling boros: belum ada data" [ref=f2e94] [cursor=pointer]':
            - /url: /kesehatan?drill=agents
            - generic [ref=f2e95]: Agent paling boros
            - generic [ref=f2e100]: belum ada data
      - generic [ref=f2e101]:
        - region [ref=f2e102]:
          - generic [ref=f2e103]:
            - heading "Token per milestone" [level=2] [ref=f2e106]
            - paragraph [ref=f2e108]: Belum ada data token per milestone
            - list [ref=f2e109]
        - region [ref=f2e110]:
          - heading "Yang perlu diurus" [level=2] [ref=f2e111]
          - paragraph [ref=f2e112]: Tidak ada yang melewati ambang
          - generic [ref=f2e115]:
            - heading "Ambang yang dipantau" [level=3] [ref=f2e116]
            - generic [ref=f2e117]:
              - generic [ref=f2e118]:
                - term [ref=f2e119]: Token per item selesai
                - definition [ref=f2e120]: "> 1,5× median lalu"
              - generic [ref=f2e121]:
                - term [ref=f2e122]: Agent paling boros
                - definition [ref=f2e123]: "> 40% token"
      - region [ref=f2e124]:
        - heading "Rincian" [level=2] [ref=f2e125]
        - generic [ref=f2e126]:
          - heading "Token per agent" [level=3] [ref=f2e127]
          - paragraph [ref=f2e128]: Belum ada data
        - generic [ref=f2e129]:
          - heading "Menunggu kamu per proyek" [level=3] [ref=f2e130]
          - paragraph [ref=f2e131]: Belum ada data
        - generic [ref=f2e132]:
          - heading "Revisi per agent" [level=3] [ref=f2e133]
          - paragraph [ref=f2e134]: Belum ada data
      - region [ref=f2e135]:
        - generic [ref=f2e136]:
          - heading "Semua item 0" [level=2] [ref=f2e137]:
            - text: Semua item
            - generic [ref=f2e138]: "0"
          - generic [ref=f2e139]:
            - group "Asal item" [ref=f2e140]:
              - button "Semua" [pressed] [ref=f2e141] [cursor=pointer]
              - button "Awal" [ref=f2e142] [cursor=pointer]
              - button "Ditambah" [ref=f2e143] [cursor=pointer]
              - button "Perbaikan" [ref=f2e144] [cursor=pointer]
            - generic [ref=f2e145]:
              - generic [ref=f2e146]: Cari item
              - searchbox "Cari item" [ref=f2e150]
        - table [ref=f2e152]:
          - rowgroup [ref=f2e153]:
            - row [ref=f2e154]:
              - columnheader [ref=f2e155]:
                - button "Item" [ref=f2e156] [cursor=pointer]
              - columnheader [ref=f2e157]:
                - button "Proyek" [ref=f2e158] [cursor=pointer]
              - columnheader [ref=f2e159]:
                - button "Milestone" [ref=f2e160] [cursor=pointer]
              - columnheader [ref=f2e161]:
                - button "Agent" [ref=f2e162] [cursor=pointer]
              - columnheader [ref=f2e163]:
                - button "Token" [ref=f2e164] [cursor=pointer]
              - columnheader [ref=f2e168]:
                - button "Retry" [ref=f2e169] [cursor=pointer]
              - columnheader [ref=f2e170]:
                - button "Asal" [ref=f2e171] [cursor=pointer]
          - rowgroup [ref=f2e172]:
            - row [ref=f2e173]:
              - cell "Belum ada item selesai." [ref=f2e174]
      - status [ref=f2e175]
```

# Test source

```ts
  316 |   await expect(page.getByRole('textbox')).toBeVisible();
  317 | });
  318 | 
  319 | test('F12-05 saringan dan hapus dari riwayat: saring status, hapus dengan konfirmasi, state kosong', async ({ page, request }) => {
  320 |   const t1 = tag('rwdel');
  321 |   const a = await start(request, t1, `[ok] ${t1}`);
  322 |   await waitStatus(request, a.run.id, 'done');
  323 |   await page.goto('/riwayat');
  324 |   await page.getByRole('searchbox', { name: /Cari judul run/ }).fill('tidak-ada-yang-cocok-xyz');
  325 |   await expect(page.getByText('Tidak ada run yang cocok.')).toBeVisible();
  326 |   await page.getByRole('button', { name: 'Hapus saringan' }).click();
  327 |   await page.getByRole('button', { name: `Menu run: [ok] ${t1}` }).click();
  328 |   await page.getByRole('menuitem', { name: 'Hapus dari riwayat' }).click();
  329 |   await page.getByRole('dialog').getByRole('button', { name: 'Hapus dari riwayat' }).click();
  330 |   await expect(page.getByText('Run dihapus dari riwayat')).toBeVisible();
  331 |   await expect(row(page, t1)).toHaveCount(0);
  332 |   expect((await request.get('/api/runs/' + a.run.id)).status()).toBe(404);
  333 | });
  334 | 
  335 | // ---------- Kesehatan kit (F9, regresi) ----------
  336 | test('F9-01 Kesehatan kit bisa disaring per proyek, per tim, dan rentang tanggal', async ({ page, request }) => {
  337 |   const t1 = tag('khp');
  338 |   const a = await start(request, t1, `[ok] ${t1}`);
  339 |   await waitStatus(request, a.run.id, 'done');
  340 |   await page.goto('/kesehatan');
  341 |   const bar = page.getByRole('group', { name: 'Saringan' });
  342 |   await bar.getByRole('button', { name: /^Proyek/ }).click();
  343 |   await page.getByRole('option', { name: new RegExp(`^${t1}`) }).click();
  344 |   await expect(page).toHaveURL(new RegExp(`proyek=${a.pid}`));
  345 |   await bar.getByRole('button', { name: /^Tim/ }).click();
  346 |   await page.getByRole('option', { name: /^Fullstack/ }).click();
  347 |   await expect(page).toHaveURL(/tim=fullstack/);
  348 |   await bar.getByRole('button', { name: /^Rentang/ }).click();
  349 |   await page.getByRole('option', { name: /^7 hari/ }).click();
  350 |   await expect(page).toHaveURL(/rentang=7/);
  351 |   await expect(page.getByRole('heading', { name: 'Kesehatan kit' })).toBeVisible();
  352 |   const q = await (await request.get(`/api/kit-health?project=${a.pid}&team=fullstack`)).json();
  353 |   expect(q.metrics.length).toBeGreaterThan(0);
  354 |   await shot(page, 'f9-01-kesehatan');
  355 |   await page.setViewportSize({ width: 375, height: 812 });
  356 |   await shot(page, 'f9-01-kesehatan');
  357 | });
  358 | 
  359 | test('F9-03 angka tanpa data menampilkan "belum ada data", bukan 0', async ({ page, request }) => {
  360 |   const t1 = tag('khkosong');
  361 |   mkdir(t1);
  362 |   await page.goto('/kesehatan?proyek=tidak-ada-proyek-ini');
  363 |   await expect(page.getByRole('heading', { name: 'Kesehatan kit' })).toBeVisible();
  364 |   const kpis = page.getByRole('list', { name: 'Enam angka kesehatan kit' });
  365 |   await expect(kpis.getByText(/belum ada/i).first()).toBeVisible();
  366 |   await expect(kpis.getByText(/^0(\s|$)/)).toHaveCount(0);
  367 |   void request;
  368 | });
  369 | 
  370 | test('F9-02 setiap angka bisa diklik sampai ke item atau run asalnya', async ({ page, request }) => {
  371 |   const t1 = tag('khdrill');
  372 |   const a = await start(request, t1, `[agen-selesai] ${t1}`);
  373 |   await waitStatus(request, a.run.id, 'done');
  374 |   await page.goto('/kesehatan?proyek=' + a.pid);
  375 |   // angka yang punya data: tautan sampai daftar asal, lalu ke proyek/run asalnya
  376 |   const kpis = page.getByRole('list', { name: 'Enam angka kesehatan kit' });
  377 |   const links = kpis.getByRole('link');
  378 |   await expect(links).toHaveCount(6);
  379 |   for (const label of ['Token per item selesai', 'Token per milestone', 'Waktu menunggu kamu', 'Revisi berulang', 'Backlog melar', 'Agent paling boros']) {
  380 |     await expect(kpis.getByRole('link', { name: new RegExp(label) })).toBeVisible();
  381 |   }
  382 |   await kpis.getByRole('link', { name: /Agent paling boros/ }).click();
  383 |   await expect(page.getByRole('heading', { name: 'Asal angka' })).toBeVisible();
  384 |   const drill = page.locator('section.kh-drill, section[aria-labelledby="kh-drill"]');
  385 |   await expect(drill.getByRole('listitem').first().or(drill.getByText('belum ada data'))).toBeVisible();
  386 |   const first = drill.getByRole('link').filter({ hasNot: page.getByText('Tutup daftar') }).first();
  387 |   if (await drill.getByRole('listitem').count()) {
  388 |     await first.click();
  389 |     await expect(page).toHaveURL(/\/proyek\//);
  390 |   }
  391 | });
  392 | 
  393 | // ---------- goal-backward: angka batch Kesehatan kit tersambung ke layar ----------
  394 | function git(dir: string, ...a: string[]) { return execFileSync('git', a, { cwd: dir, encoding: 'utf8', stdio: 'pipe' }).trim(); }
  395 | test('F9-04 milestone yang disetujui mengisi angka "Token per milestone" di layar Kesehatan kit (API ke layar)', async ({ page, request }) => {
  396 |   const dir = mkdir(tag('khmile'));
  397 |   const items = Array.from({ length: 4 }, (_, i) => ({ id: `i${i + 1}`, title: `Layar ${i + 1}`, status: 'todo', milestone: 'ui', agent: 'fe' }));
  398 |   wr(dir, 'docs/backlog.json', JSON.stringify({ milestones: [{ id: 'ui', name: 'UI', kind: 'UI' }], items }, null, 2));
  399 |   git(dir, 'init', '-q'); git(dir, 'config', 'user.email', 'qa@contoh.id'); git(dir, 'config', 'user.name', 'QA'); git(dir, 'add', '-A'); git(dir, 'commit', '-qm', 'awal');
  400 |   const res = await request.post('/api/runs', { data: { project: dir, teamId: 'fullstack', commandId: 'backlog', prompt: '', model: 'sonnet' } });
  401 |   expect(res.status(), await res.text()).toBe(201);
  402 |   const run = await res.json();
  403 |   await page.goto('/proyek/' + run.projectId);
  404 |   await page.getByRole('button', { name: 'Setujui', exact: true }).click();
  405 |   await expect.poll(async () => ((await (await request.get('/api/runs')).json()).runs as { id: string; status: string }[]).find((r) => r.id === run.id)?.status, { timeout: 40_000, intervals: [500] }).toBe('ready_review');
  406 |   await page.goto(`/proyek/${run.projectId}/review`);
  407 |   await page.getByRole('button', { name: 'Setujui', exact: true }).click();
  408 |   await expect(page.getByText(/Disetujui/).first()).toBeVisible();
  409 |   const kh = await (await request.get(`/api/kit-health?project=${run.projectId}`)).json();
  410 |   const apiTok = kh.metrics.find((m: { id: string }) => m.id === 'tokensPerMilestone');
  411 |   fs.writeFileSync(path.join(BUKTI, 'api-token-per-milestone.json'), JSON.stringify({ tokensPerMilestone: apiTok, list: kh.tokensPerMilestone }, null, 2));
  412 |   expect(apiTok.value, 'API sudah menghitung token per milestone').not.toBeNull();
  413 |   await page.goto('/kesehatan?proyek=' + run.projectId);
  414 |   const card = page.getByRole('list', { name: 'Enam angka kesehatan kit' }).getByRole('listitem').filter({ hasText: 'Token per milestone' });
  415 |   await expect(card).toBeVisible();
> 416 |   await expect(card.getByText(/belum ada data/i), 'angka ada di API tetapi layar masih "belum ada data"').toHaveCount(0);
      |                                                                                                           ^ Error: angka ada di API tetapi layar masih "belum ada data"
  417 | });
  418 | 
```