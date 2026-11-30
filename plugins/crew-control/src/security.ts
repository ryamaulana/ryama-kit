// Kendali hanya dari localhost atau Tailscale (PRD bagian 8). Tiga lapis: alamat peer, header Host (anti DNS-rebinding),
// dan Origin/Content-Type untuk permintaan yang mengubah sesuatu (anti CSRF dari halaman web lain).
import net from 'node:net';
import type { FastifyInstance, FastifyReply } from 'fastify';

const stripV4Mapped = (a: string) => a.replace(/^::ffff:/i, '');

export function isLoopback(addr: string | undefined): boolean {
  if (!addr) return false;
  const a = stripV4Mapped(addr);
  return a === '::1' || (net.isIPv4(a) && a.startsWith('127.'));
}

/** Loopback, Tailscale IPv4 (100.64.0.0/10) atau IPv6 (fd7a:115c:a1e0::/48). */
export function isAllowedPeer(addr: string | undefined): boolean {
  if (!addr) return false;
  if (isLoopback(addr)) return true;
  const a = stripV4Mapped(addr);
  if (net.isIPv4(a)) {
    const [o1, o2] = a.split('.').map(Number);
    return o1 === 100 && o2 >= 64 && o2 <= 127;
  }
  return a.toLowerCase().startsWith('fd7a:115c:a1e0:');
}

function hostnameOf(hostHeader: string): string {
  const h = hostHeader.trim().toLowerCase();
  if (h.startsWith('[')) return h.slice(1, h.indexOf(']')); // [::1]:4780
  return h.replace(/:\d+$/, '');
}

export function isAllowedHost(hostHeader: string | undefined, extra: string[] = []): boolean {
  if (!hostHeader) return false;
  const h = hostnameOf(hostHeader);
  if (isLoopbackHostName(h)) return true;
  const ex = extra.map((e) => e.toLowerCase());
  // L3: bila CREW_ALLOWED_HOSTS memuat nama .ts.net tepat, wildcard *.ts.net mati dan hanya nama itu yang diterima.
  if (h.endsWith('.ts.net') && !ex.some((e) => e.endsWith('.ts.net'))) return true;
  return ex.includes(h); // nama tepat; IP Tailscale sebagai Host tidak lagi diterima otomatis
}

const isLoopbackHostName = (h: string) => h === 'localhost' || isLoopback(h);

/** Host loopback (laptop sendiri). Host lain hanya boleh bila CREW_TAILSCALE_USERS diisi (ARCHITECTURE 9). */
function isLoopbackHostHeader(hostHeader: string | undefined): boolean {
  return !!hostHeader && isLoopbackHostName(hostnameOf(hostHeader));
}

/** Origin harus sama dengan Host permintaan, atau ada di daftar yang dipercaya (mis. proxy dev Vite). */
export function isAllowedOrigin(origin: string, hostHeader: string | undefined, extraOrigins: string[] = []): boolean {
  if (extraOrigins.includes(origin)) return true;
  try {
    return !!hostHeader && new URL(origin).host.toLowerCase() === hostHeader.toLowerCase();
  } catch {
    return false;
  }
}

// ---- sc01: pengguna Tailscale, CSP, batas laju (ARCHITECTURE 6.1 dan 10) ----

/** CSP aplikasi (ARCHITECTURE 9). Gaya dinamis klien lewat CSSOM, jadi tanpa 'unsafe-inline'. */
export const CSP =
  "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; frame-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'self'";

/** Header yang ditambahkan proksi (tailscale serve/funnel). Browser atau Claude Code yang memanggil laptop langsung tidak mengirimnya. */
export function isProxied(headers: Record<string, unknown>): boolean {
  return Object.keys(headers).some((k) => k === 'x-forwarded-for' || k === 'x-forwarded-host' || k === 'forwarded' || k.startsWith('tailscale-user-'));
}

/**
 * Permintaan lewat proksi (`proxied`) wajib login terdaftar apa pun Host-nya, karena Host kiriman klien bisa "localhost";
 * daftar kosong = ditolak. Tanpa header proksi:
 * Bila daftar diisi: peer non-loopback ditolak (header bisa dipalsukan, termasuk Host 127.0.0.1 dari peer tailnet);
 * peer loopback dengan Host loopback diterima (laptop sendiri); Host lain (*.ts.net, IP Tailscale, dll.)
 * wajib Tailscale-User-Login yang terdaftar (tailscale serve memproksi dari localhost).
 */
export function isAllowedTailscaleUser(hostHeader: string | undefined, login: string | undefined, peer: string | undefined, users: string[], proxied = false): boolean {
  if (!users.length) return !proxied;
  if (!isLoopback(peer)) return false;
  const h = hostHeader ? hostnameOf(hostHeader) : '';
  if (!proxied && (h === 'localhost' || h === '127.0.0.1' || h === '::1')) return true;
  const l = (login ?? '').trim().toLowerCase();
  return !!l && users.some((u) => u.trim().toLowerCase() === l);
}

/** Jendela bergeser per kunci. Mengembalikan false bila kunci sudah mencapai `max` dalam `windowMs` terakhir. */
export function createRateLimiter(max = 60, windowMs = 60_000, now: () => number = Date.now) {
  const hits = new Map<string, number[]>();
  let lastSweep = now();
  const allow = (key: string): boolean => {
    const t = now();
    if (t - lastSweep >= windowMs) { // buang kunci yang semua hitnya kedaluwarsa, supaya alamat sekali lewat tidak menumpuk di memori
      for (const [k, v] of hits) if (t - v[v.length - 1] >= windowMs) hits.delete(k);
      lastSweep = t;
    }
    const recent = (hits.get(key) ?? []).filter((x) => t - x < windowMs);
    const allowed = recent.length < max;
    if (allowed) recent.push(t);
    if (recent.length) hits.set(key, recent); else hits.delete(key);
    return allowed;
  };
  return Object.assign(allow, { size: () => hits.size });
}

