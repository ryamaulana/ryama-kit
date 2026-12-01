// Data satu gedung: GET /api/buildings/:id (diambil ulang useLive lewat qk.building + interval),
// item Butuh kamu gedung ini, ambang energi, dan DELETE gedung. Pemetaan ke props layar berupa fungsi murni.
import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ApiError, type Building, type Floor, type WaitingItem } from '@contract';
import { ApiFailure, getBuilding, getSettings, getWaiting, qk } from '../api.js';
import { layoutRoom, ROOM_W } from '../../render/room.js';
import type { Hit, Lantai, Orang } from '../../ui/screens/Gedung/contoh.js';
import type { KepalaGedungProps } from '../../ui/screens/Gedung/KepalaGedung.js';
import type { AngkaFaseProps } from '../../ui/screens/Gedung/AngkaFase.js';
import { formatToken, umurDari } from '../lib/format.js';
import { belumBerhenti } from '../lib/saran-perintah.js';
import { useWaiting } from './useWaiting.js';

export const gedungHilang = (e: unknown) => e instanceof ApiFailure && e.status === 410 && e.code === 'building_hidden';

/** Lift: atas ke bawah, lobi (order 0) paling bawah; "no" = order. */
export function keLantai(floors: Floor[], sekarang = Date.now()): Lantai[] {
  return [...floors].sort((a, b) => b.order - a.order).map((f) => ({
    no: f.order, agent: f.label, status: f.status === 'belum_bekerja' ? 'belum' as const : f.status,
    item: f.items.filter(Boolean).join(', ') || undefined,
    durasi: umurDari(f.since, sekarang) ?? undefined,
  }));
}

export const agenDari = (floors: Floor[], no: number) => floors.find((f) => f.order === no)?.agent;

/** Penghuni (skill termuat) dan tamu (skill dipanggil saat ini) dengan jumlahnya (F3). */
export function keOrang(f: Floor): { penghuni: Orang[]; tamu: Orang[] } {
  return {
    penghuni: f.residents.map((r) => ({ id: `o-${r.skill}`, skill: r.skill, jenis: 'penghuni' as const, n: r.loadCount })),
    tamu: f.guests.map((g) => ({ id: `t-${g.skill}`, skill: g.skill, jenis: 'tamu' as const, n: g.callCount, letak: 'di pintu lift' })),
  };
}

const TINGGI_MIN = 660; // piksel desain: lantai berakhir di y 620
const KATA = { diam: 'diam', bekerja: 'bekerja', menunggu: 'menunggu kamu', gagal: 'gagal', belum_bekerja: 'belum bekerja' } as const;

type Antrean = Pick<WaitingItem, 'floor' | 'state'>;

/** Angka bendera meja (F6): hal menunggu milik lantai itu; lobi (order 0) = orkestrator. `antrean` sudah disaring per gedung. */
const menungguLantai = (antrean: Antrean[], f: Floor) =>
  antrean.filter((w) => w.state === 'menunggu' && (w.floor === f.agent || (f.order === 0 && w.floor === 'orkestrator'))).length;

/** Ukuran kanvas, kotak ketuk (satuan sama dengan renderer), dan titik label dua lantai di bawah lantai terpilih. */
export function keRuang(floors: Floor[], agent: string, frame: Parameters<typeof layoutRoom>[1], antrean: Antrean[] = []) {
  const urut = [...floors].sort((a, b) => b.order - a.order);
  const i = urut.findIndex((f) => f.agent === agent);
  const floor = urut[i];
  const view = { floor, below: urut.slice(i + 1), menunggu: menungguLantai(antrean, floor) };
  const benda = layoutRoom(view, frame);
  const tinggi = Math.ceil(Math.max(TINGGI_MIN, ...benda.map((b) => b.box.y1)));
  const hit: Hit[] = benda
    .filter((b) => b.kind !== 'dekor' && b.kind !== 'fasad')
    .sort((a, b) => Number(b.kind === 'desk') - Number(a.kind === 'desk') || a.y - b.y) // meja dulu: orang di atasnya tetap bisa diketuk
    .map(({ kind, id, box }) => ({
      id: kind === 'desk' ? 'meja' : `${kind === 'resident' ? 'o' : 't'}-${id}`,
      label: kind === 'desk'
        ? `Meja ${floor.order === 0 ? 'lobi' : `lantai ${floor.order}`}: ${floor.label}, ${KATA[floor.status]}`
        : `${id}, ${kind === 'resident' ? 'penghuni' : 'tamu'}`,
      x: box.x0, y: box.y0, w: box.x1 - box.x0, h: box.y1 - box.y0,
    }));
  const fasad = view.below.slice(0, 2).map((b) => {
    // titik label = tengah lantai fasad itu di pojok depan (tepi kanan sisi kiri; sisi kiri turun 1 px tiap 2 px)
    const { x0, x1, y0 } = benda.find((x) => x.kind === 'fasad' && x.floor === b.agent)!.box;
    return { x: x1, y: y0 + (x1 - x0) / 2 + 60 };
  });
  return { view, ruang: { lebar: ROOM_W, tinggi }, hit, fasad };
}

