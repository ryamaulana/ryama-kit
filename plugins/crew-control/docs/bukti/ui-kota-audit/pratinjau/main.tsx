// Pratinjau: ?keadaan=siap|memuat|kosong|galat &putus=1. Kanvas renderer diganti gambar hi-fi (kota-pagi-2x) dan peta-kecil-pagi.
import { createRoot } from 'react-dom/client';
import '../../../../client/src/ui/styles/tokens.css';
import '../../../../client/src/ui/styles/fonts.css';
import '../../../../client/src/ui/styles/base.css';
import { KotaScreen } from '../../../../client/src/ui/screens/Kota/KotaScreen.tsx';
import { contohKota } from '../../../../client/src/ui/screens/Kota/contoh.ts';
import kota from '../../../desain/aset/arah-b/kota-pagi-2x.png';
import peta from '../../../desain/aset/arah-b/peta-kecil-pagi.png';

const q = new URLSearchParams(location.search);
const keadaan = (q.get('keadaan') ?? 'siap') as 'siap';

const kanvas = <img src={kota} alt="" className="pixelated" ref={(el) => { if (el) { el.style.objectFit = 'none'; el.style.objectPosition = 'left top'; } }} />;
// Pita: kota diperkecil 0,6, berpusat di ryama-kit.
const pita = (
  <img src={kota} alt="" ref={(el) => {
    if (!el) return;
    Object.assign(el.style, { width: '864px', maxWidth: 'none', marginTop: '-150px' });
    requestAnimationFrame(() => { if (el.parentElement) el.parentElement.scrollLeft = 209; });
  }} />
);

createRoot(document.getElementById('root')!).render(
  <KotaScreen {...contohKota} keadaan={keadaan} sambungan={{ jam: '10.42', terputus: q.has('putus') }}
    peta={{ ...contohKota.peta, src: peta }} kanvas={keadaan === 'galat' ? null : kanvas} pita={pita}
    onMasuk={(id) => console.log('masuk', id)} onPindah={(x, y) => console.log('pindah', x, y)} />,
);
