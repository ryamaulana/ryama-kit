// Logika murni Kendali run: saran perintah "/", pesan antre, dan pembacaan balasan Mulai.
import { Queued, RunBrief, TERMINAL_STATUSES, type CommandSuggestion } from '../../../../src/contract/index.js'; // relatif: tsconfig root tidak punya alias @contract

export type Saran = { perintah: string; ket: string };

/** Daftar server -> saran layar; perintah khusus terminal tidak pernah ikut. */
export function keSaran(daftar: CommandSuggestion[]): Saran[] {
  return daftar
    .filter((c) => !c.terminalOnly)
    .map((c) => {
      const nama = c.name.startsWith('/') ? c.name : `/${c.name}`;
      return { perintah: nama, ket: [c.description, c.argumentHint].filter(Boolean).join(' · ') };
    });
}

export const pesanAntre = (q: { running: number; max: number }) => `Antre: ${q.running} dari ${q.max} run berjalan. Mulai otomatis saat ada slot.`;

/** "claude --resume <id>" -> id; bentuk lain -> undefined (baris Lanjutkan tidak tampil). */
export const sesiIdDari = (resume: string | null | undefined) => resume?.match(/^claude --resume (\S+)$/)?.[1];

export type BalasMulai = { jenis: 'jalan'; sesiId: string | undefined } | { jenis: 'antre'; id: string; running: number; max: number } | null;

/** 201 {run} -> jalan, 202 {queued} -> antre; bentuk lain -> null (dianggap galat oleh pemanggil). */
export function bacaBalasMulai(status: number, json: unknown): BalasMulai {
  const j = json as { run?: unknown; queued?: unknown } | null;
  if (status === 201) { const r = RunBrief.safeParse(j?.run); return r.success ? { jenis: 'jalan', sesiId: sesiIdDari(r.data.resumeCommand) } : null; }
  if (status === 202) { const q = Queued.safeParse(j?.queued); return q.success ? { jenis: 'antre', id: q.data.id, running: q.data.running, max: q.data.max } : null; }
  return null;
}

/** Hentikan dianggap belum berhenti bila run masih jalan/menghentikan setelah batas (UX T5, 5 dtk). */
export const BATAS_HENTI_MS = 5000;
export const belumBerhenti = (status: string | undefined) => !!status && !(TERMINAL_STATUSES as string[]).includes(status);
