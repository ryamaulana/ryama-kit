import { useNavigate } from 'react-router';
import { ButuhKamuScreen, type TujuanNav } from '../../ui/screens/ButuhKamu/ButuhKamuScreen.js';
import { usePush } from '../hooks/usePush.js';
import { useWaiting } from '../hooks/useWaiting.js';

const RUTE: Record<TujuanNav, string> = { kota: '/', butuh: '/tunggu', pengaturan: '/pengaturan' };

/** Data, jawaban, dan notifikasi untuk layar Butuh kamu; markup ada di ButuhKamuScreen. */
export function ButuhKamuContainer() {
  const w = useWaiting();
  const push = usePush();
  const nav = useNavigate();
  return (
    <ButuhKamuScreen
      keadaan={w.keadaan}
      item={w.item}
      tawarNotifikasi={push.didukung && !push.aktif}
      onJawab={w.jawab}
      onNyalakan={() => void push.nyalakan()}
      onCobaLagi={w.muatUlang}
      onTutup={() => nav('/')}
      onNav={(ke) => nav(RUTE[ke])}
    />
  );
}
