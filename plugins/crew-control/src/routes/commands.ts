// Plugin Fastify: GET /api/commands (F7). Didaftarkan di server.ts (item lain).
import type { FastifyPluginAsync } from 'fastify';
import { catalog } from '../commands/index.js';

export interface CommandsRouteOptions { teamDirs: string[] }

export const commandsRoutes: FastifyPluginAsync<CommandsRouteOptions> = async (app, o) => {
  app.get('/api/commands', async () => ({ commands: catalog(o.teamDirs) }));
};
