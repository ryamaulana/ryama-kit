import { useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { qk } from '../api.js';
import { loadAtlas } from '../../render/atlas.js';
import { createRoom } from '../../render/room.js';
import { GedungScreen, type TujuanNav } from '../../ui/screens/Gedung/GedungScreen.js';
import { agenDari, hapusGedung, keAngkaFase, keLantai, keOrang, keRuang, kepalaRun, useBuilding } from '../hooks/useBuilding.js';
import { useRun } from '../hooks/useRun.js';
import { pasangEscBerlapis, tutupModal } from '../lib/esc-berlapis.js';
import { pilihLantai } from '../lib/lantai-pertama.js';

const RUTE: Record<TujuanNav, string> = { kota: '/', butuh: '/tunggu', pengaturan: '/pengaturan' };

/** Data, lantai terpilih, kanvas ruangan, dan kendali run untuk satu gedung; markup ada di GedungScreen. */
export function GedungContainer() {
  const { id = '' } = useParams();
  return <Gedung key={id} id={id} />; // ganti gedung = state kendali run mulai bersih
}

function Gedung({ id }: { id: string }) {
  const nav = useNavigate();
  const qc = useQueryClient();
  const [sp, setSp] = useSearchParams();
  const g = useBuilding(id);
  const r = useRun(id);
  const aset = useQuery({ queryKey: ['aset-ruangan'], queryFn: () => loadAtlas('/sprites/atlas-ruangan.json'), staleTime: Infinity, retry: 1 });
  const data = g.data;
  const dasar = `/gedung/${encodeURIComponent(id)}`;

  // Lantai terpilih selalu tercatat di alamat (replace): muat ulang tetap di sana, dan perubahan firstFloor tidak memindah ruangan.
  const param = sp.get('lantai');
  const terpilih = data ? pilihLantai(data.floors, param, data.firstFloor) : null;
  const tulisLantai = (agent: string) => setSp((s) => { const n = new URLSearchParams(s); n.set('lantai', agent); return n; }, { replace: true });
  useEffect(() => { if (terpilih && terpilih !== param) tulisLantai(terpilih); }, [terpilih, param]);

  const hapus = useMutation({
    mutationFn: () => hapusGedung(id),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: qk.city }); nav('/', { replace: true }); },
    // 409 run_active: ambil ulang, menu Hapus menjadi nonaktif.
    onError: () => { void qc.invalidateQueries({ queryKey: qk.building(id) }); },
  });

  // 410 building_hidden: gedung sudah dihapus dari kota.
  useEffect(() => { if (g.hilang) nav('/', { replace: true }); }, [g.hilang, nav]);

  useEffect(pasangEscBerlapis, []);

  // Tautan Detail dan Laporan di laci berupa <a> biasa: pindah lewat router supaya aplikasi tidak dimuat ulang.
  useEffect(() => {
    const klik = (e: MouseEvent) => {
      const a = (e.target as Element).closest?.('a[href^="/gedung/"]');
      if (!a || e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      nav(a.getAttribute('href')!);
    };
    document.addEventListener('click', klik);
    return () => document.removeEventListener('click', klik);
  }, [nav]);

  const kepala = data ? kepalaRun(data, r.menghentikan, r.galatHenti) : { run: 'diam' as const };
  // Run sudah berakhir: tutup konfirmasi Hentikan.
  const aktif = kepala.run === 'berjalan' || kepala.run === 'menghentikan';
  const dulu = useRef(aktif);
  useEffect(() => {
    if (dulu.current && !aktif && document.querySelector('.modal .laci-bahaya')) tutupModal();
    dulu.current = aktif;
  }, [aktif]);

  const ruang = useMemo(
    () => (data && terpilih && aset.data ? keRuang(data.floors, terpilih, (n) => aset.data.frame(n), g.antrean) : null),
    [data, terpilih, aset.data, g.antrean],
  );

  // Kanvas bisa berpindah tempat (laptop <-> HP); renderer dibuat ulang mengikuti elemennya.
  const [kanvas, setKanvas] = useState<HTMLCanvasElement | null>(null);
  const [adegan, setAdegan] = useState<ReturnType<typeof createRoom> | null>(null);
  useEffect(() => {
    if (!kanvas || !aset.data) return;
    const a = createRoom(kanvas, aset.data);
    setAdegan(a);
    return () => { a.destroy(); setAdegan(null); };
  }, [kanvas, aset.data]);
  useEffect(() => { if (adegan && ruang) adegan.setFloor(ruang.view); }, [adegan, ruang]);

  const orang = ruang ? keOrang(ruang.view.floor) : { penghuni: [], tamu: [] };

  return (
    <GedungScreen
      keadaan={g.galat || aset.isError ? 'galat' : ruang ? 'siap' : 'memuat'}
      sambungan={{ jam: g.jam, terputus: g.terputus }}
      menungguTotal={g.menungguTotal}
      lantai={data ? keLantai(data.floors) : []}
      terpilih={ruang?.view.floor.order ?? 0}
      ruang={ruang?.ruang ?? { lebar: 1, tinggi: 1 }}
      kanvasRef={setKanvas}
      hit={ruang?.hit ?? []}
      penghuni={orang.penghuni}
      tamu={orang.tamu}
      fasad={ruang?.fasad}
      laci={{
        kepala: { nama: data?.displayName ?? '', path: data?.path ?? '', ...kepala },
        butuh: g.butuh,
        angka: data ? keAngkaFase(data, g.menunggu, g.ambang) : { labelProgres: 'Progres fase', progres: '—', gelombang: '—', bekerja: 0, menunggu: 0, energi: 'none' },
        kendali: r.kendali,
        hrefDetail: `${dasar}/detail`,
        hrefLaporan: `${dasar}/energi`,
        menghentikan: r.menghentikan,
        galatHenti: r.galatHenti,
        menghapus: hapus.isPending,
        onJawab: g.jawab,
        onMulai: r.onMulai,
        onBatalAntre: r.onBatalAntre,
        onHentikan: r.onHentikan,
        onHapus: () => hapus.mutate(),
      }}
      onPilihLantai={(no) => { const a = data && agenDari(data.floors, no); if (a) tulisLantai(a); }}
      onKota={() => nav('/')}
      onLihatPemanggilan={(no) => nav(`${dasar}/detail?agent=${encodeURIComponent((data && agenDari(data.floors, no)) ?? '')}`)}
      onCobaLagi={() => { g.muatUlang(); void aset.refetch(); }}
      onNav={(ke) => nav(RUTE[ke])}
    />
  );
}
