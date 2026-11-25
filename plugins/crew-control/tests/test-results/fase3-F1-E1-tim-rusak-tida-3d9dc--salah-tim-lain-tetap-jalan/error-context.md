# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: fase3.spec.ts >> F1-E1 tim rusak: tidak bisa dipilih, pesan menyebut berkas dan bagian yang salah; tim lain tetap jalan
- Location: e2e\fase3.spec.ts:111:1

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByText(/team\.json/)
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByText(/team\.json/) with timeout 5000ms
  - waiting for getByText(/team\.json/)

```

```yaml
- link "Langsung ke isi":
  - /url: "#isi"
- navigation "Navigasi utama":
  - list:
    - listitem:
      - link "Run baru":
        - /url: /baru
    - listitem:
      - link "Proyek":
        - /url: /
    - listitem:
      - link "Riwayat":
        - /url: /riwayat
    - listitem:
      - link "Kesehatan kit":
        - /url: /kesehatan
  - button "Pengaturan"
- main:
  - heading "Run baru" [level=1]
  - paragraph: C:\Users\ryama\AppData\Local\Temp\crew-e2e-root
  - radiogroup "Perintah tim":
    - radio "Mulai dari ide" [checked]
    - radio "Lanjut backlog"
    - radio "Prompt bebas"
  - text: Isi untuk Mulai dari ide
  - textbox "Isi untuk Mulai dari ide":
    - /placeholder: Aplikasi absensi untuk 3 cabang...
  - 'button "Folder: crew-e2e-root"'
  - 'button "Tim: Fullstack"': Fullstack
  - 'button "Model: Sonnet"': Sonnet
  - button "Mulai"
  - paragraph: Agent bisa mengubah semua isi crew-e2e-root tanpa bertanya.
  - paragraph: Enter mengirim, Shift+Enter baris baru
