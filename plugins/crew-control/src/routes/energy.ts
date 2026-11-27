// Plugin Fastify: GET /api/buildings/:id/energy?run=&compare= (F5, F8). Didaftarkan di server.ts (item lain).
import type { FastifyPluginAsync, FastifyReply } from 'fastify';
import { EnergyQuery, EnergyReport } from '../contract/index.js';
import { LaporanError, readLaporan, ReportError, report } from '../energy/index.js';
import type { BacklogCli } from '../energy/backlog-laporan.js';
import type { Store } from '../store/index.js';

const fail = (reply: FastifyReply, status: number, code: string, message: string) => reply.code(status).send({ error: { code, message } });

export interface EnergyRouteOptions { store: Store; backlog: BacklogCli; home?: string }

export const energyRoutes: FastifyPluginAsync<EnergyRouteOptions> = async (app, o) => {
  app.get<{ Params: { id: string } }>('/api/buildings/:id/energy', async (req, reply) => {
    const q = EnergyQuery.safeParse(req.query ?? {});
    if (!q.success) return fail(reply, 400, 'invalid_request', 'Permintaan tidak valid.');
    const project = o.store.getProject(req.params.id);
    if (!project) return fail(reply, 404, 'not_found', 'Gedung tidak ditemukan.');
    try {
      const backlog = readLaporan(project.path, o.backlog, { home: o.home });
      return reply.send(EnergyReport.parse(report(o.store, project.id, q.data, backlog)));
    } catch (e) {
      if (e instanceof ReportError) return fail(reply, e.status, e.code, e.message);
      if (e instanceof LaporanError) return fail(reply, 422, 'report_unavailable', 'Laporan backlog tidak tersedia.');
      throw e;
    }
  });
};
