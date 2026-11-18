import { useEffect, useState } from 'react';
import { MOBILE_QUERY } from '../lib/breakpoint.js';

/** Ikuti lebar jendela; dipakai container untuk memilih komponen HP. */
export function useIsMobile() {
  const [m, setM] = useState(() => window.matchMedia(MOBILE_QUERY).matches);
  useEffect(() => {
    const mq = window.matchMedia(MOBILE_QUERY);
    const on = () => setM(mq.matches);
    on(); mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return m;
}
