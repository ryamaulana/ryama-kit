#!/usr/bin/env node
// Pembungkus MCP figcraft-live: buka FigCraft sendiri bila belum terbuka, lalu tempel MCP ke aplikasinya.
// Pemilik tidak perlu membuka FigCraft manual sebelum sesi Claude Code.
// Daftar sekali (PowerShell):  claude mcp add figcraft-live -s user -- node D:\01_Workspace\ryama-kit\scripts\figcraft-live.js
// Opsi env: FIGCRAFT_PORT (bawaan 47800), FIGCRAFT_EXE (path figcraft.exe), FIGCRAFT_CLI (path figcraft-cli), FIGCRAFT_TUNGGU (detik, bawaan 45).
// stdout dipakai protokol MCP: semua log ke stderr.
'use strict';
const net = require('net'), fs = require('fs'), path = require('path'), { spawn, spawnSync } = require('child_process');
const PORT = Number(process.env.FIGCRAFT_PORT || 47800);
const TUNGGU = Number(process.env.FIGCRAFT_TUNGGU || 45) * 1000;
const log = (m) => process.stderr.write('[figcraft-live] ' + m + '\n');

const bawaanExe = process.platform === 'win32'
  ? ['C:\\Program Files\\ArtCraft\\FigCraft\\figcraft.exe', path.join(process.env.LOCALAPPDATA || '', 'Programs', 'FigCraft', 'figcraft.exe')]
  : ['/Applications/FigCraft.app/Contents/MacOS/figcraft', '/usr/bin/figcraft', '/usr/local/bin/figcraft'];
const exe = [process.env.FIGCRAFT_EXE, ...bawaanExe].find((p) => p && fs.existsSync(p));

function cariCli() {
  if (process.env.FIGCRAFT_CLI && fs.existsSync(process.env.FIGCRAFT_CLI)) return process.env.FIGCRAFT_CLI;
  const nama = process.platform === 'win32' ? 'figcraft-cli.exe' : 'figcraft-cli';
  if (exe && fs.existsSync(path.join(path.dirname(exe), nama))) return path.join(path.dirname(exe), nama);
  const w = spawnSync(process.platform === 'win32' ? 'where' : 'which', ['figcraft-cli'], { encoding: 'utf8' });
  const p = (w.stdout || '').split(/\r?\n/).find(Boolean);
  return p || null;
}

const terbuka = () => new Promise((res) => {
  const s = net.connect({ host: '127.0.0.1', port: PORT });
  const selesai = (ok) => { s.destroy(); res(ok); };
  s.once('connect', () => selesai(true)); s.once('error', () => selesai(false)); s.setTimeout(700, () => selesai(false));
});
const jeda = (ms) => new Promise((r) => setTimeout(r, ms));

// Font kit disalin sebelum FigCraft terbuka, karena FigCraft mengindeks font sekali saat mulai. Gagal menyalin tidak boleh menghentikan MCP.
try {
  const { pasang } = require(path.join(__dirname, '..', 'skills', 'ui-designer-ref', 'font.js')), r = pasang();
  if (r.baru.length) log(`font kit ditambahkan ke ${r.folder}: ${r.baru.join(', ')}`);
} catch (e) { log('font kit tidak tersalin: ' + e.message); }

(async () => {
  if (!(await terbuka())) {
    if (!exe) log('figcraft.exe tidak ditemukan; set FIGCRAFT_EXE. Lanjut menempel (akan gagal bila aplikasi belum terbuka).');
    else {
      log(`membuka FigCraft: ${exe} --control ${PORT}`);
      const app = spawn(exe, ['--control', String(PORT)], { detached: true, stdio: 'ignore', windowsHide: false });
      app.on('error', (e) => log('gagal membuka FigCraft: ' + e.message));
      app.unref();
      const batas = Date.now() + TUNGGU;
      while (Date.now() < batas && !(await terbuka())) await jeda(700);
      // FigCraft yang SUDAH terbuka tanpa --control tidak membuka port; instance kedua biasanya hanya memfokuskan yang lama.
      if (!(await terbuka())) log(`port ${PORT} belum terbuka setelah ${TUNGGU / 1000} dtk. Bila FigCraft sudah terbuka tanpa --control, tutup lalu /mcp -> figcraft-live -> Reconnect.`);
      else log('FigCraft siap');
    }
  }
  const cli = cariCli();
  if (!cli) { log('figcraft-cli tidak ditemukan; set FIGCRAFT_CLI atau tambahkan ke PATH.'); process.exit(1); }
  const mcp = spawn(cli, ['mcp', '--attach', String(PORT)], { stdio: 'inherit', windowsHide: true });
  mcp.on('error', (e) => { log('gagal menjalankan figcraft-cli: ' + e.message); process.exit(1); });
  mcp.on('exit', (code) => process.exit(code == null ? 1 : code));
  for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => mcp.kill(sig));
})();
