// Plugin Fastify: GET /api/waiting, POST /api/waiting/:id/dismiss (answer dan image di item lain).
import type { FastifyPluginAsync, FastifyReply } from 'fastify';
import { WaitingList, WaitingQuery } from '../contract/index.js';
import type { Store } from '../store/index.js';
import { dismiss, list, WaitingError } from '../waiting/list.js';

const fail = (reply: FastifyReply, status: number, code: string, message: string) =>
  reply.code(status).send({ error: { code, message } });

export const waitingRoutes: FastifyPluginAsync<{ store: Store }> = async (app, o) => {
  app.get('/api/waiting', async (req, reply) => {
    const q = WaitingQuery.safeParse(req.query ?? {});
    if (!q.success) return fail(reply, 400, 'invalid_request', 'Permintaan tidak valid.');
    return reply.send(WaitingList.parse(list(o.store, q.data.building)));
  });

  app.post<{ Params: { id: string } }>('/api/waiting/:id/dismiss', async (req, reply) => {
    const b = req.body;
    if (b != null && !(typeof b === 'object' && !Object.keys(b).length)) return fail(reply, 400, 'invalid_request', 'Permintaan tidak valid.');
    try { dismiss(o.store, req.params.id); } catch (e) {
      if (e instanceof WaitingError) return fail(reply, e.status, e.code, e.message);
      throw e;
    }
    return reply.code(204).send();
  });
};
