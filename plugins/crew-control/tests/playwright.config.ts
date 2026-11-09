import { defineConfig } from '@playwright/test';
import os from 'node:os';
import path from 'node:path';

const port = Number(process.env.E2E_PORT ?? 4791);
process.env.E2E_ROOT = process.env.E2E_ROOT ?? path.join(os.tmpdir(), 'crew-e2e-root');
export default defineConfig({
  testDir: './e2e', workers: 1, retries: 0, fullyParallel: false, timeout: 45_000,
  use: { baseURL: `http://127.0.0.1:${port}`, trace: 'retain-on-failure', screenshot: 'only-on-failure', viewport: { width: 1440, height: 900 } },
  webServer: {
    // E2E_NO_BUILD=1: lewati build (sudah dibangun sekali di depan), untuk putaran berulang saat menyelidiki
    command: (process.env.E2E_NO_BUILD ? '' : 'npm run build --silent && ') + 'node --import tsx tests/e2e/server.ts', cwd: path.resolve(import.meta.dirname, '..'),
    url: `http://127.0.0.1:${port}/api/health`, reuseExistingServer: false, timeout: 120_000, env: { E2E_PORT: String(port), E2E_ROOT: process.env.E2E_ROOT },
  },
});
