// Klien API: setiap respons di-parse dengan skema @contract; galat server dilempar sebagai ApiFailure
// (status, code, message dari bentuk {error:{code,message}}).
import { AnswerWaiting, AnswerWaitingResponse, ApiError, Building, BuildingDetail, City, EnergyReport, Settings, WaitingList } from '@contract';
import type { ZodType } from 'zod';

export class ApiFailure extends Error {
  constructor(public status: number, public code: string, message: string) { super(message); }
}

async function call<T>(method: string, url: string, schema: ZodType<T> | null, body?: unknown): Promise<T> {
  let r: Response;
  try {
    r = await fetch(url, method === 'GET' ? undefined : { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body ?? {}) });
  } catch { throw new ApiFailure(0, 'network', 'Server tidak terjangkau.'); }
  if (r.status === 204 || !schema && r.ok) return undefined as T;
  const json: unknown = await r.json().catch(() => null);
  if (!r.ok) {
    const e = ApiError.safeParse(json);
    throw new ApiFailure(r.status, e.success ? e.data.error.code : 'unknown', e.success ? e.data.error.message : 'Galat tak dikenal.');
  }
  return schema!.parse(json);
}
const get = <T>(url: string, schema: ZodType<T>) => call('GET', url, schema);

const q = (o: Record<string, string | undefined>) => {
  const s = new URLSearchParams(Object.entries(o).filter((e): e is [string, string] => !!e[1])).toString();
  return s ? `?${s}` : '';
};
const gid = (id: string) => `/api/buildings/${encodeURIComponent(id)}`;

/** Kunci query; useLive membatalkan lewat kunci yang sama. */
export const qk = {
  city: ['city'] as const,
  building: (id: string) => ['building', id] as const,
  detail: (id: string) => ['detail', id] as const,
  energy: (id: string) => ['energy', id] as const,
  waiting: ['waiting'] as const,
  settings: ['settings'] as const,
};

export const getCity = () => get('/api/city', City);
export const getBuilding = (id: string) => get(gid(id), Building);
export const getDetail = (id: string, p: { run?: string; agent?: string; phase?: string } = {}) => get(`${gid(id)}/detail${q(p)}`, BuildingDetail);
export const getEnergy = (id: string, p: { run?: string; compare?: string } = {}) => get(`${gid(id)}/energy${q(p)}`, EnergyReport);
export const getWaiting = (building?: string) => get(`/api/waiting${q({ building })}`, WaitingList);
export const getSettings = () => get('/api/settings', Settings);

export const answerWaiting = (id: string, a: AnswerWaiting) => call('POST', `/api/waiting/${encodeURIComponent(id)}/answer`, AnswerWaitingResponse, AnswerWaiting.parse(a));
export const dismissWaiting = (id: string) => call<void>('POST', `/api/waiting/${encodeURIComponent(id)}/dismiss`, null);
