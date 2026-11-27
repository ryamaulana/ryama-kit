// GET /api/live (SSE): hello, lalu changed digabung per 250 ms, komentar detak 25 dtk. Maks 10 aliran per klien.
import type { FastifyPluginAsync } from 'fastify';
import type { LiveEvent } from '../contract/live.js';
import { createLiveHub } from '../live.js';
import type { Store } from '../store/index.js';

const MAX_STREAMS = 10; // sama dengan security.ts (konstanta itu tidak diekspor)

export const liveRoutes: FastifyPluginAsync<{ store: Store; windowMs?: number; heartbeatMs?: number; startedAt?: string }> = async (app, o) => {
  const hub = createLiveHub(o.store, { windowMs: o.windowMs });
  const startedAt = o.startedAt ?? new Date().toISOString();
  const open = new Map<string, number>();
  app.addHook('onClose', async () => hub.close());

  app.get('/api/live', (req, reply) => {
    const peer = req.socket.remoteAddress ?? '';
    const login = req.headers['tailscale-user-login'];
    const who = /^(127\.|::1$|::ffff:127\.)/.test(peer) && typeof login === 'string' && login.trim() ? `ts:${login.trim().toLowerCase()}` : peer;
    const n = open.get(who) ?? 0;
    if (n >= MAX_STREAMS) return reply.code(429).send({ error: { code: 'too_many_streams', message: 'Terlalu banyak sambungan langsung terbuka. Tutup sebagian lalu coba lagi.' } });
    open.set(who, n + 1);
    reply.hijack();
    const res = reply.raw;
    res.writeHead(200, { 'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'no-store', connection: 'keep-alive', 'x-content-type-options': 'nosniff', 'x-accel-buffering': 'no' });
    const send = (e: LiveEvent) => res.write(`event: ${e.type}\ndata: ${JSON.stringify(e)}\n\n`);
    send({ type: 'hello', serverStartedAt: startedAt });
    const unsub = hub.subscribe(send);
    const beat = setInterval(() => res.write(': ping\n\n'), o.heartbeatMs ?? 25000);
    let closed = false;
    req.raw.on('close', () => {
      if (closed) return;
      closed = true;
      clearInterval(beat); unsub();
      const m = (open.get(who) ?? 1) - 1;
      if (m > 0) open.set(who, m); else open.delete(who);
      res.end();
    });
  });
};
