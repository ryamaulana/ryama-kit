import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { ButuhKamuScreen, type TujuanNav } from '../../ui/screens/ButuhKamu/ButuhKamuScreen.js';
import { usePush } from '../hooks/usePush.js';
import { useWaiting } from '../hooks/useWaiting.js';
import { idDariHash } from '../lib/jawab.js';

const RUTE: Record<TujuanNav, string> = { kota: '/', butuh: '/tunggu', pengaturan: '/pengaturan' };

/** Data, jawaban, dan notifikasi untuk layar Butuh kamu; markup ada di ButuhKamuScreen. */
export function ButuhKamuContainer() {
  const w = useWaiting();
  const push = usePush();
  const nav = useNavigate();
  // Tautan notifikasi /tunggu#<id>: gulir sekali per navigasi, setelah itemnya ada di daftar. Id tak dikenal diabaikan.
  const { hash, key } = useLocation();
  const digulir = useRef('');
  useEffect(() => {
    const id = idDariHash(hash);
    const el = id && w.keadaan === 'siap' ? document.getElementById(id) : null;
    if (!el || digulir.current === key + hash) return;
    digulir.current = key + hash;
    const gulir = () => el.scrollIntoView({ block: 'start' });
    gulir();
    // Gambar desain belum punya tinggi saat gulir pertama: gulir lagi setelah termuat.
    el.querySelectorAll('img').forEach((img) => { if (!img.complete) img.addEventListener('load', gulir, { once: true }); });
  });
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
