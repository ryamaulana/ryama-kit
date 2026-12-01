// Server HTTP: validasi di batas (zod dari contract.ts), format galat seragam, SSE, hook claude.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import fastifyStatic from '@fastify/static';
import Fastify, { type FastifyInstance, type FastifyReply } from 'fastify';
import { z, type ZodType } from 'zod';
import {
  AgentDetail, AnswerRequest, AnswerRequestV2, ApiError, MessageV2, Config, EmptyBody, Message, MODELS, OwnerMessageRequest,
  Run, RunDetail, StartRunResponse, SettingsRequest, SettingsResponse,
  PushSubscribeRequest, PushUnsubscribeRequest, StartRunRequestV2, TERMINAL_STATUSES, Team, type ModelId, type Tokens,
} from './contract/index.js';
import { Conductor } from './conductor/index.js';
import { BacklogFlow } from './conductor/backlog-flow.js';
import { createBacklogPort } from './backlog/index.js';
import { DesktopSessions } from './desktop.js';
import { effectiveBatchSize } from './board.js';
import { skillName } from './skills/loader.js';
import { pluginDirs } from './teams/catalog.js';
import { createCatalog } from './teams/catalog.js';
import { HarnessError, pluginAgentFile, type AgentFileOf, type Harness } from './harness/index.js';
import { createSkills } from './skills/index.js';
import { defaultRoot } from './transcripts.js';
import { listProjects, projectId, PathError, resolveProject } from './projects.js';
import { installNetworkSecurity, isAllowedHost, isAllowedOrigin, isAllowedPeer } from './security.js';
import type { Store } from './store/index.js';
import { DEAD } from './notifier/index.js';
import { isAllowedPushEndpoint } from './notifier/webpush.js';
import { registerRoutes } from './routes/index.js';
import type { PushSender } from './notifier/index.js';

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
  /** CREW_TAILSCALE_USERS: login Tailscale yang boleh lewat Host *.ts.net (hanya berlaku bila tailscaleOpen). */
  tailscaleUsers?: string[];
  /** CREW_TAILSCALE_OPEN=1: buka jalur Tailscale (hanya uji jaringan asli bersama pemilik). Bawaan tertutup: hanya laptop sendiri. */
  tailscaleOpen?: boolean;
  /** Hasil build Vite (web/dist), dilayani di akar. Tanpa ini, hanya API yang dilayani. */
  distDir?: string;
  /** Akar transkrip Claude Code untuk token sesi desktop; default ~/.claude/projects. */
  transcriptRoot?: string;
  /** Folder skill pribadi (penghuni gedung); default ~/.claude/skills. */
  skillsHome?: string;
  /** Kunci publik VAPID untuk klien; kosong = Web Push mati. */
  pushPublicKey?: string;
  /** Pengirim push untuk POST /api/push/test; kosong = rute menjawab 409 no_subscription/tak terkirim. */
  pushSender?: PushSender | null;
  /** Batas hook sesi desktop: kejadian per menit total (default 600) dan per session_id (default 120) dan PermissionRequest tertahan serentak (default 32). */
  desktopHookLimits?: { perMinute?: number; perSession?: number; maxHolds?: number };
}

export const err = (reply: FastifyReply, status: number, code: string, message: string, details?: Record<string, unknown>) =>
  reply.code(status).send({ error: { code, message, ...(details ? { details } : {}) } } satisfies ApiError);

/** Respons divalidasi terhadap kontrak sebelum keluar. */
export const ok = <T>(reply: FastifyReply, schema: ZodType<T>, data: unknown, status = 200) => reply.code(status).send(schema.parse(data));

export function parse<T>(schema: ZodType<T>, data: unknown): T {
  const r = schema.safeParse(data ?? {});
  if (!r.success) {
    throw new HarnessError('invalid_request', 'Permintaan tidak valid.', 400, {
      issues: r.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
    });
  }
  return r.data;
}

// [SEC] Kolom internal Store (path transkrip lokal, agentType) tidak keluar ke klien; AgentActivity strict.
const publicActivity = <T extends object>(a: T) => {
  const { transcriptPath, agentType, ...rest } = a as T & { transcriptPath?: unknown; agentType?: unknown };
  return rest;
};

