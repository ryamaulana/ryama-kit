// Perakitan semua plugin rute baru (satu tempat). Tiap plugin menerima dependensinya dari createApp.
import type { FastifyInstance } from 'fastify';
import type { Conductor } from '../conductor/index.js';
import type { DesktopSessions } from '../desktop.js';
import type { Harness } from '../harness/index.js';
import type { PushSender } from '../notifier/index.js';
import type { Store } from '../store/index.js';
import type { TeamCatalog } from '../teams/catalog.js';
import type { BacklogCli } from '../energy/backlog-laporan.js';
import { buildingRoutes } from './buildings.js';
import { cityRoutes } from './city.js';
import { commandsRoutes } from './commands.js';
import { controlRoutes } from './control.js';
import { detailRoutes } from './detail.js';
import { energyRoutes } from './energy.js';
import { hookRoutes } from './hook.js';
import { liveRoutes } from './live.js';
import { pushRoutes } from './push.js';
import { settingsRoutes } from './settings.js';
import { waitingRoutes } from './waiting.js';
import { waitingJawabRoutes } from './waiting-jawab.js';

export interface RouteDeps {
  store: Store; harness: Harness; desktop: DesktopSessions; conductor: Conductor; catalog: TeamCatalog;
  workRoot: string; defaultModel?: string; defaultBatchSize?: number; maxRuns: number; teamDirs: string[]; backlogCfg: BacklogCli;
  pushPublicKey?: string; sender?: PushSender | null; now?: () => Date;
  desktopHookLimits?: { perMinute?: number; perSession?: number };
}

export function registerRoutes(app: FastifyInstance, d: RouteDeps): void {
  const { store, harness, desktop, now } = d;
  const bd = { store, catalog: d.catalog, maxRuns: d.maxRuns, defaultBatchSize: d.defaultBatchSize, now };
  void app.register(hookRoutes, { harness, desktop, perMinute: d.desktopHookLimits?.perMinute, perSession: d.desktopHookLimits?.perSession });
  void app.register(settingsRoutes, { store, maxRuns: d.maxRuns, pushPublicKey: d.pushPublicKey });
  void app.register(cityRoutes, { store, now });
  void app.register(buildingRoutes, bd);
  void app.register(detailRoutes, { ...bd, backlogFile: d.backlogCfg.file });
  void app.register(energyRoutes, { store, backlog: d.backlogCfg });
  void app.register(waitingRoutes, { store });
  void app.register(waitingJawabRoutes, { store, harness, desktop });
  void app.register(commandsRoutes, { teamDirs: d.teamDirs });
  void app.register(controlRoutes, { store, conductor: d.conductor, workRoot: d.workRoot, defaultModel: d.defaultModel });
  void app.register(pushRoutes, { store, sender: d.sender ?? null });
  void app.register(liveRoutes, { store });
}
