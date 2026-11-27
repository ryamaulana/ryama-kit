// Plugin Fastify (F7) [SEC]: POST /api/buildings/:id/runs, POST /api/buildings/:id/stop, DELETE /api/queue/:id.
// Didaftarkan di server.ts (item lain). Folder selalu dari id gedung di Store lalu divalidasi ke CREW_WORK_ROOT; klien tidak mengirim path.
import type { FastifyPluginAsync, FastifyReply } from 'fastify';
import { RunBrief, StartRun, TERMINAL_STATUSES, type Run } from '../contract/index.js';
import { check } from '../commands/index.js';
import type { Conductor } from '../conductor/index.js';
import { PathError, projectKey, resolveProject } from '../projects.js';
import type { Store } from '../store/index.js';

export interface ControlRouteOptions { store: Store; conductor: Conductor; workRoot: string; defaultModel?: string }

const fail = (reply: FastifyReply, status: number, code: string, message: string, details?: unknown) =>
  reply.code(status).send({ error: { code, message, ...(details ? { details } : {}) } });

const brief = (r: Run, stopping = false): RunBrief => RunBrief.parse({
  id: r.id, status: stopping && !TERMINAL_STATUSES.includes(r.status) ? 'stopping' : r.status, origin: r.origin, sessionId: r.sessionId,
  startedAt: r.startedAt, endedAt: r.endedAt, tokens: r.tokens, resumeCommand: r.sessionId ? `claude --resume ${r.sessionId}` : null,
});

const emptyBody = (b: unknown) => b == null || (typeof b === 'object' && !Object.keys(b).length);

export const controlRoutes: FastifyPluginAsync<ControlRouteOptions> = async (app, o) => {
  const guard = (reply: FastifyReply, e: unknown) => {
    if (e instanceof PathError) return fail(reply, 404, 'not_found', 'Folder gedung tidak ditemukan.');
    const h = e as { code?: string; status?: number; message?: string; details?: unknown };
    if (typeof h.code === 'string' && typeof h.status === 'number' && h.status < 500) return fail(reply, h.status, h.code, h.message ?? '', h.details);
    throw e;
  };

  app.post<{ Params: { id: string } }>('/api/buildings/:id/runs', async (req, reply) => {
    const b = StartRun.safeParse(req.body);
    if (!b.success) return fail(reply, 400, 'invalid_request', 'Permintaan tidak valid.');
    const p = o.store.getProject(req.params.id);
    if (!p) return fail(reply, 404, 'not_found', 'Gedung tidak ditemukan.');
    if (o.store.projectCity(p.id)?.hiddenAt) return fail(reply, 410, 'building_hidden', 'Gedung ini disembunyikan.');
    const c = check(b.data.prompt);
    if (!c.ok) return fail(reply, 400, c.code, c.message);
    try {
      const dir = resolveProject(o.workRoot, p.path);
      const r = o.conductor.submit({ projectDir: dir, projectId: p.id, prompt: b.data.prompt, model: b.data.model ?? o.defaultModel });
      return 'run' in r ? reply.code(201).send({ run: brief(r.run) }) : reply.code(202).send(r);
    } catch (e) { return guard(reply, e); }
  });

  app.post<{ Params: { id: string } }>('/api/buildings/:id/stop', async (req, reply) => {
    if (!emptyBody(req.body)) return fail(reply, 400, 'invalid_request', 'Permintaan tidak valid.');
    const p = o.store.getProject(req.params.id);
    if (!p) return fail(reply, 404, 'not_found', 'Gedung tidak ditemukan.');
    const active = o.store.listActiveRuns().find(({ run }) => projectKey(run.project) === projectKey(p.path) && !TERMINAL_STATUSES.includes(run.status));
    if (!active) return fail(reply, 409, 'no_active_run', 'Gedung ini tidak punya run aktif.');
    try { return reply.code(202).send({ run: brief(o.conductor.stop(active.run.id), true) }); } catch (e) { return guard(reply, e); }
  });

  app.delete<{ Params: { id: string } }>('/api/queue/:id', async (req, reply) => {
    if (!emptyBody(req.body)) return fail(reply, 400, 'invalid_request', 'Permintaan tidak valid.');
    try { o.conductor.cancelQueued(req.params.id); return reply.code(204).send(); } catch (e) { return guard(reply, e); }
  });
};
