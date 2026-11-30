import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { getWaiting, qk } from '../api.js';
import { usePush } from '../hooks/usePush.js';
import { useSettings } from '../hooks/useSettings.js';
import { PengaturanScreen, type TujuanNavPengaturan } from '../../ui/screens/Pengaturan/PengaturanScreen.js';

const RUTE: Record<TujuanNavPengaturan, string> = { kota: '/', butuh: '/tunggu', pengaturan: '/pengaturan' };

export function PengaturanContainer() {
  const nav = useNavigate();
  const s = useSettings();
  const push = usePush();
  const butuh = useQuery({ queryKey: qk.waiting, queryFn: () => getWaiting() }).data?.items.length ?? 0;
  const ditolak = typeof Notification !== 'undefined' && Notification.permission === 'denied';

  if (s.galatMuat) return <main><p role="alert">Pengaturan tidak termuat. <button type="button" onClick={s.muatUlang}>Coba lagi</button></p></main>;
  const siap = !!(s.nilai && s.bawaan && s.batasRun !== undefined);
  const nol = { cacheReadJt: 0, porsi: 0 };
  return (
    <PengaturanScreen
      keadaan={siap ? 'siap' : 'memuat'}
      nilai={s.nilai ?? nol} bawaan={s.bawaan ?? nol} batasRun={s.batasRun ?? 0}
      notifikasi={push.aktif ? 'nyala' : ditolak ? 'ditolak' : 'mati'}
      jumlahButuh={butuh} galatSimpan={s.galatSimpan}
      onSimpan={s.simpan}
      onNotifikasi={(nyala) => void (nyala ? push.nyalakan() : push.matikan())}
      onKirimTes={s.kirimTes}
      onNav={(ke) => nav(RUTE[ke])}
    />
  );
}
