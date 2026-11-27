import { z } from 'zod';

// Saran perintah untuk kotak prompt Gedung; terminalOnly = tidak bisa dijalankan dari dasbor (mis. /clear).
export const CommandSuggestion = z.object({
  name: z.string().min(1), description: z.string(), argumentHint: z.string().nullable(), terminalOnly: z.boolean(),
}).strict();
export type CommandSuggestion = z.infer<typeof CommandSuggestion>;

export const CommandCheck = z.union([
  z.object({ ok: z.literal(true) }).strict(),
  z.object({ ok: z.literal(false), code: z.string(), message: z.string() }).strict(),
]);
