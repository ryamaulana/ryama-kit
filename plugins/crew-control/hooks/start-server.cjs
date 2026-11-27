#!/usr/bin/env node
// Menyalakan server Crew Control di latar bila belum jalan. Senyap, selalu exit 0.
// Port dan folder kerja dibaca server sendiri dari .env.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const ROOT = path.join(__dirname, '..');
const PORT = Number(process.env.CREW_PORT) || 4780;

function launch() {
  try {
    if (!fs.existsSync(path.join(ROOT, 'node_modules'))) return process.exit(0); // belum npm ci
    // Aturan sama dengan src/paths.ts; main.ts menentukan DB-nya (CREW_DB menimpa). Di luar folder plugin agar selamat saat dipasang ulang.
    const home = path.resolve(process.env.CREW_DATA_HOME || path.join(require('os').homedir(), '.claude', 'crew-control'));
    fs.mkdirSync(home, { recursive: true });
    const out = fs.openSync(path.join(home, 'server.log'), 'a');
    const env = { ...process.env, CREW_DATA_HOME: home };
    const child = spawn(
      process.execPath,
      ['--env-file-if-exists=.env', '--import', 'tsx', 'src/main.ts'],
      { cwd: ROOT, env, detached: true, stdio: ['ignore', out, out], windowsHide: true },
    );
    child.unref();
  } catch (_) { /* jangan pernah menggagalkan sesi */ }
  // beri waktu server membuka port sebelum hook berikutnya mengirim kejadian
  const t0 = Date.now();
  (function wait() {
    const r = http.get({ host: '127.0.0.1', port: PORT, path: '/app/', timeout: 300 }, (res) => { res.resume(); process.exit(0); });
    r.on('error', () => (Date.now() - t0 > 4000 ? process.exit(0) : setTimeout(wait, 250)));
    r.on('timeout', () => r.destroy());
  })();
}

const req = http.get({ host: '127.0.0.1', port: PORT, path: '/app/', timeout: 500 }, (res) => { res.resume(); process.exit(0); });
req.on('timeout', () => req.destroy());
req.on('error', launch);
setTimeout(() => process.exit(0), 6000).unref();
