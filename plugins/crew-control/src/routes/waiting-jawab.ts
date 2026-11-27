// Plugin Fastify: POST /api/waiting/:id/answer dan GET /api/waiting/:id/images/:n (daftar dan dismiss di waiting.ts).
import fs from 'node:fs';
import type { FastifyPluginAsync, FastifyReply } from 'fastify';
import { AnswerWaiting, AnswerWaitingResponse } from '../contract/index.js';
import { answer, image, WaitingError, type AnswerDeps } from '../waiting/index.js';

const fail = (reply: FastifyReply, status: number, code: string, message: string, details?: unknown) =>
  reply.code(status).send({ error: { code, message, ...(details ? { details } : {}) } });

export const waitingJawabRoutes: FastifyPluginAsync<AnswerDeps> = async (app, o) => {
  const guard = (reply: FastifyReply, e: unknown) => {
    if (e instanceof WaitingError) return fail(reply, e.status, e.code, e.message);
    const h = e as { code?: string; status?: number; message?: string; details?: unknown };
    if (typeof h.code === 'string' && typeof h.status === 'number' && h.status < 500) return fail(reply, h.status, h.code, h.message ?? '', h.details);
    throw e;
  };

  app.post<{ Params: { id: string } }>('/api/waiting/:id/answer', async (req, reply) => {
    const b = AnswerWaiting.safeParse(req.body);
    if (!b.success) return fail(reply, 400, 'invalid_request', 'Permintaan tidak valid.');
    try { return reply.send(AnswerWaitingResponse.parse(answer(o, req.params.id, b.data))); } catch (e) { return guard(reply, e); }
  });

  app.get<{ Params: { id: string; n: string } }>('/api/waiting/:id/images/:n', async (req, reply) => {
    try {
      const f = image(o.store, req.params.id, req.params.n);
      return reply.header('content-type', 'image/png').header('x-content-type-options', 'nosniff')
        .header('cache-control', 'private, no-store').send(fs.readFileSync(f.path));
    } catch (e) { return guard(reply, e); }
  });
};
