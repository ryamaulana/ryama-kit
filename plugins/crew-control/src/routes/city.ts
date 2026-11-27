// Plugin Fastify: GET /api/city, DELETE /api/buildings/:id (sembunyikan; folder di disk tidak disentuh). Didaftarkan di server.ts (item lain).
import type { FastifyPluginAsync, FastifyReply } from 'fastify';
import { City, TERMINAL_STATUSES } from '../contract/index.js';
import { cityView } from '../city/summary.js';
import type { Store } from '../store/index.js';

const fail = (reply: FastifyReply, status: number, code: string, message: string) => reply.code(status).send({ error: { code, message } });

export const cityRoutes: FastifyPluginAsync<{ store: Store; now?: () => Date }> = async (app, o) => {
  const now = o.now ?? (() => new Date());
  app.get('/api/city', async (_req, reply) => reply.send(City.parse(cityView(o.store, now()))));

  app.delete<{ Params: { id: string } }>('/api/buildings/:id', async (req, reply) => {
    const b = req.body;
    if (b != null && !(typeof b === 'object' && !Object.keys(b).length)) return fail(reply, 400, 'invalid_request', 'Permintaan tidak valid.');
    const p = o.store.getProject(req.params.id);
    if (!p) return fail(reply, 404, 'not_found', 'Gedung tidak ditemukan.');
    const busy = o.store.listActiveRuns().some(({ run }) => (o.store.runMeta(run.id)?.projectId ?? run.project) === p.id && !TERMINAL_STATUSES.includes(run.status));
    if (busy) return fail(reply, 409, 'run_active', 'Gedung masih punya run aktif.');
    o.store.hideProject(p.id, now().toISOString());
    return reply.code(204).send();
  });
};
