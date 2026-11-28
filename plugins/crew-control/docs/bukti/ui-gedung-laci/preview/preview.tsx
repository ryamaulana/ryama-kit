import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../../../../client/src/ui/styles/tokens.css';
import '../../../../client/src/ui/styles/fonts.css';
import '../../../../client/src/ui/styles/base.css';
import '../../../../client/src/ui/styles/pixel.css';
import { Laci, type LaciProps } from '../../../../client/src/ui/screens/Gedung/Laci.js';
import { ModalHapus } from '../../../../client/src/ui/screens/Gedung/ModalHapus.js';
import { ModalHentikan } from '../../../../client/src/ui/screens/Gedung/ModalHentikan.js';

const k = new URLSearchParams(location.search).get('k') ?? 'siap';
const SARAN = [
  { perintah: '/fullstack-dev:run', ket: 'Jalankan backlog per fase · contoh: --milestone m4' },
  { perintah: '/fullstack-dev:backlog', ket: 'Kelola backlog · contoh: apa berikutnya' },
  { perintah: '/fullstack-dev:build', ket: 'Build dari PRD · contoh: ui-only' },
];
const butuh: LaciProps['butuh'] = [
  { id: 'a', jenis: 'izin', sumber: 'ui-designer · lantai 7', waktu: '3 mnt lalu', judul: 'Meminta izin memakai alat Bash', perintah: 'npm run build --workspace web' },
  { id: 'b', jenis: 'keputusan', sumber: 'architect · lantai 3', waktu: '12 mnt lalu', judul: 'Penyimpanan data untuk fase M4: pilih satu.', opsi: ['SQLite', 'File JSON seperti sekarang', 'Lainnya'] },
];
const dasar: LaciProps = {
  kepala: { nama: 'ryama-kit', path: ['D:','01_Workspace','ryama-kit'].join(String.fromCharCode(92)), run: 'berjalan', ketRun: 'fase M3 · gelombang 2 · 14 mnt' },
  butuh,
  angka: { labelProgres: 'Progres M3', progres: '7 / 12', gelombang: '2', bekerja: 3, menunggu: 2, energi: 'boros', rinciEnergi: '2,9 jt per item · ambang 2,04 jt' },
  kendali: { perintah: '/fullstack-dev:run --milestone m4', onUbahPerintah: () => {}, saran: SARAN, sesiId: 'a1b2c3' },
  hrefDetail: '#detail', hrefLaporan: '#laporan',
  onJawab: () => {}, onMulai: () => {}, onHentikan: () => {}, onHapus: () => {},
};

function Halaman() {
  const [perintah, setPerintah] = useState(k === 'kosong' ? '/' : '/fullstack-dev:run --milestone m4');
  const [hp, setHp] = useState(matchMedia('(max-width: 719px)').matches);
  useEffect(() => { const m = matchMedia('(max-width: 719px)'); const f = () => setHp(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, []);
  let p: LaciProps = { ...dasar, kendali: { ...dasar.kendali, perintah, onUbahPerintah: setPerintah } };
  if (k === 'kosong') p = { ...p, kepala: { ...p.kepala, run: 'diam', ketRun: 'run M3 selesai · saran berikutnya: fase M4' }, butuh: [], angka: { labelProgres: 'Progres M4', progres: '0 / 9', gelombang: '—', bekerja: 0, menunggu: 0, energi: 'normal', rinciEnergi: '1,8 jt per item · ambang 2,04 jt' }, kendali: { ...p.kendali, sesiId: undefined } };
  if (k === 'antre') p = { ...p, kepala: { ...p.kepala, run: 'antre' }, kendali: { ...p.kendali, antre: 'Antre: 2 dari 2 run berjalan. Mulai otomatis saat ada slot.' } };
  const sisipan = hp ? <div className="sisip">Ruangan lantai 7 dan Lift (bagian lain layar)</div> : undefined;
  if (k === 'hentikan') return <ModalHentikan terbuka nama="ryama-kit" bekerja={3} galat onHentikan={() => {}} onTutup={() => {}} />;
  if (k === 'hapus') return <ModalHapus terbuka nama="ryama-kit" onHapus={() => {}} onTutup={() => {}} />;
  return (
    <div className="pv-bingkai">
      <Laci {...p} keadaan={k === 'galat' ? 'galat' : 'siap'} sisipan={sisipan} onKeluar={hp ? undefined : () => {}} />
    </div>
  );
}
createRoot(document.getElementById('root')!).render(<Halaman />);