export function createApp(o: AppOptions): FastifyInstance {
  const app = Fastify({ bodyLimit: 64 * 1024, logger: false });
  const { store, harness } = o;
  const conductor = new Conductor({ store, harness, maxRuns: o.maxRuns, workRoot: o.workRoot });
  // Antrean sisa sebelum restart dimulai setelah port terbuka (hook claude sudah bisa diterima). Data contoh tidak dijalankan.
  app.addHook('onListen', async () => {
    if (store.getSetting('demo_label')) return;
    // Tamu sisa proses server sebelumnya tidak punya pemanggil lagi: ditutup.
    for (const p of store.listProjects()) for (const v of store.listGuestVisits(p.id, true)) store.endGuestVisit(v.id);
    conductor.drain();
  });
  const catalog = createCatalog(o.teamDirs ?? []);
  harness.teamAgentsOf = (id) => catalog.get(id)?.agents.map((a) => a.id) ?? null;
  // shortcut: berkas dan CLI backlog kit Fullstack untuk semua tim; baca dari team.json `backlog` bila katalog menyimpannya.
  const backlogCfg = { file: 'docs/backlog.json', cli: ['node', '{home}/.claude/skills/backlog/backlog.js'] };
  const teamDirs = (o.teamDirs ?? []).filter((d) => fs.existsSync(d));
  const plugins = teamDirs.flatMap(pluginDirs).map((p) => p.dir);
  const skills = createSkills({ plugins, home: o.skillsHome ?? path.join(os.homedir(), '.claude', 'skills'), transcriptRoot: o.transcriptRoot ?? defaultRoot() }, store);
  // Agent "plugin:agent" dicari di folder plugin hasil pindaian (termasuk <plugin>/<versi>); tanpa awalan = agent proyek atau rumah.
  const agentFileOf: AgentFileOf = (t, dir) => {
    if (!t.includes(':')) return pluginAgentFile([])(t, dir);
    const agent = skillName(t), plugin = t.split(':')[0]!.trim();
    if (!agent) return null;
    return teamDirs.flatMap(pluginDirs).filter((p) => p.name === plugin).map((p) => path.join(p.dir, 'agents', `${agent}.md`)).find((f) => fs.existsSync(f)) ?? null;
  };
  harness.skills = skills; // sesi dashboard
  harness.agentFileOf = agentFileOf;
  const backlog = new BacklogFlow({ store, harness, conductor, config: () => backlogCfg, template: (id) => catalog.backlogTemplate(id),
    batchSize: (pid) => effectiveBatchSize(store, o.defaultBatchSize ?? 5, store.getProject(pid)),
    port: createBacklogPort({ sessionActive: (d) => !!harness.activeRunId(d) }) });
  const desktop = new DesktopSessions({
    store, harness, workRoot: o.workRoot, maxHolds: o.desktopHookLimits?.maxHolds, transcriptRoot: o.transcriptRoot, teamAgentsOf: harness.teamAgentsOf,
    teamIdFor: (pid) => store.getProject(pid)?.teamId ?? catalog.list().find((t) => t.valid)?.id ?? null, // tim default proyek, atau tim sah pertama
    skills, agentFileOf, // sesi terminal
    stops: conductor.stops, // tanpa ini Hentikan pada sesi terminal jatuh ke Harness dan tidak berefek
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

  installNetworkSecurity(app, { tailscaleUsers: o.tailscaleUsers, tailscaleOpen: o.tailscaleOpen }); // pengguna Tailscale, batas laju, CSP

  app.setErrorHandler((e: any, _req, reply) => {
    if (e instanceof HarnessError) return err(reply, e.status, e.code, e.message, e.details);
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
  registerRoutes(app, {
    store, harness, desktop, conductor, catalog, workRoot: o.workRoot, defaultModel: o.defaultModel, defaultBatchSize: o.defaultBatchSize, maxRuns: o.maxRuns,
    teamDirs: o.teamDirs ?? [], backlogCfg, pushPublicKey: o.pushPublicKey, sender: o.pushSender, desktopHookLimits: o.desktopHookLimits,
  });

  const defaultModel = o.defaultModel ?? 'sonnet';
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

  const runOr404 = (id: string) => {
    const run = store.getRun(id);
    if (!run) throw new HarnessError('not_found', 'Run tidak ditemukan.', 404);
    return run;
  };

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
      activities: store.listActivities(run.id).map(publicActivity), isLatest: store.listRuns(run.project, 1)[0]?.id === run.id,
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
      definition, inTeam: !!definition, modelDeclared: definition?.model ?? null, modelUsed: rounds.at(-1)?.modelUsed ?? null, rounds: rounds.map(publicActivity),
      steps: store.agentSteps(run.id, p.agent), files: [...new Set(rounds.flatMap((a) => a.files))],
      tokens: { input: sum('input'), output: sum('output'), cacheRead: sum('cacheRead'), cacheWrite: sum('cacheWrite') },
      durationMs: rounds.reduce((n, a) => n + (Date.parse(a.endedAt ?? new Date().toISOString()) - Date.parse(a.startedAt)), 0),
      evidence: [...keys].flatMap((k) => store.listEvidence(pid, k)).map(({ id, itemKey, kind, path, caption, size, present }) => ({ id, itemKey, kind, path, caption, size, present })),
    });
  });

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
      res.write(`id: ${e.seq}\nevent: ${e.type}\ndata: ${JSON.stringify(e.type === 'activity' ? publicActivity(e.data) : e.data)}\n\n`);
    });
    const beat = setInterval(() => res.write(': ping\n\n'), 15000);
    req.raw.on('close', () => { clearInterval(beat); off(); });
  });

  return app;
}
