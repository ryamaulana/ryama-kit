// Plugin Fastify: POST /hook/desktop (sesi aplikasi desktop, F10) dan POST /hook/:token (hook headless Jeda).
// Hanya diterima dari laptop sendiri: peer loopback, Host loopback, tanpa header proksi/Tailscale. /hook/desktop juga wajib X-Crew-Hook: 1.
import type { FastifyPluginAsync } from 'fastify';
import { DesktopHookBody, DesktopHookResponse } from '../contract/index.js';
import type { DesktopSessions } from '../desktop.js';
import type { Harness } from '../harness/index.js';
import { createRateLimiter, isLoopback } from '../security.js';
import { err, ok, parse } from '../server.js'; // dipakai saat request, jadi impor melingkar aman

export interface HookRouteOptions { harness: Harness; desktop: DesktopSessions; perMinute?: number; perSession?: number }

const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '::1']);
// Header yang ditambahkan proksi (tailscale serve); Claude Code yang memanggil langsung tidak mengirimnya.
const PROXY_HEADERS = ['tailscale-user-login', 'tailscale-user-name', 'x-forwarded-for', 'x-forwarded-host', 'forwarded'];
const isLoopbackHost = (host: string | undefined) => {
  const h = (host ?? '').trim().toLowerCase();
  return LOOPBACK_HOSTS.has(h.startsWith('[') ? h.slice(1, h.indexOf(']')) : h.replace(/:\d+$/, ''));
};

export const hookRoutes: FastifyPluginAsync<HookRouteOptions> = async (app, o) => {
  const allowedAll = createRateLimiter(o.perMinute ?? 600, 60_000); // banjir total
  const allowed = createRateLimiter(o.perSession ?? 120, 60_000); // per session_id; batas tahanan izin serentak ada di DesktopSessions
  // tailscale serve memproksi dari loopback: Host *.ts.net atau header proksi = permintaan tailnet, bukan Claude Code lokal.
  const local = (req: { socket: { remoteAddress?: string }; headers: Record<string, unknown> }) =>
    isLoopback(req.socket.remoteAddress) && isLoopbackHost(req.headers.host as string | undefined) && !PROXY_HEADERS.some((h) => req.headers[h] !== undefined);

  app.post('/hook/desktop', { bodyLimit: 1024 * 1024 }, async (req, reply) => {
    if (!isLoopback(req.socket.remoteAddress)) return err(reply, 403, 'forbidden_peer', 'Hook hanya dari localhost.');
    if (!local(req)) return err(reply, 403, 'forbidden_host', 'Hook hanya dari localhost.');
    if (req.headers['x-crew-hook'] !== '1') return err(reply, 403, 'forbidden_hook', 'Header X-Crew-Hook wajib.');
    const body = parse(DesktopHookBody, req.body);
    if (!allowedAll('desktop') || !allowed(body.session_id)) return err(reply, 429, 'rate_limited', 'Terlalu banyak kejadian hook. Tunggu sebentar lalu coba lagi.');
    const closed = new AbortController();
    reply.raw.on('close', () => { if (!reply.raw.writableFinished) closed.abort(); }); // Claude Code menutup lebih dulu = dijawab di desktop
    return ok(reply, DesktopHookResponse, await o.desktop.handle(body, closed.signal));
  });

  // Hook claude (PreToolUse untuk Jeda). Token acak per run ada di path; Claude headless tidak mengirim X-Crew-Hook.
  app.post('/hook/:token', async (req, reply) => {
    if (!isLoopback(req.socket.remoteAddress)) return err(reply, 403, 'forbidden_peer', 'Hook hanya dari localhost.');
    if (!local(req)) return err(reply, 403, 'forbidden_host', 'Hook hanya dari localhost.');
    return reply.send(await o.harness.hook((req.params as { token: string }).token, req.body));
  });
};