export function kepalaRun(
  b: Pick<Building, 'run' | 'queued' | 'phase'>, menghentikan: boolean, galatHenti: boolean, sekarang = Date.now(),
): Pick<KepalaGedungProps, 'run' | 'ketRun'> {
  if (!belumBerhenti(b.run?.status)) return { run: b.queued ? 'antre' : 'diam' };
  // "stopping" yang lewat batas 5 dtk dikembalikan ke "berjalan" supaya tombol Hentikan bisa dicoba lagi.
  const run = menghentikan || (b.run!.status === 'stopping' && !galatHenti) ? 'menghentikan' : 'berjalan';
  const ket = [
    b.phase && `fase ${b.phase.name}`, b.phase?.wave && `gelombang ${b.phase.wave}`, umurDari(b.run!.startedAt, sekarang),
  ].filter(Boolean).join(' · ');
  return { run, ketRun: ket || undefined };
}

export function keAngkaFase(b: Pick<Building, 'phase' | 'workingFloors' | 'meter'>, menunggu: number, ambang?: number): Omit<AngkaFaseProps, 'hrefLaporan'> {
  const { phase, meter } = b;
  const rinci = meter.status === 'tanpa_data' || meter.cacheReadPerItem === null
    ? `total ${formatToken(meter.totalTokens)} token`
    : [`${formatToken(meter.cacheReadPerItem)} per item`, ambang && `ambang ${formatToken(ambang)}`].filter(Boolean).join(' · ');
  return {
    labelProgres: phase ? `Progres ${phase.name}` : 'Progres fase',
    progres: phase ? `${phase.done} / ${phase.total}` : '—',
    gelombang: phase?.wave ? String(phase.wave) : '—',
    bekerja: b.workingFloors, menunggu,
    energi: meter.status === 'tanpa_data' ? 'none' : meter.status,
    rinciEnergi: rinci,
  };
}

/** 204 atau 410 (sudah tersembunyi) = selesai; selain itu dilempar sebagai ApiFailure. */
export async function hapusGedung(id: string): Promise<void> {
  let r: Response;
  try {
    r = await fetch(`/api/buildings/${encodeURIComponent(id)}`, { method: 'DELETE', headers: { 'content-type': 'application/json' }, body: '{}' });
  } catch { throw new ApiFailure(0, 'network', 'Server tidak terjangkau.'); }
  if (r.ok) return;
  const e = ApiError.safeParse(await r.json().catch(() => null));
  const galat = new ApiFailure(r.status, e.success ? e.data.error.code : 'unknown', e.success ? e.data.error.message : 'Galat tak dikenal.');
  if (!gedungHilang(galat)) throw galat;
}

export function useBuilding(id: string) {
  const gedung = useQuery({
    // shortcut: src/live.ts mengirim path folder (bukan id gedung) di buildingIds, jadi interval 2,5 dtk yang menjamin <= 3 dtk; longgarkan setelah server diperbaiki.
    queryKey: qk.building(id), queryFn: () => getBuilding(id), refetchInterval: 2500,
    retry: (n, e) => !(e instanceof ApiFailure && [403, 404, 410].includes(e.status)) && n < 2,
  });
  // Kunci sama dengan useWaiting (satu pengambilan); dipakai untuk menyaring menurut buildingId, bukan nama.
  const daftar = useQuery({ queryKey: qk.waiting, queryFn: () => getWaiting() });
  const setelan = useQuery({ queryKey: qk.settings, queryFn: getSettings, retry: false });
  const w = useWaiting();
  const milik = new Set([...(daftar.data?.items ?? []), ...(daftar.data?.expired ?? [])].filter((x) => x.buildingId === id).map((x) => x.id));
  const data = gedung.data;
  // Referensi stabil antar render (dipakai memo ruangan); hanya `items`, yang kedaluwarsa tidak dihitung.
  const antrean = useMemo(() => (daftar.data?.items ?? []).filter((x) => x.buildingId === id), [daftar.data, id]);
  return {
    data,
    hilang: gedungHilang(gedung.error),
    galat: gedung.isError && !data,
    /** Data terakhir tetap tampil saat pengambilan ulang gagal. */
    terputus: gedung.isError && !!data,
    jam: gedung.dataUpdatedAt ? new Date(gedung.dataUpdatedAt).toLocaleTimeString('id-ID') : '-',
    butuh: w.item.filter((x) => milik.has(x.id)),
    antrean,
    menunggu: antrean.length,
    menungguTotal: daftar.data?.items.length ?? 0,
    ambang: setelan.data?.energy.cacheReadPerItem,
    jawab: w.jawab,
    muatUlang: () => void gedung.refetch(),
  };
}
