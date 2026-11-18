# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: fase2.spec.ts >> F8-02 satu milestone uji: >= 90% item selesai punya bukti yang berkasnya ada (data nyata proyek ini)
- Location: e2e\fase2.spec.ts:236:1

# Error details

```
Error: 29/36; tanpa bukti: bk02-git-commit,rv07-critic-review,dk02-qa-data-lengkap,kh-critic-kesehatan,bug-layar-proyek-status-agent,kh-fix-kesehatan-1,rv04-perbaikan-kritik-1

expect(received).toBeGreaterThanOrEqual(expected)

Expected: >= 0.9
Received:    0.8055555555555556
```

# Test source

```ts
  141 | // ---------- F7 Review ----------
  142 | function seedEvidence(dir: string) {
  143 |   wr(dir, 'docs/bukti/i1/a.png', PNG);
  144 |   wr(dir, 'docs/bukti/i1/bukti.json', JSON.stringify({ item: 'i1', entries: [{ kind: 'image', path: 'docs/bukti/i1/a.png', caption: 'Layar 1 di 1440.' }] }));
  145 |   wr(dir, 'docs/bukti/i2/alur.mmd', 'graph TD\n  A[Mulai] --> B[Selesai]');
  146 |   wr(dir, 'docs/bukti/i2/grafik.json', JSON.stringify({ type: 'line', x: ['1', '2', '3'], series: [{ name: 'Latensi', values: [10, 20, 15] }], unit: 'ms' }));
  147 |   wr(dir, 'docs/bukti/i2/bukti.json', JSON.stringify({ item: 'i2', entries: [
  148 |     { kind: 'mermaid', path: 'docs/bukti/i2/alur.mmd', caption: 'Alur dua langkah.' },
  149 |     { kind: 'chart', path: 'docs/bukti/i2/grafik.json', caption: 'Latensi terhadap beban.' }] }));
  150 |   wr(dir, 'docs/bukti/i3/bukti.json', JSON.stringify({ item: 'i3', entries: [{ kind: 'image', path: 'docs/bukti/i3/hilang.png', caption: 'Berkas ini hilang.' }] }));
  151 |   // i4 tanpa bukti sama sekali
  152 |   git(dir, 'add', '-A'); git(dir, 'commit', '-qm', 'bukti');
  153 | }
  154 | const seedReview = (name: string, ms: unknown[] = [MS[0]], n = 4) => { const dir = seed(name, [...ui(n), ...(ms.length > 1 ? [{ id: 'e1', title: 'Endpoint 1', status: 'todo', milestone: 'api', agent: 'be' }] : [])], { milestones: ms }); seedEvidence(dir); return dir; };
  155 | 
  156 | test('F7-01 tiap item tampil dengan bukti; item tanpa bukti ditandai dan dihitung di ringkasan; berkas hilang menyebut path', async ({ page, request }) => {
  157 |   const { pid } = await toReview(page, request, seedReview('f7-01'));
  158 |   await page.goto(`/proyek/${pid}/review`);
  159 |   await expect(page.getByText('Layar 1 di 1440.').first()).toBeVisible();
  160 |   await expect(page.getByText('Tanpa bukti').first()).toBeVisible();
  161 |   await expect(page.locator('.rv-sum')).toContainText(/1 tanpa bukti/);
  162 |   await expect(page.getByText('Berkas tidak ditemukan')).toBeVisible();
  163 |   await expect(page.getByText('docs/bukti/i3/hilang.png')).toBeVisible();
  164 |   await page.screenshot({ path: path.join(OUT, 'review-1440.png'), fullPage: true });
  165 | });
  166 | 
  167 | test('F7-02 gambar bisa dibuka ukuran penuh; diagram dan grafik dirender sebagai gambar, bukan teks mentah', async ({ page, request }) => {
  168 |   const { pid } = await toReview(page, request, seedReview('f7-02'));
  169 |   await page.goto(`/proyek/${pid}/review`);
  170 |   await page.getByRole('button', { name: /^Lihat penuh: Layar 1/ }).click();
  171 |   await expect(page.getByRole('dialog')).toBeVisible();
  172 |   await expect(page.getByRole('dialog').getByRole('img').first()).toBeVisible();
  173 |   await page.getByRole('button', { name: 'Tutup' }).click();
  174 |   await expect(page.getByRole('dialog')).toBeHidden();
  175 |   const mer = page.getByRole('img').filter({ has: page.locator('svg') }).first();
  176 |   await expect(page.locator('[role="img"] svg, svg[role="img"]').first()).toBeVisible();
  177 |   await expect(page.getByText('graph TD')).toHaveCount(0);
  178 |   await expect(page.getByText(/"series"/)).toHaveCount(0);
  179 |   expect(await mer.count()).toBeGreaterThan(0);
  180 | });
  181 | 
  182 | test('F7-03 Setujui: milestone Disetujui dan milestone berikutnya diusulkan/mulai', async ({ page, request }) => {
  183 |   const { run, pid } = await toReview(page, request, seedReview('f7-03', MS));
  184 |   await page.goto(`/proyek/${pid}/review`);
  185 |   await page.getByRole('button', { name: 'Setujui', exact: true }).click();
  186 |   await expect(page.getByText(/Disetujui/).first()).toBeVisible();
  187 |   await expect(page.getByText('Milestone berikutnya diusulkan di Chat.')).toBeVisible();
  188 |   await page.goto('/proyek/' + pid);
  189 |   await expect(page.getByRole('region', { name: /Usulan milestone API/ })).toBeVisible();
  190 |   expect(['needs_owner', 'running']).toContain(await runStatus(request, run.id));
  191 | });
  192 | 
  193 | test('F7-04 Minta perbaikan: catatan jadi item perbaikan, run lanjut otomatis, kembali Siap review dengan item perbaikan ditandai', async ({ page, request }) => {
  194 |   const { run, pid } = await toReview(page, request, seedReview('f7-04'));
  195 |   await page.goto(`/proyek/${pid}/review`);
  196 |   await page.getByRole('button', { name: 'Minta perbaikan' }).first().click();
  197 |   await page.getByLabel(/^Catatan untuk item/).fill('Judul terlalu kecil di HP.');
  198 |   await page.getByRole('button', { name: 'Simpan catatan' }).click();
  199 |   await page.getByRole('button', { name: /^Kirim perbaikan/ }).first().click();
  200 |   await expect(page.getByText('Perbaikan sedang dikerjakan. Hasilnya kembali ke Review.')).toBeVisible();
  201 |   await expect.poll(async () => {
  202 |     const s = await runStatus(request, run.id);
  203 |     return s === 'ready_review' && JSON.parse(fs.readFileSync(path.join(mkdir('f7-04'), 'docs/backlog.json'), 'utf8')).items.some((i: { title: string; status: string }) => /terlalu kecil/.test(i.title) && i.status === 'done');
  204 |   }, { timeout: 40_000, intervals: [500] }).toBe(true);
  205 |   await page.goto(`/proyek/${pid}/review`);
  206 |   await expect(page.getByText(/perbaikan/i).first()).toBeVisible();
  207 |   await expect(page.getByText(/terlalu kecil/i).first()).toBeVisible();
  208 | });
  209 | 
  210 | test('F7-05 Review bisa dibuka dan diselesaikan dari HP (375, tanpa geser horizontal)', async ({ page, request }) => {
  211 |   const { pid } = await toReview(page, request, seedReview('f7-05'));
  212 |   await page.setViewportSize({ width: 375, height: 812 });
  213 |   await page.goto(`/proyek/${pid}/review`);
  214 |   await expect(page.getByRole('button', { name: 'Setujui', exact: true })).toBeVisible();
  215 |   expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  216 |   await page.screenshot({ path: path.join(OUT, 'review-375.png') });
  217 |   await page.getByRole('button', { name: 'Setujui', exact: true }).click();
  218 |   await expect(page.getByText(/Disetujui/).first()).toBeVisible();
  219 | });
  220 | 
  221 | // ---------- F8 kontrak bukti ----------
  222 | const backlogDb = () => JSON.parse(fs.readFileSync(path.join(REPO, 'docs', 'backlog.json'), 'utf8')) as { items: { id: string; status: string; agent?: string; milestone?: string }[] };
  223 | /** Item selesai setelah kontrak bukti berlaku (f11-kit-kontrak-bukti selesai); item sebelumnya tidak terikat. */
  224 | const afterContract = () => { const all = backlogDb().items as (ReturnType<typeof backlogDb>['items'][number] & { finishedAt?: string })[]; const cut = all.find((i) => i.id === 'f11-kit-kontrak-bukti')?.finishedAt ?? ''; return all.filter((i) => i.status === 'done' && (i.finishedAt ?? '') > cut); };
  225 | const buktiOf = (id: string) => { const f = path.join(REPO, 'docs', 'bukti', id, 'bukti.json'); return fs.existsSync(f) ? (JSON.parse(fs.readFileSync(f, 'utf8')) as { entries: { kind: string; path: string }[] }) : null; };
  226 | 
  227 | test('F8-01 kontrak tertulis (format, lokasi, jenis per pekerjaan) ada di dokumen kit dan dirujuk definisi tim', async () => {
  228 |   const kit = path.resolve(REPO, '..', 'fullstack-dev');
  229 |   const team = JSON.parse(fs.readFileSync(path.join(kit, 'crew', 'team.json'), 'utf8'));
  230 |   expect(team.evidence.contract).toMatch(/kontrak-bukti/);
  231 |   const doc = fs.readFileSync(path.join(kit, team.evidence.contract.replace(/^\.\//, '')), 'utf8');
  232 |   for (const k of ['bukti.json', 'docs/bukti', 'image', 'mermaid', 'chart', 'tests', 'summary']) expect(doc).toContain(k);
  233 |   expect(doc).toMatch(/Backend|backend/);
  234 | });
  235 | 
  236 | test('F8-02 satu milestone uji: >= 90% item selesai punya bukti yang berkasnya ada (data nyata proyek ini)', async () => {
  237 |   const done = afterContract().filter((i) => (i.agent ?? '') !== '' && i.agent !== 'orchestrator');
  238 |   const withEv = done.filter((i) => { const b = buktiOf(i.id); return b && b.entries.length > 0 && b.entries.every((e) => fs.existsSync(path.join(REPO, e.path))); });
  239 |   const ratio = withEv.length / done.length;
  240 |   test.info().annotations.push({ type: 'rasio', description: `${withEv.length}/${done.length} = ${(ratio * 100).toFixed(1)}%` });
> 241 |   expect(ratio, `${withEv.length}/${done.length}; tanpa bukti: ${done.filter((i) => !withEv.includes(i)).map((i) => i.id).join(',')}`).toBeGreaterThanOrEqual(0.9);
      |                                                                                                                                        ^ Error: 29/36; tanpa bukti: bk02-git-commit,rv07-critic-review,dk02-qa-data-lengkap,kh-critic-kesehatan,bug-layar-proyek-status-agent,kh-fix-kesehatan-1,rv04-perbaikan-kritik-1
  242 | });
  243 | 
  244 | test('F8-03 item backend punya diagram (mermaid) atau struktur yang terbaca', async () => {
  245 |   const be = afterContract().filter((i) => i.agent === 'be');
  246 |   const bad = be.filter((i) => !(buktiOf(i.id)?.entries ?? []).some((e) => e.kind === 'mermaid'));
  247 |   expect(bad.map((i) => i.id), `item be tanpa diagram dari ${be.length}`).toEqual([]);
  248 | });
  249 | 
  250 | // ---------- F11 HP ----------
  251 | test('F11-01 aksi utama di 375 px tanpa geser horizontal: daftar proyek, Chat, Run baru, Jeda/Stop, Review', async ({ page, request }) => {
  252 |   await cleanup(request);
  253 |   const { pid } = await start(request, 'f11-01', '[tanya]');
  254 |   await page.setViewportSize({ width: 375, height: 812 });
  255 |   const noScroll = async (label: string) => expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), `geser horizontal di ${label}`).toBe(true);
  256 |   await page.goto('/'); await expect(page.getByRole('heading').first()).toBeVisible(); await noScroll('daftar proyek');
  257 |   await page.goto('/baru'); await expect(page.getByRole('radio', { name: 'Prompt bebas' })).toBeVisible(); await noScroll('run baru');
  258 |   await page.goto('/proyek/' + pid); await noScroll('layar proyek');
  259 |   await expect(page.getByRole('button', { name: /^Jeda/ }).first()).toBeVisible();
  260 |   await expect(page.getByRole('button', { name: /^Stop/ }).first()).toBeVisible();
  261 |   await page.screenshot({ path: path.join(OUT, 'proyek-375.png') });
  262 |   await page.goto('/'); await page.screenshot({ path: path.join(OUT, 'daftar-375.png') });
  263 |   await cleanup(request);
  264 | });
  265 | 
  266 | test('F11-02 dashboard bisa dipasang sebagai aplikasi web: manifest standalone, ikon 192/512, service worker', async ({ page, request }) => {
  267 |   await page.goto('/');
  268 |   const href = await page.locator('link[rel="manifest"]').getAttribute('href');
  269 |   expect(href).toBeTruthy();
  270 |   const m = await (await request.get(href!)).json();
  271 |   expect(m.display).toBe('standalone');
  272 |   expect(m.start_url).toBeTruthy();
  273 |   const sizes = m.icons.map((i: { sizes: string }) => i.sizes);
  274 |   expect(sizes).toEqual(expect.arrayContaining(['192x192', '512x512']));
  275 |   for (const i of m.icons) expect((await request.get(i.src)).status(), i.src).toBe(200);
  276 |   expect((await request.get('/sw.js')).status()).toBe(200);
  277 |   const reg = await page.evaluate(async () => !!(await navigator.serviceWorker.getRegistration()) || !!(await navigator.serviceWorker.ready.catch(() => null)));
  278 |   expect(reg).toBe(true);
  279 | });
  280 | 
  281 | // ---------- F6 push ----------
  282 | const stubNotif = (permission: string) => `(() => { window.__asked = 0; const N = function () {}; N.permission = '${permission}'; N.requestPermission = async () => { window.__asked++; return 'denied'; }; window.Notification = N; })()`;
  283 | 
  284 | test('F6-03 izin notifikasi baru diminta saat pemilik menekan Aktifkan, bukan saat dashboard dimuat', async ({ page }) => {
  285 |   await page.addInitScript(stubNotif('default'));
  286 |   await page.goto('/');
  287 |   expect(await page.evaluate(() => (window as unknown as { __asked: number }).__asked)).toBe(0);
  288 |   await page.getByRole('button', { name: 'Pengaturan' }).first().click();
  289 |   expect(await page.evaluate(() => (window as unknown as { __asked: number }).__asked)).toBe(0);
  290 |   await page.getByRole('button', { name: 'Aktifkan' }).click();
  291 |   await expect.poll(() => page.evaluate(() => (window as unknown as { __asked: number }).__asked)).toBe(1);
  292 | });
  293 | 
  294 | test('F6-E1 izin ditolak: petunjuk cara mengaktifkan tampil; judul tab dan bunyi tetap tersedia', async ({ page }) => {
  295 |   await page.addInitScript(stubNotif('denied'));
  296 |   await page.goto('/');
  297 |   await page.getByRole('button', { name: 'Pengaturan' }).first().click();
  298 |   await expect(page.getByText(/ubah Pemberitahuan ke Izinkan/)).toBeVisible();
  299 |   await expect(page.getByRole('switch').first()).toBeVisible();
  300 |   await page.screenshot({ path: path.join(OUT, 'izin-ditolak-1440.png') });
  301 | });
  302 | 
```