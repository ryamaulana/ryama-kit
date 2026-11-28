// Plugin Fastify: GET /api/buildings/:id/detail?run=&agent=&phase= (F8). Didaftarkan di server.ts (item lain).
import type { FastifyPluginAsync } from 'fastify';
import { BuildingDetail, DetailQuery } from '../contract/index.js';
import { detailView, DetailError } from '../city/detail.js';
import type { BuildingDeps } from '../city/index.js';

export const detailRoutes: FastifyPluginAsync<BuildingDeps & { backlogFile: string; now?: () => Date }> = async (app, o) => {
  const now = o.now ?? (() => new Date());
  const fail = (status: number, code: string, message: string) => ({ status, body: { error: { code, message } } });
  app.get<{ Params: { id: string } }>('/api/buildings/:id/detail', async (req, reply) => {
    const q = DetailQuery.safeParse(req.query ?? {});
    if (!q.success) { const f = fail(400, 'invalid_request', 'Permintaan tidak valid.'); return reply.code(f.status).send(f.body); }
    const p = o.store.getProject(req.params.id);
    if (!p) { const f = fail(404, 'not_found', 'Gedung tidak ditemukan.'); return reply.code(f.status).send(f.body); }
    if (o.store.projectCity(p.id)?.hiddenAt) { const f = fail(410, 'building_hidden', 'Gedung ini sudah dihapus dari kota.'); return reply.code(f.status).send(f.body); }
    try { return reply.send(BuildingDetail.parse(detailView(o, p, q.data, now()))); } catch (e) {
      if (e instanceof DetailError) { const f = fail(e.status, e.code, e.message); return reply.code(f.status).send(f.body); }
      throw e;
    }
  });
};
