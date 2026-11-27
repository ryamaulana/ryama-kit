// Plugin Fastify: GET /api/settings dan PUT /api/settings/energy (ambang meter energi, F5).
import type { FastifyPluginAsync } from 'fastify';
import { ENERGY_DEFAULTS, EnergySettingsRequest, Settings } from '../contract/index.js';
import { HarnessError } from '../harness/index.js';
import type { Store } from '../store/index.js';
import { ok } from '../server.js'; // dipakai saat request, jadi impor melingkar aman

export interface SettingsRouteOptions { store: Store; maxRuns: number; pushPublicKey?: string }

export const settingsRoutes: FastifyPluginAsync<SettingsRouteOptions> = async (app, o) => {
  const view = () => ({
    energy: o.store.getEnergyThresholds(),
    defaults: ENERGY_DEFAULTS,
    maxRuns: { value: o.maxRuns, editable: false, source: 'CREW_MAX_RUNS' },
    pushPublicKey: o.pushPublicKey || null,
  });
  app.get('/api/settings', async (_req, reply) => ok(reply, Settings, view()));
  app.put('/api/settings/energy', async (req, reply) => {
    const r = EnergySettingsRequest.safeParse(req.body ?? {});
    if (!r.success) {
      throw new HarnessError('invalid_request', 'Permintaan tidak valid.', 400, {
        issues: r.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
      });
    }
    o.store.setSetting('energy.cache_read_per_item', String(r.data.cacheReadPerItem));
    o.store.setSetting('energy.orchestrator_share', String(r.data.orchestratorShare));
    return ok(reply, Settings, view());
  });
};