const MAX_STREAMS = 10;

/** Dipasang setelah lapisan peer/Host/Origin di server.ts. Hook claude (/hook/, loopback + token) tidak dibatasi laju. */
export function installNetworkSecurity(app: FastifyInstance, o: { tailscaleUsers?: string[]; tailscaleOpen?: boolean } = {}) {
  const allow = createRateLimiter();
  const streams = new Map<string, number>(); // SSE terbuka per klien (L1)
  const deny = (reply: FastifyReply, status: number, code: string, message: string) => reply.code(status).send({ error: { code, message } });
  app.addHook('onRequest', async (req, reply) => {
    // Bawaan tertutup (cp-celah-izin-lanjutan): sampai diuji di tailnet asli, hanya laptop sendiri (peer + Host loopback, tanpa header proksi).
    // Batas: penerus lokal yang menulis Host loopback tanpa header apa pun tidak bisa dibedakan; README melarang tailscale serve.
    if (!o.tailscaleOpen && (!isLoopback(req.socket.remoteAddress) || !isLoopbackHostHeader(req.headers.host) || isProxied(req.headers))) {
      // Kode mengikuti urutan penjaga lama: Host non-loopback = forbidden_host, lalu peer non-loopback = forbidden_peer.
      const code = isLoopbackHostHeader(req.headers.host) && !isLoopback(req.socket.remoteAddress) ? 'forbidden_peer' : 'forbidden_host';
      return deny(reply, 403, code,'Akses dari luar laptop ditutup sampai diuji di jaringan asli (lihat README).');
    }
    // Tanpa daftar login, hanya laptop sendiri: *.ts.net (tailscale serve memproksi siapa pun di tailnet) dan Host lain ditolak.
    if (!o.tailscaleUsers?.length && !isLoopbackHostHeader(req.headers.host)) {
      return deny(reply, 403, 'forbidden_host', 'Akses dari luar laptop butuh CREW_TAILSCALE_USERS.');
    }
    const proxied = isProxied(req.headers);
    // Hook hanya untuk Claude Code lokal: lewat proksi ditolak walau loginnya terdaftar.
    if (proxied && req.routeOptions.url?.startsWith('/hook/')) return deny(reply, 403, 'forbidden_host', 'Hook hanya dari localhost.');
    const login = req.headers['tailscale-user-login'];
    if (!isAllowedTailscaleUser(req.headers.host, Array.isArray(login) ? login[0] : login, req.socket.remoteAddress, o.tailscaleUsers ?? [], proxied)) {
      return deny(reply, 403, 'forbidden_user', 'Pengguna Tailscale tidak diizinkan.');
    }
    // L1: lewat tailscale serve semua peer = loopback, jadi kunci per Tailscale-User-Login (hanya dipercaya dari loopback).
    const peer = stripV4Mapped(req.socket.remoteAddress ?? '');
    const who = isLoopback(peer) && typeof login === 'string' && login.trim() ? `ts:${login.trim().toLowerCase()}` : peer;
    if (req.method !== 'GET' && req.method !== 'HEAD' && !req.url.startsWith('/hook/') && !allow(who)) {
      return deny(reply, 429, 'rate_limited', 'Terlalu banyak permintaan. Tunggu sebentar lalu coba lagi.');
    }
    if (req.method === 'GET' && /^\/api\/runs\/[^/?]+\/events(\?|$)/.test(req.url)) {
      const n = streams.get(who) ?? 0;
      if (n >= MAX_STREAMS) return deny(reply, 429, 'too_many_streams', 'Terlalu banyak sambungan langsung terbuka. Tutup sebagian lalu coba lagi.');
      streams.set(who, n + 1);
      req.raw.on('close', () => { const m = (streams.get(who) ?? 1) - 1; if (m > 0) streams.set(who, m); else streams.delete(who); });
    }
  });
  app.addHook('onSend', async (_req, reply, payload) => {
    if (!reply.hasHeader('content-security-policy') && String(reply.getHeader('content-type') ?? '').startsWith('text/html')) reply.header('content-security-policy', CSP);
    return payload;
  });
}

/** Pesan galat bila host terbuka (bukan loopback) tanpa daftar pengguna Tailscale; null bila aman. Dipakai main.ts saat start. */
export function exposureError(host: string, users: string[], open = false): string | null {
  const h = host.trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (h === '' || h === '0.0.0.0' || (net.isIPv6(h) && /^[0:]+$/.test(h))) {
    return `CREW_HOST=${host} membuka server di semua antarmuka (0.0.0.0 / ::). Pakai 127.0.0.1 dengan "tailscale serve".`;
  }
  if (h === 'localhost' || isLoopback(h)) return null;
  if (!open) return `CREW_HOST=${host} membuka server di luar localhost, padahal akses Tailscale ditutup sampai diuji di jaringan asli. Pakai 127.0.0.1, atau CREW_TAILSCALE_OPEN=1 hanya saat uji bersama pemilik.`;
  if (users.length) return null;
  return `CREW_HOST=${host} membuka server di luar localhost tetapi CREW_TAILSCALE_USERS kosong. Isi daftar login Tailscale, atau pakai 127.0.0.1 dengan "tailscale serve".`;
}
