// Klien API: setiap respons di-parse dengan skema @contract; galat server dilempar sebagai ApiFailure.
import { ApiError, Settings } from '@contract';
import type { ZodType } from 'zod';

export class ApiFailure extends Error {
  constructor(public status: number, public code: string, message: string) { super(message); }
}

async function get<T>(url: string, schema: ZodType<T>): Promise<T> {
  let r: Response;
  try { r = await fetch(url); } catch { throw new ApiFailure(0, 'network', 'Server tidak terjangkau.'); }
  const json: unknown = await r.json().catch(() => null);
  if (!r.ok) {
    const e = ApiError.safeParse(json);
    throw new ApiFailure(r.status, e.success ? e.data.error.code : 'unknown', e.success ? e.data.error.message : 'Galat tak dikenal.');
  }
  return schema.parse(json);
}

export const getSettings = () => get('/api/settings', Settings);
