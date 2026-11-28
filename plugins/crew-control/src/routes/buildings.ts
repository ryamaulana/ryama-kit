// Plugin Fastify: GET /api/buildings/:id. Didaftarkan di server.ts (item lain).
import type { FastifyPluginAsync } from 'fastify';
import { Building } from '../contract/index.js';
import { buildingView, type BuildingDeps } from '../city/index.js';

export const buildingRoutes: FastifyPluginAsync<BuildingDeps & { now?: () => Date }> = async (app, o) => {
  const now = o.now ?? (() => new Date());
  app.get<{ Params: { id: string } }>('/api/buildings/:id', async (req, reply) => {
    const p = o.store.getProject(req.params.id);
    if (!p) return reply.code(404).send({ error: { code: 'not_found', message: 'Gedung tidak ditemukan.' } });
    if (o.store.projectCity(p.id)?.hiddenAt) return reply.code(410).send({ error: { code: 'building_hidden', message: 'Gedung ini sudah dihapus dari kota.' } });
    return reply.send(Building.parse(buildingView(o, p, now())));
  });
};
