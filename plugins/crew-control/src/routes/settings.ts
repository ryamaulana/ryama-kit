// Plugin Fastify: GET /api/settings (PUT energi menyusul di item pengaturan).
import type { FastifyPluginAsync } from 'fastify';
import { ENERGY_DEFAULTS, Settings } from '../contract/index.js';
import type { Store } from '../store/index.js';
import { ok } from '../server.js'; // dipakai saat request, jadi impor melingkar aman

export interface SettingsRouteOptions { store: Store; maxRuns: number; pushPublicKey?: string }

export const settingsRoutes: FastifyPluginAsync<SettingsRouteOptions> = async (app, o) => {
  app.get('/api/settings', async (_req, reply) => ok(reply, Settings, {
    energy: o.store.getEnergyThresholds(),
    defaults: ENERGY_DEFAULTS,
    maxRuns: { value: o.maxRuns, editable: false, source: 'CREW_MAX_RUNS' },
    pushPublicKey: o.pushPublicKey || null,
  }));
};
