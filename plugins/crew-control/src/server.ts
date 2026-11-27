// Server HTTP: validasi di batas (zod dari contract.ts), format galat seragam, SSE, hook claude.
import fs from 'node:fs';
import path from 'node:path';
import fastifyStatic from '@fastify/static';
import Fastify, { type FastifyInstance, type FastifyReply } from 'fastify';
import { z, type ZodType } from 'zod';
import {
  AgentDetail, AnswerRequest, AnswerRequestV2, ApiError, MessageV2, Config, EmptyBody, FolderListing, Message, MODELS, OwnerMessageRequest, Project, ProjectBoard, ProjectSettingsRequest,
  ProjectsQuery, Run, RunDetail, StartRunResponse, RunListQuery, RunListV2, CompareQuery, RunComparison, SettingsRequest, SettingsResponse,
  HealthDrill, HealthItems, HealthItemsQuery, HealthMetricId, HealthQuery, KitHealth,
  PushSubscribeRequest, PushUnsubscribeRequest, StartRunRequestV2, TERMINAL_STATUSES, Review, FixesRequest, FixesResponse, Milestone, Team, DesktopHookBody, DesktopHookResponse, type ModelId, type Tokens,
} from './contract/index.js';
import { healthDrill, healthItems, kitHealth } from './kit-health.js';
import { Conductor } from './conductor/index.js';
import { BacklogFlow } from './conductor/backlog-flow.js';
import { createBacklogPort } from './backlog/index.js';
import { DesktopSessions } from './desktop.js';
import { buildReview, itemInfo } from './review.js';
import { compareRuns, runRow } from './compare.js';
import { buildBoard, detail, effectiveBatchSize, findProject } from './board.js';
import { createCatalog } from './teams/catalog.js';
import { HarnessError, type Harness } from './harness/index.js';
import { open as openEvidence, EvidenceFileError } from './evidence/index.js';
import { browseFolder, createFolder, listProjects, projectId, PathError, resolveProject } from './projects.js';
import { createRateLimiter, installNetworkSecurity, isAllowedHost, isAllowedOrigin, isAllowedPeer, isLoopback } from './security.js';
import type { Store } from './store/index.js';
import { DEAD } from './notifier/index.js';
import { isAllowedPushEndpoint } from './notifier/webpush.js';
import { settingsRoutes } from './routes/settings.js';

export interface AppOptions {
  store: Store;
  harness: Harness;
  workRoot: string;
  maxRuns: number;
  defaultModel?: ModelId; // default 'sonnet'
  /** Folder tim (CREW_TEAM_DIRS): tiap subfolder = satu plugin tim. */
  teamDirs?: string[];
  defaultBatchSize?: number; // default 5
  allowedHosts?: string[];
  allowedOrigins?: string[];
  /** CREW_TAILSCALE_USERS: login Tailscale yang boleh lewat Host *.ts.net. Kosong = tanpa cek. */
  tailscaleUsers?: string[];
  /** Hasil build Vite (web/dist), dilayani di akar. Tanpa ini, hanya API yang dilayani. */
  distDir?: string;
  /** Akar transkrip Claude Code untuk token sesi desktop; default ~/.claude/projects. */
  transcriptRoot?: string;
  /** Kunci publik VAPID untuk klien; kosong = Web Push mati. */
  pushPublicKey?: string;
  /** Batas hook sesi desktop: kejadian per menit (default 600) dan PermissionRequest tertahan serentak (default 32). */
  desktopHookLimits?: { perMinute?: number; maxHolds?: number };
}

const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '::1']);
// Header yang ditambahkan proksi (tailscale serve); Claude Code yang memanggil langsung tidak mengirimnya.
const PROXY_HEADERS = ['tailscale-user-login', 'tailscale-user-name', 'x-forwarded-for', 'x-forwarded-host', 'forwarded'];
const isLoopbackHost = (host: string | undefined) => {
  const h = (host ?? '').trim().toLowerCase();
  return LOOPBACK_HOSTS.has(h.startsWith('[') ? h.slice(1, h.indexOf(']')) : h.replace(/:\d+$/, ''));
};

