// Plugin Fastify: GET /api/commands (F7). Didaftarkan di server.ts (item lain).
import type { FastifyPluginAsync } from 'fastify';
import { catalog } from '../commands/index.js';
import { CommandSuggestion } from '../contract/index.js';

export interface CommandsRouteOptions { teamDirs: string[] }

export const commandsRoutes: FastifyPluginAsync<CommandsRouteOptions> = async (app, o) => {
  // Perintah khusus terminal sudah dibuang katalog, jadi terminalOnly selalu false di sini.
  app.get('/api/commands', async () => ({
    commands: catalog(o.teamDirs).map(({ name, description, argumentHint }) => CommandSuggestion.parse({ name, description, argumentHint, terminalOnly: false })),
  }));
};