```

# Test source

```ts
  27  | function writeTeam(id: string, name: string, agents: string[], commands: unknown[]) {
  28  |   const dir = path.join(TEAMS, id);
  29  |   fs.rmSync(dir, { recursive: true, force: true });
  30  |   for (const a of agents) wr(dir, `agents/${a}.md`, agentMd(a));
  31  |   wr(dir, 'crew/team.json', JSON.stringify({
  32  |     schema: 1, id, name, agentDirs: ['agents'], orchestrator: { id: 'orkestrator', label: 'Orkestrator' },
  33  |     flow: { nodes: agents, edges: agents.slice(1).map((n, i) => [agents[i], n]) }, commands,
  34  |     backlog: { file: 'docs/backlog.json', cli: ['node', '{home}/x.js'] }, milestoneKinds: ['Akhir'], evidence: { contract: 'SKILL.md', dir: 'docs/bukti' },
  35  |   }));
  36  |   return dir;
  37  | }
  38  | const BEBAS = { id: 'bebas', label: 'Prompt bebas', kind: 'session', template: '{prompt}', needsText: true, placeholder: 'Apa?' };
  39  | 
  40  | async function threeColumns(page: Page) {
  41  |   await expect(page.getByRole('complementary', { name: 'Agent' })).toBeVisible();
  42  |   await expect(page.getByRole('group', { name: /^Alur tim/ })).toBeVisible();
  43  |   await expect(page.getByRole('region', { name: 'Chat dan detail agent' })).toBeVisible();
  44  | }
  45  | 
  46  | test('F1-01 agent baru di plugin tim muncul di kolom kiri dan grafik pada run berikutnya tanpa ubah kode', async ({ page, request }) => {
  47  |   writeTeam('tim-baru', 'Tim Baru', ['agen-lama'], [BEBAS]);
  48  |   const a = await start(request, tag('f101a'), '[stop] x', 'sonnet', 'tim-baru');
  49  |   await page.goto('/proyek/' + a.pid);
  50  |   await expect(page.getByRole('button', { name: /^agen-lama, .*Buka detail$/ })).toBeVisible();
  51  |   await expect(page.getByRole('button', { name: /^agen-baru, / })).toHaveCount(0);
  52  |   await cleanup(request);
  53  |   fs.writeFileSync(path.join(TEAMS, 'tim-baru', 'agents', 'agen-baru.md'), agentMd('agen-baru')); // agent baru ditambahkan ke plugin tim
  54  |   const b = await start(request, tag('f101b'), '[stop] x', 'sonnet', 'tim-baru');
  55  |   await page.goto('/proyek/' + b.pid);
  56  |   const col = page.getByRole('complementary', { name: 'Agent' });
  57  |   await col.locator('summary').click(); // agent yang belum jalan dilipat di kolom kiri
  58  |   await expect(col.getByRole('button', { name: /^agen-baru, / })).toBeVisible();
  59  |   // Hanya berkas agent (.md) ditambahkan: muncul di kolom kiri, belum di grafik (grafik mengikuti flow.nodes di team.json = data plugin).
  60  |   await expect(page.getByRole('group', { name: /^Alur tim/ }).getByRole('button', { name: /^agen-baru, / })).toHaveCount(0);
  61  |   const tj = path.join(TEAMS, 'tim-baru', 'crew', 'team.json');
  62  |   const def = JSON.parse(fs.readFileSync(tj, 'utf8'));
  63  |   def.flow.nodes.push('agen-baru'); def.flow.edges.push(['agen-lama', 'agen-baru']);
  64  |   fs.writeFileSync(tj, JSON.stringify(def)); // alur tim diperbarui di plugin tim, bukan di kode dashboard
  65  |   await cleanup(request);
  66  |   const c = await start(request, tag('f101c'), '[stop] x', 'sonnet', 'tim-baru');
  67  |   await page.goto('/proyek/' + c.pid);
  68  |   await expect(page.getByRole('group', { name: /^Alur tim/ }).getByRole('button', { name: /^agen-baru, / })).toBeVisible();
  69  | });
  70  | 
  71  | /** Run baru lewat UI dengan memilih tim di menu Tim. */
  72  | async function uiStartTeam(page: Page, folder: string, team: string, text: string) {
  73  |   mkdir(folder);
  74  |   await page.goto('/baru');
  75  |   await page.getByRole('button', { name: /^Tim:/ }).click();
  76  |   await page.getByRole('option', { name: new RegExp(`^${team}`) }).click();
  77  |   await page.getByRole('button', { name: /^Folder:/ }).click();
  78  |   await page.getByRole('button', { name: `Pilih ${folder}` }).click();
  79  |   const box = page.getByRole('textbox', { name: /^Isi untuk/ });
  80  |   await box.fill(text);
  81  |   await box.press('Enter');
  82  | }
  83  | 
  84  | test('F1-02 tim kedua (satu agent tiruan) bisa dipilih di Run baru dan run-nya tampil dengan tiga kolom yang sama', async ({ page, request }) => {
  85  |   writeTeam('tim-kedua', 'Tim Kedua Uji', ['agen-tiruan'], [BEBAS]);
  86  |   const f = tag('f102');
  87  |   await uiStartTeam(page, f, 'Tim Kedua Uji', '[stop] tim kedua');
  88  |   await expect(page).toHaveURL(/\/proyek\//);
  89  |   await threeColumns(page);
  90  |   await expect(page.getByRole('button', { name: /^agen-tiruan, / })).toBeVisible();
  91  |   await shot(page, 'f1-02-tim-kedua');
  92  |   // tim Fullstack (tim pertama) memakai tiga kolom yang sama
  93  |   await cleanup(request);
  94  |   const a = await start(request, tag('f102b'), '[stop] x');
  95  |   await page.goto('/proyek/' + a.pid);
  96  |   await threeColumns(page);
  97  |   await page.setViewportSize({ width: 375, height: 812 });
  98  |   await shot(page, 'f1-02-tim-kedua');
  99  | });
  100 | 
  101 | test('F1-03 perintah di Run baru diambil dari definisi tim (perintah khas hanya muncul untuk timnya)', async ({ page }) => {
  102 |   writeTeam('tim-perintah', 'Tim Perintah Uji', ['agen-p'], [
  103 |     { id: 'khas', label: 'Perintah Khas Uji', kind: 'session', template: '{prompt}', needsText: true, placeholder: 'Apa?' }, BEBAS]);
  104 |   await page.goto('/baru');
  105 |   await expect(page.getByRole('radio', { name: 'Perintah Khas Uji' })).toHaveCount(0); // tim bawaan tidak punya perintah itu
  106 |   await page.getByRole('button', { name: /^Tim:/ }).click();
  107 |   await page.getByRole('option', { name: /^Tim Perintah Uji/ }).click();
  108 |   await expect(page.getByRole('radio', { name: 'Perintah Khas Uji' })).toBeVisible();
  109 | });
  110 | 
  111 | test('F1-E1 tim rusak: tidak bisa dipilih, pesan menyebut berkas dan bagian yang salah; tim lain tetap jalan', async ({ page, request }) => {
  112 |   const dir = path.join(TEAMS, 'tim-rusak');
  113 |   fs.rmSync(dir, { recursive: true, force: true });
  114 |   wr(dir, 'crew/team.json', JSON.stringify({ schema: 1, id: 'tim-rusak', name: 'Tim Rusak Uji', agentDirs: ['agents'], flow: { nodes: [], edges: [] }, commands: [] }));
  115 |   const cfg = await (await request.get('/api/config')).json();
  116 |   const rusak = cfg.teams.find((t: { id: string }) => t.id === 'tim-rusak');
  117 |   expect(rusak.valid).toBe(false);
  118 |   expect(rusak.error.file).toContain('team.json');
  119 |   expect(rusak.error.section.length).toBeGreaterThan(0);
  120 |   expect(cfg.teams.find((t: { id: string }) => t.id === 'fullstack').valid).toBe(true); // tim lain tetap jalan
  121 |   await page.goto('/baru');
  122 |   await page.getByRole('button', { name: /^Tim:/ }).click();
  123 |   await expect(page.getByRole('option', { name: /^Tim Rusak Uji/ })).toHaveCount(0); // tidak bisa dipilih
  124 |   await expect(page.getByRole('option', { name: /^Fullstack/ })).toBeVisible();
  125 |   await page.keyboard.press('Escape');
  126 |   // kriteria: pesan yang menyebut berkas dan bagian terlihat pemilik di dashboard
> 127 |   await expect(page.getByText(/team\.json/)).toBeVisible();
      |                                              ^ Error: expect(locator).toBeVisible() failed
  128 | });
  129 | 
  130 | test('F1-E2 agent yang dipanggil tetapi tidak ada di definisi tim tampil "di luar tim" dan tetap terpantau', async ({ page, request }) => {
  131 |   writeTeam('tim-kedua', 'Tim Kedua Uji', ['agen-tiruan'], [BEBAS]);
  132 |   const { pid } = await start(request, tag('f1e2'), '[agen-selesai] x', 'sonnet', 'tim-kedua'); // subagent "fe" bukan agent tim ini
  133 |   await page.goto('/proyek/' + pid);
  134 |   const col = page.getByRole('complementary', { name: 'Agent' });
  135 |   await col.locator('summary').click(); // yang selesai/dilewati dilipat di kolom kiri
  136 |   const fe = col.getByRole('button', { name: /^fe, / });
  137 |   await expect(fe).toBeVisible();
  138 |   await fe.click();
  139 |   await expect(page.getByText(/di luar tim/i).first()).toBeVisible();
  140 | });
  141 | 
  142 | // ---------- sesi desktop (F10) ----------
  143 | /** Hook desktop seperti Claude Code: POST /hook/desktop dengan header X-Crew-Hook, ke server uji. */
  144 | const hook = (body: Record<string, unknown>, signal?: AbortSignal) =>
  145 |   fetch(`http://127.0.0.1:${PORT}/hook/desktop`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-crew-hook': '1' }, body: JSON.stringify(body), signal });
  146 | async function desktopSession(request: APIRequestContext, name: string, prompt = 'Rapikan README') {
  147 |   const cwd = mkdir(name);
  148 |   const sid = `desk-${tag('s')}`;
  149 |   expect((await hook({ session_id: sid, hook_event_name: 'SessionStart', cwd, model: 'sonnet' })).status).toBe(200);
  150 |   expect((await hook({ session_id: sid, hook_event_name: 'UserPromptSubmit', cwd, prompt })).status).toBe(200);
  151 |   const pid = (await (await request.get('/api/projects')).json()).projects.find((p: { name: string }) => p.name === name).id as string;
  152 |   return { cwd, sid, pid };
  153 | }
  154 | const permission = (sid: string, cwd: string, signal?: AbortSignal) =>
  155 |   hook({ session_id: sid, hook_event_name: 'PermissionRequest', cwd, tool_name: 'Bash', tool_input: { command: 'npm test' } }, signal);
  156 | 
  157 | test('F10-01 sesi desktop meminta izin: Setujui di dashboard meneruskan sesi desktop tanpa klik di aplikasi desktop', async ({ page, request }) => {
  158 |   const { cwd, sid, pid } = await desktopSession(request, tag('f1001'));
  159 |   const held = permission(sid, cwd); // ditahan sampai dashboard menjawab
  160 |   await page.goto('/proyek/' + pid);
  161 |   await expect(page.getByText('dari desktop').first()).toBeVisible();
  162 |   const card = page.getByRole('region', { name: /^Izin Bash/ });
  163 |   await expect(card).toBeVisible();
  164 |   await shot(page, 'f10-01-izin');
  165 |   await card.getByRole('button', { name: 'Setujui', exact: true }).click();
  166 |   const res = await held; // aplikasi desktop menerima keputusan tanpa pemilik menyentuhnya
  167 |   expect(res.status).toBe(200);
  168 |   expect(await res.json()).toEqual({ hookSpecificOutput: { hookEventName: 'PermissionRequest', decision: { behavior: 'allow' } } });
  169 |   await expect(page.getByText(/Dijawab dari desktop/)).toHaveCount(0);
  170 |   await page.setViewportSize({ width: 375, height: 812 });
  171 |   await shot(page, 'f10-01-izin');
  172 | });
  173 | 
  174 | test('F10-02 sesi yang dijalankan dashboard tidak muncul dua kali meski hook desktop ikut terkirim', async ({ page, request }) => {
  175 |   const name = tag('f1002');
  176 |   const { run, dir, pid } = await start(request, name, '[stop] x');
  177 |   await expect.poll(async () => (await getRun(request, run.id)).run.sessionId, { timeout: 10_000 }).toBeTruthy();
  178 |   const sid = (await getRun(request, run.id)).run.sessionId as string;
  179 |   for (const ev of ['SessionStart', 'UserPromptSubmit', 'PreToolUse', 'Stop']) {
  180 |     expect((await hook({ session_id: sid, hook_event_name: ev, cwd: dir, prompt: 'x', tool_name: 'Bash', tool_input: { command: 'ls' } })).status).toBe(200);
  181 |   }
  182 |   const runs = ((await (await request.get('/api/runs')).json()).runs as { id: string; projectName?: string; project?: string; origin: string }[])
  183 |     .filter((r) => (r.projectName ?? r.project ?? '').includes(name));
  184 |   expect(runs).toHaveLength(1);
  185 |   expect(runs[0]!.origin).toBe('dashboard');
  186 |   await page.goto('/riwayat');
  187 |   await expect(page.getByRole('row').filter({ hasText: name })).toHaveCount(1);
  188 |   await page.goto('/proyek/' + pid);
  189 |   await expect(page.getByText('dari desktop')).toHaveCount(0);
  190 | });
  191 | 
  192 | test('F10-E1 pemilik menjawab di aplikasi desktop lebih dulu: izin di dashboard berubah jadi terjawab', async ({ page, request }) => {
  193 |   const { cwd, sid, pid } = await desktopSession(request, tag('f10e1'));
  194 |   const ac = new AbortController();
  195 |   const held = permission(sid, cwd, ac.signal).catch(() => null);
  196 |   await page.goto('/proyek/' + pid);
  197 |   const card = page.getByRole('region', { name: /^Izin Bash/ });
  198 |   await expect(card.getByRole('button', { name: 'Setujui', exact: true })).toBeVisible();
  199 |   ac.abort(); // Claude Code menutup koneksi = dijawab di desktop
  200 |   await held;
  201 |   await expect(page.getByText(/Dijawab dari desktop/).first()).toBeVisible();
  202 |   await expect(page.getByRole('button', { name: 'Setujui', exact: true })).toHaveCount(0);
  203 | });
  204 | 
  205 | test('F10-03 sesi desktop: tanpa kotak ketik, bisa di-Stop dari dashboard, hook berikutnya diminta berhenti', async ({ page, request }) => {
  206 |   const { cwd, sid, pid } = await desktopSession(request, tag('f1003'));
  207 |   await page.goto('/proyek/' + pid);
  208 |   await expect(page.getByText('Sesi dari aplikasi desktop tidak bisa dikirimi pesan dari sini.')).toBeVisible();
  209 |   await expect(page.getByRole('textbox')).toHaveCount(0);
  210 |   await expect(page.getByRole('button', { name: 'Jeda', exact: true })).toHaveCount(0);
  211 |   await page.getByRole('button', { name: 'Stop', exact: true }).click();
  212 |   await page.getByRole('button', { name: 'Hentikan', exact: true }).click();
  213 |   await expect(page.getByText('Dihentikan').first()).toBeVisible();
  214 |   const next = await hook({ session_id: sid, hook_event_name: 'PreToolUse', cwd, tool_name: 'Bash', tool_input: { command: 'ls' } });
  215 |   expect((await next.json()).continue).toBe(false);
  216 | });
  217 | 
  218 | // ---------- Riwayat (F12) ----------
  219 | const row = (page: Page, text: string) => page.getByRole('row').filter({ hasText: text });
  220 | 
  221 | test('F12-01 run selesai tidak pernah berlabel Jalan; dilanjut dengan mengetik berlabel Jalan hanya selama sesinya berjalan', async ({ page, request }) => {
  222 |   const t1 = tag('rwdone'), t2 = tag('rwjalan');
  223 |   const a = await start(request, t1, `[ok] ${t1}`);
  224 |   await waitStatus(request, a.run.id, 'done');
  225 |   const b = await start(request, t2, `[stop] ${t2}`);
  226 |   await waitStatus(request, b.run.id, 'running');
  227 |   await page.goto('/riwayat');
```