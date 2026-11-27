// POST /api/push/test (F6): satu notifikasi uji ke semua langganan hidup. Isi hanya judul + nama gedung + jenis.
import type { FastifyPluginAsync } from 'fastify';
import { PushTestRequest } from '../contract/push.js';
import { deliver, type PushSender } from '../notifier/index.js';
import type { Store } from '../store/index.js';

export const pushRoutes: FastifyPluginAsync<{ store: Store; sender: PushSender | null }> = async (app, o) => {
  app.post('/api/push/test', async (req, reply) => {
    if (!PushTestRequest.safeParse(req.body ?? {}).success) return reply.code(400).send({ error: { code: 'invalid_request', message: 'Permintaan tidak valid.' } });
    const p = o.store.listProjects()[0];
    const building = p?.name || 'Crew Control';
    const tried = o.sender ? await deliver(o.store, o.sender, { title: 'Notifikasi uji', body: `${building} · uji`, url: '/', tag: 'test', resolve: false }) : 0;
    // 409 (kontrak) bukan 404 dari ERROR_STATUS: kode galat sama, status mengikuti tabel API.
    if (!tried) return reply.code(409).send({ error: { code: 'no_subscription', message: 'Belum ada HP yang terhubung.' } });
    return reply.code(202).send();
  });
};