/** docs/backlog.json ada dan masih punya item yang belum done. */
function openBacklog(dir: string): boolean {
  try {
    const b = JSON.parse(fs.readFileSync(path.join(dir, 'docs', 'backlog.json'), 'utf8'));
    return Array.isArray(b.items) && b.items.some((i: { status?: string }) => i.status !== 'done');
  } catch { return false; }
}

const err = (reply: FastifyReply, status: number, code: string, message: string, details?: Record<string, unknown>) =>
  reply.code(status).send({ error: { code, message, ...(details ? { details } : {}) } } satisfies ApiError);

/** Respons divalidasi terhadap kontrak sebelum keluar. */
export const ok = <T>(reply: FastifyReply, schema: ZodType<T>, data: unknown, status = 200) => reply.code(status).send(schema.parse(data));

function parse<T>(schema: ZodType<T>, data: unknown): T {
  const r = schema.safeParse(data ?? {});
  if (!r.success) {
    throw new HarnessError('invalid_request', 'Permintaan tidak valid.', 400, {
      issues: r.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
    });
  }
  return r.data;
}

export function createApp(o: AppOptions): FastifyInstance {
  const app = Fastify({ bodyLimit: 64 * 1024, logger: false });
  const { store, harness } = o;
  const conductor = new Conductor({ store, harness, maxRuns: o.maxRuns });
  const catalog = createCatalog(o.teamDirs ?? []);
  harness.teamAgentsOf = (id) => catalog.get(id)?.agents.map((a) => a.id) ?? null;
  // shortcut: berkas dan CLI backlog kit Fullstack untuk semua tim; baca dari team.json `backlog` bila katalog menyimpannya.
  const backlogCfg = { file: 'docs/backlog.json', cli: ['node', '{home}/.claude/skills/backlog/backlog.js'] };
  const backlog = new BacklogFlow({ store, harness, conductor, config: () => backlogCfg, template: (id) => catalog.backlogTemplate(id),
    batchSize: (pid) => effectiveBatchSize(store, o.defaultBatchSize ?? 5, store.getProject(pid)),
    port: createBacklogPort({ sessionActive: (d) => !!harness.activeRunId(d) }) });
  const desktopHookAllowed = createRateLimiter(o.desktopHookLimits?.perMinute ?? 600, 60_000);
  const desktop = new DesktopSessions({
    store, harness, workRoot: o.workRoot, maxHolds: o.desktopHookLimits?.maxHolds, transcriptRoot: o.transcriptRoot, teamAgentsOf: harness.teamAgentsOf,
    teamIdFor: (pid) => store.getProject(pid)?.teamId ?? catalog.list().find((t) => t.valid)?.id ?? null, // tim default proyek, atau tim sah pertama
  });

  // ---- Lapisan keamanan (semua rute) ----
  app.addHook('onRequest', async (req, reply) => {
    reply.header('x-content-type-options', 'nosniff').header('cache-control', 'no-store');
    if (!isAllowedPeer(req.socket.remoteAddress)) return err(reply, 403, 'forbidden_peer', 'Hanya localhost atau Tailscale.');
    if (!isAllowedHost(req.headers.host, o.allowedHosts)) return err(reply, 403, 'forbidden_host', 'Host tidak diizinkan.');
    if (req.headers['sec-fetch-site'] === 'cross-site') return err(reply, 403, 'forbidden_origin', 'Permintaan lintas situs ditolak.');
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      const origin = req.headers.origin;
      if (origin && !isAllowedOrigin(origin, req.headers.host, o.allowedOrigins)) return err(reply, 403, 'forbidden_origin', 'Origin tidak diizinkan.');
      if (!String(req.headers['content-type'] ?? '').toLowerCase().startsWith('application/json')) {
        return err(reply, 415, 'unsupported_media_type', 'Content-Type harus application/json (kirim {} bila tanpa isi).');
      }
    }
  });

  installNetworkSecurity(app, { tailscaleUsers: o.tailscaleUsers }); // pengguna Tailscale, batas laju, CSP

  app.setErrorHandler((e: any, _req, reply) => {
    if (e instanceof HarnessError) return err(reply, e.status, e.code, e.message, e.details);
    if (e instanceof EvidenceFileError) return err(reply, e.status, e.code, e.message, e.details);
    if (e instanceof PathError) return err(reply, e.code === 'folder_exists' ? 409 : 400, e.code, e.message);
    if (e instanceof z.ZodError) return err(reply, 500, 'internal_error', 'Galat internal.'); // respons gagal kontrak: bug server
    if (e.statusCode && e.statusCode < 500) return err(reply, e.statusCode, 'invalid_request', 'Permintaan tidak valid.');
    console.error(e); // detail hanya di log server, tidak ke klien
    return err(reply, 500, 'internal_error', 'Galat internal.');
  });
  const hasDist = !!o.distDir && fs.existsSync(path.join(o.distDir, 'index.html'));
  app.setNotFoundHandler((req, reply) => {
    // Rute klien (React Router): GET halaman selain /api dan /hook diberi index.html.
    if (hasDist && req.method === 'GET' && !/^\/(api|hook)(\/|$)/.test(req.url) && !path.extname(req.url.split('?')[0]))
      return reply.sendFile('index.html');
    return err(reply, 404, 'not_found', 'Rute tidak ditemukan.');
  });

  if (hasDist) {
    // Tanpa daftar isi folder dan tanpa dotfile.
    void app.register(fastifyStatic, { root: o.distDir!, prefix: '/', index: 'index.html', list: false, dotfiles: 'deny', wildcard: true });
  }

  // ---- API ----
  app.get('/api/health', async () => ({ ok: true }));
  void app.register(settingsRoutes, { store, maxRuns: o.maxRuns, pushPublicKey: o.pushPublicKey });

  const defaultModel = o.defaultModel ?? 'sonnet';
  const defBatch = o.defaultBatchSize ?? 5;
  app.get('/api/config', async (_req, reply) =>
    ok(reply, Config, {
      workRoot: o.workRoot, projects: listProjects(o.workRoot), models: MODELS, defaultModel, maxRuns: o.maxRuns, permissionMode: 'A3',
      defaultBatchSize: o.defaultBatchSize ?? 5, teams: catalog.list(), pushPublicKey: o.pushPublicKey ?? null,
    }));

  app.get('/api/teams/:id', async (req, reply) => {
    const team = catalog.get((req.params as { id: string }).id);
    if (!team) throw new HarnessError('not_found', 'Tim tidak ditemukan.', 404);
    return ok(reply, Team, team);
  });

  // Jelajah bertahap: tanpa ?path = folder kerja. Path divalidasi seperti proyek (di dalam folder kerja, symlink diselesaikan).
  const withProject = (l: ReturnType<typeof browseFolder>) => {
    const hasRuns = store.listRuns(l.path, 1).length > 0;
    const hasOpenBacklog = openBacklog(l.path);
    return {
      ...l,
      folders: l.folders.map((f) => ({ ...f, activeRunId: harness.activeRunId(f.path) })),
      project: hasRuns || hasOpenBacklog
        ? { id: projectId(l.path), lastCommandId: null, hasOpenBacklog, activeRunId: harness.activeRunId(l.path) }
        : null,
    };
  };

  app.get('/api/folders', async (req, reply) => {
    const { path: p } = parse(z.object({ path: z.string().min(1).max(500).optional() }), req.query);
    return ok(reply, FolderListing, withProject(browseFolder(o.workRoot, p)));
  });

  app.post('/api/folders', async (req, reply) => {
    const body = parse(z.object({ parent: z.string().min(1).max(500), name: z.string().min(1).max(100) }).strict(), req.body);
    return ok(reply, FolderListing, withProject(createFolder(o.workRoot, body.parent, body.name)), 201);
  });

  // ---- Proyek dan pengaturan ----
    const projectOr404 = (id: string) => {
    const p = findProject(store, id);
    if (!p) throw new HarnessError('not_found', 'Proyek tidak ditemukan.', 404);
    return p;
  };
  app.get('/api/projects', async (req, reply) => {
    const q = parse(ProjectsQuery, req.query);
    return ok(reply, ProjectBoard, buildBoard(store, o.workRoot, o.maxRuns, q.recent));
  });
  app.get('/api/projects/:id', async (req, reply) =>
    ok(reply, Project, detail(store, o.workRoot, defBatch, projectOr404((req.params as { id: string }).id))));
  app.put('/api/projects/:id/settings', async (req, reply) => {
    const p = projectOr404((req.params as { id: string }).id);
    const body = parse(ProjectSettingsRequest, req.body);
    if (body.teamId !== undefined && !catalog.get(body.teamId)) throw new HarnessError('team_not_found', 'Tim tidak ditemukan.', 400);
    store.saveProject({ id: p.id, path: p.path, name: p.name, lastActivityAt: p.lastActivityAt, lastCommandId: store.getProject(p.id)?.lastCommandId ?? null,
      teamId: body.teamId ?? p.teamId, batchSize: body.batchSize ?? p.batchSize });
    return ok(reply, Project, detail(store, o.workRoot, defBatch, projectOr404(p.id)));
  });
  app.delete('/api/projects/:id/rules/:ruleId', async (req, reply) => {
    const p = req.params as { id: string; ruleId: string };
    parse(z.object({}).strict(), req.body);
    harness.revokeRule(projectOr404(p.id).id, p.ruleId);
    return reply.code(204).send();
  });
  app.post('/api/push/subscriptions', async (req, reply) => {
    const b = parse(PushSubscribeRequest, req.body);
    if (!isAllowedPushEndpoint(b.endpoint)) throw new HarnessError('push_endpoint_rejected', 'Alamat layanan push tidak diizinkan.', 400);
    const old = o.store.listPushSubs().find((x) => x.endpoint === b.endpoint);
    o.store.savePushSub({ endpoint: b.endpoint, keys: b.keys, label: b.label ?? '', createdAt: old?.createdAt ?? new Date().toISOString(), lastOkAt: null, failures: 0 });
    return reply.code(201).send();
  });
  // Store tanpa DELETE (tes arsip): berhenti berlangganan = tandai mati (failures >= DEAD), sama seperti 404/410.
  app.delete('/api/push/subscriptions', async (req, reply) => {
    const b = parse(PushUnsubscribeRequest, req.body);
    const sub = o.store.listPushSubs().find((x) => x.endpoint === b.endpoint);
    if (sub) o.store.savePushSub({ ...sub, failures: DEAD });
    return reply.code(204).send();
  });
  app.put('/api/settings', async (req, reply) => {
    const { batchSize } = parse(SettingsRequest, req.body);
    store.setSetting('batchSize', String(batchSize));
    return ok(reply, SettingsResponse, { batchSize });
  });

  app.post('/api/runs', async (req, reply) => {
    const body = parse(StartRunRequestV2, req.body);
    const projectDir = resolveProject(o.workRoot, body.project);
    const team = catalog.get(body.teamId);
    if (!team) throw new HarnessError('team_not_found', 'Tim tidak ditemukan.', 400);
    if (!team.valid) throw new HarnessError('team_invalid', 'Definisi tim rusak, perbaiki dulu.', 400, { error: team.error });
    const cmd = catalog.command(team, body.commandId);
    if (!cmd) throw new HarnessError('command_not_found', 'Perintah tidak ada di tim ini.', 400);
    if (cmd.needsText && !body.prompt) throw new HarnessError('command_needs_text', 'Perintah ini perlu teks.', 400);
    const pid = projectId(projectDir);
    const meta = { projectId: pid, teamId: team.id, commandId: cmd.id, title: body.prompt.slice(0, 80) || cmd.label, origin: 'dashboard' as const };
    let run: Run;
    if (cmd.kind === 'backlog') run = backlog.start({ projectDir, model: body.model ?? defaultModel, meta }); // 409 no_backlog
    else {
      conductor.admit(projectDir, null); // run tertahan tanpa proses (usulan milestone) juga memegang proyek
      run = harness.startRun({ projectDir, prompt: cmd.template.replaceAll('{prompt}', () => body.prompt), model: body.model ?? defaultModel, meta });
    }
    const old = store.getProject(pid);
    store.saveProject({ id: pid, path: projectDir, name: path.basename(projectDir), teamId: old?.teamId ?? team.id, batchSize: old?.batchSize ?? null,
      lastCommandId: cmd.id, lastActivityAt: run.startedAt });
    return ok(reply, StartRunResponse, { ...run, projectId: pid }, 201);
  });

  // ---- Kesehatan kit (F9) ----
  const healthFilter = (q: z.infer<typeof HealthQuery>) => {
    const to = q.to ?? new Date().toISOString();
    const from = q.from ?? new Date(Date.parse(to) - 30 * 86_400_000).toISOString();
    if (!(Date.parse(from) < Date.parse(to))) throw new HarnessError('invalid_request', 'Rentang tanggal tidak sah.', 400);
    return { from, to, projectId: q.project, teamId: q.team };
  };
  app.get('/api/kit-health', async (req, reply) => ok(reply, KitHealth, kitHealth(store, healthFilter(parse(HealthQuery, req.query)))));
  app.get('/api/kit-health/items', async (req, reply) => {
    const q = parse(HealthItemsQuery, req.query);
    return ok(reply, HealthItems, healthItems(store, healthFilter(q), q.sort, q.dir, q.page));
  });
  app.get('/api/kit-health/drill/:metric', async (req, reply) => {
    const m = HealthMetricId.safeParse((req.params as { metric: string }).metric);
    if (!m.success) throw new HarnessError('not_found', 'Angka tidak dikenal.', 404);
    return ok(reply, HealthDrill, healthDrill(store, m.data, healthFilter(parse(HealthQuery, req.query))));
  });

  const runOr404 = (id: string) => {
    const run = store.getRun(id);
    if (!run) throw new HarnessError('not_found', 'Run tidak ditemukan.', 404);
    return run;
  };

  // Riwayat (F12): kursor = "<startedAt>~<id>" dari baris terakhir halaman sebelumnya.
  app.get('/api/runs', async (req, reply) => {
    const q = parse(RunListQuery, req.query);
    const limit = q.limit ?? 50;
    let after: { startedAt: string; id: string } | undefined;
    if (q.cursor) {
      const i = q.cursor.lastIndexOf('~');
      if (i < 1 || i === q.cursor.length - 1 || Number.isNaN(Date.parse(q.cursor.slice(0, i)))) throw new HarnessError('invalid_request', 'Kursor tidak sah.', 400);
      after = { startedAt: q.cursor.slice(0, i), id: q.cursor.slice(i + 1) };
    }
    // Id dikenal: tersimpan/pernah ada run, atau folder di folder kerja (papan). Path absolut: divalidasi. Selain itu: daftar kosong.
    let known = q.project ? findProject(store, q.project) : undefined;
    if (q.project && !known) {
      const f = listProjects(o.workRoot).find((p) => projectId(p.path) === q.project);
      if (f) known = { id: q.project, path: f.path, name: f.name, teamId: null, batchSize: null, lastActivityAt: null };
    }
    if (q.project && !known && !path.isAbsolute(q.project)) return ok(reply, RunListV2, { runs: [], nextCursor: null });
    const projectPath = q.project ? known?.path ?? resolveProject(o.workRoot, q.project) : undefined;
    const hits = store.searchRuns({ projectPath, projectId: projectPath && (known?.id ?? projectId(projectPath)), status: q.status, team: q.team, origin: q.origin, q: q.q, after, limit: limit + 1 });
    const page = hits.slice(0, limit);
    const miles = new Map<string, ReturnType<typeof store.listMilestones>>();
    const runs = page.map((h) => runRow(store, store.getRun(h.id)!, defBatch, miles));
    const last = page[limit - 1];
    return ok(reply, RunListV2, { runs, nextCursor: hits.length > limit && last ? `${last.startedAt}~${last.id}` : null });
  });

  app.get('/api/compare', async (req, reply) => {
    const { a, b } = parse(CompareQuery, req.query);
    if (a === b) throw new HarnessError('invalid_request', 'Pilih dua run yang berbeda.', 400);
    const c = compareRuns(store, a, b);
    if (!c) throw new HarnessError('not_found', 'Run tidak ditemukan.', 404);
    return ok(reply, RunComparison, c);
  });

  // Hanya data dashboard; folder proyek, commit, dan berkas bukti tidak disentuh.
  app.delete('/api/runs/:id', async (req, reply) => {
    parse(EmptyBody, req.body);
    const run = runOr404((req.params as { id: string }).id);
    if (!TERMINAL_STATUSES.includes(run.status)) throw new HarnessError('run_active', 'Run masih berjalan. Hentikan dulu sebelum menghapus.', 409);
    store.deleteRun(run.id);
    return reply.code(204).send();
  });

  app.get('/api/runs/:id', async (req, reply) => {
    const run = runOr404((req.params as { id: string }).id);
    const pid = projectId(run.project);
    return ok(reply, RunDetail, {
      run, messages: store.listMessages(run.id), batches: store.listBatches(run.id),
      milestone: store.listMilestones(pid).filter((m) => m.runId === run.id).pop() ?? null,
      activities: store.listActivities(run.id), isLatest: store.listRuns(run.project, 1)[0]?.id === run.id,
    });
  });

  app.get('/api/runs/:id/agents/:agent', async (req, reply) => {
    const p = req.params as { id: string; agent: string };
    const run = runOr404(p.id);
    const team = catalog.get(store.runTeamId(run.id) ?? '');
    const definition = team?.agents.find((a) => a.id === p.agent) ?? null;
    const rounds = store.listActivities(run.id).filter((a) => a.agent === p.agent);
    if (!definition && !rounds.length && p.agent !== team?.orchestrator.id) throw new HarnessError('not_found', 'Agent tidak ditemukan di run ini.', 404);
    const sum = (k: keyof Tokens) => rounds.reduce((n, a) => n + a.tokens[k], 0);
    const keys = new Set(rounds.map((a) => a.itemKey).filter((k): k is string => !!k));
    const pid = projectId(run.project);
    return ok(reply, AgentDetail, {
      definition, inTeam: !!definition, modelDeclared: definition?.model ?? null, modelUsed: rounds.at(-1)?.modelUsed ?? null, rounds,
      steps: store.agentSteps(run.id, p.agent), files: [...new Set(rounds.flatMap((a) => a.files))],
      tokens: { input: sum('input'), output: sum('output'), cacheRead: sum('cacheRead'), cacheWrite: sum('cacheWrite') },
      durationMs: rounds.reduce((n, a) => n + (Date.parse(a.endedAt ?? new Date().toISOString()) - Date.parse(a.startedAt)), 0),
      evidence: [...keys].flatMap((k) => store.listEvidence(pid, k)).map(({ id, itemKey, kind, path, caption, size, present }) => ({ id, itemKey, kind, path, caption, size, present })),
    });
  });

  // Review milestone (F7): bukti dipindai saat dibuka; setujui/perbaikan lewat BacklogFlow.
  const milestoneOr404 = (id: string) => {
    const ms = store.getMilestone(id);
    if (!ms) throw new HarnessError('not_found', 'Milestone tidak ditemukan.', 404);
    return ms;
  };
  app.get('/api/milestones/:id', async (req, reply) => {
    const ms = milestoneOr404((req.params as { id: string }).id);
    const proj = store.getProject(ms.projectId);
    let dir: string;
    try { dir = resolveProject(o.workRoot, proj?.path ?? ''); } catch { throw new HarnessError('not_found', 'Folder proyek tidak ditemukan.', 404); }
    const teamId = ms.runId ? store.runTeamId(ms.runId) : null;
    return ok(reply, Review, buildReview(store, dir, ms, backlog.fixNotes(dir, teamId)));
  });
  app.post('/api/milestones/:id/approve', async (req, reply) => {
    parse(EmptyBody, req.body);
    return ok(reply, Milestone, backlog.accept(milestoneOr404((req.params as { id: string }).id).id));
  });
  app.post('/api/milestones/:id/fixes', async (req, reply) => {
    const { notes } = parse(FixesRequest, req.body);
    const r = backlog.requestFixes(milestoneOr404((req.params as { id: string }).id).id, notes);
    return ok(reply, FixesResponse, { milestone: r.milestone, fixItems: r.fixItems.map(itemInfo) });
  });

  // [SEC] Berkas bukti: id -> baris bukti -> proyek sah -> hanya path yang tercantum di bukti.json.
  const sendEvidence = (req: { params: unknown; query: unknown }, reply: FastifyReply, asset: boolean) => {
    const row = store.getEvidence((req.params as { id: string }).id);
    const proj = row && store.getProject(row.projectId);
    if (!row || !proj) throw new HarnessError('not_found', 'Bukti tidak ditemukan.', 404);
    let dir: string;
    try { dir = resolveProject(o.workRoot, proj.path); } catch { throw new HarnessError('not_found', 'Folder proyek tidak ditemukan.', 404); }
    const q = (req.query as { path?: unknown }).path;
    if (asset && typeof q !== 'string') throw new EvidenceFileError('file_not_allowed', 'Path aset wajib diisi.', 403);
    const f = openEvidence(dir, row.itemKey, row.path, asset ? (q as string) : undefined);
    return reply.header('Content-Length', f.size).type(f.contentType).headers(f.headers).send(f.stream);
  };
  app.get('/api/evidence/:id/file', async (req, reply) => sendEvidence(req, reply, false));
  app.get('/api/evidence/:id/asset', async (req, reply) => sendEvidence(req, reply, true));

  app.post('/api/runs/:id/messages', async (req, reply) => {
    const { text } = parse(OwnerMessageRequest, req.body);
    const id = (req.params as { id: string }).id;
    const run = store.getRun(id);
    if (run && TERMINAL_STATUSES.includes(run.status)) resolveProject(o.workRoot, run.project); // folder harus masih sah sebelum sesi dilanjutkan
    if (backlog.holds(id)) return ok(reply, Message, backlog.change(id, text), 201); // Ubah usulan milestone
    return ok(reply, Message, conductor.chat(id, text), 201);
  });

  app.post('/api/runs/:id/continue', async (req, reply) => {
    parse(EmptyBody, req.body);
    const run = runOr404((req.params as { id: string }).id);
    if (['failed', 'disconnected'].includes(run.status)) resolveProject(o.workRoot, run.project);
    return ok(reply, Run, conductor.continue(run.id));
  });

  app.post('/api/runs/:id/messages/:mid/answer', async (req, reply) => {
    const p = req.params as { id: string; mid: string };
    if ((req.body as { kind?: unknown } | null)?.kind === 'milestone') {
      parse(AnswerRequestV2, req.body);
      return ok(reply, MessageV2, backlog.approve(p.id, p.mid));
    }
    if ((req.body as { kind?: unknown } | null)?.kind === 'decision') {
      const body = parse(AnswerRequestV2, req.body) as { answer: string };
      return ok(reply, MessageV2, backlog.answerDecision(p.id, p.mid, body.answer));
    }
    return ok(reply, Message, (desktop.owns(p.id) ? desktop : harness).answer(p.id, p.mid, parse(AnswerRequest, req.body)));
  });

  for (const action of ['pause', 'resume', 'stop'] as const) {
    app.post(`/api/runs/:id/${action}`, async (req, reply) => {
      parse(EmptyBody, req.body);
      const id = (req.params as { id: string }).id;
      if (action !== 'pause' && !desktop.owns(id) && backlog.parked(id)) return ok(reply, Run, backlog[action](id)); // tertahan di antara batch, tanpa sesi
      return ok(reply, Run, action === 'stop' && desktop.owns(id) ? desktop.stop(id) : action === 'stop' && backlog.holds(id) ? backlog.stop(id) : harness[action](id));
    });
  }

  // SSE: event berurutan (id = seq). Tanpa ?after memutar ulang dari awal; EventSource mengirim Last-Event-ID saat menyambung ulang.
  app.get('/api/runs/:id/events', (req, reply) => {
    const run = runOr404((req.params as { id: string }).id);
    const q = parse(z.object({ after: z.coerce.number().int().min(0).optional() }), req.query);
    const last = Number(req.headers['last-event-id']);
    const after = q.after ?? (Number.isInteger(last) && last > 0 ? last : 0);
    reply.hijack();
    const res = reply.raw;
    res.writeHead(200, {
      'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'no-store', connection: 'keep-alive',
      'x-content-type-options': 'nosniff', 'x-accel-buffering': 'no',
    });
    res.write(': terhubung\n\n');
    const off = store.replayAndSubscribe(run.id, after, (e) => {
      res.write(`id: ${e.seq}\nevent: ${e.type}\ndata: ${JSON.stringify(e.data)}\n\n`);
    });
    const beat = setInterval(() => res.write(': ping\n\n'), 15000);
    req.raw.on('close', () => { clearInterval(beat); off(); });
  });

  // Hook sesi aplikasi desktop (plugin crew-control, F10): loopback + header X-Crew-Hook. PermissionRequest ditahan sampai dijawab dashboard.
  app.post('/hook/desktop', { bodyLimit: 1024 * 1024 }, async (req, reply) => {
    if (!isLoopback(req.socket.remoteAddress)) return err(reply, 403, 'forbidden_peer', 'Hook hanya dari localhost.');
    // tailscale serve memproksi dari loopback: Host *.ts.net atau header proksi = permintaan tailnet, bukan Claude Code lokal.
    if (!isLoopbackHost(req.headers.host) || PROXY_HEADERS.some((h) => req.headers[h] !== undefined)) {
      return err(reply, 403, 'forbidden_host', 'Hook hanya dari localhost.');
    }
    if (req.headers['x-crew-hook'] !== '1') return err(reply, 403, 'forbidden_hook', 'Header X-Crew-Hook wajib.');
    if (!desktopHookAllowed('desktop')) return err(reply, 429, 'rate_limited', 'Terlalu banyak kejadian hook. Tunggu sebentar lalu coba lagi.');
    const body = parse(DesktopHookBody, req.body);
    const closed = new AbortController();
    reply.raw.on('close', () => { if (!reply.raw.writableFinished) closed.abort(); }); // Claude Code menutup lebih dulu = dijawab di desktop
    return ok(reply, DesktopHookResponse, await desktop.handle(body, closed.signal));
  });

  // Hook claude (PreToolUse untuk Jeda). Hanya dari mesin ini; token acak per run ada di path.
  app.post('/hook/:token', async (req, reply) => {
    if (!isLoopback(req.socket.remoteAddress)) return err(reply, 403, 'forbidden_peer', 'Hook hanya dari localhost.');
    return reply.send(await harness.hook((req.params as { token: string }).token, req.body));
  });

  return app;
}
