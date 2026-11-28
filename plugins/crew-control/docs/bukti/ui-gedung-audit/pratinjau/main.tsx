// Pratinjau layar Gedung (bukan bagian aplikasi): npx vite docs/bukti/ui-gedung-audit/pratinjau --config docs/bukti/ui-gedung-audit/pratinjau/vite.config.ts
// ?keadaan=siap|memuat|galat &putus=1 &lobi=1 &pop=meja|o-ui-craft. Kanvas renderer diganti potongan gambar hi-fi lantai 5x.
import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../../../../client/src/ui/styles/tokens.css';
import '../../../../client/src/ui/styles/fonts.css';
import '../../../../client/src/ui/styles/base.css';
import { GedungScreen } from '../../../../client/src/ui/screens/Gedung/GedungScreen.tsx';
import { contohFasad, contohHit, contohLantai, contohLantaiLobi, contohPenghuni, contohRuang, contohTamu } from '../../../../client/src/ui/screens/Gedung/contoh.ts';
import lantaiPng from '../../../desain/aset/arah-b/lantai-ui-designer-sore-5x.png';

const q = new URLSearchParams(location.search);
const keadaan = (q.get('keadaan') ?? 'siap') as 'siap';
const SX = Number(q.get('sx') ?? 250), SY = Number(q.get('sy') ?? 130);
const SARAN = [
  { perintah: '/fullstack-dev:run', ket: 'Jalankan backlog per fase · contoh: --milestone m4' },
  { perintah: '/fullstack-dev:backlog', ket: 'Kelola backlog · contoh: apa berikutnya' },
];

function Halaman() {
  const kanvas = useRef<HTMLCanvasElement>(null);
  const [terpilih, setTerpilih] = useState(q.has('lobi') ? 0 : 7);
  const [perintah, setPerintah] = useState('/fullstack-dev:run --milestone m4');
  useEffect(() => {
    const img = new Image();
    img.onload = () => kanvas.current?.getContext('2d')?.drawImage(img, SX, SY, contohRuang.lebar, contohRuang.tinggi, 0, 0, contohRuang.lebar, contohRuang.tinggi);
    img.src = lantaiPng;
  }, [terpilih]);
  useEffect(() => {
    const id = q.get('pop');
    if (id) setTimeout(() => document.querySelector<HTMLButtonElement>(`.ruang__hit[aria-label^="${id === 'meja' ? 'Meja' : id.slice(2)}"]`)?.click(), 300);
  }, []);
  return (
    <GedungScreen keadaan={keadaan} sambungan={{ jam: '15.40', terputus: q.has('putus') }} menungguTotal={5}
      lantai={q.has('lobi') ? contohLantaiLobi : contohLantai} terpilih={terpilih} onPilihLantai={setTerpilih}
      ruang={contohRuang} kanvasRef={kanvas} hit={contohHit} penghuni={contohPenghuni} tamu={contohTamu} fasad={contohFasad}
      onKota={() => console.log('kota')} onNav={(k) => console.log('nav', k)}
      laci={{
        kepala: { nama: 'ryama-kit', path: ['D:', '01_Workspace', 'ryama-kit'].join(String.fromCharCode(92)), run: 'berjalan', ketRun: 'fase M3 · gelombang 2 · 14 mnt' },
        butuh: [
          { id: 'a', jenis: 'izin', sumber: 'ui-designer · lantai 7', waktu: '3 mnt lalu', judul: 'Meminta izin memakai alat Bash', perintah: 'npm run build --workspace web' },
          { id: 'b', jenis: 'keputusan', sumber: 'architect · lantai 3', waktu: '12 mnt lalu', judul: 'Penyimpanan data untuk fase M4: pilih satu.', opsi: ['SQLite', 'File JSON seperti sekarang', 'Lainnya'] },
        ],
        angka: { labelProgres: 'Progres M3', progres: '7 / 12', gelombang: '2', bekerja: 3, menunggu: 2, energi: 'boros', rinciEnergi: '2,9 jt per item · ambang 2,04 jt' },
        kendali: { perintah, onUbahPerintah: setPerintah, saran: SARAN, sesiId: 'a1b2c3' },
        hrefDetail: '#detail', hrefLaporan: '#laporan',
        onJawab: () => {}, onMulai: () => {}, onHentikan: () => {}, onHapus: () => {},
      }} />
  );
}
createRoot(document.getElementById('root')!).render(<Halaman />);
